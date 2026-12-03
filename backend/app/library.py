"""On-disk library of uploaded videos and their indexes."""

from __future__ import annotations

import json
import shutil
import threading
from datetime import datetime, timezone
from pathlib import Path

from app.settings import LIBRARY_DIR

_LOCK = threading.Lock()
_ID = r"^[a-f0-9]{32}$"
_FRAME = r"^frame_\d{4}\.jpg$"


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def valid_id(video_id: str) -> bool:
    import re

    return re.fullmatch(_ID, video_id) is not None


def valid_frame(name: str) -> bool:
    import re

    return re.fullmatch(_FRAME, name) is not None


def folder_for(video_id: str) -> Path:
    if not valid_id(video_id):
        raise KeyError(video_id)
    return LIBRARY_DIR / video_id


def _meta_path(video_id: str) -> Path:
    return folder_for(video_id) / "meta.json"


def write_record(record: dict) -> dict:
    path = _meta_path(record["id"])
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(record, indent=2), encoding="utf-8")
    temporary.replace(path)
    return record


def create_record(record: dict) -> dict:
    with _LOCK:
        return write_record(record)


def get_record(video_id: str) -> dict | None:
    if not valid_id(video_id):
        return None
    path = _meta_path(video_id)
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def update_record(video_id: str, **fields) -> dict:
    with _LOCK:
        record = get_record(video_id)
        if record is None:
            raise KeyError(video_id)
        record.update(fields)
        return write_record(record)


def list_records() -> list[dict]:
    if not LIBRARY_DIR.exists():
        return []
    records: list[dict] = []
    for entry in LIBRARY_DIR.iterdir():
        meta = entry / "meta.json"
        if meta.exists():
            records.append(json.loads(meta.read_text(encoding="utf-8")))
    records.sort(key=lambda item: item.get("created_at", ""), reverse=True)
    return records


def delete_record(video_id: str) -> None:
    with _LOCK:
        target = folder_for(video_id)
        if target.exists():
            shutil.rmtree(target)


def mark_interrupted() -> None:
    LIBRARY_DIR.mkdir(parents=True, exist_ok=True)
    for record in list_records():
        if record.get("status") not in {"ready", "failed"}:
            update_record(
                record["id"],
                status="failed",
                detail="",
                error="Indexing stopped because the server restarted.",
            )


def media_path(record: dict) -> Path:
    return folder_for(record["id"]) / record["media_name"]


def frame_path(video_id: str, frame_name: str) -> Path | None:
    if not valid_frame(frame_name):
        return None
    path = folder_for(video_id) / "frames" / frame_name
    if not path.is_file():
        return None
    return path


def moments_path(video_id: str) -> Path:
    return folder_for(video_id) / "moments.json"


def embeddings_path(video_id: str) -> Path:
    return folder_for(video_id) / "embeddings.npy"


def save_moments(video_id: str, moments: list[dict]) -> None:
    path = moments_path(video_id)
    path.write_text(json.dumps(moments), encoding="utf-8")


def load_moments(video_id: str) -> list[dict]:
    path = moments_path(video_id)
    if not path.exists():
        return []
    return json.loads(path.read_text(encoding="utf-8"))
