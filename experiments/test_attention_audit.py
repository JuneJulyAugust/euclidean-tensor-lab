import csv
import json
import math
import unittest
from pathlib import Path

import torch

from attention import VisionTransformer
from attention_audit import BUDGET, RANK, count_hits, linearized_logits, measure_batch, rival_lead
from attention_distance import truncate_scores
from mnist import SEEDS

DATA = Path(__file__).resolve().parents[1] / "data"


class AttentionAuditTests(unittest.TestCase):
    def test_directional_derivative_matches_central_difference(self):
        torch.manual_seed(29)
        model = VisionTransformer("k32").double().eval()
        x = torch.randn(3, 16, 32, dtype=torch.float64)
        mixed = torch.randn_like(x)
        change = torch.randn_like(x)
        logits, derivative = linearized_logits(model, x, mixed, change)
        torch.testing.assert_close(logits, model.classify(x, mixed))
        # A central difference balances O(h^2) truncation and O(epsilon / h) rounding.
        h = torch.finfo(mixed.dtype).eps ** (1 / 3)
        low = model.classify(x, mixed - h * change)
        high = model.classify(x, mixed + h * change)
        torch.testing.assert_close(derivative, (high - low) / (2 * h), atol=1e-9, rtol=1e-7)

    def test_distance_after_mixing_values_and_original_gap(self):
        torch.manual_seed(133)
        model = VisionTransformer("k32").eval()
        images = torch.rand(4, 28, 28)
        records = measure_batch(model, images)
        x, q, k, v = model.encode(images)
        scores = q @ k.transpose(1, 2) / math.sqrt(q.shape[-1])
        full = scores.softmax(-1)
        approximation = next(a for r, a, _, _ in truncate_scores(scores.double(), False) if r == RANK)
        changed = approximation.float().softmax(-1)
        delta = changed @ v - full @ v
        expected = delta.double().flatten(1).square().sum(dim=1).sqrt()
        torch.testing.assert_close(records["output"], expected)
        logits = model.readout(x, full, v)
        first, second = logits.topk(2).values.unbind(1)
        torch.testing.assert_close(records["gap"], first - second)
        torch.testing.assert_close(records["full"], logits.argmax(dim=1))
        torch.testing.assert_close(records["approx"], model.readout(x, changed, v).argmax(dim=1))

    def test_rival_lead_uses_all_original_competitors(self):
        before = torch.tensor([[5., 4., 1.], [2., 3., 4.]])
        after = torch.tensor([[5., 4., 6.], [2., 3., 5.]])
        torch.testing.assert_close(rival_lead(after, before.argmax(1)), torch.tensor([1., -2.]))

    def test_budget_orders_metrics_and_breaks_ties_by_test_index(self):
        scores = torch.tensor([2., 2., 1., 1.])
        columns = dict(full=torch.zeros(4), approx=torch.tensor([1., 0., 0., 1.]),
                       attention=scores, output=scores, gap=scores, linear_risk=scores)
        self.assertEqual(count_hits(columns, 1), dict(attention=1, output=1, gap=0, linear_risk=1))

    def test_every_original_label_decision_and_distance_matches_previous_round(self):
        with (DATA / "attention_distances.csv").open() as old, (DATA / "attention_audit.csv").open() as new:
            count = 0
            for prior, audit in zip(csv.DictReader(old), csv.DictReader(new), strict=True):
                for key in ("seed", "index", "label", "full"):
                    self.assertEqual(audit[key], prior[key])
                self.assertEqual(audit["approx"], prior["mean_4"])
                self.assertEqual(audit["attention"], prior["mean_4_distance"])
                for key in ("attention", "output", "gap", "linear_risk"):
                    self.assertTrue(math.isfinite(float(audit[key])))
                count += 1
        self.assertEqual(count, len(SEEDS) * 10_000)

    def test_interpolation_shows_a_missed_change_consistent_with_both_endpoints(self):
        path = json.loads((DATA / "attention_path.json").read_text())
        with (DATA / "attention_audit.csv").open() as stream:
            rows = [r for r in csv.DictReader(stream) if int(r["seed"]) == path["seed"]]
        ranked = sorted(rows, key=lambda r: (-float(r["linear_risk"]), int(r["index"])))
        misses = [r for r in ranked[BUDGET:] if r["full"] != r["approx"]]
        self.assertEqual([int(r["index"]) for r in misses], [path["index"]])
        record = misses[0]
        self.assertEqual(int(record["label"]), path["label"])
        self.assertEqual(len(path["pixels"]), 28 * 28)
        self.assertTrue(all(0 <= value <= 255 for value in path["pixels"]))
        steps = path["steps"]
        self.assertEqual([step["t"] for step in steps], [i / 100 for i in range(101)])
        scores = torch.tensor([step["logits"] for step in steps])
        self.assertEqual(scores.shape, (101, 10))
        self.assertTrue(torch.isfinite(scores).all())
        self.assertEqual(steps[0]["logits"], path["logits"])
        self.assertEqual(scores[0].argmax().item(), int(record["full"]))
        self.assertEqual(scores[-1].argmax().item(), int(record["approx"]))
        extrapolation = scores[:1] + torch.tensor(path["derivative"])
        risk = rival_lead(extrapolation, scores[:1].argmax(1))
        self.assertEqual(risk.item(), float(record["linear_risk"]))
