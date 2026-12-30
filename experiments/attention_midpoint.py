"""Compare two estimates of which MNIST predictions will change after attention replacement."""

import argparse
import csv
from pathlib import Path

import torch

from attention import fit
from attention_audit import PATH_INDEX, PATH_SEED, head_outputs, linearized_logits, rival_lead
from mnist import BATCH_SIZE, SEEDS, load_mnist, write_json

BUDGET = 200


def ranks(scores):
    """One-based priority, with smaller test indices first on ties."""
    order = scores.argsort(descending=True, stable=True)
    return order.argsort() + 1


@torch.no_grad()
def measure_batch(model, images):
    x, start, end, _ = head_outputs(model, images)
    change = end - start
    original, slope = linearized_logits(model, x, start, change)
    winner = original.argmax(1)
    middle, mid_slope = linearized_logits(model, x, start + 0.5 * change, change)
    start_risk = rival_lead(original + slope, winner)
    mid_risk = rival_lead(middle + 0.5 * mid_slope, winner)

    # All rankings use the same original winner. Only evaluation needs final logits.
    final = model.classify(x, end)
    mid_rival = middle.scatter(1, winner[:, None], -torch.inf).argmax(1)
    end_rival = final.scatter(1, winner[:, None], -torch.inf).argmax(1)
    return dict(full=winner, approx=final.argmax(1), start_risk=start_risk, mid_risk=mid_risk,
                mid_rival=mid_rival, end_rival=end_rival, middle=middle, mid_slope=mid_slope)


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (images, labels), (pixels, _) = load_mnist(archive)
    train, test = images.float() / 255, pixels.float() / 255
    output.mkdir(parents=True, exist_ok=True)
    with (output / "attention_midpoint.csv").open("w", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        for seed in SEEDS:
            model = fit("k32", seed, train, labels)
            batches = [measure_batch(model, batch) for batch in test.split(BATCH_SIZE)]
            data = {key: torch.cat([batch[key] for batch in batches]) for key in batches[0]}
            start_rank = ranks(data["start_risk"])
            mid_rank = ranks(data["mid_risk"])
            columns = dict(full=data["full"], approx=data["approx"], start_rank=start_rank,
                           mid_rank=mid_rank, mid_risk=data["mid_risk"], mid_rival=data["mid_rival"],
                           end_rival=data["end_rival"])
            if seed == SEEDS[0]:
                writer.writerow(["seed", "index", *columns])
            for index, row in enumerate(zip(*(v.tolist() for v in columns.values()), strict=True)):
                writer.writerow([seed, index, *row])
            changed = columns["full"] != columns["approx"]
            counts = [int(changed[rank <= BUDGET].sum()) for rank in (start_rank, mid_rank)]
            print("seed", seed, "changes", int(changed.sum()), "in", BUDGET, "start/mid", *counts, flush=True)
            if seed == PATH_SEED:
                case = dict(seed=seed, index=PATH_INDEX, logits=data["middle"][PATH_INDEX].tolist(),
                            derivative=data["mid_slope"][PATH_INDEX].tolist())
                write_json(output / "attention_midpoint_case.json", case)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    run(args.archive, args.output)
