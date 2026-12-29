import csv
import json
import unittest
from statistics import mean, stdev

import torch

from digits import DATA, Factorized, read_digits, shift


class DigitsTests(unittest.TestCase):
    def test_shift_moves_within_a_row_and_discards_edges(self):
        images = torch.arange(3 * 64).reshape(3, 8, 8)
        left, same, right = shift(images, torch.tensor([-1, 0, 1]))
        self.assertTrue(torch.equal(left[:, :-1], images[0, :, 1:]))
        self.assertTrue(torch.equal(same, images[1]))
        self.assertTrue(torch.equal(right[:, 1:], images[2, :, :-1]))
        self.assertEqual(left[:, -1].count_nonzero() + right[:, 0].count_nonzero(), 0)
        self.assertTrue(torch.equal(shift(images, torch.tensor(1))[2], right))

    def test_factorized_scores_are_sums_of_outer_products(self):
        torch.manual_seed(5)
        images = torch.rand(4, 8, 8)
        for rank in (1, 2):
            model = Factorized(rank)
            scores = torch.einsum('bij,cir,crj->bc', images, model.left, model.right)
            torch.testing.assert_close(model(images), scores + model.bias)
            self.assertTrue((torch.linalg.matrix_rank(model.weight().view(10, 8, 8)) <= rank).all())

    def test_official_split_and_demo(self):
        info = json.loads((DATA.parent / 'digits.json').read_text())
        demo = info['demo']
        for part, size in [('tra', 3823), ('tes', 1797)]:
            x, y = read_digits(DATA / ('optdigits.' + part))
            self.assertEqual(x.shape, (size, 8, 8))
            self.assertEqual(set(y.tolist()), set(range(10)))
        for digit, i in enumerate(demo['indices']):
            self.assertEqual(i, y.tolist().index(digit))
            self.assertEqual((x[i].flatten() * 16).tolist(), demo['pixels'][digit])

    def test_each_reported_score_comes_from_five_runs(self):
        info = json.loads((DATA.parent / 'digits.json').read_text())
        with (DATA.parent / 'digits_runs.csv').open() as file:
            trials = list(csv.DictReader(file))
        self.assertEqual(len(trials), 105)
        self.assertEqual(len(info['results']), 21)
        for result in info['results']:
            rows = [r for r in trials if r['model'] == result['model']
                    and int(r['offset']) == result['offset']]
            self.assertEqual([int(r['seed']) for r in rows], list(range(5)))
            for row in rows:
                self.assertEqual(float(row['accuracy']), int(row['correct']) / 1797)
            for metric in ('accuracy', 'loss'):
                values = [float(r[metric]) for r in rows]
                self.assertAlmostEqual(result[metric], mean(values))
                self.assertAlmostEqual(result[metric + '_sd'], stdev(values))
