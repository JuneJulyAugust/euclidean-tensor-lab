"""Learn on 48 queries and evaluate fresh records for seen and held-out queries."""

import argparse
import csv
import json
import math
import platform
from pathlib import Path
from statistics import mean, stdev

import torch
from torch import nn

from retrieval import FIELD_SIZE, SLOTS, Batch, FieldScores, Transformer
from run import (
    BATCH_SIZE, LEARNING_RATE, SEEDS, STEPS, TEST_SIZE, VALIDATION_SIZE,
    evaluate, example, train,
)


FEATURES = {
    "cyclic": ("plus", "second"),
    "wrong_sign": ("minus", "second"),
    "candidates": ("plus", "minus", "first", "second"),
}
MODELS = ("all_pairs", "transformer", *FEATURES)
SPLITS = ("seen", "unseen")


def query_pairs(unseen: bool) -> torch.Tensor:
    """Reserve two cyclic diagonals. Every field and every sum stays balanced."""
    field = torch.arange(FIELD_SIZE)
    pairs = torch.cartesian_prod(field, field)
    difference = (pairs[:, 1] - pairs[:, 0]) % FIELD_SIZE
    held_out = (difference == 0) | (difference == 1)
    return pairs[held_out == unseen]


def draw_split(count: int, seed: int, *, unseen: bool) -> Batch:
    """Sample the query first. Choose seven distinct distractors from all other keys."""
    rng = torch.Generator().manual_seed(seed)
    pairs = query_pairs(unseen)
    query = pairs[torch.randint(len(pairs), (count,), generator=rng)]
    i, j = query.unbind(1)
    target = (i + j) % FIELD_SIZE * FIELD_SIZE + j
    weights = torch.ones(count, FIELD_SIZE**2)
    weights.scatter_(1, target[:, None], 0)
    distractors = torch.multinomial(weights, SLOTS - 1, generator=rng)
    # A uniform slot for the target leaves the other keys in uniformly random order.
    slots = torch.randint(SLOTS, (count,), generator=rng)
    indices = torch.cat((target[:, None], distractors), dim=1)
    rows = torch.arange(count)
    indices[:, 0] = indices[rows, slots]
    indices[rows, slots] = target
    keys = torch.stack((indices // FIELD_SIZE, indices % FIELD_SIZE), dim=-1)
    values = torch.multinomial(torch.ones(count, SLOTS), SLOTS, generator=rng)
    return Batch(query, keys, values, values[rows, slots])


def samples(seed: int):
    """Separate generators for training, seen validation, and the two test splits."""
    start = 4 * seed
    data = draw_split(STEPS * BATCH_SIZE, start, unseen=False)
    batches = [Batch(*parts) for parts in zip(*(x.split(BATCH_SIZE) for x in data))]
    validation = draw_split(VALIDATION_SIZE, start + 1, unseen=False)
    seen = draw_split(TEST_SIZE, start + 2, unseen=False)
    unseen = draw_split(TEST_SIZE, start + 3, unseen=True)
    return batches, validation, seen, unseen


class CyclicScores(nn.Module):
    """Learn a coefficient per supplied cyclic feature. No constant offset is needed."""

    def __init__(self, features):
        super().__init__()
        self.features = features
        self.coefficients = nn.Parameter(torch.zeros(len(features)))
        # cos(2πr/8) for r = 0,...,7. Preserve exact quarter-turn zeros and ties.
        half_diagonal = math.sqrt(0.5)
        cosine = [1, half_diagonal, 0, -half_diagonal, -1, -half_diagonal, 0, half_diagonal]
        self.register_buffer("cosine", torch.tensor(cosine))

    def forward(self, query, keys):
        i, j = query[:, 0, None], query[:, 1, None]
        k, l = keys.unbind(-1)
        offsets = {"plus": i + j - k, "minus": i - j - k, "first": i - k, "second": j - l}
        return sum(
            weight * self.cosine[offsets[name] % FIELD_SIZE]
            for name, weight in zip(self.features, self.coefficients)
        )


def summarize(split, model, trials):
    group = [r for r in trials if r["split"] == split and r["model"] == model]
    result = dict(split=split, model=model, parameters=group[0]["parameters"])
    for metric in ("accuracy", "loss"):
        values = [r[metric] for r in group]
        result[metric] = mean(values)
        result[metric + "_sd"] = stdev(values)
    result["weights"] = {name: mean(r[name] for r in group) for name in FEATURES.get(model, ())}
    result["correct"] = sum(r["correct"] for r in group)
    return result


@torch.inference_mode()
def held_out_ranks(model: FieldScores, seed: int) -> list[dict]:
    """Score each unseen target against all keys. Field scores ignore other slots."""
    q = query_pairs(unseen=True)
    i, j = q.unbind(1)
    k = (i + j) % FIELD_SIZE
    target = torch.stack((k, j), dim=1)
    fields = torch.arange(FIELD_SIZE)
    keys = torch.cartesian_prod(fields, fields).expand(len(q), -1, -1)
    logits = model(q, keys)
    correct = model(q, target[:, None])
    ranks = 1 + (logits > correct).sum(1)
    terms = {
        name: table[q[:, a], target[:, b]]
        for name, table, (a, b) in zip(("ik", "jl", "il", "jk"), model.tables, model.pairs)
    }
    return [
        dict(seed=seed, i=int(i[n]), j=int(j[n]), k=int(k[n]), l=int(j[n]),
             rank=int(ranks[n]), score=float(correct[n, 0]),
             **{key: float(values[n]) for key, values in terms.items()})
        for n in range(len(q))
    ]


def run_trials():
    trials, examples, ranks = [], {}, []
    for seed in SEEDS:
        batches, validation, seen, unseen = samples(seed)
        if seed == SEEDS[0]:
            examples = {"seen": example(seen, 0), "unseen": example(unseen, 0)}
        for name in MODELS:
            torch.manual_seed(seed)
            weights = {}
            if name == "all_pairs":
                model = FieldScores(all_pairs=True)
            elif name == "transformer":
                model = Transformer()
            else:
                model = CyclicScores(FEATURES[name])
            metrics, _ = train(model, batches, validation, seen)
            if name == "all_pairs":
                ranks.extend(held_out_ranks(model, seed))
            if name in FEATURES:
                weights = dict(zip(model.features, model.coefficients.tolist()))
            for split, scores in (("seen", metrics), ("unseen", evaluate(model, unseen))):
                trials.append(dict(
                    split=split, model=name, seed=seed, parameters=metrics["parameters"],
                    correct=scores["correct"], accuracy=scores["accuracy"], loss=scores["loss"],
                    **weights,
                ))
    return trials, examples, ranks


def record(out: Path):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    trials, examples, ranks = run_trials()
    results = [summarize(s, m, trials) for s in SPLITS for m in MODELS]
    config = dict(
        field_size=FIELD_SIZE, slots=SLOTS, seeds=SEEDS, steps=STEPS,
        batch_size=BATCH_SIZE, learning_rate=LEARNING_RATE,
        validation_size=VALIDATION_SIZE, test_size=TEST_SIZE,
        torch=torch.__version__, python=platform.python_version(),
        device="cpu", threads=torch.get_num_threads(),
    )
    summary = dict(config=config, results=results, examples=examples)
    out.mkdir(parents=True, exist_ok=True)
    (out / "transfer.json").write_text(
        json.dumps(summary, indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )
    fields = ["split", "model", "seed", "parameters", "correct", "accuracy", "loss"]
    for name, columns, rows in (
        ("runs", [*fields, *FEATURES["candidates"]], trials),
        ("ranks", ranks[0].keys(), ranks),
    ):
        with (out / f"transfer_{name}.csv").open("w", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=columns, lineterminator="\n")
            writer.writeheader()
            writer.writerows(rows)
    for result in results:
        print(result["split"], result["model"], f'{result["accuracy"]:.2%}')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="Results directory")
    record(parser.parse_args().output)
