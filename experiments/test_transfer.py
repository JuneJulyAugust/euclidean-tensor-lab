"""Checks for the held-out query experiment and published results."""

import csv
import json
import math
import unittest
from pathlib import Path

import torch

from retrieval import FIELD_SIZE, SLOTS
from run import SEEDS, TEST_SIZE
from transfer import FEATURES, MODELS, SPLITS, CyclicScores, query_pairs, samples, summarize

DATA = Path(__file__).resolve().parents[1] / "data"


def codes(pairs):
    return set((pairs[:, 0] * FIELD_SIZE + pairs[:, 1]).tolist())


class TransferTests(unittest.TestCase):
    def test_split_balances_both_query_fields_and_both_target_fields(self):
        for held_out, count in ((False, 6), (True, 2)):
            i, j = query_pairs(held_out).unbind(1)
            for field in (i, j, (i + j) % FIELD_SIZE):
                self.assertEqual(field.bincount().tolist(), [count] * FIELD_SIZE)
        self.assertFalse(codes(query_pairs(True)) & codes(query_pairs(False)))

    def test_all_seeds_obey_query_split_and_value_contract(self):
        expected = codes(query_pairs(False))
        for seed in SEEDS:
            batches, validation, seen, unseen = samples(seed)
            self.assertEqual(codes(torch.cat([b.query for b in batches])), expected)
            self.assertEqual(codes(validation.query), expected)
            self.assertEqual(codes(seen.query), expected)
            self.assertEqual(codes(unseen.query), codes(query_pairs(True)))
            for batch in (seen, unseen):
                i, j = batch.query.unbind(1)
                target = torch.stack(((i + j) % FIELD_SIZE, j), dim=1)
                hits = (batch.keys == target[:, None]).all(-1)
                torch.testing.assert_close(batch.answers, batch.values[hits])
                keys = batch.keys[..., 0] * FIELD_SIZE + batch.keys[..., 1]
                self.assertTrue((keys.sort().values.diff() > 0).all())
                torch.testing.assert_close(
                    batch.values.sort().values, torch.arange(SLOTS).expand_as(batch.values)
                )

    def test_cyclic_prior_ranks_the_target_without_training(self):
        fields = torch.arange(FIELD_SIZE)
        queries = torch.cartesian_prod(fields, fields)
        keys = queries.expand(len(queries), -1, -1)
        correct = (queries.sum(1) % FIELD_SIZE) * FIELD_SIZE + queries[:, 1]
        for name, expected in (("cyclic", 64), ("wrong_sign", 16)):
            model = CyclicScores(FEATURES[name])
            with torch.no_grad():
                model.coefficients.fill_(1)
            scores = model(queries, keys)
            winners = scores.argmax(1)
            self.assertTrue((scores.topk(2).values.diff(dim=1) < 0).all())
            self.assertEqual(int((winners == correct).sum()), expected)

    def test_published_trials_and_aggregate_match(self):
        with (DATA / "transfer_runs.csv").open() as handle:
            rows = list(csv.DictReader(handle))
        for row in rows:
            for name in ("parameters", "correct", "seed"):
                row[name] = int(row[name])
            for name in ("loss", "accuracy", *FEATURES.get(row["model"], ())):
                row[name] = float(row[name])
            self.assertEqual(row["accuracy"], row["correct"] / TEST_SIZE)
        self.assertEqual(len(rows), len(SPLITS) * len(SEEDS) * len(MODELS))
        for name in MODELS:
            for seed in SEEDS:
                pair = [r for r in rows if (r["model"], r["seed"]) == (name, seed)]
                self.assertEqual({r["split"] for r in pair}, set(SPLITS))
                for feature in FEATURES.get(name, ()):
                    self.assertEqual(pair[0][feature], pair[1][feature])
        expected = json.loads((DATA / "transfer.json").read_text())["results"]
        self.assertEqual(expected, [summarize(s, m, rows) for s in SPLITS for m in MODELS])

    def test_table_rank_diagnostic(self):
        with (DATA / "transfer_ranks.csv").open() as handle:
            rows = list(csv.DictReader(handle))
        self.assertEqual(len(rows), len(SEEDS) * len(query_pairs(True)))
        bounds = []
        for row in rows:
            self.assertAlmostEqual(
                float(row["score"]), sum(float(row[key]) for key in ("ik", "jl", "il", "jk")),
                places=5,
            )
            for cell in ("ik", "il", "jk"):
                self.assertLess(float(row[cell]), 0)
            eligible = FIELD_SIZE**2 - int(row["rank"])
            bounds.append(math.comb(eligible, SLOTS - 1) / math.comb(FIELD_SIZE**2 - 1, SLOTS - 1))
        self.assertLess(sum(bounds) / len(bounds) * TEST_SIZE * len(SEEDS), 0.184)
