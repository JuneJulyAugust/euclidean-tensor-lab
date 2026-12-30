import csv
import json
import unittest
from pathlib import Path

import torch

from attention import VisionTransformer
from attention_audit import head_outputs
from attention_secant import BUDGET, measure_batch
from mnist import SEEDS

DATA = Path(__file__).resolve().parents[1] / "data"


class SecantTests(unittest.TestCase):
    @torch.inference_mode()
    def test_halfway_uses_the_original_winner_and_all_competitors(self):
        torch.manual_seed(96)
        model = VisionTransformer("k32").double().eval()
        images = torch.rand(5, 28, 28, dtype=torch.float64)
        full, approx, risk = measure_batch(model, images)
        x, start, end, _ = head_outputs(model, images)
        scores = model.classify(x, start)
        halfway = model.classify(x, (start + end) / 2)
        torch.testing.assert_close(full, scores.argmax(1))
        torch.testing.assert_close(approx, model.classify(x, end).argmax(1))
        for i, row in enumerate(2 * halfway - scores):
            rival = max(row[j] for j in range(10) if j != full[i])
            torch.testing.assert_close(risk[i], rival - row[full[i]])

    def test_records_match_previous_predictions_and_reproduce_rankings(self):
        with (DATA / "attention_midpoint.csv").open() as previous, (DATA / "attention_secant.csv").open() as new:
            rows = list(csv.DictReader(new))
            for old, row in zip(csv.DictReader(previous), rows, strict=True):
                for field in ("seed", "index", "full", "approx"):
                    self.assertEqual(row[field], old[field])
                row.update(start_rank=old["start_rank"], mid_rank=old["mid_rank"])
        for seed, expected in zip(SEEDS, [(146, 172, 183), (151, 172, 183), (155, 177, 186)], strict=True):
            group = [r for r in rows if int(r["seed"]) == seed]
            ordered = sorted(group, key=lambda r: (-float(r["secant_risk"]), int(r["index"])))
            self.assertEqual([int(r["secant_rank"]) for r in ordered], list(range(1, 10_001)))
            changes = [r for r in group if r["full"] != r["approx"]]
            counts = tuple(sum(int(r[k]) <= BUDGET for r in changes)
                           for k in ("start_rank", "secant_rank", "mid_rank"))
            self.assertEqual(counts, expected)

    def test_two_readings_miss_the_correction_but_find_the_previous_near_miss(self):
        path = json.loads((DATA / "attention_path.json").read_text())
        initial = torch.tensor(path["logits"])
        middle = torch.tensor(path["steps"][50]["logits"])
        estimate = 2 * middle - initial
        with (DATA / "attention_secant.csv").open() as stream:
            rows = {int(r["index"]): r for r in csv.DictReader(stream) if int(r["seed"]) == path["seed"]}
        missed, caught = rows[path["index"]], rows[3749]
        self.assertEqual(float(missed["secant_risk"]), (estimate[4] - estimate[9]).item())
        self.assertEqual((missed["full"], missed["approx"], missed["secant_rank"]), ("9", "4", "424"))
        self.assertEqual((caught["full"], caught["approx"], caught["secant_rank"]), ("6", "0", "197"))
