"""Fit all five classifiers to the official MNIST split and export the browser lab."""

import argparse
import csv
import hashlib
import json
import platform
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

# File and digest published in keras/src/datasets/mnist.py.
SOURCE = "https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz"
SHA256 = "731c5ac602752760c8e48fbffcf8c3b850d9dc2a2aedcf2cc48468fc17b673d1"
SEEDS = (0, 1, 2)
EPOCHS = 5
BATCH_SIZE = 256
LEARNING_RATE = 0.003
MODELS = ("rank1", "rank4", "rank8", "dense", "cnn")


def load_mnist(path: Path):
    with path.open("rb") as source:
        if hashlib.file_digest(source, "sha256").hexdigest() != SHA256:
            raise ValueError(f"Expected original Keras MNIST archive from {SOURCE}")
        source.seek(0)
        with np.load(source, allow_pickle=False) as archive:
            def split(name):
                pixels = torch.from_numpy(archive[f"x_{name}"])
                labels = torch.from_numpy(archive[f"y_{name}"]).long()
                return pixels, labels
            return split("train"), split("test")


class Factored(nn.Module):
    """Each class learns rank pairs of length-28 vectors and one bias."""

    def __init__(self, rank):
        super().__init__()
        # Match the per-entry variance of nn.Linear(784,10): rank * (bound**2 / 3)**2.
        bound = (3 / rank) ** 0.25 / 28 ** 0.5
        self.u = nn.Parameter(torch.empty(10, rank, 28).uniform_(-bound, bound))
        self.v = nn.Parameter(torch.empty(10, rank, 28).uniform_(-bound, bound))
        self.bias = nn.Parameter(torch.zeros(10))

    def forward(self, images):
        templates = self.u.transpose(1, 2) @ self.v
        return F.linear(images.flatten(1), templates.flatten(1), self.bias)


class ConvNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.first = nn.Conv2d(1, 8, 5)
        self.second = nn.Conv2d(8, 16, 3)
        self.readout = nn.Linear(16 * 5 * 5, 10)

    def forward(self, images):
        first = F.max_pool2d(F.relu(self.first(images[:, None])), 2)
        second = F.max_pool2d(F.relu(self.second(first)), 2)
        return self.readout(second.flatten(1))


def classifier(name):
    if name == "dense":
        layer = nn.Linear(784, 10)
        nn.init.zeros_(layer.bias)
        return nn.Sequential(nn.Flatten(), layer)
    if name == "cnn":
        return ConvNet()
    return Factored(int(name.removeprefix("rank")))


def batches(count, seed):
    # Independent from initialization, which consumes different numbers of draws.
    generator = torch.Generator().manual_seed(seed)
    for _ in range(EPOCHS):
        order = torch.randperm(count, generator=generator)
        yield from order.split(BATCH_SIZE)


def fit(name, seed, images, labels):
    torch.manual_seed(seed)
    model = classifier(name)
    optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)
    for indices in batches(len(images), seed):
        optimizer.zero_grad(set_to_none=True)
        scores = model(images[indices])
        loss = F.cross_entropy(scores, labels[indices])
        loss.backward()
        optimizer.step()
    return model.eval()


def weights(model):
    if isinstance(model, ConvNet):
        tensors = dict(conv1=model.first.weight, bias1=model.first.bias,
                       conv2=model.second.weight, bias2=model.second.bias,
                       weight=model.readout.weight, bias=model.readout.bias)
    elif isinstance(model, Factored):
        tensors = dict(model.named_parameters())
    else:
        tensors = dict(model[1].named_parameters())
    return {key: value.detach().flatten().tolist() for key, value in tensors.items()}


@torch.inference_mode()
def evaluate(model, images, labels):
    logits = torch.cat([model(batch) for batch in images.split(BATCH_SIZE)])
    matches = logits.argmax(1) == labels
    counts = torch.bincount(labels[matches], minlength=10).tolist()
    return logits, counts


def examples(images, labels, scores):
    indices = [(labels == digit).nonzero()[0].item() for digit in range(10)]
    dense = scores["dense"].argmax(1) == labels
    cnn = scores["cnn"].argmax(1) == labels
    for mask in [~dense & cnn, dense & ~cnn]:
        mask[indices] = False
        indices.append(mask.nonzero()[0].item())
    return [dict(index=i, label=labels[i].item(), pixels=images[i].flatten().tolist(),
                 logits={key: values[i].tolist() for key, values in scores.items()})
            for i in indices]


def write_json(path, data):
    path.write_text(json.dumps(data, separators=(",", ":"), allow_nan=False) + "\n")


def run(archive: Path, output: Path):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (train, y_train), (test, y_test) = load_mnist(archive)
    x_train, x_test = train.float() / 255, test.float() / 255
    output.mkdir(parents=True, exist_ok=True)
    models, rows, dense_weights = [], [], []
    predictions, demo_scores = {}, {}
    for name in MODELS:
        entry = dict(id=name, runs=[])
        for seed in SEEDS:
            model = fit(name, seed, x_train, y_train)
            logits, counts = evaluate(model, x_test, y_test)
            predictions[f"{name}_{seed}"] = logits.argmax(1).tolist()
            parameters = sum(p.numel() for p in model.parameters())
            correct = sum(counts)
            print(f"{name} seed {seed}: {correct}/{len(test)}", flush=True)
            entry["runs"].append(dict(seed=seed, correct=correct, byClass=counts))
            if seed == SEEDS[0]:
                entry.update(parameters=parameters, weights=weights(model))
                demo_scores[name] = logits
            if name == "dense":
                dense_weights.append(weights(model))
            rows.append(dict(model=name, seed=seed, parameters=parameters, correct=correct,
                             accuracy=correct / len(test),
                             **{f"correct_{i}": n for i, n in enumerate(counts)}))
        if name == "dense":
            write_json(output / "mnist_dense_seeds.json", dense_weights)
        models.append(entry)

    with (output / "mnist_runs.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys(), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    with (output / "mnist_predictions.csv").open("w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["index", "label", *predictions.keys()])
        writer.writerows(zip(range(len(test)), y_test.tolist(), *predictions.values(), strict=True))

    report = dict(
        source=SOURCE, sha256=SHA256,
        attribution="MNIST by Yann LeCun and Corinna Cortes, derived from NIST. Original pixel values.",
        license="https://creativecommons.org/licenses/by-sa/3.0/",
        python=platform.python_version(), system=platform.system(), architecture=platform.machine(),
        torch=torch.__version__, numpy=np.__version__, threads=torch.get_num_threads(),
        trainSize=len(train), testSize=len(test), classCounts=torch.bincount(y_test).tolist(),
        epochs=EPOCHS, batchSize=BATCH_SIZE, learningRate=LEARNING_RATE,
        optimizer="Adam", models=models, examples=examples(test, y_test, demo_scores),
    )
    write_json(output / "mnist.json", report)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, required=True, help=SOURCE)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    run(args.archive, args.output)
