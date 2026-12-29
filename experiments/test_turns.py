"""Check the geometry, train/test boundary and published turn records."""

import csv
import json
import math
from pathlib import Path
import unittest

import torch

from turns import (
    ANGLES, BATCH_SIZE, MODELS, SEEDS, STEPS, TEST_SIZE,
    area2, distances2, evaluate, features, make_model, rotate, rotate_pairs, shapes, split, summarize,
)


DATA = Path(__file__).resolve().parents[1] / "data"


def signatures(points):
    sides = distances2(points).sort(dim=1).values
    return set(map(tuple, sides.tolist()))


class TurnTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base = shapes()
        _, cls.test_points = split(cls.base, 0)
        cls.recording = json.loads((DATA / "turns.json").read_text())

    def test_no_congruent_shapes_across_splits(self):
        self.assertEqual(len(signatures(self.base)), len(self.base))
        held_out = signatures(self.test_points)
        self.assertEqual(len(held_out), TEST_SIZE // 2)
        for seed in SEEDS:
            training, test = split(self.base, seed)
            self.assertTrue(torch.equal(test, self.test_points))
            self.assertEqual(len(training), STEPS * BATCH_SIZE)
            self.assertEqual(len(signatures(training)), len(training) // 2)
            self.assertTrue(held_out.isdisjoint(signatures(training)))

    def test_rotation_preserves_sign_and_mirrors_restrict_distance_accuracy(self):
        signed = area2(self.test_points)
        self.assertTrue((signed[::2] > 0).all())
        self.assertTrue(torch.equal(signed[::2], -signed[1::2]))
        model = make_model("distances").eval()
        for angle in ANGLES:
            points = rotate(self.test_points, angle)
            self.assertTrue(torch.equal(rotate(points, (-angle) % 360), self.test_points))
            self.assertTrue(torch.equal(area2(points), signed))
            distances = features("distances", points)
            self.assertTrue(torch.equal(distances, features("distances", self.test_points)))
            self.assertTrue(torch.equal(distances[::2], distances[1::2]))
            trial, scores = evaluate(model, "distances", points)
            self.assertTrue(torch.equal(scores[::2], scores[1::2]))
            self.assertEqual(trial["correct"], TEST_SIZE // 2)

    def test_y_coordinate_shortcut_fails_after_half_turn(self):
        for angle, agrees in [(0, True), (180, False)]:
            points = rotate(self.base, angle)
            same = (points[:, 2, 1] > 0) == (area2(points) > 0)
            self.assertTrue((same == agrees).all())

    def test_paired_augmentation_and_training_counts(self):
        rows = self.recording["training_by_angle"]
        self.assertEqual(len(rows), len(SEEDS) * len(ANGLES))
        seeds = self.recording["config"]["augmentation_seeds"]
        self.assertTrue(set(seeds).isdisjoint(SEEDS))
        for seed, rotation_seed in zip(SEEDS, seeds, strict=True):
            training, _ = split(self.base, seed)
            generator = torch.Generator().manual_seed(rotation_seed)
            draws = torch.randint(len(ANGLES), (len(training) // 2,), generator=generator)
            rotated, angles = rotate_pairs(training, rotation_seed)
            self.assertTrue(torch.equal(angles, torch.tensor(ANGLES)[draws].repeat_interleave(2)))
            self.assertTrue(torch.equal(area2(rotated), area2(training)))
            for angle in ANGLES:
                mask = angles == angle
                self.assertTrue(torch.equal(rotated[mask], rotate(training[mask], angle)))
                row, = [r for r in rows if r["seed"] == seed and r["angle"] == angle]
                self.assertEqual(row["model"], "transformer_aug")
                self.assertEqual(row["total"], int(mask.sum()))
                self.assertEqual(row["accuracy"], row["correct"] / row["total"])

    def test_transformers_share_initial_weights_and_test_features(self):
        for seed in SEEDS:
            torch.manual_seed(seed)
            plain = make_model("transformer")
            torch.manual_seed(seed)
            augmented = make_model("transformer_aug")
            torch.testing.assert_close(plain.state_dict(), augmented.state_dict(), rtol=0, atol=0)
        self.assertTrue(torch.equal(
            features("transformer", self.test_points), features("transformer_aug", self.test_points)
        ))

    def test_raw_trials_reproduce_every_summary(self):
        with (DATA / "turns_runs.csv").open(newline="") as file:
            rows = list(csv.DictReader(file))
        for row in rows:
            for key in ("seed", "angle", "parameters", "correct", "total"):
                row[key] = int(row[key])
            for key in ("accuracy", "loss"):
                row[key] = float(row[key])
            self.assertEqual(row["total"], TEST_SIZE)
            self.assertEqual(row["accuracy"], row["correct"] / TEST_SIZE)
            self.assertTrue(math.isfinite(row["loss"]) and row["loss"] >= 0)
        self.assertCountEqual(
            [(row["seed"], row["model"], row["angle"]) for row in rows],
            [(seed, name, angle) for seed in SEEDS for name in MODELS for angle in ANGLES],
        )
        self.assertEqual(
            self.recording["results"],
            [summarize(name, angle, rows) for name in MODELS for angle in ANGLES],
        )

    def test_examples_have_the_declared_geometry_and_probabilities(self):
        examples = self.recording["examples"]
        self.assertEqual(len(examples), 6 * len(ANGLES))
        for example in examples:
            i = example["pair"] * 2 + int(example["mirrored"])
            points = rotate(self.test_points[i:i + 1], example["angle"])
            self.assertEqual(example["points"], points[0].tolist())
            self.assertEqual(example["area2"], int(area2(points)[0]))
            self.assertEqual(example["label"], int(example["area2"] > 0))
            self.assertCountEqual(example["probabilities"], MODELS)
            self.assertTrue(all(0 <= p <= 1 for p in example["probabilities"].values()))
