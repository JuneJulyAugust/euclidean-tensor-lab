"""Test rank-four centering on the last 5,000 MNIST training images."""

import argparse
import csv
from pathlib import Path

import numpy as np
import torch

from mnist import SEEDS, fit, load_mnist, weights
from template_study import measure

VALIDATION_SIZE = 5_000


def validate(images, labels):
    split = len(images) - VALIDATION_SIZE
    train = images[:split].float() / 255
    validation = images[split:].numpy().reshape(VALIDATION_SIZE, -1).astype(np.float64) / 255
    targets = labels[split:].numpy()
    rows = []
    for seed in SEEDS:
        model = fit("dense", seed, train, labels[:split])
        pair, _ = measure(seed, weights(model), validation, targets, ranks=(4,))
        rows.extend(pair)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    training, _ = load_mnist(args.archive)
    rows = validate(*training)
    args.output.mkdir(parents=True, exist_ok=True)
    with (args.output / "template_validation.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    main()
