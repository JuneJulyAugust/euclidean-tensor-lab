"""Exact score changes when each MNIST pixel can move by one legal gray level."""

import argparse
from itertools import combinations
from pathlib import Path

import numpy as np
import torch

import hidden
import mnist
from probe_half import half_factors
from probes import (approximations, first_layer, restore, row_column_factors, transform,
                    weighted_space, write_rows)
from validate_templates import VALIDATION_SIZE


def change_limits(raw, weights):
    """One row per image, one column per linear measurement in weights."""
    up, down = (raw < 255).astype(float), (raw > 0).astype(float)
    positive, negative = np.maximum(weights, 0), np.minimum(weights, 0)
    lower = up @ negative - down @ positive
    upper = up @ positive - down @ negative
    return lower / 255, upper / 255


def allows_both(minimum, maximum):
    # Ties select the lower digit. A zero minimum alone cannot switch to the higher one.
    return (minimum < 0) & (maximum >= 0)


def measure_pair(raw, truth, target, offset, residuals):
    # The teacher, fits and their signed errors each have their own worst direction.
    scores = {"teacher": target}
    scores.update({name: target - error for name, error in residuals.items()})
    columns = scores | {name + "_error": error for name, error in residuals.items()}
    low, high = change_limits(raw, np.column_stack(list(columns.values())))
    bounds = {name: (low[:, i], high[:, i]) for i, name in enumerate(columns)}
    pixels = raw.astype(float) / 255
    summary = {}
    details = {}
    for name, weights in scores.items():
        gap = pixels @ weights + offset
        lower, upper = bounds[name]
        minimum, maximum = gap + lower, gap + upper
        switch = allows_both(minimum, maximum)
        right = (gap >= 0) == truth
        summary[name + "_correct"] = int(right.sum())
        summary[name + "_can_flip"] = int(switch.sum())
        summary[name + "_correct_can_flip"] = int((switch & right).sum())
        details[name + "_gap"] = gap
        details[name + "_min"] = minimum
        details[name + "_max"] = maximum
    for name, error in residuals.items():
        lower, upper = bounds[name + "_error"]
        summary[name + "_sse"] = float(np.sum((pixels @ error) ** 2))
        summary[name + "_norm"] = float(np.linalg.norm(error))
        summary[name + "_change_sum"] = float(np.maximum(-lower, upper).sum())
        details[name + "_error_down"] = -lower
        details[name + "_error_up"] = upper
    return summary, details


def counterexample(truth, details):
    def worst(name):
        return np.maximum(details[name + "_error_down"], details[name + "_error_up"])

    def correct(name):
        return (details[name + "_gap"] >= 0) == truth

    def can_flip(name):
        return allows_both(details[name + "_min"], details[name + "_max"])

    return ((worst("half") < worst("full")) & correct("half") & correct("full")
            & can_flip("half") & np.logical_not(can_flip("full")))


def run_split(split, training, evaluation, cases):
    images, labels = training
    test, targets = evaluation
    train = images.float() / 255
    raw = test.numpy().reshape(len(test), -1)
    test_labels = targets.numpy()
    factors = half_factors(row_column_factors(train))
    for seed in mnist.SEEDS:
        teacher = mnist.weights(mnist.fit("dense", seed, train, labels))
        weights = np.asarray(teacher["weight"]).reshape(10, 28, 28)
        bias = np.asarray(teacher["bias"])
        _, basis = first_layer(hidden.fit("rank1", seed, train, labels))
        spaces = {name: weighted_space(basis, factors[name]) for name in ("half", "full")}
        for a, b in combinations(range(10), 2):
            target = weights[a] - weights[b]
            residuals = {}
            for name, space in spaces.items():
                pair = factors[name]
                fits = dict(approximations(space, transform(target, pair)))
                residuals[name] = restore(fits["projected"].reshape(target.shape), pair).ravel()
            indices = np.flatnonzero((test_labels == a) | (test_labels == b))
            truth = test_labels[indices] == a
            summary, details = measure_pair(raw[indices], truth, target.ravel(), bias[a] - bias[b], residuals)
            key = dict(split=split, seed=seed, a=a, b=b)
            yield dict(**key, images=len(indices), **summary)
            if split == "test":
                preferred = (seed, a, b) == (0, 0, 7)
                matches = np.flatnonzero(counterexample(truth, details))
                selected = []
                if len(matches) and (preferred or "example" not in cases):
                    selected.append(("example", matches[0]))
                if preferred:
                    selected.append(("previous", np.flatnonzero(indices == 717).item()))
                for kind, position in selected:
                    index = int(indices[position])
                    case = dict(**key, index=index, label=int(test_labels[index]))
                    case.update({name: float(values[position]) for name, values in details.items()})
                    cases[kind] = case
        print(split, seed, flush=True)


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    training, test = mnist.load_mnist(archive)
    cases = {}
    rows = list(run_split("test", training, test, cases))
    prefix = tuple(tensor[:-VALIDATION_SIZE] for tensor in training)
    validation = tuple(tensor[-VALIDATION_SIZE:] for tensor in training)
    rows.extend(run_split("validation", prefix, validation, cases))
    output.mkdir(parents=True, exist_ok=True)
    write_rows(output / "probe_pixel.csv", rows)
    selected = [cases["previous"]]
    if "example" in cases:
        example = cases["example"]
        selected.append(example)
        index = example["index"]
        mnist.write_json(output / f"probe_{index}.json",
                         dict(index=index, label=example["label"], pixels=test[0][index].flatten().tolist()))
    write_rows(output / "probe_pixel_cases.csv", selected)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    run(args.archive, args.output)
