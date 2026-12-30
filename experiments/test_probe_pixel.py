import csv
import hashlib
from itertools import product
import json
from pathlib import Path
import unittest

import numpy as np

from probe_pixel import allows_both, change_limits, counterexample, measure_pair

DATA = Path(__file__).resolve().parents[1] / "data"


def records(filename):
    with (DATA / filename).open() as stream:
        return list(csv.DictReader(stream))


class PixelTests(unittest.TestCase):
    def test_limits_match_every_legal_edit_of_small_images(self):
        raw = np.array(list(product([0, 128, 255], repeat=3)))
        weights = np.array([[2., -1.], [-3., 4.], [0., 5.]])
        low, high = change_limits(raw, weights)
        for i, image in enumerate(raw):
            edits = [delta for delta in product([-1, 0, 1], repeat=3)
                     if np.all((image + delta >= 0) & (image + delta <= 255))]
            scores = np.array(edits) @ weights / 255
            np.testing.assert_allclose(low[i], scores.min(axis=0))
            np.testing.assert_allclose(high[i], scores.max(axis=0))

    def test_ties_choose_the_lower_digit(self):
        self.assertTrue(allows_both(-1., 0.))
        self.assertFalse(allows_both(0., 1.))
        self.assertFalse(allows_both(0., 0.))

    def test_exact_copy_can_change_its_mind_while_constant_fit_cannot(self):
        summary, details = measure_pair(np.array([[0]]), np.array([False]), np.array([255.]), -0.5,
                                        {"half": np.array([0.]), "full": np.array([255.])})
        self.assertEqual(summary["half_change_sum"], 0)
        self.assertEqual(summary["full_change_sum"], 1)
        self.assertEqual(summary["half_correct_can_flip"], 1)
        self.assertEqual(summary["full_can_flip"], 0)
        np.testing.assert_array_equal(counterexample(np.array([False]), details), [True])

    def test_clean_baseline_and_counts_match_the_published_pairs(self):
        rows = records("probe_pixel.csv")
        self.assertEqual(len(rows), 270)
        for row, old in zip(rows, records("probe_half.csv"), strict=True):
            for key in row.keys() & old.keys():
                self.assertEqual(row[key], old[key])
            for name in ("half", "full", "teacher"):
                correct = int(row[name + "_correct"])
                changeable = int(row[name + "_can_flip"])
                vulnerable = int(row[name + "_correct_can_flip"])
                self.assertTrue(0 <= vulnerable <= correct)
                self.assertTrue(0 <= changeable - vulnerable <= int(row["images"]) - correct)
        for split, n in [("test", 90000), ("validation", 45000)]:
            for seed in "012":
                group = [r for r in rows if (r["split"], r["seed"]) == (split, seed)]
                self.assertEqual(sum(int(r["images"]) for r in group), n)
                half, full = [sum(float(r[m + "_change_sum"]) for r in group) / n for m in ("half", "full")]
                self.assertLess(half, full)
        test = [r for r in rows if r["split"] == "test"]
        smaller = [r for r in test if float(r["half_change_sum"]) < float(r["full_change_sum"])]
        self.assertEqual(len(smaller), 107)
        self.assertEqual(sum(int(r["half_can_flip"]) > int(r["full_can_flip"]) for r in smaller), 33)

    def test_real_cases_show_both_outcomes_for_the_same_pair(self):
        first, second = records("probe_pixel_cases.csv")
        self.assertEqual(first["index"], "717")
        original = records("probe_half_cases.csv")[0]
        for name in ("teacher", "half", "full"):
            self.assertEqual(first[name + "_gap"], original[name + "_margin"])
        self.assertGreater(float(first["half_min"]), 0)
        self.assertLess(float(first["full_gap"]), 0)
        self.assertGreater(float(first["full_max"]), 0)
        self.assertEqual((second["index"], second["label"]), ("3767", "7"))
        self.assertTrue(counterexample(False, {key: float(val) for key, val in second.items() if key != "split"}))
        image = json.loads((DATA / "probe_3767.json").read_text())
        self.assertEqual((image["index"], image["label"], len(image["pixels"])), (3767, 7, 784))
        self.assertEqual(hashlib.sha256(bytes(image["pixels"])).hexdigest(),
                         "768b715b6b1fb4008759a2d0e5880368b681407c00f9c30d9dcd38b0fc5e6cf3")
