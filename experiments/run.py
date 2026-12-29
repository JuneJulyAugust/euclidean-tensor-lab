"""Train three pointers on paired samples. Writes portable aggregates and raw trials."""

import argparse
import csv
import json
import platform
from pathlib import Path
from statistics import mean, stdev
from time import perf_counter_ns

import torch
from torch.nn import functional as F

from retrieval import FIELD_SIZE, SLOTS, Batch, FieldScores, Transformer, draw, predict

SEEDS = list(range(5))
BATCH_SIZE = 64
STEPS = 200
CHECKPOINTS = (0, 1, 2, 5, 10, 20, *range(40, STEPS + 1, 20))
LEARNING_RATE = 0.01
VALIDATION_SIZE = 1024
TEST_SIZE = 2048
WARMUP = 10
REPEATS = 100
MODELS = ("factorized", "all_pairs", "transformer")
TASKS = ("aligned", "crossed", "mixed")


def dataset(seed: int, task: str) -> tuple[list[Batch], Batch, Batch]:
    # Separate streams keep test records fixed if the training budget changes.
    def samples(count: int, split: int) -> Batch:
        generator = torch.Generator().manual_seed(3 * seed + split)
        return draw(count, generator, task=task)

    train = samples(STEPS * BATCH_SIZE, 0)
    batches = [Batch(*columns) for columns in zip(*(x.split(BATCH_SIZE) for x in train))]
    return batches, samples(VALIDATION_SIZE, 1), samples(TEST_SIZE, 2)


@torch.inference_mode()
def evaluate(model, batch: Batch) -> dict:
    model.eval()
    logits = predict(model, batch)
    correct = int((logits.argmax(dim=1) == batch.answers).sum())
    loss = float(F.cross_entropy(logits, batch.answers))
    return dict(correct=correct, accuracy=correct / len(batch.query), loss=loss)


@torch.inference_mode()
def time_inference(model, test: Batch) -> float:
    model.eval()
    batch = Batch(*(t[:BATCH_SIZE] for t in test))
    for _ in range(WARMUP):
        predict(model, batch)
    start = perf_counter_ns()
    for _ in range(REPEATS):
        predict(model, batch)
    return (perf_counter_ns() - start) / (1_000_000 * REPEATS)


def train(model, batches, validation, test):
    optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)
    curve = [dict(step=0, **evaluate(model, validation))]
    elapsed_ns = 0
    for step, batch in enumerate(batches, 1):
        model.train()
        start = perf_counter_ns()
        optimizer.zero_grad(set_to_none=True)
        loss = F.cross_entropy(predict(model, batch), batch.answers)
        loss.backward()
        optimizer.step()
        elapsed_ns += perf_counter_ns() - start
        if step in CHECKPOINTS:
            curve.append(dict(step=step, **evaluate(model, validation)))

    result = dict(
        parameters=sum(p.numel() for p in model.parameters()),
        parameter_bytes=sum(p.nbytes for p in model.parameters()),
        train_seconds=elapsed_ns / 1e9,
        batch_ms=time_inference(model, test),
        **evaluate(model, test),
    )
    return result, curve


def example(batch: Batch, index: int) -> dict:
    answer = int(batch.answers[index])
    values = batch.values[index].tolist()
    return dict(
        index=index,
        query=batch.query[index].tolist(),
        records=[dict(key=k, value=v) for k, v in zip(batch.keys[index].tolist(), values)],
        slot=values.index(answer),
        answer=answer,
    )


def summarize(task, model, runs, curves) -> dict:
    trials = [r for r in runs if (r["task"], r["model"]) == (task, model)]
    points = [p for p in curves if (p["task"], p["model"]) == (task, model)]
    result = dict(
        task=task, model=model, parameters=trials[0]["parameters"],
        parameter_bytes=trials[0]["parameter_bytes"],
    )
    for key in ("accuracy", "loss", "train_seconds", "batch_ms"):
        observations = [r[key] for r in trials]
        result[key] = mean(observations)
        result[f"{key}_sd"] = stdev(observations)
    result["curve"] = [
        dict(
            step=step,
            accuracy=mean(p["accuracy"] for p in points if p["step"] == step),
            loss=mean(p["loss"] for p in points if p["step"] == step),
        )
        for step in CHECKPOINTS
    ]
    return result


def write_results(out: Path, cpu: str):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    runs, curves, examples = [], [], {}
    for task in TASKS:
        for seed in SEEDS:
            batches, validation, test = dataset(seed, task)
            if seed == SEEDS[0]:
                # Choose a visible swap, skipping any addresses on the diagonal.
                index = next(i for i, (a, b) in enumerate(test.query.tolist()) if a != b)
                examples[task] = example(test, index)

            # Rotate order to distribute cold-start effects among the models.
            offset = seed % len(MODELS)
            for name in MODELS[offset:] + MODELS[:offset]:
                torch.manual_seed(seed)
                model = Transformer() if name == "transformer" else FieldScores(
                    all_pairs=name == "all_pairs"
                )
                metrics, curve = train(model, batches, validation, test)
                trial = dict(task=task, seed=seed, model=name)
                runs.append({**trial, **metrics})
                curves.extend({**trial, **p} for p in curve)

    config = dict(
        seeds=SEEDS, field_size=FIELD_SIZE, slots=SLOTS, steps=STEPS,
        batch_size=BATCH_SIZE, learning_rate=LEARNING_RATE,
        validation_size=VALIDATION_SIZE, test_size=TEST_SIZE,
        warmup_batches=WARMUP, timed_batches=REPEATS,
        torch=torch.__version__, python=platform.python_version(),
        system=platform.system(), architecture=platform.machine(),
        device="cpu", cpu=cpu, threads=torch.get_num_threads(),
    )
    results = [summarize(t, m, runs, curves) for t in TASKS for m in MODELS]
    out.mkdir(parents=True, exist_ok=True)
    for name, rows in (("runs", runs), ("curves", curves)):
        with (out / f"{name}.csv").open("w", newline="", encoding="utf-8") as file:
            writer = csv.DictWriter(file, fieldnames=rows[0], lineterminator="\n")
            writer.writeheader()
            writer.writerows(rows)
    summary = dict(config=config, results=results)
    for name, obj in (("examples", examples), ("summary", summary)):
        (out / f"{name}.json").write_text(
            json.dumps(obj, indent=2, allow_nan=False) + "\n", encoding="utf-8"
        )
    for result in results:
        print(result["task"], result["model"], f'{result["accuracy"]:.2%}')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="Results directory")
    parser.add_argument("--cpu", default=platform.machine(), help="Processor name for timings")
    args = parser.parse_args()
    write_results(args.output, args.cpu)
