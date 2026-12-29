"""Fit 8x8 digit classifiers and measure sensitivity to a one-column shift."""

import argparse
import csv
import json
import platform
from pathlib import Path
from statistics import mean, stdev

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

DATA = Path(__file__).resolve().parents[1] / "data" / "optdigits"
SEEDS = range(5)
EPOCHS = 20
BATCH_SIZE = 128
RATE = 0.005
MODELS = ("rank1", "rank2", "dense", "dense_aug", "transformer", "transformer_aug", "rank2_aug")


def read_digits(path: Path):
    rows = np.loadtxt(path, delimiter=",", dtype=np.int64)
    if rows.shape[1] != 65 or not np.all((0 <= rows[:, :-1]) & (rows[:, :-1] <= 16)):
        raise ValueError(f"Expected 64 pixel counts between 0 and 16 plus a label in {path}")
    pixels = torch.tensor(rows[:, :-1], dtype=torch.float32).reshape(-1, 8, 8)
    return pixels / 16, torch.tensor(rows[:, -1])


def shift(images, offset):
    """Move each image horizontally by -1, 0 or +1 columns with zero padding."""
    padded = F.pad(images, (1, 1))
    columns = torch.arange(8) + 1 - offset.reshape(-1, 1, 1)
    return padded.gather(2, columns.expand_as(images))


class Factorized(nn.Module):
    """Each class template is a sum of rank-one outer products."""

    def __init__(self, rank):
        super().__init__()
        self.left = nn.Parameter(torch.randn(10, 8, rank) / 4)
        self.right = nn.Parameter(torch.randn(10, rank, 8) / 4)
        self.bias = nn.Parameter(torch.zeros(10))

    def weight(self):
        return (self.left @ self.right).flatten(1)

    def forward(self, x):
        return F.linear(x.flatten(1), self.weight(), self.bias)


class RowTransformer(nn.Module):
    """Eight image rows become eight tokens with learned positions."""

    def __init__(self):
        super().__init__()
        self.embed = nn.Linear(8, 16)
        self.positions = nn.Parameter(torch.randn(8, 16) / 4)
        self.encoder = nn.TransformerEncoderLayer(
            d_model=16, nhead=2, dim_feedforward=32, dropout=0, batch_first=True
        )
        self.classifier = nn.Linear(16, 10)

    def forward(self, x):
        rows = self.encoder(self.embed(x) + self.positions)
        return self.classifier(rows.mean(dim=1))


def fit(name, seed, x, y):
    torch.manual_seed(seed)
    if name.startswith("rank"):
        model = Factorized(int(name.removesuffix("_aug")[-1]))
    elif name.startswith("dense"):
        model = nn.Sequential(nn.Flatten(), nn.Linear(64, 10))
    else:
        model = RowTransformer()
    optimizer = torch.optim.Adam(model.parameters(), lr=RATE)
    # Identical batch order even when the model consumes more random draws.
    order = torch.Generator().manual_seed(2 * seed)
    offsets = torch.Generator().manual_seed(2 * seed + 1)
    for _ in range(EPOCHS):
        for batch in torch.randperm(len(y), generator=order).split(BATCH_SIZE):
            images = x[batch]
            if name.endswith("_aug"):
                images = shift(images, torch.randint(-1, 2, (len(batch),), generator=offsets))
            optimizer.zero_grad(set_to_none=True)
            loss = F.cross_entropy(model(images), y[batch])
            loss.backward()
            optimizer.step()
    return model.eval()


def summary(trials):
    rows = []
    for name in MODELS:
        for offset in (0, -1, 1):
            group = [r for r in trials if r["model"] == name and r["offset"] == offset]
            row = dict(model=name, offset=offset, parameters=group[0]["parameters"])
            for metric in ("accuracy", "loss"):
                values = [r[metric] for r in group]
                row[metric] = mean(values)
                row[metric + "_sd"] = stdev(values)
            rows.append(row)
    return rows


def record(out: Path):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    train_x, train_y = read_digits(DATA / "optdigits.tra")
    test_x, test_y = read_digits(DATA / "optdigits.tes")
    examples = [int((test_y == digit).nonzero()[0, 0]) for digit in range(10)]
    demo = {
        "indices": examples,
        "pixels": (test_x[examples].flatten(1) * 16).int().tolist(),
        "linear": {},
    }
    trials = []
    for seed in SEEDS:
        for name in MODELS:
            model = fit(name, seed, train_x, train_y)
            with torch.inference_mode():
                for offset in (0, -1, 1):
                    scores = model(shift(test_x, torch.tensor(offset)))
                    correct = int((scores.argmax(1) == test_y).sum())
                    trials.append(dict(
                        seed=seed, model=name, offset=offset,
                        parameters=sum(p.numel() for p in model.parameters()),
                        correct=correct, accuracy=correct / len(test_y),
                        loss=float(F.cross_entropy(scores, test_y)),
                    ))
                    if seed == 0 and offset == 0 and not isinstance(model, RowTransformer):
                        if isinstance(model, Factorized):
                            w, b = model.weight(), model.bias
                        else:
                            w, b = model[1].weight, model[1].bias
                        demo["linear"][name] = dict(
                            weight=w.tolist(), bias=b.tolist(), scores=scores[examples].tolist()
                        )
    out.mkdir(parents=True, exist_ok=True)
    with (out / "digits_runs.csv").open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=trials[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(trials)
    config = dict(
        seeds=list(SEEDS), epochs=EPOCHS, batch_size=BATCH_SIZE, learning_rate=RATE,
        train_size=len(train_y), test_size=len(test_y), torch=torch.__version__,
        python=platform.python_version(), threads=torch.get_num_threads(), device="cpu",
    )
    results = summary(trials)
    (out / "digits.json").write_text(
        json.dumps(dict(config=config, results=results, demo=demo), allow_nan=False) + "\n"
    )
    for row in results:
        print(row["model"], row["offset"], f'{row["accuracy"]:.2%}')


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    record(parser.parse_args().output)
