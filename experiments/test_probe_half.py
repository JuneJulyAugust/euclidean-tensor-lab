import csv
import hashlib
import json
from pathlib import Path
import unittest

import numpy as np

from probe_half import half_factors
from probes import transform

DATA = Path(__file__).resolve().parents[1] / "data"


def records(filename):
    with (DATA / filename).open() as stream:
        return list(csv.DictReader(stream))


class HalfRowTests(unittest.TestCase):
    def test_halving_cross_terms_averages_objectives_for_a_fixed_residual(self):
        rows = np.array([[4., 2.], [2., 5.]])
        columns = np.array([[3., 1.], [1., 2.]])
        factors = half_factors((np.linalg.cholesky(rows), np.linalg.cholesky(columns)))
        left, right = factors["half"]
        np.testing.assert_allclose(left @ left.T, [[4., 1.], [1., 5.]])
        np.testing.assert_allclose(right @ right.T, columns)
        error = np.array([[1., -2.], [3., 4.]])
        cost = {arm: np.sum(transform(error, pair) ** 2) for arm, pair in factors.items()}
        self.assertAlmostEqual(cost["half"], (cost["full"] + cost["column"]) / 2)

    def test_both_controls_match_the_previous_experiment(self):
        rows = records("probe_half.csv")
        self.assertEqual(len(rows), 270)
        for row, old in zip(rows, records("probe_axes.csv"), strict=True):
            for field in row:
                if not field.startswith("half_"):
                    self.assertEqual(row[field], old[field])
            n, teacher = int(row["images"]), int(row["teacher_correct"])
            flips = n - int(row["half_agree"])
            net = int(row["half_correct"]) - teacher
            self.assertEqual((flips + net) % 2, 0)
            self.assertTrue(0 <= (flips + net) // 2 <= n - teacher)
            self.assertTrue(0 <= (flips - net) // 2 <= teacher)

    def test_each_seed_retains_half_the_pooled_improvement_and_reduces_mean_length(self):
        rows = records("probe_half.csv")
        for split, decisions in [("test", 90000), ("validation", 45000)]:
            for seed in ("0", "1", "2"):
                group = [r for r in rows if (r["split"], r["seed"]) == (split, seed)]
                self.assertEqual(len(group), 45)
                self.assertEqual(sum(int(r["images"]) for r in group), decisions)

                def total(key):
                    return sum(float(r[key]) for r in group)

                c, h, f = [total(arm + "_sse") / decisions for arm in ("column", "half", "full")]
                self.assertGreater(c, f)
                self.assertGreaterEqual(c - h, (c - f) / 2)
                self.assertLess(total("half_norm") / 45, total("full_norm") / 45)
        test = [r for r in rows if r["split"] == "test"]
        self.assertEqual(sum(float(r["half_norm"]) > float(r["full_norm"]) for r in test), 34)

    def test_three_previously_selected_cases_include_image_717(self):
        cases = records("probe_half_cases.csv")
        for case, old in zip(cases, records("probe_axis_cases.csv"), strict=True):
            for field in case:
                if field != "half_margin":
                    self.assertEqual(case[field], old[field])
        np.testing.assert_allclose([float(case["half_margin"]) for case in cases],
                                   [1.045005, 0.649346, -0.610456], rtol=0, atol=5e-7)
        image = json.loads((DATA / "probe_717.json").read_text())
        self.assertEqual((image["index"], image["label"]), (int(cases[0]["index"]), int(cases[0]["label"])))
        self.assertEqual(len(image["pixels"]), 28 * 28)
        self.assertEqual(hashlib.sha256(bytes(image["pixels"])).hexdigest(),
                         "ae21dbc9a8bd6980f5ab5f8d44f862ef020056ffee9b029166b498814c31039e")
