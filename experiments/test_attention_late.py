import csv
import json
import unittest
from pathlib import Path

import torch

from attention import VisionTransformer
from attention_audit import head_outputs
from attention_late import BUDGET, measure_batch
from mnist import SEEDS

DATA = Path(__file__).resolve().parents[1] / "data"


def records(name):
    with (DATA / name).open() as stream:
        return list(csv.DictReader(stream))


class LateReadingTests(unittest.TestCase):
    @torch.inference_mode()
    def test_remaining_quarter_uses_one_third_of_observed_change(self):
        torch.manual_seed(206)
        model = VisionTransformer("k32").double().eval()
        images = torch.rand(4, 28, 28, dtype=torch.float64)
        full, approx, risk = measure_batch(model, images)
        x, start, end, _ = head_outputs(model, images)
        first = model.classify(x, start)
        second = model.classify(x, (start + 3 * end) / 4)
        torch.testing.assert_close(full, first.argmax(1))
        torch.testing.assert_close(approx, model.classify(x, end).argmax(1))
        for i, row in enumerate((4 * second - first) / 3):
            rival = max(row[j] for j in range(10) if j != full[i])
            torch.testing.assert_close(risk[i], rival - row[full[i]])

    def test_rankings_reproduce_hits_and_the_limit_on_two_hundred_checks(self):
        rows = records("attention_late.csv")
        for old, row in zip(records("attention_secant.csv"), rows, strict=True):
            for key in ("seed", "index", "full", "approx"):
                self.assertEqual(row[key], old[key])
            row["secant_rank"] = old["secant_rank"]
        for audit, row in zip(records("attention_audit.csv"), rows, strict=True):
            self.assertEqual((audit["seed"], audit["index"]), (row["seed"], row["index"]))
            row["label"] = audit["label"]
        expected = [(192, 172, 183, 54, 89), (200, 172, 187, 65, 89), (199, 177, 187, 62, 103)]
        for seed, counts in zip(SEEDS, expected, strict=True):
            group = [r for r in rows if int(r["seed"]) == seed]
            ordered = sorted(group, key=lambda r: (-float(r["late_risk"]), int(r["index"])))
            self.assertEqual([int(r["late_rank"]) for r in ordered], list(range(1, 10_001)))
            changes = [r for r in group if r["full"] != r["approx"]]
            halfway = sum(int(r["secant_rank"]) <= BUDGET for r in changes)
            hits = [r for r in changes if int(r["late_rank"]) <= BUDGET]
            fixed = sum(r["label"] == r["approx"] for r in hits)
            broken = sum(r["label"] == r["full"] for r in hits)
            self.assertEqual((min(len(changes), BUDGET), halfway, len(hits), fixed, broken), counts)

    def test_previous_correction_and_both_sides_of_the_cutoff(self):
        path = json.loads((DATA / "attention_path.json").read_text())
        step = path["steps"][75]
        self.assertEqual(step["t"], 0.75)
        second = torch.tensor(step["logits"])
        estimate = second + (second - torch.tensor(path["logits"])) / 3
        rows = {int(r["index"]): r for r in records("attention_late.csv") if int(r["seed"]) == path["seed"]}
        miss = rows[path["index"]]
        self.assertEqual(float(miss["late_risk"]), (estimate[4] - estimate[9]).item())
        self.assertEqual((miss["full"], miss["approx"], miss["late_rank"]), ("9", "4", "213"))
        self.assertEqual((rows[957]["late_rank"], rows[3749]["late_rank"]), ("200", "201"))
