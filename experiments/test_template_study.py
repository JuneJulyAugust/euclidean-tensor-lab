import unittest

import numpy as np
import torch

from template_study import compare, truncate
from validate_templates import validate


class TemplateStudyTests(unittest.TestCase):
    def test_subtracting_same_matrix_can_change_the_best_rank_one_direction(self):
        bank = np.array([[[3., 0.], [0., 1.]], [[3., 0.], [0., -1.]]])
        centered = bank - bank.mean(axis=0)
        np.testing.assert_allclose(truncate(bank, 1)[:, 1, 1], 0)
        np.testing.assert_allclose(truncate(centered, 1)[:, 1, 1], [1, -1])
        np.testing.assert_allclose(truncate(bank, 2), bank)

    def test_strict_bound_excludes_ties_and_counts_each_transition(self):
        before = np.array([[1, 0], [1, 0], [1, 0], [1, 0]])
        after = np.array([[2, 1], [0, 0], [0, 1], [0, 1]])
        self.assertEqual(compare(before, after, np.array([0, 0, 0, 1])),
                         dict(correct=3, changed=2, lost=1, gained=1, certified=1))

    def test_validation_holds_out_the_last_5000_examples_and_uses_only_rank_four(self):
        # With blank images only the bias can learn. The sole training label is 0.
        images = torch.zeros((5001, 28, 28), dtype=torch.uint8)
        labels = torch.ones(5001, dtype=torch.long)
        labels[0] = labels[1] = 0
        rows = validate(images, labels)
        self.assertEqual([(r["seed"], r["rank"], r["mode"]) for r in rows],
                         [(s, 4, mode) for s in range(3) for mode in ("raw", "centered")])
        for row in rows:
            self.assertEqual((row["baseline"], row["correct"]), (1, 1))
            self.assertEqual((row["changed"], row["certified"]), (0, 5000))
