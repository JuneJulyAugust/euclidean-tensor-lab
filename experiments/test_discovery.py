"""Behavior, expressibility, and artifact checks for symbol renaming."""

import csv
import json
from collections import Counter
from pathlib import Path
import unittest

import torch

from discovery import ENCODINGS, MODELS, PhaseScores, ProductScores, codebook, rename
from discovery import strict_ranking, summarize
from retrieval import FIELD_SIZE, SLOTS
from run import SEEDS, TEST_SIZE, train
from transfer import SPLITS, query_pairs, samples

DATA = Path(__file__).resolve().parents[1] / "data"


class DiscoveryTests(unittest.TestCase):
    def test_renaming_is_reversible_and_preserves_answers(self):
        labels = codebook("permuted")
        inverse = labels.argsort()
        torch.testing.assert_close(labels[inverse], torch.arange(FIELD_SIZE))
        train_batches, validation, seen, unseen = samples(0)
        for batch in [*train_batches, validation, seen, unseen]:
            renamed = rename(batch, labels)
            torch.testing.assert_close(renamed.values, batch.values)
            torch.testing.assert_close(renamed.answers, batch.answers)
            torch.testing.assert_close(rename(renamed, inverse), batch)

    def test_renaming_initial_angles_preserves_training_in_latent_order(self):
        labels = codebook("permuted")
        torch.manual_seed(0)
        original, renamed = PhaseScores(), PhaseScores()
        with torch.no_grad():
            renamed.angles[labels] = original.angles
        batches, validation, seen, _ = samples(0)
        train(original, batches, validation, seen)
        train(renamed, [rename(b, labels) for b in batches],
              rename(validation, labels), rename(seen, labels))
        torch.testing.assert_close(original.angles, renamed.angles[labels])
        torch.testing.assert_close(original.weights, renamed.weights)

    @torch.no_grad()
    def test_four_products_can_represent_any_phase_score(self):
        torch.manual_seed(4)
        phase, products = PhaseScores(), ProductScores()
        phase.weights.copy_(torch.tensor([1.5, 2.5]))
        a, b = phase.weights
        c, s = phase.angles.cos(), phase.angles.sin()
        # Expand cos(i+j-k) into four separable terms.
        products.factors[0] = a * torch.stack([c, -s, s, c], dim=1)
        products.factors[1] = torch.stack([c, s, c, s], dim=1)
        products.factors[2] = torch.stack([c, c, s, s], dim=1)
        products.second.copy_(b * (phase.angles[:, None] - phase.angles).cos())
        labels = torch.arange(FIELD_SIZE)
        queries = torch.cartesian_prod(labels, labels)
        keys = queries.expand(len(queries), -1, -1)
        torch.testing.assert_close(products(queries, keys), phase(queries, keys))

    @torch.no_grad()
    def test_strict_ranking_rejects_ties_and_accepts_a_known_encoding(self):
        labels = codebook("permuted")
        phase = PhaseScores()
        phase.angles.zero_()
        for split in SPLITS:
            tied = strict_ranking(phase, labels, split)
            self.assertFalse(any(r["strict"] for r in tied))
        phase.angles[labels] = torch.arange(FIELD_SIZE) * (2 * torch.pi / FIELD_SIZE)
        for split in SPLITS:
            exact = strict_ranking(phase, labels, split)
            self.assertTrue(all(r["strict"] for r in exact))

    def test_only_matching_the_second_field_on_ordinary_held_out_draws(self):
        counts = []
        for seed in SEEDS:
            batch = samples(seed)[3]
            match = batch.keys[:, :, 1] == batch.query[:, 1, None]
            answer = batch.values.masked_fill(~match, SLOTS).amin(1)
            counts.append(int((answer == batch.answers).sum()))
        self.assertEqual(counts, [1383, 1369, 1355, 1357, 1376])

    @torch.no_grad()
    def test_saved_angles_reproduce_strict_rankings(self):
        published = json.loads((DATA / "discovery.json").read_text())
        with (DATA / "discovery_keys.csv").open() as file:
            rows = list(csv.DictReader(file))
        self.assertEqual(len(published["phases"]), len(SEEDS) * len(ENCODINGS))
        for entry in published["phases"]:
            model = PhaseScores()
            model.angles.copy_(torch.tensor(entry["angles"]))
            model.weights.copy_(torch.tensor(entry["weights"]))
            labels = codebook(entry["encoding"])
            for split in SPLITS:
                records = strict_ranking(model, labels, split)
                saved = [r for r in rows if r["model"] == "phases" and r["split"] == split
                         and r["encoding"] == entry["encoding"] and int(r["seed"]) == entry["seed"]]
                for actual, row in zip(records, saved, strict=True):
                    self.assertEqual(actual["strict"], int(row["strict"]))
                    for key in ("score", "best_other"):
                        self.assertAlmostEqual(actual[key], float(row[key]), places=5)

    def test_report_matches_runs_and_per_query_scores(self):
        with (DATA / "discovery_runs.csv").open() as file:
            runs = list(csv.DictReader(file))
        with (DATA / "discovery_keys.csv").open() as file:
            checks = list(csv.DictReader(file))
        published = json.loads((DATA / "discovery.json").read_text())
        expected = {(e, m, s, t) for e in ENCODINGS for m in MODELS for s in SEEDS for t in SPLITS}
        self.assertEqual(len(runs), len(expected))
        self.assertEqual(len(checks), len(expected) * FIELD_SIZE**2 // 2)
        counts, pairs = Counter(), set()
        for row in checks:
            key = (row["encoding"], row["model"], int(row["seed"]), row["split"])
            i, j = int(row["i"]), int(row["j"])
            self.assertEqual((i + j) % FIELD_SIZE, int(row["k"]))
            self.assertEqual((j - i) % FIELD_SIZE < 2, row["split"] == "unseen")
            passed = float(row["score"]) > float(row["best_other"])
            self.assertEqual(int(row["strict"]), int(passed))
            counts[key] += int(passed)
            pairs.add((key, i, j))
        self.assertEqual(len(pairs), len(checks))
        self.assertEqual(set(counts), expected)
        for row in runs:
            for name in ("seed", "parameters", "correct", "strict_correct"):
                row[name] = int(row[name])
            for name in ("loss", "accuracy", "strict_accuracy"):
                row[name] = float(row[name])
            key = (row["encoding"], row["model"], row["seed"], row["split"])
            self.assertEqual(counts.pop(key), row["strict_correct"])
            self.assertEqual(row["accuracy"], row["correct"] / TEST_SIZE)
            n = len(query_pairs(row["split"] == "unseen"))
            self.assertEqual(row["strict_accuracy"], row["strict_correct"] / n)
        self.assertEqual(published["results"], list(summarize(runs)))
