"""Check the joint-table model, the training split and all recorded comparisons."""

import csv
import json
from pathlib import Path
import unittest

import torch
from torch.nn.functional import cross_entropy

from joint import JointScores, contest, diagnostics
from retrieval import FieldScores, predict
from run import TEST_SIZE
from transfer import query_pairs, samples

DATA = Path(__file__).resolve().parents[1] / "data"


def rows(name):
    with (DATA / name).open() as file:
        return list(csv.DictReader(file))


class JointTests(unittest.TestCase):
    def test_joint_contains_old_scorer_and_can_break_its_identity(self):
        torch.manual_seed(9)
        old = FieldScores(all_pairs=True)
        model = JointScores()
        with torch.no_grad():
            old.tables.normal_()
            model.triple.copy_(old.tables[0, :, None, :])
            model.pairs.copy_(old.tables[1:])
            torch.testing.assert_close(contest(old), contest(model))
            _, cases = diagnostics(contest(old))
            self.assertLess(cases, 4)
            model.pairs.zero_()
            model.triple.zero_()
            wins, signs = diagnostics(contest(model))
            self.assertFalse(wins.any())
            self.assertEqual(signs, 0)
            for i in range(8):
                for j in range(8):
                    model.triple[i, j, (i + j) % 8] = 1
            wins, signs = diagnostics(contest(model))
            self.assertTrue(wins.all())
            self.assertEqual(signs, 4)

    def test_absent_query_rows_receive_no_gradient_even_with_matching_keys(self):
        batches = samples(0)[0]
        model = JointScores()
        optimizer = torch.optim.Adam(model.parameters(), lr=0.01)
        i, j = query_pairs(unseen=True).unbind(1)
        for batch in batches:
            optimizer.zero_grad(set_to_none=True)
            cross_entropy(predict(model, batch), batch.answers).backward()
            self.assertEqual(int(model.triple.grad[i, j].count_nonzero()), 0)
            optimizer.step()
        self.assertEqual(int(model.triple[i, j].count_nonzero()), 0)
        self.assertGreater(int(model.triple.count_nonzero()), 0)

    def test_all_baseline_hits_and_losses_replay(self):
        old = {(r["model"], r["seed"], "all"): r
               for r in rows("runs.csv") if r["task"] == "mixed"}
        old.update({(r["model"], r["seed"], r["split"]): r for r in rows("transfer_runs.csv")})
        trials = rows("joint_runs.csv")
        self.assertEqual(len(trials), 45)
        for row in trials:
            if row["model"] != "joint":
                reference = old[row["model"], row["seed"], row["split"]]
                for key in ("parameters", "correct", "loss"):
                    self.assertEqual(row[key], reference[key])

    def test_every_exported_board_agrees_with_the_measurements(self):
        data = json.loads((DATA / "joint.json").read_text())
        self.assertEqual(len(data["fits"]), 30)
        self.assertEqual(len(data["coverage"]), 10)
        self.assertEqual([{k: str(v) for k, v in r.items()} for r in data["records"]],
                         rows("joint_runs.csv"))
        for counts in data["coverage"]:
            observed = torch.tensor(counts["counts"]).view(8, 8)
            self.assertEqual(int(observed.sum()), 12800)
            expected = 64 if counts["regime"] == "all" else 48
            self.assertEqual(int(observed.count_nonzero()), expected)
            if expected == 48:
                i, j = query_pairs(unseen=True).unbind(1)
                self.assertEqual(int(observed[i, j].sum()), 0)
        for row in data["records"]:
            fit, = [f for f in data["fits"]
                    if all(f[k] == row[k] for k in ("seed", "regime", "model"))]
            wins, signs = diagnostics(torch.tensor(fit["scores"]))
            if row["split"] != "all":
                i, j = query_pairs(unseen=row["split"] == "unseen").unbind(1)
                wins = wins[i, j]
            self.assertEqual(signs, row["signs"])
            self.assertEqual(wins.numel(), row["queries"])
            self.assertEqual(int(wins.sum()), row["strict_correct"])
            self.assertEqual(row["correct"] / TEST_SIZE, row["accuracy"])
