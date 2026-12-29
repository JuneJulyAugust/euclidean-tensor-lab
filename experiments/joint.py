"""Change one pair table to a triple table on two existing retrieval splits."""

import argparse
import csv
import json
import platform
from pathlib import Path

import torch
from torch import nn

from retrieval import FIELD_SIZE, FieldScores, Transformer
from run import BATCH_SIZE, LEARNING_RATE, SEEDS, STEPS, TEST_SIZE, dataset, evaluate, train
from transfer import query_pairs, samples

MODELS = ("all_pairs", "joint", "transformer")


class JointScores(nn.Module):
    """Replace A(i,k) by T(i,j,k). The three remaining tables are unchanged."""

    def __init__(self):
        super().__init__()
        n = FIELD_SIZE
        self.triple = nn.Parameter(torch.zeros(n, n, n))
        self.pairs = nn.Parameter(torch.zeros(3, n, n))

    def forward(self, query, keys):
        i, j = query[:, None, :].unbind(-1)
        k, l = keys.unbind(-1)
        b, c, d = self.pairs
        return self.triple[i, j, k] + b[j, l] + c[i, l] + d[j, k]


@torch.inference_mode()
def contest(model):
    """Score every query against all eight keys that match the second field."""
    fields = torch.arange(FIELD_SIZE)
    queries = torch.cartesian_prod(fields, fields)
    candidates = fields.expand(len(queries), -1)
    keys = torch.stack((candidates, queries[:, 1, None].expand_as(candidates)), dim=2)
    return model.eval()(queries, keys)


def diagnostics(scores):
    """A strict win beats all rivals. The four sign checks compare only k=0 and k=4."""
    n = FIELD_SIZE
    labels = torch.arange(n)
    target = (labels[:, None] + labels) % n
    grid = scores.reshape(n, n, n)
    gaps = grid[..., 0] - grid[..., n // 2]
    signs = gaps[::n // 2, ::n // 2] * torch.tensor([[1, -1], [-1, 1]])
    wins = (grid.gather(2, target[..., None]) > grid).sum(-1) == n - 1
    return wins, int((signs > 0).sum())


def record(out: Path):
    torch.set_num_threads(1)
    torch.set_num_interop_threads(1)
    torch.use_deterministic_algorithms(True)
    records, fits, coverage = [], [], []
    for seed in SEEDS:
        for regime in ("all", "split"):
            if regime == "all":
                batches, valid, test = dataset(seed, "mixed")
                tests = {"all": test}
            else:
                batches, valid, seen, unseen = samples(seed)
                tests = {"seen": seen, "unseen": unseen}
            observed = torch.cat([b.query for b in batches])
            counts = torch.bincount(observed[:, 0] * FIELD_SIZE + observed[:, 1],
                                    minlength=FIELD_SIZE**2)
            coverage.append(dict(seed=seed, regime=regime, counts=counts.tolist()))
            for name in MODELS:
                torch.manual_seed(seed)
                if name == "all_pairs":
                    model = FieldScores(all_pairs=True)
                elif name == "joint":
                    model = JointScores()
                else:
                    model = Transformer()
                train(model, batches, valid, next(iter(tests.values())))
                scores = contest(model)
                wins, signs = diagnostics(scores)
                fit = dict(seed=seed, regime=regime, model=name)
                fits.append(dict(**fit, scores=scores.tolist()))
                for split, test in tests.items():
                    selected = wins
                    if split != "all":
                        i, j = query_pairs(unseen=split == "unseen").unbind(1)
                        selected = wins[i, j]
                    records.append(dict(
                        **fit, split=split, parameters=sum(p.numel() for p in model.parameters()),
                        **evaluate(model, test), strict_correct=int(selected.sum()),
                        queries=selected.numel(), signs=signs,
                    ))
    config = dict(
        seeds=SEEDS, models=MODELS, field_size=FIELD_SIZE, steps=STEPS, batch_size=BATCH_SIZE,
        learning_rate=LEARNING_RATE, test_size=TEST_SIZE, threads=torch.get_num_threads(),
        device="cpu", torch=torch.__version__, python=platform.python_version(),
    )
    out.mkdir(parents=True, exist_ok=True)
    with (out / "joint_runs.csv").open("w", encoding="utf-8", newline="") as file:
        writer = csv.DictWriter(file, fieldnames=records[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(records)
    data = dict(config=config, records=records, fits=fits, coverage=coverage)
    (out / "joint.json").write_text(json.dumps(data, allow_nan=False) + "\n", encoding="utf-8")
    for split in ("all", "seen", "unseen"):
        for name in MODELS:
            rows = [r for r in records if r["split"] == split and r["model"] == name]
            ordinary = sum(r["correct"] for r in rows) / (len(SEEDS) * TEST_SIZE)
            print(split, name, f'{ordinary:.2%}', sum(r["strict_correct"] for r in rows),
                  [r["signs"] for r in rows])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    record(parser.parse_args().output)
