"""Compare equal-rank approximations before and after removing a common template."""

import argparse
import csv
import json
from pathlib import Path

import numpy as np

from mnist import SEEDS, load_mnist


def truncate(templates, rank):
    left, values, right = np.linalg.svd(templates, full_matrices=False)
    return (left[:, :, :rank] * values[:, None, :rank]) @ right[:, :rank, :]


def compare(reference, candidate, labels):
    # If the old lead exceeds every possible pairwise change, the winner stays put.
    order = np.sort(reference, axis=1)
    margin = order[:, -1] - order[:, -2]
    width = np.ptp(candidate - reference, axis=1)
    old = reference.argmax(1)
    new = candidate.argmax(1)
    assert np.all(old[margin > width] == new[margin > width])
    return dict(correct=int((new == labels).sum()), changed=int((old != new).sum()),
                lost=int(((old == labels) & (new != labels)).sum()),
                gained=int(((old != labels) & (new == labels)).sum()),
                certified=int((margin > width).sum()))


def measure(seed, weights, pixels, labels, *, ranks=(1, 4, 8, 28)):
    templates = np.asarray(weights["weight"], dtype=np.float64).reshape(10, 28, 28)
    bias = np.asarray(weights["bias"], dtype=np.float64)

    def score(bank):
        return pixels @ bank.reshape(10, -1).T + bias

    reference = score(templates)
    centered = templates - templates.mean(axis=0)
    np.testing.assert_array_equal(reference.argmax(1), score(centered).argmax(1))
    baseline = int((reference.argmax(1) == labels).sum())
    rows = []
    examples = []
    for rank in ranks:
        results = {}
        for mode, bank in (("raw", templates), ("centered", centered)):
            scores = score(truncate(bank, rank))
            counts = compare(reference, scores, labels)
            assert counts["correct"] == baseline - counts["lost"] + counts["gained"]
            if rank == 28:
                assert counts["changed"] == 0
            rows.append(dict(seed=seed, rank=rank, mode=mode, baseline=baseline, **counts))
            results[mode] = scores
        if rank == 4:
            raw = results["raw"].argmax(1) == labels
            adjusted = results["centered"].argmax(1) == labels
            for mask in (raw & ~adjusted, adjusted & ~raw):
                for i in np.flatnonzero(mask)[:1]:
                    examples.append(dict(seed=seed, index=int(i), label=int(labels[i]),
                                         reference=reference[i].tolist(),
                                         raw=results["raw"][i].tolist(),
                                         centered=results["centered"][i].tolist()))
    return rows, examples


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("archive", type=Path)
    parser.add_argument("--data", type=Path, default=Path("data"))
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    _, (images, targets) = load_mnist(args.archive)
    pixels = images.numpy().reshape(len(images), -1).astype(np.float64) / 255
    models = json.loads((args.data / "mnist_dense_seeds.json").read_text())
    rows = []
    examples = []
    for seed, model in zip(SEEDS, models, strict=True):
        runs, samples = measure(seed, model, pixels, targets.numpy())
        rows.extend(runs)
        examples.extend(samples)
    args.output.mkdir(parents=True, exist_ok=True)
    with (args.output / "template_study.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    (args.output / "template_examples.json").write_text(json.dumps(examples, indent=2) + "\n")


if __name__ == "__main__":
    main()
