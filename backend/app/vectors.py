"""Cosine ranking over locally stored embeddings."""

from __future__ import annotations

import gc

import numpy as np

from app.settings import EMBED_MODEL

_encoder = None


def rank_l2(query: np.ndarray, matrix: np.ndarray, limit: int) -> list[tuple[int, float]]:
    """Return the nearest rows by Euclidean distance on normalized vectors.

    This is the same comparison as a flat L2 index: smaller distance is closer.
    """
    if limit <= 0 or matrix.size == 0 or query.size == 0:
        return []
    query_vector = np.asarray(query, dtype=np.float32).reshape(-1)
    table = np.asarray(matrix, dtype=np.float32)
    if table.ndim != 2 or table.shape[1] != query_vector.shape[0]:
        return []
    query_norm = float(np.linalg.norm(query_vector))
    if query_norm == 0:
        return []
    query_vector = query_vector / query_norm
    row_norms = np.linalg.norm(table, axis=1, keepdims=True)
    row_norms[row_norms == 0] = 1.0
    normalized = table / row_norms
    distances = np.linalg.norm(normalized - query_vector, axis=1)
    count = min(limit, distances.shape[0])
    chosen = np.argsort(distances)[:count]
    return [(int(index), float(distances[index])) for index in chosen]


def rank(query: np.ndarray, matrix: np.ndarray, limit: int) -> list[tuple[int, float]]:
    if limit <= 0 or matrix.size == 0 or query.size == 0:
        return []
    query_vector = np.asarray(query, dtype=np.float32).reshape(-1)
    table = np.asarray(matrix, dtype=np.float32)
    if table.ndim != 2 or table.shape[1] != query_vector.shape[0]:
        return []
    query_norm = float(np.linalg.norm(query_vector))
    if query_norm == 0:
        return []
    query_vector = query_vector / query_norm
    row_norms = np.linalg.norm(table, axis=1)
    row_norms[row_norms == 0] = 1.0
    scores = (table / row_norms[:, None]) @ query_vector
    count = min(limit, scores.shape[0])
    chosen = np.argsort(-scores)[:count]
    return [(int(index), float(scores[index])) for index in chosen]


def _load_encoder():
    global _encoder
    if _encoder is None:
        from sentence_transformers import SentenceTransformer

        _encoder = SentenceTransformer(EMBED_MODEL)
    return _encoder


def embed_texts(texts: list[str]) -> np.ndarray:
    if not texts:
        return np.zeros((0, 0), dtype=np.float32)
    vectors = _load_encoder().encode(
        texts,
        normalize_embeddings=True,
        convert_to_numpy=True,
        show_progress_bar=False,
    )
    return np.asarray(vectors, dtype=np.float32)


def release_encoder() -> None:
    global _encoder
    _encoder = None
    gc.collect()
