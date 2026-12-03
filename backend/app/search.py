"""Query a video's saved moment index."""

from __future__ import annotations

import numpy as np

from app import library
from app.vectors import embed_texts, rank


def search_moments(video_id: str, query: str, limit: int) -> list[dict]:
    moments = library.load_moments(video_id)
    if not moments:
        return []
    cleaned = query.strip()
    if not cleaned:
        return [_public(moment, None) for moment in moments[:limit]]

    matrix_path = library.embeddings_path(video_id)
    if not matrix_path.exists():
        return []
    matrix = np.load(matrix_path)
    if matrix.shape[0] != len(moments):
        return []
    query_vector = embed_texts([cleaned])[0]
    hits = rank(query_vector, matrix, limit)
    return [_public(moments[index], score) for index, score in hits]


def _public(moment: dict, score: float | None) -> dict:
    return {
        "id": moment["id"],
        "start": moment["start"],
        "end": moment["end"],
        "transcript": moment.get("transcript") or "",
        "caption": moment.get("caption") or "",
        "frame": moment.get("frame"),
        "kind": moment.get("kind") or "speech",
        "score": score,
    }
