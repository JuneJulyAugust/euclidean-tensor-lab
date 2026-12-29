"""Fit retrieval models after a consistent renaming of every address symbol."""

import argparse
import csv
import json
import math
import platform
from pathlib import Path
from statistics import mean, stdev

import torch
from torch import nn

from retrieval import FIELD_SIZE, SLOTS, Batch, Transformer
from run import BATCH_SIZE, LEARNING_RATE, SEEDS, STEPS, TEST_SIZE, VALIDATION_SIZE, evaluate, train
from transfer import FEATURES, SPLITS, CyclicScores, query_pairs, samples

MODELS = ("cyclic", "phases", "cp4", "transformer")
ENCODINGS = ("original", "permuted")
PERMUTATION_SEED = 2026


def codebook(encoding: str) -> torch.Tensor:
    if encoding == "original":
        return torch.arange(FIELD_SIZE)
    if encoding == "permuted":
        rng = torch.Generator().manual_seed(PERMUTATION_SEED)
        return torch.randperm(FIELD_SIZE, generator=rng)
    raise ValueError(f"Unknown encoding: {encoding}")


def rename(batch: Batch, labels: torch.Tensor) -> Batch:
    """Rename addresses, leaving the slots, stored values and answers unchanged."""
    return Batch(labels[batch.query], labels[batch.keys], batch.values, batch.answers)


class PhaseScores(nn.Module):
    """Each symbol gets a trainable point on one shared circle."""

    def __init__(self):
        super().__init__()
        self.angles = nn.Parameter(torch.empty(FIELD_SIZE).uniform_(-math.pi, math.pi))
        self.weights = nn.Parameter(torch.ones(2))

    def forward(self, query, keys):
        i, j = self.angles[query].unbind(1)
        k, l = self.angles[keys].unbind(2)
        a, b = self.weights
        return a * torch.cos((i + j)[:, None] - k) + b * torch.cos(j[:, None] - l)


class ProductScores(nn.Module):
    """Four separable products can express the first cosine by angle expansion."""

    def __init__(self):
        super().__init__()
        self.factors = nn.Parameter(torch.empty(3, FIELD_SIZE, 4))
        for matrix in self.factors.unbind():
            nn.init.xavier_uniform_(matrix)
        self.second = nn.Parameter(torch.zeros(FIELD_SIZE, FIELD_SIZE))

    def forward(self, query, keys):
        i, j = query.unbind(1)
        k, l = keys.unbind(2)
        left, right, target = self.factors
        products = (left[i] * right[j])[:, None, :] * target[k]
        return products.sum(-1) + self.second[j[:, None], l]


@torch.inference_mode()
def strict_ranking(model, labels, split):
    """Hold the second field constant so every slot passes the easy test."""
    model.eval()
    q = query_pairs(unseen=split == "unseen")
    candidates = torch.arange(FIELD_SIZE).expand(len(q), -1)
    keys = torch.stack((candidates, q[:, 1, None].expand_as(candidates)), dim=2)
    scores = model(labels[q], labels[keys])
    correct = q.sum(1) % FIELD_SIZE
    target = scores[torch.arange(len(q)), correct]
    best_other = scores.masked_fill(candidates == correct[:, None], -torch.inf).amax(1)
    return [
        dict(i=int(i), j=int(j), k=int(k), score=float(score), best_other=float(other),
             strict=int(score > other))
        for (i, j), k, score, other in zip(q, correct, target, best_other)
    ]


def trials():
    runs, checks, phases = [], [], []
    for seed in SEEDS:
        batches, validation, seen, unseen = samples(seed)
        for encoding in ENCODINGS:
            labels = codebook(encoding)
            training = [rename(batch, labels) for batch in batches]
            valid, familiar, withheld = (rename(b, labels) for b in (validation, seen, unseen))
            for name in MODELS:
                # Reuse the same initial parameters in visible label order.
                torch.manual_seed(seed)
                if name == "cyclic":
                    model = CyclicScores(FEATURES["cyclic"])
                elif name == "phases":
                    model = PhaseScores()
                elif name == "cp4":
                    model = ProductScores()
                else:
                    model = Transformer()
                metrics, _ = train(model, training, valid, familiar)
                if name == "phases":
                    phases.append(dict(
                        encoding=encoding, seed=seed, angles=model.angles.tolist(),
                        weights=model.weights.tolist(),
                    ))
                for split, scores in (("seen", metrics), ("unseen", evaluate(model, withheld))):
                    trial = dict(encoding=encoding, model=name, seed=seed, split=split)
                    records = strict_ranking(model, labels, split)
                    checks.extend({**trial, **record} for record in records)
                    correct = sum(r["strict"] for r in records)
                    runs.append(dict(
                        **trial, parameters=metrics["parameters"], correct=scores["correct"],
                        accuracy=scores["accuracy"], loss=scores["loss"],
                        strict_correct=correct, strict_accuracy=correct / len(records),
                    ))
    return runs, checks, phases


def summarize(runs):
    for encoding in ENCODINGS:
        for model in MODELS:
            for split in SPLITS:
                group = [r for r in runs if (r["encoding"], r["model"], r["split"])
                         == (encoding, model, split)]
                result = dict(encoding=encoding, model=model, split=split,
                              parameters=group[0]["parameters"])
                for key in ("accuracy", "loss", "strict_accuracy"):
                    values = [r[key] for r in group]
                    result[key] = mean(values)
                    result[key + "_sd"] = stdev(values)
                for key in ("correct", "strict_correct"):
                    result[key] = sum(r[key] for r in group)
                yield result


def record(out: Path):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    runs, checks, phases = trials()
    config = dict(
        seeds=SEEDS, field_size=FIELD_SIZE, slots=SLOTS, steps=STEPS, batch_size=BATCH_SIZE,
        test_size=TEST_SIZE, validation_size=VALIDATION_SIZE, learning_rate=LEARNING_RATE,
        permutation_seed=PERMUTATION_SEED, permutation=codebook("permuted").tolist(),
        python=platform.python_version(), torch=torch.__version__, device="cpu", threads=1,
    )
    summary = dict(config=config, results=list(summarize(runs)), phases=phases)
    out.mkdir(parents=True, exist_ok=True)
    (out / "discovery.json").write_text(
        json.dumps(summary, indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )
    for name, rows in (("runs", runs), ("keys", checks)):
        with (out / f"discovery_{name}.csv").open("w", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=rows[0].keys(), lineterminator="\n")
            writer.writeheader()
            writer.writerows(rows)
    for r in summary["results"]:
        print(r["encoding"], r["model"], r["split"], f'{r["accuracy"]:.2%}',
              f'strict {r["strict_accuracy"]:.2%}')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="Results directory")
    record(parser.parse_args().output)
