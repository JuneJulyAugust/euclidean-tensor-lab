"""Learn the direction of a turn, then rotate held-out points by quarter turns."""

import argparse
import csv
from itertools import product
import json
from pathlib import Path
import platform
from statistics import mean, stdev

import torch
from torch import Tensor, nn
from torch.nn import functional as F


SEEDS = range(5)
STEPS = 200
BATCH_SIZE = 64
LEARNING_RATE = 0.01
TEST_SIZE = 2048
ANGLES = (0, 90, 180, 270)
MODELS = ("mlp", "transformer", "transformer_aug", "distances", "area")
SCALE = 16


def area2(points: Tensor) -> Tensor:
    """Signed double area in coordinates with the y-axis pointing up."""
    p, q, r = points.unbind(1)
    u, v = q - p, r - p
    return u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]


def distances2(points: Tensor) -> Tensor:
    return (points - points.roll(-1, dims=1)).square().sum(dim=-1)


def shapes() -> Tensor:
    """One representative per congruence class, including vertex permutations."""
    representatives = {}
    for a, b, c, d in product(range(8, 17), range(-3, 4), range(-12, 13), range(6, 15)):
        sides = (a*a + b*b, c*c + d*d, (a-c)**2 + (b-d)**2)
        representatives.setdefault(tuple(sorted(sides)), ((0, 0), (a, b), (c, d)))
    base = torch.tensor(list(representatives.values()))
    return base[torch.randperm(len(base), generator=torch.Generator().manual_seed(0))]


def mirror_pairs(base: Tensor) -> Tensor:
    reflected = base * torch.tensor([1, -1])
    return torch.stack((base, reflected), dim=1).flatten(0, 1)


def split(base: Tensor, seed: int) -> tuple[Tensor, Tensor]:
    """Hold out the same shapes across seeds. Each training shape occurs once per run."""
    held_out = TEST_SIZE // 2
    pool = base[held_out:]
    order = torch.randperm(len(pool), generator=torch.Generator().manual_seed(seed))
    train = pool[order[:STEPS * BATCH_SIZE // 2]]
    return mirror_pairs(train), mirror_pairs(base[:held_out])


def rotate(points: Tensor, angle: int) -> Tensor:
    """Rotate counterclockwise in whole quarter turns, preserving integer coordinates."""
    if angle not in ANGLES:
        raise ValueError(f"Expected one of {ANGLES}")
    for _ in range(angle // 90):
        x, y = points.unbind(dim=-1)
        points = torch.stack((-y, x), dim=-1)
    return points


def rotate_pairs(points: Tensor, seed: int) -> tuple[Tensor, Tensor]:
    """Use one uniform quarter-turn draw per adjacent path and mirror."""
    generator = torch.Generator().manual_seed(seed)
    draws = torch.randint(len(ANGLES), (len(points) // 2,), generator=generator)
    rotations = torch.stack([rotate(points, angle) for angle in ANGLES], dim=1)
    indices = draws.repeat_interleave(2)
    return rotations[torch.arange(len(points)), indices], torch.tensor(ANGLES)[indices]


class TurnTransformer(nn.Module):
    """One ordered token per vertex, with a binary classifier at the first token."""

    def __init__(self):
        super().__init__()
        width = 16
        self.input_layer = nn.Linear(2, width)
        self.positions = nn.Embedding(3, width)
        self.block = nn.TransformerEncoderLayer(
            d_model=width, nhead=2, dim_feedforward=32, dropout=0, batch_first=True
        )
        self.output = nn.Linear(width, 1)

    def forward(self, points):
        tokens = self.input_layer(points) + self.positions.weight
        return self.output(self.block(tokens)[:, 0])


def make_model(name: str) -> nn.Module:
    if name in ("transformer", "transformer_aug"):
        return TurnTransformer()
    if name == "area":
        return nn.Linear(1, 1, bias=False)
    inputs = {"mlp": 6, "distances": 3}[name]
    return nn.Sequential(
        nn.Linear(inputs, 32), nn.ReLU(), nn.Linear(32, 32), nn.ReLU(), nn.Linear(32, 1)
    )


def features(name: str, points: Tensor) -> Tensor:
    scaled = points.float() / SCALE
    if name == "distances":
        return distances2(scaled)
    if name == "area":
        return area2(scaled).unsqueeze(1)
    return scaled.flatten(1) if name == "mlp" else scaled


def train(name: str, points: Tensor, seed: int) -> nn.Module:
    torch.manual_seed(seed)
    model = make_model(name)
    optimizer = torch.optim.Adam(model.parameters(), lr=LEARNING_RATE)
    for batch in points.split(BATCH_SIZE):
        optimizer.zero_grad(set_to_none=True)
        logits = model(features(name, batch)).squeeze(1)
        loss = F.binary_cross_entropy_with_logits(logits, (area2(batch) > 0).float())
        loss.backward()
        optimizer.step()
    return model.eval()


@torch.inference_mode()
def evaluate(model: nn.Module, name: str, points: Tensor) -> tuple[dict, Tensor]:
    logits = model(features(name, points)).squeeze(1)
    labels = area2(points) > 0
    probabilities = logits.sigmoid()
    correct = int(((probabilities > 0.5) == labels).sum())
    loss = F.binary_cross_entropy_with_logits(logits, labels.float())
    return dict(
        parameters=sum(p.numel() for p in model.parameters()),
        correct=correct, total=len(points), accuracy=correct / len(points), loss=float(loss),
    ), probabilities


def summarize(name, angle, runs):
    trials = [row for row in runs if row["model"] == name and row["angle"] == angle]
    row = dict(model=name, angle=angle, parameters=trials[0]["parameters"])
    for key in ("correct", "total"):
        row[key] = sum(t[key] for t in trials)
    for key in ("accuracy", "loss"):
        values = [t[key] for t in trials]
        row[key] = mean(values)
        row[key + "_sd"] = stdev(values)
    return row


def write_results(out: Path):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    base = shapes()
    runs, examples, training_by_angle = [], [], []
    # Disjoint seeds keep rotation draws separate from the training permutation.
    augmentation_seeds = {seed: seed + SEEDS.stop for seed in SEEDS}
    for seed in SEEDS:
        training, test = split(base, seed)
        augmented, angles = rotate_pairs(training, augmentation_seeds[seed])
        models = {}
        for name in MODELS:
            inputs = augmented if name == "transformer_aug" else training
            models[name] = train(name, inputs, seed)
        for angle in ANGLES:
            # Count only paths actually seen at this angle, using the final weights.
            metrics, _ = evaluate(models["transformer_aug"], "transformer_aug", augmented[angles == angle])
            training_by_angle.append(dict(seed=seed, model="transformer_aug", angle=angle, **metrics))
            points = rotate(test, angle)
            probabilities = {}
            for name, model in models.items():
                metrics, probabilities[name] = evaluate(model, name, points)
                runs.append(dict(seed=seed, model=name, angle=angle, **metrics))
            if seed == 0:
                # First three test pairs, chosen independently of the predictions.
                for i in range(6):
                    signed = int(area2(points[i:i + 1])[0])
                    examples.append(dict(
                        seed=seed, pair=i // 2, angle=angle, mirrored=bool(i % 2),
                        points=points[i].tolist(), area2=signed, label=int(signed > 0),
                        probabilities={name: float(p[i]) for name, p in probabilities.items()},
                    ))
    results = [summarize(name, angle, runs) for name in MODELS for angle in ANGLES]
    config = dict(
        seeds=list(SEEDS), models=MODELS, steps=STEPS, batch_size=BATCH_SIZE,
        augmentation_seeds=list(augmentation_seeds.values()),
        learning_rate=LEARNING_RATE, test_size=TEST_SIZE, angles=ANGLES, scale=SCALE,
        distinct_shapes=len(base), split_seed=0, torch=torch.__version__,
        python=platform.python_version(), device="cpu", threads=torch.get_num_threads(),
    )
    out.mkdir(parents=True, exist_ok=True)
    with (out / "turns_runs.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=runs[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(runs)
    recording = dict(config=config, results=results, examples=examples, training_by_angle=training_by_angle)
    (out / "turns.json").write_text(
        json.dumps(recording, indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )
    for row in results:
        print(row["model"], row["angle"], row["correct"], row["total"], row["loss"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="Results directory")
    write_results(parser.parse_args().output)
