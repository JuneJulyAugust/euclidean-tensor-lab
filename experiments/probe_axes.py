"""Restore row and column second moments separately for the same MNIST digit pairs."""

import argparse
from pathlib import Path

import numpy as np
import torch

import hidden
import mnist
from probes import (approximations, evaluate_pairs, first_layer, restore, row_column_factors,
                    transform, weighted_space, write_rows)
from validate_templates import VALIDATION_SIZE


def axis_factors(factors):
    # For M = L L^T, the square root of M[i,i] is the norm of row i of L.
    row, column = factors
    row_scale, column_scale = (np.diag(np.linalg.norm(f, axis=1)) for f in factors)
    return dict(diagonal=(row_scale, column_scale), row=(row, column_scale),
                column=(row_scale, column), full=(row, column))


def run_split(split, training, evaluation, audit=None, *, make_factors=axis_factors):
    images, labels = training
    test, targets = evaluation
    train = images.float() / 255
    factors = make_factors(row_column_factors(train))
    pixels = test.numpy().reshape(len(test), -1).astype(np.float64) / 255
    for seed in mnist.SEEDS:
        teacher = mnist.weights(mnist.fit("dense", seed, train, labels))
        weights = np.asarray(teacher["weight"]).reshape(10, 28, 28)
        bias = np.asarray(teacher["bias"])
        _, basis = first_layer(hidden.fit("rank1", seed, train, labels))
        spaces = {name: weighted_space(basis, pair) for name, pair in factors.items()}

        def methods(target):
            for name, pair in factors.items():
                fits = dict(approximations(spaces[name], transform(target, pair)))
                residual = restore(fits["projected"].reshape(target.shape), pair)
                yield name, residual.ravel()

        for row in evaluate_pairs(weights, bias, pixels, targets.numpy(), seed, methods, audit):
            yield dict(split=split, **row)
        print(split, seed, flush=True)


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    training, test = mnist.load_mnist(archive)
    cases = []

    def audit(seed, a, b, mask, margins):
        if (seed, a, b) != (0, 0, 7):
            return
        indices = np.flatnonzero(mask)
        changed = (margins["diagonal"] >= 0) != (margins["full"] >= 0)
        for i in np.flatnonzero(changed):
            index = int(indices[i])
            case = dict(split="test", seed=seed, a=a, b=b, index=index, label=int(test[1][index]))
            case.update({name + "_margin": float(values[i]) for name, values in margins.items()})
            cases.append(case)

    rows = list(run_split("test", training, test, audit))
    prefix = tuple(tensor[:-VALIDATION_SIZE] for tensor in training)
    validation = tuple(tensor[-VALIDATION_SIZE:] for tensor in training)
    rows.extend(run_split("validation", prefix, validation))
    output.mkdir(parents=True, exist_ok=True)
    write_rows(output / "probe_axes.csv", rows)
    if not cases:
        raise ValueError("No diagonal/full disagreements for the test pair 0/7 at seed 0")
    write_rows(output / "probe_axis_cases.csv", cases)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    run(args.archive, args.output)
