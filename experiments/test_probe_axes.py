import csv
from itertools import combinations
import math
from pathlib import Path
import unittest

import numpy as np

from mnist import SEEDS
from probe_axes import axis_factors
from probes import evaluate_pairs, transform

DATA = Path(__file__).resolve().parents[1] / "data"


def records(filename):
    with (DATA / filename).open() as stream:
        return list(csv.DictReader(stream))


class ProbeAxisTests(unittest.TestCase):
    def test_each_arm_preserves_marginal_energy_and_only_the_named_cross_terms(self):
        # Off-diagonal entries make diag(L)^2 differ from diag(L L^T).
        row = np.array([[4., 2.], [2., 5.]])
        column = np.array([[3., 1.], [1., 2.]])
        factors = axis_factors((np.linalg.cholesky(row), np.linalg.cholesky(column)))
        error = np.array([[1., -2.], [3., 4.]])
        for name, (left, right) in factors.items():
            a = row if name in ("row", "full") else np.diag(row.diagonal())
            b = column if name in ("column", "full") else np.diag(column.diagonal())
            np.testing.assert_allclose(left @ left.T, a)
            np.testing.assert_allclose(right @ right.T, b)
            squared = np.sum(transform(error, (left, right)) ** 2)
            self.assertAlmostEqual(squared, np.trace(error.T @ a @ error @ b))

    def test_score_gap_uses_pair_mask_bias_and_lower_digit_on_ties(self):
        weights = np.zeros((10, 1, 1))
        weights[0] = 2
        bias = np.zeros(10)
        bias[1] = 1
        pixels = np.array([[1.], [0.5], [0.], [1.]])
        labels = np.array([0, 1, 1, 2])
        # For pair (0,1), teacher gaps (1,0,-1) become (0,-0.5,-1).
        captured = {}

        def audit(seed, a, b, mask, margins):
            captured[seed, a, b] = mask, margins

        first = evaluate_pairs(weights, bias, pixels, labels, 0,
                               lambda target: [("half", target.ravel() / 2)], audit)[0]
        mask, margins = captured[0, 0, 1]
        np.testing.assert_array_equal(np.flatnonzero(mask), [0, 1, 2])
        np.testing.assert_array_equal(margins["teacher"], [1, 0, -1])
        np.testing.assert_array_equal(margins["half"], [0, -0.5, -1])
        self.assertEqual(first, dict(seed=0, a=0, b=1, images=3, teacher_correct=2,
                                     half_sse=1.25, half_norm=1., half_agree=2, half_correct=3))

    def test_disagreements_explain_the_entire_change_in_correct_counts_for_zero_seven(self):
        cases = records("probe_axis_cases.csv")
        self.assertEqual([(int(r["index"]), int(r["label"])) for r in cases], [(717, 0), (1494, 7), (4065, 0)])
        for case in cases:
            self.assertEqual((case["split"], case["seed"], case["a"], case["b"]), ("test", "0", "0", "7"))
            label_is_zero = case["label"] == "0"
            self.assertEqual(float(case["diagonal_margin"]) >= 0, label_is_zero)
            self.assertNotEqual(float(case["full_margin"]) >= 0, label_is_zero)
        first = cases[0]
        methods = ("teacher", "diagonal", "row", "column", "full")
        np.testing.assert_allclose([float(first[name + "_margin"]) for name in methods],
                                   [0.138361, 2.501222, -1.335298, 1.678003, -0.427457], rtol=0, atol=5e-7)
        fields = ("split", "seed", "a", "b")
        pair = next(r for r in records("probe_axes.csv") if all(r[k] == first[k] for k in fields))
        self.assertEqual(int(pair["diagonal_correct"]) - int(pair["full_correct"]), len(cases))

    def test_all_pairs_reproduce_archived_controls_and_reconcile_predictions(self):
        rows = records("probe_axes.csv")
        expected = [(split, seed, a, b) for split in ("test", "validation")
                    for seed in SEEDS for a, b in combinations(range(10), 2)]
        keys = [(r["split"], int(r["seed"]), int(r["a"]), int(r["b"])) for r in rows]
        self.assertEqual(keys, expected)
        archived = records("probe_runs.csv") + records("probe_validation.csv")
        for row, old in zip(rows, archived, strict=True):
            for field in ("seed", "a", "b", "images", "teacher_correct"):
                self.assertEqual(row[field], old[field])
            for arm, control in (("diagonal", "diagonal"), ("full", "weighted_projected")):
                for suffix in ("_sse", "_norm", "_agree", "_correct"):
                    self.assertEqual(row[arm + suffix], old[control + suffix])
            n, teacher = int(row["images"]), int(row["teacher_correct"])
            for arm in ("diagonal", "row", "column", "full"):
                for suffix in ("_sse", "_norm"):
                    value = float(row[arm + suffix])
                    self.assertTrue(math.isfinite(value) and value >= 0)
                flips = n - int(row[arm + "_agree"])
                net = int(row[arm + "_correct"]) - teacher
                # Each disagreement either fixes a teacher error or spoils a correct answer.
                self.assertEqual((flips + net) % 2, 0)
                self.assertTrue(0 <= (flips + net) // 2 <= n - teacher)
                self.assertTrue(0 <= (flips - net) // 2 <= teacher)
