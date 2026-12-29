"""Checks for exact tie probabilities, paired labels and published runs."""

import csv
import json
import unittest
from itertools import combinations, permutations, product
from pathlib import Path

import torch

from discovery import codebook, strict_ranking
from renaming import MODELS, codebooks, initialize, ordinary_win_rates, probe, summarize
from retrieval import FIELD_SIZE, SLOTS
from run import SEEDS, TEST_SIZE
from transfer import query_pairs

DATA = Path(__file__).resolve().parents[1] / "data"


class RenamingTests(unittest.TestCase):
    def test_formula_matches_enumerating_subsets_and_value_orders(self):
        # Target score is zero. Each rival can beat it, tie it or lose to it.
        for lower, ties in product(range(6), repeat=2):
            if lower + ties > 5:
                continue
            scores = [-1] * lower + [0] * ties + [1] * (5 - lower - ties)
            for draws in (1, 2, 3):
                wins = strict = total = 0
                for group in combinations(scores, draws):
                    for values in permutations(range(draws + 1)):
                        # The decoder chooses the smallest value among tied maxima.
                        ranking = sorted(zip((0, *group), values), key=lambda p: (-p[0], p[1]))
                        wins += ranking[0][1] == values[0]
                        strict += max(group) < 0
                        total += 1
                rates = ordinary_win_rates(lower, ties, rivals=len(scores), draws=draws)
                self.assertAlmostEqual(rates[0], wins / total)
                self.assertAlmostEqual(rates[1], strict / total)

    def test_renaming_preserves_matched_scores_and_strict_ranks(self):
        books = codebooks()
        self.assertEqual(len({tuple(x.tolist()) for x in books.values()}), 9)
        self.assertTrue(torch.equal(books["2026"], codebook("permuted")))
        original = initialize("phases", 0, books["original"])
        reference, records = probe(original, books["original"])
        for labels in books.values():
            self.assertEqual(sorted(labels.tolist()), list(range(FIELD_SIZE)))
            model = initialize("matched", 0, labels)
            scores, actual = probe(model, labels)
            self.assertTrue(torch.equal(scores, reference))
            self.assertEqual(actual, records)
            previous = strict_ranking(model, labels, "unseen")
            self.assertEqual([r["hard"] for r in actual], [r["strict"] for r in previous])

    def test_all_ties(self):
        labels = codebook("permuted")
        _, records = probe(initialize("cyclic", 0, labels), labels)
        for r in records:
            self.assertEqual(r["ties"], FIELD_SIZE**2 - 1)
            self.assertEqual(r["expected"], 1 / SLOTS)
            self.assertEqual((r["strict"], r["hard"]), (0, 0))

    def test_worked_example_from_saved_angles(self):
        example = json.loads((DATA / "renaming.json").read_text())["example"]
        phases = json.loads((DATA / "discovery.json").read_text())["phases"]
        saved = next(r for r in phases if r["encoding"] == "permuted" and r["seed"] == 1)
        labels = codebook("permuted")
        model = initialize("phases", 1, labels)
        model.load_state_dict({key: torch.tensor(saved[key]) for key in ("angles", "weights")})
        _, records = probe(model, labels)
        record = next(r for r in records if r["query"] == [1, 2])
        for key, value in record.items():
            if key in ("score", "best_other"):
                self.assertAlmostEqual(value, example[key], places=5)
            else:
                self.assertEqual(value, example[key])
        self.assertEqual(record["expected"], 1 - 7 / 63)
        self.assertEqual(record["hard"], 0)

    def test_published_counts_and_replay_of_both_previous_encodings(self):
        report = json.loads((DATA / "renaming.json").read_text())
        with (DATA / "renaming_runs.csv").open() as file:
            rows = list(csv.DictReader(file))
        with (DATA / "discovery_runs.csv").open() as file:
            previous = {
                (r["encoding"], r["model"], int(r["seed"])): r
                for r in csv.DictReader(file) if r["split"] == "unseen"
            }
        expected = set(product(codebooks(), MODELS, SEEDS))
        self.assertEqual(len(rows), len(expected))
        for row in rows:
            for key in ("seed", "correct", "hard_correct"):
                row[key] = int(row[key])
            for key in ("accuracy", "expected", "strict", "hard"):
                row[key] = float(row[key])
            book, model, seed = row["codebook"], row["model"], row["seed"]
            expected.remove((book, model, seed))
            self.assertEqual(row["accuracy"], row["correct"] / TEST_SIZE)
            self.assertEqual(row["hard"], row["hard_correct"] / len(query_pairs(unseen=True)))
            self.assertTrue(0 <= row["strict"] <= row["expected"] <= 1)
            if model == "matched":
                old = previous["original", "phases", seed]
            elif book in ("original", "2026"):
                old = previous["original" if book == "original" else "permuted", model, seed]
            else:
                continue
            self.assertEqual(row["correct"], int(old["correct"]))
            self.assertEqual(row["hard_correct"], int(old["strict_correct"]))
        self.assertEqual(rows, report["runs"])
        self.assertEqual(list(summarize(rows)), report["results"])
