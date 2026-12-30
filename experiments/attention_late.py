"""Check how many attention changes two readings at 0 and 3/4 can recover."""

import argparse
import csv
from pathlib import Path

import torch

from attention import fit
from attention_audit import head_outputs, rival_lead
from attention_midpoint import BUDGET, ranks
from mnist import BATCH_SIZE, SEEDS, load_mnist


@torch.inference_mode()
def measure_batch(model, images):
    x, start, end, _ = head_outputs(model, images)
    original = model.classify(x, start)
    winner = original.argmax(1)
    late = model.classify(x, start + 0.75 * (end - start))
    # The remaining quarter is one third of the distance between readings.
    estimate = late + (late - original) / 3
    risk = rival_lead(estimate, winner)
    prediction = model.classify(x, end).argmax(1)
    return winner, prediction, risk


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (images, labels), (pixels, _) = load_mnist(archive)
    train, test = images.float() / 255, pixels.float() / 255
    output.mkdir(parents=True, exist_ok=True)
    with (output / "attention_late.csv").open("w", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(["seed", "index", "full", "approx", "late_rank", "late_risk"])
        for seed in SEEDS:
            model = fit("k32", seed, train, labels)
            batches = [measure_batch(model, batch) for batch in test.split(BATCH_SIZE)]
            full, approx, risk = (torch.cat(column) for column in zip(*batches, strict=True))
            priority = ranks(risk)
            columns = (full.tolist(), approx.tolist(), priority.tolist(), risk.tolist())
            for index, row in enumerate(zip(*columns, strict=True)):
                writer.writerow([seed, index, *row])
            changed = full != approx
            hits = int(changed[priority <= BUDGET].sum())
            print("seed", seed, "changes", int(changed.sum()), "checked", BUDGET, "found", hits,
                  "maximum", min(int(changed.sum()), BUDGET), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    run(args.archive, args.output)
