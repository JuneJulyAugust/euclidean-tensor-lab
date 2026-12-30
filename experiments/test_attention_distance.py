import csv
import json
import math
from pathlib import Path
import unittest

import numpy as np
import torch

from attention import SEEDS, VisionTransformer
from attention_distance import RANKS, centered, collect, measure, truncate_scores

DATA = Path(__file__).resolve().parents[1] / "data"


def records(name):
    with (DATA / name).open() as stream:
        return list(csv.DictReader(stream))


class AttentionDistanceTests(unittest.TestCase):
    def test_row_shifts_leave_probabilities_and_both_approximations_unchanged(self):
        generator = torch.Generator().manual_seed(3)
        scores = torch.randn(3, 16, 16, dtype=torch.float64, generator=generator)
        shifted = scores + torch.arange(16, dtype=torch.float64).view(16, 1)
        torch.testing.assert_close(scores.softmax(-1), shifted.softmax(-1))
        torch.testing.assert_close(centered(scores), centered(shifted))
        for reference in (True, False):
            original = list(truncate_scores(scores, reference))
            changed = list(truncate_scores(shifted, reference))
            self.assertEqual([r for r, *_ in original], list(RANKS))
            for (rank, approx, error, values), other in zip(original, changed, strict=True):
                torch.testing.assert_close((rank, approx, error, values), other)
                self.assertTrue((torch.linalg.matrix_rank(approx, atol=1e-10) <= rank).all())
                # Compute the distance from probabilities, independently of the score shift.
                delta = scores.log_softmax(-1) - approx.log_softmax(-1)
                delta -= delta.mean(dim=-1, keepdim=True)
                torch.testing.assert_close(delta.square().sum((1, 2)).sqrt(), error)
                if reference:
                    torch.testing.assert_close(approx[..., -1], torch.zeros_like(approx[..., -1]))
                else:
                    torch.testing.assert_close(error, values[:, rank:].norm(dim=1))
                if rank == 15:
                    torch.testing.assert_close(approx.softmax(-1), scores.softmax(-1))

    def test_frozen_readout_and_centered_bound(self):
        torch.manual_seed(7)
        model = VisionTransformer("k32").eval()
        images = torch.rand(5, 28, 28)
        predictions, distances, _ = measure(model, images)
        full = model(images).argmax(1)
        torch.testing.assert_close(predictions["full"], full)
        x, q, k, v = model.encode(images)
        scores = q @ k.transpose(1, 2) / math.sqrt(32)
        for method in ("last", "mean"):
            for rank, approx, _, _ in truncate_scores(scores.double(), method == "last"):
                logits = model.readout(x, approx.float().softmax(-1), v)
                torch.testing.assert_close(predictions[f"{method}_{rank}"], logits.argmax(1))
            torch.testing.assert_close(predictions[f"{method}_15"], full)
        labels = torch.arange(len(images))
        self.assertEqual(len(collect(0, labels, predictions, distances)), 2 * len(RANKS))
        invalid = dict(distances, mean_1=distances["last_1"] + 1)
        with self.assertRaises(ArithmeticError):
            collect(0, labels, predictions, invalid)

    def test_saved_spectra_recover_distances_and_match_the_first_trace(self):
        examples = json.loads((DATA / "attention_spectrum.json").read_text())
        trace = json.loads((DATA / "attention_trace.json").read_text())["examples"][0]
        original = trace["models"]["k32"]["original"]
        log_p = np.log(original["attention"])
        self.assertEqual([(ex["seed"], ex["index"]) for ex in examples], [(s, 0) for s in SEEDS])
        for method, offset in (("last", log_p[:, -1:]), ("mean", log_p.mean(1, keepdims=True))):
            spectrum = np.linalg.svd(log_p - offset, compute_uv=False)
            # Stored probabilities were rounded to single precision before taking logs.
            np.testing.assert_allclose(spectrum, examples[0][method], atol=1e-6)
        with (DATA / "attention_distances.csv").open() as stream:
            first = [r for r in csv.DictReader(stream) if r["index"] == "0"]
        for row, example in zip(first, examples, strict=True):
            self.assertEqual(int(row["seed"]), example["seed"])
            for rank in RANKS:
                tail = math.hypot(*example["mean"][rank:])
                self.assertAlmostEqual(tail, float(row[f"mean_{rank}_distance"]), delta=1e-10)

    def test_raw_pairs_recover_every_summary_row(self):
        baseline = records("attention_predictions.csv")
        summary = records("attention_summary.csv")
        self.assertEqual([(int(r["seed"]), int(r["rank"]), r["method"]) for r in summary],
                         [(s, k, m) for s in SEEDS for k in RANKS for m in ("last", "mean")])
        with (DATA / "attention_distances.csv").open() as stream:
            reader = csv.DictReader(stream)
            for seed in SEEDS:
                rows = [next(reader) for _ in baseline]
                self.assertTrue(all(int(r["seed"]) == seed and r["index"] == b["index"]
                                    and r["label"] == b["label"] and r["full"] == b[f"k32_{seed}"]
                                    for r, b in zip(rows, baseline, strict=True)))
                for rank in RANKS:
                    self.assertTrue(all(float(r[f"mean_{rank}_distance"]) <=
                                        float(r[f"last_{rank}_distance"]) + 1e-8 for r in rows))
                for entry in summary:
                    if int(entry["seed"]) != seed:
                        continue
                    key = entry["method"] + "_" + entry["rank"]
                    values = [float(r[key + "_distance"]) for r in rows]
                    self.assertAlmostEqual(float(entry["average_distance"]), math.fsum(values) / len(rows))
                    self.assertEqual(float(entry["max_distance"]), max(values))
                    self.assertEqual(int(entry["changes"]), sum(r[key] != r["full"] for r in rows))
                    self.assertEqual(int(entry["correct"]), sum(r[key] == r["label"] for r in rows))
                    self.assertEqual(int(entry["gains"]), sum(r[key] == r["label"] != r["full"] for r in rows))
                    self.assertEqual(int(entry["losses"]), sum(r[key] != r["label"] == r["full"] for r in rows))
            self.assertIsNone(next(reader, None))
