"""Can a sum of products recover missing entries of a three-way table?"""

import argparse
import csv
import json
import platform
from pathlib import Path
from statistics import mean, stdev

import torch

SIZE = 8
TRUE_RANK = 3
SEEDS = tuple(range(5))
PERCENTAGES = (25, 50, 75)
RANKS = {"cp1": 1, "cp3": 3, "cp8": 8}
MODELS = (*RANKS, "pairs")
STEPS = 500
LEARNING_RATE = 0.03


def products(factors):
    """Entry (i,j,k) sums a[i,r] * b[j,r] * c[k,r] over the terms r."""
    a, b, c = factors
    return (a[:, None, :] * b[None, :, :]) @ c.T


def pair_sums(tables):
    ij, ik, jk = tables
    return ij[:, :, None] + ik[:, None, :] + jk[None, :, :]


def dataset(seed):
    """Within every fixed-k slice, reserve the last quarter for every test."""
    generator = torch.Generator().manual_seed(seed)
    factors = torch.randint(-2, 3, (3, SIZE, TRUE_RANK), generator=generator)
    truth = products(factors).double() / 4
    # A permutation assigns each (i,j) a unique reveal position in this slice.
    positions = torch.stack([
        torch.randperm(SIZE**2, generator=generator).reshape(SIZE, SIZE)
        for _ in range(SIZE)
    ], dim=2)
    reveal = (positions // (SIZE**2 // 4) + 1) * 25
    return truth, reveal


def fit(model, seed, mask, observed):
    """Fit only the revealed values, resetting the initialization at each budget."""
    if model == "pairs":
        predict = pair_sums
        initial = torch.zeros(3, SIZE, SIZE, dtype=torch.float64)
    else:
        predict = products
        generator = torch.Generator().manual_seed(len(SEEDS) + seed)
        initial = torch.randn(3, SIZE, RANKS[model], dtype=torch.float64, generator=generator) / 2
    weights = torch.nn.Parameter(initial)
    optimizer = torch.optim.Adam([weights], lr=LEARNING_RATE)
    for _ in range(STEPS):
        optimizer.zero_grad(set_to_none=True)
        loss = (predict(weights)[mask] - observed).square().mean()
        loss.backward()
        optimizer.step()
    return predict(weights.detach()), weights.numel()


def summarize(rows):
    results = []
    for percent in PERCENTAGES:
        for model in MODELS:
            group = [r for r in rows if r["percent"] == percent and r["model"] == model]
            result = dict(model=model, percent=percent, parameters=group[0]["parameters"])
            for key in ("train_rmse", "test_rmse"):
                errors = [row[key] for row in group]
                result[key] = mean(errors)
                result[key + "_sd"] = stdev(errors)
            results.append(result)
    return results


def trials():
    rows = []
    preview = dict(seed=SEEDS[0], k=0, predictions=[])
    k = preview["k"]
    for seed in SEEDS:
        truth, reveal = dataset(seed)
        if seed == preview["seed"]:
            preview.update(truth=truth[:, :, k].tolist(), reveal=reveal[:, :, k].tolist())
        test = reveal == 100
        for percent in PERCENTAGES:
            mask = reveal <= percent
            for model in MODELS:
                prediction, count = fit(model, seed, mask, truth[mask])
                squared_error = (prediction - truth).square()
                rows.append(dict(
                    seed=seed, model=model, percent=percent, parameters=count,
                    train_rmse=squared_error[mask].mean().sqrt().item(),
                    test_rmse=squared_error[test].mean().sqrt().item(),
                ))
                if seed == preview["seed"]:
                    preview["predictions"].append(dict(
                        model=model, percent=percent, values=prediction[:, :, k].tolist(),
                    ))
    return rows, preview


def record(out: Path):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    rows, preview = trials()
    config = dict(
        size=SIZE, true_rank=TRUE_RANK, seeds=SEEDS, percentages=PERCENTAGES,
        steps=STEPS, learning_rate=LEARNING_RATE, device="cpu", threads=torch.get_num_threads(),
        torch=torch.__version__, python=platform.python_version(),
    )
    summary = dict(config=config, results=summarize(rows), slice=preview)
    out.mkdir(parents=True, exist_ok=True)
    (out / "completion.json").write_text(
        json.dumps(summary, indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )
    with (out / "completion_runs.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    for result in summary["results"]:
        print(result["model"], result["percent"], result["train_rmse"], result["test_rmse"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="Results directory")
    record(parser.parse_args().output)
