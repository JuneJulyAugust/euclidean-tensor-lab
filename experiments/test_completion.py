"""Structural and recording checks for the completion study."""

import csv
import json
import math
from pathlib import Path
import unittest

import torch

from completion import MODELS, PERCENTAGES, SEEDS, SIZE, dataset, pair_sums, products, summarize


DATA = Path(__file__).resolve().parents[1] / "data"


class CompletionTests(unittest.TestCase):
    def test_product_formula_is_sum_of_outer_products(self):
        generator = torch.Generator().manual_seed(0)
        factors = torch.randint(-2, 3, (3, 4, 3), generator=generator)
        a, b, c = factors.tolist()
        result = products(factors)
        for i in range(4):
            for j in range(4):
                for k in range(4):
                    expected = sum(a[i][r] * b[j][r] * c[k][r] for r in range(3))
                    self.assertEqual(result[i, j, k].item(), expected)

    def test_each_target_needs_three_terms(self):
        # An integer minor of the flattening with rows i and columns (j,j).
        determinants = []
        for seed in SEEDS:
            truth, _ = dataset(seed)
            minor = truth.diagonal(dim1=1, dim2=2)[:3, :3] * 4
            self.assertTrue(torch.equal(minor, minor.long()))
            (a, b, c), (d, e, f), (g, h, i) = minor.long().tolist()
            determinants.append(a*(e*i-f*h) - b*(d*i-f*g) + c*(d*h-e*g))
        self.assertEqual(determinants, [-36, -48, 36, -72, 24])

    def test_pairs_cannot_reproduce_the_three_way_differences(self):
        def differences(table):
            return table.diff(dim=0).diff(dim=1).diff(dim=2)

        generator = torch.Generator().manual_seed(0)
        values = torch.randint(-2, 3, (3, SIZE, SIZE), generator=generator)
        self.assertFalse(differences(pair_sums(values)).any())
        for seed in SEEDS:
            truth, _ = dataset(seed)
            self.assertTrue(differences(truth).any())

    def test_nested_masks_keep_the_test_quarter_fixed(self):
        for seed in SEEDS:
            _, reveal = dataset(seed)
            test = reveal == 100
            previous = torch.zeros_like(test)
            for percent in PERCENTAGES:
                train = reveal <= percent
                self.assertFalse((previous & ~train).any())
                self.assertFalse((train & test).any())
                self.assertTrue((train.sum((0, 1)) == SIZE**2 * percent // 100).all())
                previous = train
            self.assertTrue(torch.equal(previous, ~test))

    def test_published_results_and_slice(self):
        with (DATA / "completion_runs.csv").open() as file:
            rows = list(csv.DictReader(file))
        for row in rows:
            for key in ("seed", "percent", "parameters"):
                row[key] = int(row[key])
            for key in ("train_rmse", "test_rmse"):
                row[key] = float(row[key])
                self.assertTrue(math.isfinite(row[key]) and row[key] >= 0)
        study = json.loads((DATA / "completion.json").read_text())
        expected = {(m, p) for m in MODELS for p in PERCENTAGES}
        self.assertCountEqual(
            [(r["model"], r["percent"], r["seed"]) for r in rows],
            [(m, p, s) for m, p in expected for s in SEEDS],
        )
        self.assertEqual(study["results"], summarize(rows))
        preview = study["slice"]
        truth, reveal = dataset(preview["seed"])
        self.assertEqual(truth[:, :, preview["k"]].tolist(), preview["truth"])
        self.assertEqual(reveal[:, :, preview["k"]].tolist(), preview["reveal"])
        self.assertCountEqual([(r["model"], r["percent"]) for r in preview["predictions"]], expected)
        for prediction in preview["predictions"]:
            values = torch.tensor(prediction["values"])
            self.assertEqual(values.shape, (SIZE, SIZE))
            self.assertTrue(values.isfinite().all())
