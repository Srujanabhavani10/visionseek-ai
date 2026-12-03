"""Ranking math, independent of the embedding model."""

from __future__ import annotations

import unittest

import numpy as np

from app.vectors import rank, rank_l2


class RankTests(unittest.TestCase):
    def test_best_aligned_vector_is_first(self) -> None:
        matrix = np.array(
            [[0.0, 1.0, 0.0], [1.0, 0.0, 0.0], [0.2, 0.1, 0.0]],
            dtype=np.float32,
        )
        query = np.array([1.0, 0.0, 0.0], dtype=np.float32)
        chosen = rank(query, matrix, 2)
        self.assertEqual(chosen[0][0], 1)
        self.assertGreater(chosen[0][1], chosen[1][1])

    def test_l2_prefers_the_nearer_row(self) -> None:
        matrix = np.array([[1.0, 0.0], [0.0, 1.0]], dtype=np.float32)
        query = np.array([0.9, 0.1], dtype=np.float32)
        chosen = rank_l2(query, matrix, 2)
        self.assertEqual(chosen[0][0], 0)
        self.assertLess(chosen[0][1], chosen[1][1])

    def test_empty_matrix(self) -> None:
        self.assertEqual(
            rank(np.array([1.0, 0.0], dtype=np.float32), np.zeros((0, 2), dtype=np.float32), 3),
            [],
        )


if __name__ == "__main__":
    unittest.main()
