"""Query a video's saved moment index."""

from __future__ import annotations

import numpy as np

from app import library
from app.remote import GroqError, rerank
from app.vectors import embed_texts, rank_l2


def search_moments(
    video_id: str,
    query: str,
    limit: int,
    context: str = "",
    ai_mode: bool = False,
    groq_key: str = "",
) -> dict:
    moments = library.load_moments(video_id)
    cleaned = query.strip()
    if not moments or not cleaned:
        public = [_public(moment, None, None, False, "") for moment in moments[:limit]]
        return {"moments": public, "workflow": [], "groq_active": False}

    matrix_path = library.embeddings_path(video_id)
    if not matrix_path.exists():
        return {"moments": [], "workflow": [], "groq_active": False}
    matrix = np.load(matrix_path)
    if matrix.shape[0] != len(moments):
        return {"moments": [], "workflow": [], "groq_active": False}

    query_vector = _query_vector(cleaned, context if ai_mode else "")
    hits = rank_l2(query_vector, matrix, limit)
    ranked = []
    for index, distance in hits:
        score = round(1.0 / (1.0 + distance), 3)
        ranked.append((moments[index], distance, score))

    groq_active = False
    reasoning = ""
    if ai_mode and groq_key and len(ranked) > 1:
        preview = [_public(moment, distance, score, False, "") for moment, distance, score in ranked]
        try:
            choice = rerank(cleaned, context, preview, groq_key)
        except GroqError:
            choice = None
        if choice is not None:
            groq_active = True
            best = choice["best_index"]
            picked = ranked.pop(best)
            ranked.insert(0, picked)
            reasoning = choice.get("reasoning") or ""

    public_rows = []
    for position, (moment, distance, score) in enumerate(ranked):
        public_rows.append(
            _public(
                moment,
                distance,
                score,
                position == 0,
                reasoning if position == 0 and groq_active else "",
            )
        )
    workflow = _workflow(
        cleaned,
        context if ai_mode else "",
        ai_mode,
        groq_active,
        reasoning,
        len(moments),
        public_rows,
    )
    return {"moments": public_rows, "workflow": workflow, "groq_active": groq_active}


def _query_vector(query: str, context: str) -> np.ndarray:
    raw = embed_texts([query])[0]
    background = context.strip()
    if not background:
        return raw
    fused_source = embed_texts([f"{background}. {query}"])[0]
    fused = (0.65 * raw) + (0.35 * fused_source)
    norm = float(np.linalg.norm(fused))
    if norm == 0:
        return raw
    return fused / norm


def _workflow(
    query: str,
    context: str,
    ai_mode: bool,
    groq_active: bool,
    reasoning: str,
    indexed: int,
    rows: list[dict],
) -> list[dict]:
    top = rows[0] if rows else None
    if ai_mode:
        return [
            {
                "id": "query_proc",
                "title": "Contextual query fusion",
                "detail": (
                    f"Mixed “{query}” with the video context."
                    if context.strip()
                    else f"Encoded “{query}” for AI-assisted search."
                ),
                "engine": "MiniLM",
                "active": True,
            },
            {
                "id": "index_scan",
                "title": "Multimodal vector retrieval",
                "detail": f"Compared the query with {indexed} speech and scene embeddings.",
                "engine": "Flat L2",
                "active": True,
            },
            {
                "id": "rerank",
                "title": "Groq reasoning" if groq_active else "Local similarity scoring",
                "detail": (
                    reasoning
                    if reasoning
                    else "Groq did not rerank this query, so the closest local vector stays first."
                ),
                "engine": "Groq" if groq_active else "Local",
                "active": True,
            },
            {
                "id": "preferred",
                "title": "Preferred moment",
                "detail": (
                    f"Rank 1 is {top['start']:.1f}s ({int(round((top['score'] or 0) * 100))}% match)."
                    if top
                    else "No matches found."
                ),
                "engine": "Reasoning" if groq_active else "Nearest vector",
                "active": True,
            },
        ]
    return [
        {
            "id": "query_proc",
            "title": "Direct text encoding",
            "detail": f"Encoded “{query}” on this machine. No Groq request was sent.",
            "engine": "MiniLM",
            "active": True,
        },
        {
            "id": "index_scan",
            "title": "Flat L2 search",
            "detail": f"Ranked {indexed} stored embeddings by Euclidean distance.",
            "engine": "Local Flat L2",
            "active": True,
        },
        {
            "id": "scoring",
            "title": "Distance ranking",
            "detail": "Sorted by geometric distance. The score shown is 1 / (1 + distance).",
            "engine": "Local",
            "active": True,
        },
        {
            "id": "preferred",
            "title": "Nearest moment",
            "detail": (
                f"Closest vector is at {top['start']:.1f}s (distance {top['distance']:.3f})."
                if top and top.get("distance") is not None
                else "No matches found."
            ),
            "engine": "Nearest vector",
            "active": True,
        },
    ]


def _public(
    moment: dict,
    distance: float | None,
    score: float | None,
    preferred: bool,
    reasoning: str,
) -> dict:
    return {
        "id": moment["id"],
        "start": moment["start"],
        "end": moment["end"],
        "transcript": moment.get("transcript") or "",
        "caption": moment.get("caption") or "",
        "frame": moment.get("frame"),
        "kind": moment.get("kind") or "speech",
        "score": score,
        "distance": None if distance is None else round(float(distance), 3),
        "preferred": preferred,
        "reasoning": reasoning,
    }
