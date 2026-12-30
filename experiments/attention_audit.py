"""Rank MNIST examples by four diagnostics of a frozen attention replacement."""

import argparse
import csv
from pathlib import Path

import torch

from attention import fit
from attention_distance import truncate_scores
from mnist import BATCH_SIZE, SEEDS, load_mnist, write_json

RANK = 4
BUDGET = 1000
# Selected after ranking. The path describes a miss and never enters a ranking.
PATH_SEED, PATH_INDEX = 2, 959


def linearized_logits(model, x, mixed, change):
    """Return the original logits and their directional derivative at the original head."""
    return torch.func.jvp(lambda h: model.classify(x, h), (mixed,), (change,))


def rival_lead(logits, winner):
    """Positive if any other class exceeds the original winner."""
    column = winner[:, None]
    best_other = logits.scatter(1, column, -torch.inf).amax(dim=1)
    return best_other - logits.gather(1, column).squeeze(1)


def head_outputs(model, images):
    x, q, k, v = model.encode(images)
    scores = (q @ k.transpose(1, 2)) / q.shape[-1] ** 0.5
    approximations = truncate_scores(scores.double(), reference=False)
    approx, error = next((a, e) for rank, a, e, _ in approximations if rank == RANK)
    mixed = scores.softmax(-1) @ v
    replacement = approx.to(scores.dtype).softmax(-1) @ v
    return x, mixed, replacement, error


@torch.no_grad()
def measure_batch(model, images):
    # Forward differentiation needs dual tensors, which inference_mode would disable.
    x, mixed, replacement, error = head_outputs(model, images)
    change = replacement - mixed
    logits, derivative = linearized_logits(model, x, mixed, change)
    winner = logits.argmax(dim=1)
    gap = -rival_lead(logits, winner)
    risk = rival_lead(logits + derivative, winner)
    # Only the evaluation target uses a forward pass on the replacement.
    prediction = model.classify(x, replacement).argmax(dim=1)
    return dict(full=winner, approx=prediction, attention=error,
                output=torch.linalg.matrix_norm(change.double()), gap=gap, linear_risk=risk)


def count_hits(columns, budget):
    """Rows are in test index order. A stable sort preserves it on ties."""
    changed = columns["full"] != columns["approx"]
    counts = {}
    for metric in ("attention", "output", "gap", "linear_risk"):
        order = columns[metric].argsort(descending=metric != "gap", stable=True)
        counts[metric] = changed[order[:budget]].sum().item()
    return counts


@torch.no_grad()
def trace_path(model, seed, index, pixels, labels):
    # Preserve the original batch shape to reproduce the two endpoint scores.
    start = index - index % BATCH_SIZE
    offset = index - start
    images = pixels[start:start + BATCH_SIZE].float() / 255
    x, mixed, replacement, _ = head_outputs(model, images)
    change = replacement - mixed
    logits, derivative = linearized_logits(model, x, mixed, change)
    steps = []
    for i in range(101):
        t = i / 100
        head = replacement if i == 100 else mixed + t * change
        steps.append(dict(t=t, logits=model.classify(x, head)[offset].tolist()))
    return dict(seed=seed, index=index, label=labels[index].item(),
                pixels=pixels[index].flatten().tolist(), logits=logits[offset].tolist(),
                derivative=derivative[offset].tolist(), steps=steps)


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (train, targets), (pixels, labels) = load_mnist(archive)
    train, test = train.float() / 255, pixels.float() / 255
    output.mkdir(parents=True, exist_ok=True)
    with (output / "attention_audit.csv").open("w", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        for seed in SEEDS:
            model = fit("k32", seed, train, targets)
            batches = [measure_batch(model, batch) for batch in test.split(BATCH_SIZE)]
            columns = {key: torch.cat([batch[key] for batch in batches]) for key in batches[0]}
            if seed == SEEDS[0]:
                writer.writerow(["seed", "index", "label", *columns])
            values = [labels, *columns.values()]
            for i, row in enumerate(zip(*(v.tolist() for v in values), strict=True)):
                writer.writerow([seed, i, *row])
            total = (columns["full"] != columns["approx"]).sum().item()
            print("seed", seed, "changes", total, "caught in", BUDGET, count_hits(columns, BUDGET), flush=True)
            if seed == PATH_SEED:
                path = trace_path(model, seed, PATH_INDEX, pixels, labels)
                write_json(output / "attention_path.json", path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    run(args.archive, args.output)
