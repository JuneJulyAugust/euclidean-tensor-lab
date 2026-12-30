import csv
import json
import unittest
from pathlib import Path

import torch

from attention import VisionTransformer
from attention_audit import head_outputs, rival_lead
from attention_midpoint import BUDGET, measure_batch, ranks
from mnist import SEEDS

DATA = Path(__file__).resolve().parents[1] / "data"


class MidpointTests(unittest.TestCase):
    def test_priority_uses_test_index_for_ties(self):
        self.assertEqual(ranks(torch.tensor([2., 3., 2., -1.])).tolist(), [2, 1, 3, 4])

    @torch.no_grad()
    def test_midpoint_risk_matches_a_half_step_using_numerical_slopes(self):
        torch.manual_seed(68)
        model = VisionTransformer("k32").double().eval()
        images = torch.rand(6, 28, 28, dtype=torch.float64)
        values = measure_batch(model, images)
        x, start, end, _ = head_outputs(model, images)
        winner = model.classify(x, start).argmax(1)
        halfway = (start + end) / 2
        h = torch.finfo(start.dtype).eps ** (1 / 3)
        step = h * (end - start)
        slope = (model.classify(x, halfway + step) - model.classify(x, halfway - step)) / (2 * h)
        middle = model.classify(x, halfway)
        risk = rival_lead(middle + slope / 2, winner)
        torch.testing.assert_close(values["mid_risk"], risk, atol=1e-9, rtol=1e-7)
        for name, scores in [("mid_rival", middle), ("end_rival", model.classify(x, end))]:
            for i, row in enumerate(scores):
                best = max((d for d in range(10) if d != winner[i]), key=lambda d: row[d])
                self.assertEqual(int(values[name][i]), best)

    def test_published_priorities_and_changes_match_the_previous_audit(self):
        with (DATA / "attention_audit.csv").open() as old, (DATA / "attention_midpoint.csv").open() as new:
            prior = list(csv.DictReader(old))
            rows = list(csv.DictReader(new))
        self.assertEqual(len(rows), len(SEEDS) * 10_000)
        for a, b in zip(prior, rows, strict=True):
            for field in ("seed", "index", "full", "approx"):
                self.assertEqual(a[field], b[field])
            b["linear_risk"] = a["linear_risk"]
            for field in ("mid_rival", "end_rival"):
                self.assertNotEqual(b[field], b["full"])
                self.assertIn(int(b[field]), range(10))
            if b["full"] != b["approx"]:
                self.assertEqual(b["approx"], b["end_rival"])
        for seed, expected in zip(SEEDS, [(192, 146, 183, 146), (220, 151, 183, 144), (199, 155, 186, 154)],
                                  strict=True):
            group = [r for r in rows if int(r["seed"]) == seed]
            for score, rank in [("linear_risk", "start_rank"), ("mid_risk", "mid_rank")]:
                ordered = sorted(group, key=lambda r: (-float(r[score]), int(r["index"])))
                self.assertEqual([int(r[rank]) for r in ordered], list(range(1, 10_001)))
            changes = [r for r in group if r["full"] != r["approx"]]
            start = {r["index"] for r in changes if int(r["start_rank"]) <= BUDGET}
            mid = {r["index"] for r in changes if int(r["mid_rank"]) <= BUDGET}
            self.assertEqual((len(changes), len(start), len(mid), len(start & mid)), expected)

    def test_previous_miss_is_now_selected_but_another_just_misses(self):
        case = json.loads((DATA / "attention_midpoint_case.json").read_text())
        path = json.loads((DATA / "attention_path.json").read_text())
        self.assertEqual((case["seed"], case["index"]), (path["seed"], path["index"]))
        self.assertEqual(case["logits"], path["steps"][50]["logits"])
        estimate = torch.tensor(case["logits"]) + 0.5 * torch.tensor(case["derivative"])
        with (DATA / "attention_midpoint.csv").open() as stream:
            rows = {int(r["index"]): r for r in csv.DictReader(stream) if int(r["seed"]) == case["seed"]}
        caught, missed = rows[case["index"]], rows[3749]
        self.assertEqual(estimate.argmax().item(), 4)
        self.assertEqual((estimate[4] - estimate[9]).item(), float(caught["mid_risk"]))
        self.assertEqual((caught["start_rank"], caught["mid_rank"]), ("1356", "176"))
        self.assertEqual((missed["start_rank"], missed["mid_rank"]), ("182", "201"))
        self.assertEqual((missed["full"], missed["approx"]), ("6", "0"))
