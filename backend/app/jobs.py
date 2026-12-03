"""Single-worker indexing queue."""

from __future__ import annotations

import logging
import threading
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from app import library
from app.pipeline import failure_message, index_video

LOGGER = logging.getLogger("visionseek.jobs")

_EXECUTOR = ThreadPoolExecutor(max_workers=1, thread_name_prefix="visionseek")
_JOBS: dict[str, dict] = {}
_GUARD = threading.Lock()


def snapshot(job_id: str) -> dict | None:
    with _GUARD:
        job = _JOBS.get(job_id)
        return dict(job) if job else None


def launch(video_id: str) -> str:
    job_id = uuid4().hex
    job = {
        "id": job_id,
        "video_id": video_id,
        "status": "queued",
        "detail": "Waiting to start",
        "error": None,
    }
    with _GUARD:
        _JOBS[job_id] = job
    library.update_record(video_id, job_id=job_id, status="queued", detail=job["detail"], error=None)
    _EXECUTOR.submit(_run, video_id, job_id)
    return job_id


def shutdown() -> None:
    _EXECUTOR.shutdown(wait=False, cancel_futures=True)


def _report(video_id: str, job_id: str, status: str, detail: str) -> None:
    with _GUARD:
        job = _JOBS.get(job_id)
        if job is not None:
            job["status"] = status
            job["detail"] = detail
    try:
        library.update_record(video_id, status=status, detail=detail, error=None)
    except KeyError:
        LOGGER.warning("Video %s disappeared while indexing", video_id)


def _run(video_id: str, job_id: str) -> None:
    try:
        count = index_video(
            video_id, lambda status, detail: _report(video_id, job_id, status, detail)
        )
        library.update_record(
            video_id,
            status="ready",
            detail=f"{count} moments ready",
            error=None,
            moment_count=count,
        )
        with _GUARD:
            job = _JOBS.get(job_id)
            if job is not None:
                job["status"] = "ready"
                job["detail"] = f"{count} moments ready"
    except Exception as exc:
        LOGGER.exception("Job %s failed", job_id)
        message = failure_message(exc)
        with _GUARD:
            job = _JOBS.get(job_id)
            if job is not None:
                job["status"] = "failed"
                job["detail"] = ""
                job["error"] = message
        try:
            library.update_record(video_id, status="failed", detail="", error=message)
        except KeyError:
            return
