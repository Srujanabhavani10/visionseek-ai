"""Turn transcripts and frame captions into searchable moments."""

from __future__ import annotations

from uuid import uuid4


def moment_text(moment: dict) -> str:
    parts: list[str] = []
    transcript = (moment.get("transcript") or "").strip()
    caption = (moment.get("caption") or "").strip()
    if transcript:
        parts.append(transcript)
    if caption:
        parts.append(f"Scene: {caption}")
    return ". ".join(parts)


def assemble_moments(
    speech: list[dict],
    scenes: list[dict],
    interval: float,
) -> list[dict]:
    """Pair each spoken segment with the nearest frame caption.

    Frames that never attach to speech stay as visual-only moments, so a
    silent stretch can still be found from what is on screen.
    """
    window = max(interval, 2.0)
    used: set[int] = set()
    moments: list[dict] = []

    for segment in speech:
        start = float(segment["start"])
        end = max(float(segment["end"]), start + 0.2)
        nearest: int | None = None
        nearest_gap = window + 1
        for index, scene in enumerate(scenes):
            gap = abs(float(scene["time"]) - start)
            if gap < nearest_gap:
                nearest = index
                nearest_gap = gap

        caption = ""
        frame = None
        if nearest is not None:
            frame = scenes[nearest].get("file")
            if nearest_gap <= window:
                caption = (scenes[nearest].get("caption") or "").strip()
                used.add(nearest)

        text = (segment.get("text") or "").strip()
        if not text and not caption:
            continue
        moments.append(
            {
                "id": uuid4().hex[:12],
                "start": round(start, 3),
                "end": round(end, 3),
                "transcript": text,
                "caption": caption,
                "frame": frame,
                "kind": "mixed" if text and caption else "speech",
            }
        )

    for index, scene in enumerate(scenes):
        if index in used:
            continue
        caption = (scene.get("caption") or "").strip()
        if not caption:
            continue
        start = float(scene["time"])
        moments.append(
            {
                "id": uuid4().hex[:12],
                "start": round(start, 3),
                "end": round(start + interval, 3),
                "transcript": "",
                "caption": caption,
                "frame": scene.get("file"),
                "kind": "scene",
            }
        )

    moments.sort(key=lambda item: (item["start"], item["id"]))
    return moments
