import csv
import json
import tempfile
import unittest
from pathlib import Path

import torch

from mnist import BATCH_SIZE, EPOCHS, MODELS, SEEDS, SHA256, Factored, batches, classifier, load_mnist

DATA = Path(__file__).resolve().parents[1] / "data"


class MNISTTests(unittest.TestCase):
    def test_archive_must_match_before_loading(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "mnist.npz"
            path.write_bytes(b"wrong archive")
            with self.assertRaisesRegex(ValueError, "Expected original"):
                load_mnist(path)

    def test_factors_agree_with_outer_products(self):
        x = torch.arange(2 * 784, dtype=torch.float32).reshape(2, 28, 28) / 1568
        for rank in [1, 4, 8]:
            model = Factored(rank)
            expected = torch.stack([
                sum(torch.outer(u, v) for u, v in zip(rows, columns, strict=True))
                for rows, columns in zip(model.u, model.v, strict=True)
            ])
            logits = (x[:, None] * expected).sum((2, 3)) + model.bias
            torch.testing.assert_close(model(x), logits)

    def test_batch_order_independent_of_model_initialization(self):
        n = 60000
        classifier("rank1")
        left = list(batches(n, 0))
        classifier("cnn")
        right = list(batches(n, 0))
        self.assertTrue(all(torch.equal(a, b) for a, b in zip(left, right, strict=True)))
        self.assertEqual(len(left), 235 * EPOCHS)
        self.assertEqual([len(x) for x in left[:235]], [BATCH_SIZE] * 234 + [96])
        for order in torch.cat(left).reshape(EPOCHS, n):
            self.assertTrue(torch.equal(order.sort().values, torch.arange(n)))

    def test_predictions_recover_every_class_count_and_demo(self):
        report = json.loads((DATA / "mnist.json").read_text())
        self.assertEqual(report["sha256"], SHA256)
        self.assertEqual((report["trainSize"], report["testSize"]), (60000, 10000))
        with (DATA / "mnist_predictions.csv").open() as f:
            rows = list(csv.DictReader(f))
        with (DATA / "mnist_runs.csv").open() as f:
            runs = list(csv.DictReader(f))
        self.assertEqual([int(r["index"]) for r in rows], list(range(10000)))
        self.assertEqual(len(runs), len(MODELS) * len(SEEDS))
        labels = [int(r["label"]) for r in rows]
        self.assertEqual(report["classCounts"], [labels.count(d) for d in range(10)])
        examples = report["examples"]
        expected = [labels.index(d) for d in range(10)]
        for name, other in [("cnn_0", "dense_0"), ("dense_0", "cnn_0")]:
            expected.append(next(i for i, r in enumerate(rows) if i not in expected and r[name] == r["label"] != r[other]))
        self.assertEqual([e["index"] for e in examples], expected)
        self.assertEqual([model["id"] for model in report["models"]], list(MODELS))
        for model in report["models"]:
            name = model["id"]
            count = sum(p.numel() for p in classifier(name).parameters())
            self.assertEqual(model["parameters"], count)
            self.assertEqual(sum(map(len, model["weights"].values())), count)
            self.assertEqual([r["seed"] for r in model["runs"]], list(SEEDS))
            for run in model["runs"]:
                seed = run["seed"]
                trial = next(r for r in runs if r["model"] == name and int(r["seed"]) == seed)
                correct = [0] * 10
                for r in rows:
                    label = int(r["label"])
                    correct[label] += int(r[f"{name}_{seed}"]) == label
                self.assertEqual(run["byClass"], correct)
                self.assertEqual(run["correct"], sum(correct))
                self.assertEqual(int(trial["correct"]), sum(correct))
                self.assertEqual(float(trial["accuracy"]), sum(correct) / len(rows))
                self.assertEqual([int(trial[f"correct_{d}"]) for d in range(10)], correct)
            for e in examples:
                row = rows[e["index"]]
                self.assertEqual(e["label"], int(row["label"]))
                self.assertEqual(len(e["pixels"]), 784)
                scores = e["logits"][name]
                self.assertEqual(scores.index(max(scores)), int(row[name + "_0"]))
        dense = json.loads((DATA / "mnist_dense_seeds.json").read_text())
        self.assertEqual(len(dense), len(SEEDS))
        self.assertEqual(dense[0], next(m["weights"] for m in report["models"] if m["id"] == "dense"))
