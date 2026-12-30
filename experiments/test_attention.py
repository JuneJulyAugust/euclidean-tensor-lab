import csv
import json
from pathlib import Path
import unittest

import numpy as np
import torch

from attention import SEEDS, VARIANTS, VisionTransformer, fit, patches
from attention_forward import predict

DATA = Path(__file__).resolve().parents[1] / "data"


def records(filename):
    with (DATA / filename).open() as stream:
        return list(csv.DictReader(stream))


class AttentionTests(unittest.TestCase):
    def test_row_major_patch_coordinates_and_order(self):
        image = torch.arange(784).reshape(1, 28, 28)
        tokens = patches(image)
        for i in range(16):
            row, col = divmod(i, 4)
            expected = image[0, 7*row:7*row+7, 7*col:7*col+7]
            self.assertTrue(torch.equal(tokens[0, i].view(7, 7), expected))
        model = VisionTransformer("k8")
        x, *_ = model.encode(image.float(), reverse=True)
        torch.testing.assert_close(x, model.embed(tokens.float().flip(1)) + model.position)

    def test_shared_initial_parameters_and_repeatable_training(self):
        torch.manual_seed(0)
        reference = VisionTransformer("k8").state_dict()
        for name in VARIANTS:
            torch.manual_seed(0)
            for key, value in VisionTransformer(name).state_dict().items():
                if value.shape == reference[key].shape:
                    self.assertTrue(torch.equal(value, reference[key]), key)
        images = torch.rand(4, 28, 28)
        labels = torch.arange(4)
        first = fit("k8", 0, images, labels)
        second = fit("k8", 0, images, labels)
        self.assertTrue(torch.equal(first(images), second(images)))

    def test_permuting_patches_without_positions_permutes_both_attention_axes(self):
        torch.manual_seed(2)
        model = VisionTransformer("k8_no_position").double()
        images = torch.rand(2, 28, 28, dtype=torch.float64)
        order = torch.randperm(16)
        permuted = patches(images)[:, order].view(-1, 4, 4, 7, 7).transpose(2, 3).reshape(-1, 28, 28)
        a, b = model(images, trace=True), model(permuted, trace=True)
        torch.testing.assert_close(a["attention"][:, order][:, :, order], b["attention"])
        torch.testing.assert_close(a["logits"], b["logits"])
        x, _, _, v = model.encode(images)
        torch.testing.assert_close(model.readout(x, a["attention"], v), a["logits"])

    def test_all_paired_predictions_recover_summary_counts(self):
        predictions = records("attention_predictions.csv")
        self.assertEqual([int(p["index"]) for p in predictions], list(range(10000)))
        self.assertEqual([p["label"] for p in predictions],
                         [p["label"] for p in records("hidden_predictions.csv")])
        runs = records("attention_runs.csv")
        self.assertEqual([(r["model"], int(r["seed"])) for r in runs],
                         [(name, seed) for name in VARIANTS for seed in SEEDS])
        for row in runs:
            name = row["model"]
            key = name + "_" + row["seed"]
            rev = key + "_reversed"
            count = sum(p.numel() for p in VisionTransformer(name).parameters())
            self.assertEqual(int(row["parameters"]), count)
            self.assertEqual(int(row["test_correct"]), sum(p[key] == p["label"] for p in predictions))
            self.assertEqual(int(row["reversed_correct"]), sum(p[rev] == p["label"] for p in predictions))
            self.assertEqual(int(row["changed"]), sum(p[key] != p[rev] for p in predictions))
            if name == "k8_no_position":
                self.assertEqual(int(row["changed"]), 0)
                self.assertLess(float(row["max_logit_delta"]), 1e-5)

    def test_plain_python_replays_all_ten_scores_in_both_orders(self):
        data = json.loads((DATA / "attention_k8.json").read_text())
        traces = json.loads((DATA / "attention_trace.json").read_text())["examples"]
        for sample, trace in zip(data["examples"], traces, strict=True):
            for field in ("index", "label", "pixels"):
                self.assertEqual(sample[field], trace[field])
            for order in ("original", "reversed"):
                scores = predict(sample["pixels"], data["weights"], reverse=order == "reversed")
                expected = trace["models"]["k8"][order]["logits"]
                np.testing.assert_allclose(scores, expected, atol=1e-5, rtol=0)
                self.assertEqual(np.argmax(scores), np.argmax(expected))

    def test_traces_recover_attention_and_recorded_predictions(self):
        predictions = records("attention_predictions.csv")
        trace = json.loads((DATA / "attention_trace.json").read_text())
        self.assertEqual(trace["seed"], 0)
        self.assertEqual([ex["index"] for ex in trace["examples"]], [0, 1, 2, 3])
        for example in trace["examples"]:
            row = predictions[example["index"]]
            self.assertEqual(example["label"], int(row["label"]))
            self.assertEqual(len(example["pixels"]), 784)
            self.assertEqual(example["models"].keys(), VARIANTS.keys())
            for name, views in example["models"].items():
                for order in ("original", "reversed"):
                    view = views[order]
                    q, k = np.array(view["q"]), np.array(view["k"])
                    dimension = VARIANTS[name]
                    self.assertEqual(q.shape, (16, dimension))
                    self.assertEqual(k.shape, (16, dimension))
                    self.assertEqual(np.shape(view["v"]), (16, 32))
                    scores = q @ k.T / np.sqrt(dimension)
                    weights = np.exp(scores - scores.max(axis=1, keepdims=True))
                    weights /= weights.sum(axis=1, keepdims=True)
                    np.testing.assert_allclose(weights, view["attention"], atol=1e-6)
                    key = name + "_0" + ("_reversed" if order == "reversed" else "")
                    self.assertEqual(len(view["logits"]), 10)
                    self.assertEqual(np.argmax(view["logits"]), int(row[key]))
