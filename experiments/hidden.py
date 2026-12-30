"""Compare MNIST networks with 64 hidden units and per-unit matrix rank limits."""

import argparse
import csv
from pathlib import Path

import torch
from torch import nn
from torch.nn import functional as F

from mnist import (BATCH_SIZE, LEARNING_RATE, SEEDS, SHA256, SOURCE, batches,
                   evaluate, load_mnist, write_json)

WIDTH = 64
RANKS = {"rank1_linear": 1, "rank1": 1, "rank4": 4, "rank8": 8, "dense": None}


class Hidden(nn.Module):
    def __init__(self, name):
        super().__init__()
        # Drawing the head first gives all five models the same head at each seed.
        self.head = nn.Linear(WIDTH, 10)
        nn.init.zeros_(self.head.bias)
        self.bias = nn.Parameter(torch.zeros(WIDTH))
        self.relu = name != "rank1_linear"
        self.rank = RANKS[name]
        if self.rank is None:
            self.weight = nn.Parameter(torch.empty(WIDTH, 28, 28).uniform_(-1/28, 1/28))
        else:
            # Each entry has variance rank * (bound^2 / 3)^2 = 1 / (3 * 784).
            bound = (3 / self.rank) ** 0.25 / 28 ** 0.5
            self.u = nn.Parameter(torch.empty(WIDTH, self.rank, 28).uniform_(-bound, bound))
            self.v = nn.Parameter(torch.empty(WIDTH, self.rank, 28).uniform_(-bound, bound))

    def templates(self):
        if self.rank is None:
            return self.weight
        return self.u.transpose(1, 2) @ self.v

    def preactivations(self, images):
        return F.linear(images.flatten(1), self.templates().flatten(1), self.bias)

    def forward(self, images):
        pre = self.preactivations(images)
        return self.head(F.relu(pre) if self.relu else pre)


def fit(name, seed, images, labels):
    torch.manual_seed(seed)
    model = Hidden(name)
    optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)
    for indices in batches(len(images), seed):
        optimizer.zero_grad(set_to_none=True)
        loss = F.cross_entropy(model(images[indices]), labels[indices])
        loss.backward()
        optimizer.step()
    return model.eval()


@torch.inference_mode()
def trace(model, batch, offset):
    pre = model.preactivations(batch)
    hidden = F.relu(pre) if model.relu else pre
    logits = model.head(hidden)[offset]
    top = logits.topk(2).indices
    contributions = model.head.weight[top] * hidden[offset]
    index = int(contributions[0].abs().argmax())
    unit = dict(index=index, bias=model.bias[index].item(),
                weight=model.templates()[index].flatten().tolist())
    if model.rank is not None:
        unit.update(u=model.u[index].tolist(), v=model.v[index].tolist())
    return dict(pre=pre[offset].tolist(), logits=logits.tolist(), top=top.tolist(),
                head=model.head.weight.tolist(), bias=model.head.bias.tolist(),
                contributions=contributions.tolist(), unit=unit)


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (train, y_train), (test, y_test) = load_mnist(archive)
    x_train, x_test = train.float() / 255, test.float() / 255
    rows, predictions, models = [], {}, {}
    for name in RANKS:
        for seed in SEEDS:
            model = fit(name, seed, x_train, y_train)
            _, train_counts = evaluate(model, x_train, y_train)
            logits, test_counts = evaluate(model, x_test, y_test)
            predictions[f"{name}_{seed}"] = logits.argmax(1)
            rows.append(dict(model=name, seed=seed, parameters=sum(p.numel() for p in model.parameters()),
                             train_correct=sum(train_counts), test_correct=sum(test_counts)))
            print(name, seed, sum(train_counts), sum(test_counts), flush=True)
            if seed == 0:
                models[name] = model

    # Select examples after training. Keep the same batch shape as evaluation.
    rank1 = predictions["rank1_0"] == y_test
    dense = predictions["dense_0"] == y_test
    indices = [0]
    for mask in (~rank1 & dense, rank1 & ~dense):
        mask[0] = False
        indices.extend(mask.nonzero().flatten()[:1].tolist())
    examples = []
    for i in indices:
        start = i - i % BATCH_SIZE
        batch = x_test[start:start + BATCH_SIZE]
        examples.append(dict(index=i, label=y_test[i].item(), pixels=test[i].flatten().tolist(),
                             models={name: trace(m, batch, i-start) for name, m in models.items()}))

    output.mkdir(parents=True, exist_ok=True)
    with (output / "hidden_runs.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    with (output / "hidden_predictions.csv").open("w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["index", "label", *predictions])
        writer.writerows(zip(range(len(test)), y_test.tolist(), *[p.tolist() for p in predictions.values()],
                             strict=True))
    write_json(output / "hidden_trace.json", dict(
        seed=0, examples=examples, source=SOURCE, sha256=SHA256,
        attribution="MNIST by Yann LeCun and Corinna Cortes, derived from NIST. Original pixel values.",
        license="https://creativecommons.org/licenses/by-sa/3.0/"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    run(args.archive, args.output)
