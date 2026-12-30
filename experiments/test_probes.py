import csv
import json
from itertools import combinations
from pathlib import Path
import unittest

import numpy as np
import torch

from probes import (SWEEPS, approximations, augmented_minor_rank, exact_contrast_rank, invisible, restore,
                    row_column_factors, ten_way, transform)

DATA = Path(__file__).resolve().parents[1] / "data"
METHODS = ("base", "leading", "projected", "weighted_base", "weighted_leading", "weighted_projected")


def records(name):
    with (DATA / name).open() as stream:
        return list(csv.DictReader(stream))


class ProbeTests(unittest.TestCase):
    def test_equal_readings_can_hide_opposite_decisions(self):
        # A 2x2 image is read at all but the last pixel.
        basis = np.eye(4)[:, :3]
        contrast = np.array([1., 0., 0., -1.])
        delta = invisible(basis, contrast)
        np.testing.assert_array_equal(delta, [0, 0, 0, -1])
        pair = 0.5 + np.array([-delta, delta]) / 4
        np.testing.assert_array_equal(pair @ basis, np.full((2, 3), 0.5))
        np.testing.assert_array_equal(pair @ contrast, [-0.25, 0.25])

    def test_exact_rank_subtracts_before_rounding(self):
        # In float64 the bottom-right difference would round back to one.
        a = np.ones((2, 2))
        b = np.array([[0., 0.], [0., 2.**-55]])
        np.testing.assert_array_equal(a - b, a)
        self.assertEqual(exact_contrast_rank(a, b), 2)
        self.assertEqual(exact_contrast_rank(a, a), 0)
        self.assertEqual(exact_contrast_rank(b, np.zeros_like(b)), 1)

    def test_alternating_updates_reduce_the_unobserved_error(self):
        basis = np.eye(4)[:, :1]
        target = np.array([[1., 2.], [2., 1.]])
        errors = []
        for sweeps in range(SWEEPS + 1):
            residuals = dict(approximations(basis, target, sweeps))
            errors.append(np.linalg.norm(residuals["projected"]))
            for residual in residuals.values():
                np.testing.assert_allclose(basis.T @ residual, 0, atol=1e-12)
        self.assertAlmostEqual(errors[0], np.linalg.norm(residuals["leading"]))
        self.assertTrue(np.all(np.diff(errors) <= 1e-12))
        self.assertLess(errors[-1], errors[0])

    def test_weighted_coordinates_preserve_rank_and_linear_combinations(self):
        bank = np.array([[[1., 2.], [2., 4.]], [[0., 1.], [0., 1.]]])
        factors = row_column_factors(torch.from_numpy(bank))
        changed = transform(bank, factors)
        np.testing.assert_array_equal(np.linalg.matrix_rank(changed), [1, 1])
        np.testing.assert_allclose(restore(changed, factors), bank, atol=1e-12)
        combined = 2 * changed[0] - changed[1]
        np.testing.assert_allclose(restore(combined, factors), 2 * bank[0] - bank[1])

    def test_ten_way_private_probes_recover_one_row_templates(self):
        # Ten different first-row pixels indicate the classes. Bias breaks a blank-image tie.
        weights = np.zeros((10, 28, 28))
        weights[:, 0, :10] = np.eye(10)
        pixels = np.vstack([weights.reshape(10, -1), np.zeros(784)])
        labels = np.append(np.arange(10), 9)
        bias = np.zeros(10)
        bias[9] = 0.1
        basis = np.eye(784, 1, k=-28)  # Only the start of the second row is visible.
        rows = list(ten_way(weights, bias, basis, pixels, labels, 0, (np.eye(28), np.eye(28))))
        self.assertEqual([r["method"] for r in rows], list(METHODS))
        self.assertEqual([r["correct"] for r in rows], [2, 11, 11, 2, 11, 11])

    def test_rebuild_published_reversal_by_least_squares(self):
        pair = json.loads((DATA / "probe_pair.json").read_text())
        teacher = json.loads((DATA / "mnist_dense_seeds.json").read_text())[0]
        examples = json.loads((DATA / "mnist.json").read_text())["examples"]
        images = {e["index"]: np.array(e["pixels"]) / 255 for e in examples}
        weights = np.array(teacher["weight"]).reshape(10, 784)
        bias = np.array(teacher["bias"])
        contrast = weights[7] - weights[0]
        rank = exact_contrast_rank(weights[7].reshape(28, 28), weights[0].reshape(28, 28))
        self.assertEqual(rank, pair["exact_rank"])
        self.assertEqual(rank, 28)
        self.assertEqual(pair["augmented_minor_rank"], 65)
        filters = np.array([np.outer(u, v).ravel() for u, v in zip(pair["u"], pair["v"], strict=True)])
        coefficients, _, visible_rank, _ = np.linalg.lstsq(filters.T, contrast, rcond=None)
        self.assertEqual(visible_rank, 64)
        residual = contrast - filters.T @ coefficients
        norm = np.linalg.norm(residual)
        self.assertAlmostEqual(norm, pair["residual_norm"])
        np.testing.assert_allclose(residual / norm, pair["direction"], atol=1e-12)
        self.assertEqual(pair["images"], [0, 3])
        t, radius = pair["mixing"], pair["radius"]
        center = radius + (1 - 2 * radius) * ((1 - t) * images[0] + t * images[3])
        np.testing.assert_allclose(center, pair["center"], atol=1e-12)
        self.assertAlmostEqual(center @ contrast + bias[7] - bias[0], 0)
        margins = center @ weights.T + bias
        slack = min(margins[i] - margins[j] - radius * np.linalg.norm(weights[i] - weights[j])
                    for i in (0, 7) for j in range(10) if j not in (0, 7))
        self.assertGreater(slack, 0)
        self.assertAlmostEqual(slack, pair["other_class_slack"])
        probes = center + radius * np.array([-residual, residual]) / norm
        self.assertTrue(np.all((probes >= 0) & (probes <= 1)))
        readings = probes @ filters.T + pair["hidden_bias"]
        np.testing.assert_allclose(readings[0], readings[1], rtol=0, atol=1e-12)
        scores = probes @ weights.T + bias
        np.testing.assert_allclose(scores, pair["scores"], atol=1e-12)
        self.assertEqual(scores.argmax(1).tolist(), [0, 7])
        np.testing.assert_allclose(scores[:, 7] - scores[:, 0], radius * norm * np.array([-1, 1]))

    def test_appending_an_unseen_coordinate_adds_an_independent_row(self):
        vector = [[1., 0.]]
        target = np.array([[0., 1.], [0., 0.]])
        self.assertEqual(augmented_minor_rank(vector, vector, target, np.zeros_like(target)), 2)
        self.assertEqual(augmented_minor_rank(vector, vector, target, target), 1)

    def test_all_binary_pairs_have_consistent_flip_counts(self):
        for filename, size in (("probe_runs.csv", 10000), ("probe_validation.csv", 5000)):
            rows = records(filename)
            self.assertEqual([(int(r["seed"]), int(r["a"]), int(r["b"])) for r in rows],
                             [(s, a, b) for s in range(3) for a, b in combinations(range(10), 2)])
            for seed in range(3):
                subset = [r for r in rows if int(r["seed"]) == seed]
                self.assertEqual(sum(int(r["images"]) for r in subset), 9 * size)
            for row in rows:
                self.assertLessEqual(float(row["projected_norm"]), float(row["leading_norm"]) + 1e-10)
                for method in (*METHODS, "diagonal"):
                    flips = int(row["images"]) - int(row[method + "_agree"])
                    net = int(row[method + "_correct"]) - int(row["teacher_correct"])
                    self.assertGreaterEqual(flips, abs(net))
                    self.assertEqual((flips - net) % 2, 0)
                    self.assertGreaterEqual(float(row[method + "_sse"]), 0)

    def test_ten_way_counts_reconcile_with_frozen_teachers(self):
        teachers = [int(r["correct"]) for r in records("mnist_runs.csv") if r["model"] == "dense"]
        rows = records("probe_ten.csv")
        self.assertEqual([(int(r["seed"]), r["method"]) for r in rows],
                         [(s, m) for s in range(3) for m in METHODS])
        for row in rows:
            baseline = teachers[int(row["seed"])]
            gains, losses = int(row["gained"]), int(row["lost"])
            self.assertEqual(int(row["teacher_correct"]), baseline)
            self.assertEqual(int(row["correct"]), baseline + gains - losses)
            self.assertLessEqual(gains + losses, 10000 - int(row["agree"]))
