"""Compare two log-ratio approximations inside a frozen MNIST Transformer."""

import argparse
import csv
from pathlib import Path

import torch

from attention import fit
from mnist import BATCH_SIZE, SEEDS, load_mnist, write_json

RANKS = (1, 4, 8, 15)


def centered(scores):
    return scores - scores.mean(dim=-1, keepdim=True)


def truncate_scores(scores, reference):
    """Subtract one column or the row mean. Subtraction preserves softmax."""
    shifted = scores - scores[..., -1:] if reference else centered(scores)
    left, values, right = torch.linalg.svd(shifted, full_matrices=False)
    for rank in RANKS:
        approx = (left[..., :rank] * values[..., None, :rank]) @ right[..., :rank, :]
        error = torch.linalg.matrix_norm(centered(scores - approx))
        yield rank, approx, error, values


@torch.inference_mode()
def measure(model, images):
    predictions, distances, spectra = {}, {}, {}
    for batch in images.split(BATCH_SIZE):
        x, q, k, v = model.encode(batch)
        scores = (q @ k.transpose(1, 2)) / q.shape[-1] ** 0.5
        original = model.readout(x, scores.softmax(-1), v)
        predictions.setdefault("full", []).append(original.argmax(1))
        for method in ("last", "mean"):
            for rank, approx, error, values in truncate_scores(scores.double(), method == "last"):
                name = f"{method}_{rank}"
                if method not in spectra:
                    spectra[method] = values[0].tolist()
                probabilities = approx.to(scores.dtype).softmax(-1)
                logits = model.readout(x, probabilities, v)
                distances.setdefault(name, []).append(error)
                predictions.setdefault(name, []).append(logits.argmax(1))
    return ({key: torch.cat(parts) for key, parts in predictions.items()},
            {key: torch.cat(parts) for key, parts in distances.items()}, spectra)


def collect(seed, labels, predictions, distances):
    rows = []
    full = predictions["full"]
    for rank in RANKS:
        excess = distances[f"mean_{rank}"] - distances[f"last_{rank}"]
        if excess.max() > 1e-8:
            raise ArithmeticError("Centered approximation exceeded the comparison distance.")
        for method in ("last", "mean"):
            key = f"{method}_{rank}"
            predicted, error = predictions[key], distances[key]
            rows.append(dict(seed=seed, rank=rank, method=method,
                             average_distance=error.mean().item(), max_distance=error.max().item(),
                             changes=(predicted != full).sum().item(),
                             gains=((predicted == labels) & (full != labels)).sum().item(),
                             losses=((predicted != labels) & (full == labels)).sum().item(),
                             correct=(predicted == labels).sum().item()))
    return rows


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (train, targets), (test, labels) = load_mnist(archive)
    output.mkdir(parents=True, exist_ok=True)
    summary, examples = [], []
    with (output / "attention_distances.csv").open("w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        for seed in SEEDS:
            model = fit("k32", seed, train.float() / 255, targets)
            predictions, distances, spectra = measure(model, test.float() / 255)
            examples.append(dict(seed=seed, index=0, **spectra))
            summary.extend(collect(seed, labels, predictions, distances))
            if seed == SEEDS[0]:
                writer.writerow(["seed", "index", "label", *predictions,
                                 *[key + "_distance" for key in distances]])
            columns = [labels, *predictions.values(), *distances.values()]
            for i, row in enumerate(zip(*(c.tolist() for c in columns), strict=True)):
                writer.writerow([seed, i, *row])
            print(seed, "original", (predictions["full"] == labels).sum().item(), flush=True)
    write_json(output / "attention_spectrum.json", examples)
    with (output / "attention_summary.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=summary[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(summary)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    run(args.archive, args.output)
