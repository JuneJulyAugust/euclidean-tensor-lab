"""Halve cross-row weights while retaining the full MNIST column moment."""

import argparse
from pathlib import Path

import numpy as np
import torch

import mnist
from probe_axes import axis_factors, run_split
from probes import write_rows
from validate_templates import VALIDATION_SIZE


def half_factors(factors):
    controls = axis_factors(factors)
    row, column = factors
    # Interpolate the moments, since averaging Cholesky factors would change the diagonal.
    moment = row @ row.T
    half = (moment + np.diag(moment.diagonal())) / 2
    return dict(column=controls["column"], half=(np.linalg.cholesky(half), column), full=factors)


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    training, test = mnist.load_mnist(archive)
    cases = []

    def audit(seed, a, b, mask, margins):
        if (seed, a, b) != (0, 0, 7):
            return
        # The previous study's three disagreements, chosen before fitting this model.
        indices = np.flatnonzero(mask)
        for i in np.flatnonzero(np.isin(indices, [717, 1494, 4065])):
            index = int(indices[i])
            case = dict(split="test", seed=seed, a=a, b=b, index=index, label=int(test[1][index]))
            case.update({name + "_margin": float(values[i]) for name, values in margins.items()})
            cases.append(case)

    rows = list(run_split("test", training, test, audit, make_factors=half_factors))
    prefix = tuple(tensor[:-VALIDATION_SIZE] for tensor in training)
    validation = tuple(tensor[-VALIDATION_SIZE:] for tensor in training)
    rows.extend(run_split("validation", prefix, validation, make_factors=half_factors))
    output.mkdir(parents=True, exist_ok=True)
    write_rows(output / "probe_half.csv", rows)
    write_rows(output / "probe_half_cases.csv", cases)
    mnist.write_json(output / "probe_717.json",
                     dict(index=717, label=int(test[1][717]), pixels=test[0][717].flatten().tolist()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    run(args.archive, args.output)
