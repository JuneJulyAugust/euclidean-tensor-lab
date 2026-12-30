"""Train both MNIST models on the first 55,000 examples and compare probes on the last 5,000."""

import argparse
import csv
from math import sqrt
from pathlib import Path

import numpy as np
import torch

import hidden
import mnist
from probes import count_pairs, first_layer, row_column_factors
from validate_templates import VALIDATION_SIZE


def pooled(rows, method):
    # Each validation digit appears in nine of the 45 pairwise comparisons.
    count = sum(row["images"] for row in rows)
    assert count == 9 * VALIDATION_SIZE
    rms = sqrt(sum(row[method + "_sse"] for row in rows) / count)
    agree = sum(row[method + "_agree"] for row in rows)
    correct = sum(row[method + "_correct"] for row in rows)
    return dict(rms=rms, agree=agree, correct=correct)


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (images, labels), _ = mnist.load_mnist(archive)
    split = len(images) - VALIDATION_SIZE
    train = images[:split].float() / 255
    factors = row_column_factors(train)
    pixels = images[split:].numpy().reshape(VALIDATION_SIZE, -1).astype(np.float64) / 255
    targets = labels[split:].numpy()
    rows = []
    for seed in mnist.SEEDS:
        teacher = mnist.weights(mnist.fit("dense", seed, train, labels[:split]))
        weights = np.asarray(teacher["weight"]).reshape(10, 28, 28)
        bias = np.asarray(teacher["bias"])
        _, basis = first_layer(hidden.fit("rank1", seed, train, labels[:split]))
        pairs = count_pairs(weights, bias, basis, pixels, targets, seed, factors)
        rows.extend(pairs)
        for method in ("projected", "weighted_projected"):
            print(seed, method, pooled(pairs, method), flush=True)
    output.mkdir(parents=True, exist_ok=True)
    with (output / "probe_validation.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    run(args.archive, args.output)
