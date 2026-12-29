"""Behavioral checks for the generator, three scorers and published recordings."""

import csv
import json
from pathlib import Path
import unittest

import torch

from retrieval import FIELD_SIZE, SLOTS, Batch, FieldScores, Transformer, draw, predict
from run import CHECKPOINTS, MODELS, SEEDS, TASKS, dataset, example, summarize


DATA = Path(__file__).resolve().parents[1] / "data"


class RetrievalTests(unittest.TestCase):
    def test_each_draw_has_one_correct_key_and_a_value_permutation(self):
        def sample(task):
            return draw(256, torch.Generator().manual_seed(53), task=task)

        aligned, crossed, mixed = (sample(t) for t in TASKS)
        torch.testing.assert_close(aligned.query.flip(-1), crossed.query)
        torch.testing.assert_close(mixed.query.sum(-1) % FIELD_SIZE, aligned.query[:, 0])
        torch.testing.assert_close(mixed.query[:, 1], aligned.query[:, 1])
        for batch in (crossed, mixed):
            for left, right in zip(aligned[1:], batch[1:]):
                torch.testing.assert_close(left, right)
        codes = aligned.keys[..., 0] * FIELD_SIZE + aligned.keys[..., 1]
        self.assertTrue((codes.sort().values.diff() > 0).all())
        expected = torch.arange(SLOTS).expand_as(aligned.values)
        torch.testing.assert_close(aligned.values.sort().values, expected)
        matches = (aligned.keys == aligned.query[:, None]).all(-1)
        torch.testing.assert_close(aligned.values[matches], aligned.answers)

    def test_reordering_records_preserves_value_logits(self):
        torch.manual_seed(3)
        data = draw(12, torch.Generator().manual_seed(5), task="aligned")
        reversed_data = Batch(data.query, data.keys.flip(1), data.values.flip(1), data.answers)
        for model in [FieldScores(all_pairs=False), FieldScores(all_pairs=True), Transformer()]:
            with torch.no_grad():
                for p in model.parameters():
                    p.uniform_(-0.5, 0.5)
                model.eval()
                torch.testing.assert_close(predict(model, data), predict(model, reversed_data))

    def test_corresponding_fields_cannot_flip_winner_for_crossed_queries(self):
        # A fixed key pair must swap order as the query's second field changes.
        q = torch.tensor([[2, 1], [2, 3]])
        keys = torch.tensor([[[1, 2], [3, 2]]]).expand(2, -1, -1)
        model = FieldScores(all_pairs=False)
        with torch.no_grad():
            model.tables.random_(-32, 33, generator=torch.Generator().manual_seed(1))
        differences = model(q, keys).diff(dim=1)
        torch.testing.assert_close(differences[0], differences[1])
        both = FieldScores(all_pairs=True)
        with torch.no_grad():
            both.tables[2:].copy_(torch.eye(FIELD_SIZE))
        torch.testing.assert_close(both(q, keys).argmax(1), torch.tensor([0, 1]))

    def test_all_pairs_cannot_reverse_the_sign_on_both_diagonals(self):
        # Compare (0,j) against (4,j) for queries (i,j) in {0,4}².
        q = torch.tensor([[0, 0], [0, 4], [4, 0], [4, 4]])
        keys = torch.stack([q.clone(), q.clone()], dim=1)
        keys[:, 0, 0] = 0
        keys[:, 1, 0] = 4
        model = FieldScores(all_pairs=True)
        with torch.no_grad():
            model.tables.random_(-32, 33, generator=torch.Generator().manual_seed(1))
        logits = model(q, keys)
        gap = logits[:, 0] - logits[:, 1]
        torch.testing.assert_close(gap[0] + gap[3], gap[1] + gap[2])

    def test_second_field_alone_on_recorded_mixed_tests(self):
        counts = []
        for seed in SEEDS:
            b = dataset(seed, "mixed")[2]
            matches = b.keys[:, :, 1] == b.query[:, 1, None]
            guesses = b.values.masked_fill(~matches, SLOTS).amin(1)
            counts.append(int((guesses == b.answers).sum()))
        self.assertEqual(counts, [1387, 1396, 1354, 1384, 1420])

    def test_published_examples_match_generator(self):
        examples = json.loads((DATA / "examples.json").read_text())
        for task in TASKS:
            test = dataset(SEEDS[0], task)[2]
            self.assertEqual(example(test, examples[task]["index"]), examples[task])

    def test_published_summary_matches_raw_trials(self):
        def read(file):
            with (DATA / file).open() as handle:
                return list(csv.DictReader(handle))

        trials = read("runs.csv")
        points = read("curves.csv")
        summary = json.loads((DATA / "summary.json").read_text())
        expected = {(t, m, s) for t in TASKS for m in MODELS for s in SEEDS}
        self.assertEqual(len(trials), len(expected))
        self.assertEqual(len(points), len(expected) * len(CHECKPOINTS))
        for row in trials + points:
            for key in ("parameters", "parameter_bytes", "seed", "step", "correct"):
                if key in row:
                    row[key] = int(row[key])
            for key in ("accuracy", "loss", "train_seconds", "batch_ms"):
                if key in row:
                    row[key] = float(row[key])
            split = "validation_size" if "step" in row else "test_size"
            self.assertEqual(row["correct"] / summary["config"][split], row["accuracy"])
        self.assertEqual({(r["task"], r["model"], r["seed"]) for r in trials}, expected)
        self.assertEqual(
            {(p["task"], p["model"], p["seed"], p["step"]) for p in points},
            {(*key, step) for key in expected for step in CHECKPOINTS},
        )
        calculated = [summarize(t, m, trials, points) for t in TASKS for m in MODELS]
        self.assertEqual(calculated, summary["results"])
