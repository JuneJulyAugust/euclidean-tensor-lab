"""Train one-block vision transformers and reverse the order of MNIST patches."""

import argparse
import csv
from pathlib import Path

import torch
from torch import nn
from torch.nn import functional as F

from mnist import BATCH_SIZE, LEARNING_RATE, SEEDS, batches, evaluate, load_mnist, write_json

VARIANTS = {"k1": 1, "k4": 4, "k8": 8, "k32": 32, "k8_no_position": 8}
WIDTH = 32


def patches(images):
    """Read the 4 by 4 grid in row order, then each 7 by 7 patch in row order."""
    return images.reshape(-1, 4, 7, 4, 7).transpose(2, 3).reshape(-1, 16, 49)


class VisionTransformer(nn.Module):
    def __init__(self, name):
        super().__init__()
        dimension = VARIANTS[name]
        self.embed = nn.Linear(49, WIDTH)
        self.before_attention = nn.LayerNorm(WIDTH)
        self.value = nn.Linear(WIDTH, WIDTH)
        self.project = nn.Linear(WIDTH, WIDTH)
        self.before_feedforward = nn.LayerNorm(WIDTH)
        self.feedforward = nn.Sequential(nn.Linear(WIDTH, 64), nn.GELU(), nn.Linear(64, WIDTH))
        self.final = nn.LayerNorm(WIDTH)
        self.head = nn.Linear(WIDTH, 10)
        # Draw the same positional table even in the control so shared weights match.
        position = torch.empty(16, WIDTH).normal_(std=0.02)
        self.position = None if name == "k8_no_position" else nn.Parameter(position)
        self.query = nn.Linear(WIDTH, dimension)
        self.key = nn.Linear(WIDTH, dimension)

    def encode(self, images, reverse=False):
        x = patches(images)
        if reverse:
            x = x.flip(1)
        x = self.embed(x)
        if self.position is not None:
            x = x + self.position
        normalized = self.before_attention(x)
        q, k, v = self.query(normalized), self.key(normalized), self.value(normalized)
        return x, q, k, v

    def readout(self, x, attention, v):
        return self.classify(x, attention @ v)

    def classify(self, x, mixed):
        x = x + self.project(mixed)
        x = x + self.feedforward(self.before_feedforward(x))
        return self.head(self.final(x).mean(dim=1))

    def forward(self, images, reverse=False, trace=False):
        x, q, k, v = self.encode(images, reverse)
        scores = (q @ k.transpose(1, 2)) / q.shape[-1] ** 0.5
        attention = scores.softmax(dim=-1)
        logits = self.readout(x, attention, v)
        if trace:
            return dict(q=q, k=k, v=v, attention=attention, logits=logits)
        return logits


def fit(name, seed, images, labels):
    torch.manual_seed(seed)
    model = VisionTransformer(name)
    optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)
    for indices in batches(len(images), seed):
        optimizer.zero_grad(set_to_none=True)
        loss = F.cross_entropy(model(images[indices]), labels[indices])
        loss.backward()
        optimizer.step()
    return model.eval()


@torch.inference_mode()
def compare_orders(model, images):
    original = torch.cat([model(batch) for batch in images.split(BATCH_SIZE)])
    reversed_order = torch.cat([model(batch, reverse=True) for batch in images.split(BATCH_SIZE)])
    return original.argmax(1), reversed_order.argmax(1), (original - reversed_order).abs().max().item()


@torch.inference_mode()
def examples(models, pixels, labels, predictions):
    indices = [0, 1, 2]
    changed = (predictions["k8_0"] == labels) & (predictions["k8_0_reversed"] != labels)
    changed[indices] = False
    indices.append(changed.nonzero()[0].item())
    images = pixels.float() / 255
    records = []
    for index in indices:
        start = index - index % BATCH_SIZE
        batch = images[start:start + BATCH_SIZE]
        traces = {}
        for name, model in models.items():
            traces[name] = {}
            for order in ("original", "reversed"):
                result = model(batch, reverse=order == "reversed", trace=True)
                traces[name][order] = {k: t[index - start].tolist() for k, t in result.items()}
        records.append(dict(index=index, label=labels[index].item(),
                            pixels=pixels[index].flatten().tolist(), models=traces))
    return records


def run(archive, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (train, y_train), (test, y_test) = load_mnist(archive)
    x_train, x_test = train.float() / 255, test.float() / 255
    rows, predictions, models = [], {}, {}
    for name in VARIANTS:
        for seed in SEEDS:
            model = fit(name, seed, x_train, y_train)
            _, train_counts = evaluate(model, x_train, y_train)
            original, reversed_order, drift = compare_orders(model, x_test)
            predictions[f"{name}_{seed}"] = original
            predictions[f"{name}_{seed}_reversed"] = reversed_order
            rows.append(dict(model=name, seed=seed, parameters=sum(p.numel() for p in model.parameters()),
                             train_correct=sum(train_counts), test_correct=(original == y_test).sum().item(),
                             reversed_correct=(reversed_order == y_test).sum().item(),
                             changed=(original != reversed_order).sum().item(), max_logit_delta=drift))
            print(name, seed, rows[-1]["test_correct"], rows[-1]["reversed_correct"], flush=True)
            if seed == 0:
                models[name] = model

    output.mkdir(parents=True, exist_ok=True)
    with (output / "attention_runs.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    with (output / "attention_predictions.csv").open("w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["index", "label", *predictions.keys()])
        writer.writerows(zip(range(len(test)), y_test.tolist(),
                             *(p.tolist() for p in predictions.values()), strict=True))
    traces = examples(models, test, y_test, predictions)
    write_json(output / "attention_trace.json", dict(seed=0, examples=traces))
    weights = {name: tensor.tolist() for name, tensor in models["k8"].state_dict().items()}
    samples = [dict(index=e["index"], label=e["label"], pixels=e["pixels"]) for e in traces]
    write_json(output / "attention_k8.json", dict(weights=weights, examples=samples))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    run(args.archive, args.output)
