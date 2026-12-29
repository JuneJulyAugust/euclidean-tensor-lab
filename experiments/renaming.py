"""Separate initialization, ties and distractor choice in the hidden-circle task."""

import argparse
import csv
import json
import platform
from math import comb
from pathlib import Path
from statistics import mean, stdev

import torch

from discovery import PERMUTATION_SEED, PhaseScores, rename
from retrieval import FIELD_SIZE, SLOTS, predict
from run import BATCH_SIZE, LEARNING_RATE, SEEDS, STEPS, TEST_SIZE, train
from transfer import FEATURES, CyclicScores, query_pairs, samples

MODELS = ("cyclic", "phases", "matched")
PERMUTATIONS = range(PERMUTATION_SEED, PERMUTATION_SEED + 8)


def codebooks():
    labels = {"original": torch.arange(FIELD_SIZE)}
    for seed in PERMUTATIONS:
        rng = torch.Generator().manual_seed(seed)
        labels[str(seed)] = torch.randperm(FIELD_SIZE, generator=rng)
    return labels


def ordinary_win_rates(lower, ties, rivals=FIELD_SIZE**2 - 1, draws=SLOTS - 1):
    """Uniformly draw distinct rivals. Random value labels break top-score ties."""
    total = comb(rivals, draws)
    strict = comb(lower, draws) / total
    tied_wins = sum(
        comb(ties, t) * comb(lower, draws - t) / (t + 1)
        for t in range(1, min(ties, draws) + 1)
    )
    return strict + tied_wins / total, strict


@torch.inference_mode()
def probe(model, labels):
    """Only valid when each query-key score is independent of the other slots."""
    queries = query_pairs(unseen=True)
    field = torch.arange(FIELD_SIZE)
    keys = torch.cartesian_prod(field, field)
    scores = model(labels[queries], labels[keys].expand(len(queries), -1, -1))
    if not torch.isfinite(scores).all():
        raise ValueError("A non-finite score makes the ranking undefined")
    records = []
    for (i, j), row in zip(queries.tolist(), scores):
        k = (i + j) % FIELD_SIZE
        target = k * FIELD_SIZE + j
        score = row[target]
        lower = int((row < score).sum())
        ties = int((row == score).sum()) - 1
        expected, strict = ordinary_win_rates(lower, ties)
        same_second = keys[:, 1] == j
        hard = int((row[same_second] < score).sum() == FIELD_SIZE - 1)
        other = row.clone()
        other[target] = -torch.inf
        rival = int(other.argmax())
        records.append(dict(
            query=[i, j], target=[k, j], score=float(score), rival=keys[rival].tolist(),
            best_other=float(row[rival]), lower=lower, ties=ties,
            expected=expected, strict=strict, hard=hard,
        ))
    return scores, records


def initialize(name, seed, labels):
    torch.manual_seed(seed)
    if name == "cyclic":
        return CyclicScores(FEATURES["cyclic"])
    model = PhaseScores()
    if name == "matched":
        # Keep each original symbol's random angle when its visible name changes.
        with torch.no_grad():
            model.angles[labels] = model.angles.clone()
    return model


def trials():
    books = codebooks()
    runs = []
    for seed in SEEDS:
        batches, validation, seen, unseen = samples(seed)
        for book, labels in books.items():
            training = [rename(batch, labels) for batch in batches]
            valid, familiar, withheld = (rename(batch, labels) for batch in (validation, seen, unseen))
            for name in MODELS:
                model = initialize(name, seed, labels)
                train(model, training, valid, familiar)
                scores, records = probe(model, labels)
                with torch.inference_mode():
                    logits = predict(model, withheld)
                    correct = int((logits.argmax(1) == withheld.answers).sum())
                    if name == "phases" and book == "original":
                        reference = (model.angles[labels], model.weights, scores, logits)
                    if name == "matched":
                        actual = (model.angles[labels], model.weights, scores, logits)
                        for a, b in zip(actual, reference, strict=True):
                            torch.testing.assert_close(a, b, atol=0, rtol=0)
                trial = dict(codebook=book, model=name, seed=seed)
                hard_correct = sum(r["hard"] for r in records)
                runs.append(dict(
                    **trial, correct=correct, accuracy=correct / TEST_SIZE,
                    expected=mean(r["expected"] for r in records),
                    strict=mean(r["strict"] for r in records),
                    hard_correct=hard_correct, hard=hard_correct / len(records),
                ))
                if book == str(PERMUTATION_SEED) and name == "phases" and seed == 1:
                    example = dict(**trial, **next(r for r in records if r["query"] == [1, 2]))
    return books, runs, example


def summarize(runs):
    groups = {}
    for row in runs:
        groups.setdefault((row["codebook"], row["model"]), []).append(row)
    for (book, name), group in groups.items():
        result = dict(codebook=book, model=name)
        for key in ("correct", "hard_correct"):
            result[key] = sum(r[key] for r in group)
        for key in ("accuracy", "expected", "strict", "hard"):
            values = [r[key] for r in group]
            result[key] = mean(values)
            result[key + "_sd"] = stdev(values)
        yield result


def record(out: Path):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    books, runs, example = trials()
    config = dict(
        seeds=SEEDS, models=MODELS, field_size=FIELD_SIZE, slots=SLOTS,
        codebooks=[dict(id=book, permutation=labels.tolist()) for book, labels in books.items()],
        test_size=TEST_SIZE, queries=len(query_pairs(unseen=True)), steps=STEPS,
        learning_rate=LEARNING_RATE, batch_size=BATCH_SIZE, score_dtype="float32",
        python=platform.python_version(), torch=torch.__version__, device="cpu", threads=1,
    )
    summary = dict(config=config, results=list(summarize(runs)), example=example, runs=runs)
    out.mkdir(parents=True, exist_ok=True)
    (out / "renaming.json").write_text(
        json.dumps(summary, indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )
    with (out / "renaming_runs.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=runs[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(runs)
    for r in summary["results"]:
        print(r["codebook"], r["model"], *(f"{r[key]:.2%}" for key in ("expected", "strict", "hard")))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="Results directory")
    record(parser.parse_args().output)
