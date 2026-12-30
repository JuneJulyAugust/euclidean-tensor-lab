import csv
import json
import unittest
from pathlib import Path

import numpy as np
import torch

from hidden import Hidden, RANKS, SEEDS

DATA = Path(__file__).resolve().parents[1] / "data"


def records(filename):
    with (DATA / filename).open() as stream:
        return list(csv.DictReader(stream))


class HiddenTests(unittest.TestCase):
    def test_matched_initialization_and_linear_control(self):
        torch.manual_seed(0)
        control = Hidden("rank1_linear")
        images = torch.arange(2 * 784, dtype=torch.float32).reshape(2, 28, 28) / 1568
        for name in RANKS:
            torch.manual_seed(0)
            model = Hidden(name)
            self.assertTrue(torch.equal(model.head.weight, control.head.weight))
            self.assertEqual(torch.count_nonzero(model.head.bias), 0)
            self.assertEqual(torch.count_nonzero(model.bias), 0)
            if name == "rank1":
                for a, b in zip(control.parameters(), model.parameters(), strict=True):
                    self.assertTrue(torch.equal(a, b))
                pre = control.preactivations(images)
                torch.testing.assert_close(model(images), control.head(pre.relu()))
        # Without the activation the two weight matrices can be multiplied first.
        effective = control.head.weight @ control.templates().flatten(1)
        torch.testing.assert_close(control(images), images.flatten(1) @ effective.T)

    def test_paired_predictions_recover_all_test_counts(self):
        rows = records("hidden_predictions.csv")
        self.assertEqual([int(r["index"]) for r in rows], list(range(10000)))
        labels = [r["label"] for r in rows]
        self.assertEqual(labels, [r["label"] for r in records("mnist_predictions.csv")])
        runs = records("hidden_runs.csv")
        self.assertEqual([(r["model"], int(r["seed"])) for r in runs],
                         [(n, s) for n in RANKS for s in SEEDS])
        for run in runs:
            rank = RANKS[run["model"]]
            count = 64 * (784 if rank is None else 56 * rank) + 64 + 10 * 65
            self.assertEqual(int(run["parameters"]), count)
            key = run["model"] + "_" + run["seed"]
            self.assertEqual(int(run["test_correct"]), sum(r[key] == r["label"] for r in rows))

    def test_traces_reproduce_unit_scores_and_winners(self):
        rows = records("hidden_predictions.csv")
        trace = json.loads((DATA / "hidden_trace.json").read_text())
        self.assertEqual(trace["seed"], 0)
        examples = trace["examples"]
        self.assertEqual([e["index"] for e in examples], [0, 8, 610])
        for example in examples:
            row = rows[example["index"]]
            self.assertEqual(int(row["label"]), example["label"])
            self.assertEqual(example["models"].keys(), RANKS.keys())
            pixels = np.array(example["pixels"]) / 255
            for name, model in example["models"].items():
                unit = model["unit"]
                weight = np.array(unit["weight"])
                if RANKS[name] is not None:
                    expected = np.array(unit["u"]).T @ np.array(unit["v"])
                    np.testing.assert_allclose(weight, expected.flatten(), atol=1e-6)
                pre = np.array(model["pre"])
                score = pixels @ weight + unit["bias"]
                self.assertAlmostEqual(score, pre[unit["index"]], delta=1e-5)
                active = pre if name == "rank1_linear" else np.maximum(pre, 0)
                contributions = np.array(model["head"]) * active
                logits = contributions.sum(axis=1) + model["bias"]
                np.testing.assert_allclose(logits, model["logits"], atol=1e-5)
                top = np.argsort(-logits)[:2]
                self.assertEqual(top.tolist(), model["top"])
                self.assertEqual(top[0], int(row[name + "_0"]))
                np.testing.assert_allclose(contributions[top], model["contributions"], atol=1e-6)
                self.assertEqual(abs(contributions[top[0]]).argmax(), unit["index"])
