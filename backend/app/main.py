"""HTTP API for the VisionSeek library."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app import jobs, library, search
from app.media_tools import MediaError, ffmpeg_ready, probe_duration
from app.schemas import HealthOut, JobOut, MomentListOut, MomentOut, VideoOut
from app.settings import ALLOWED_SUFFIXES, DEFAULT_INTERVAL, LIBRARY_DIR, MAX_UPLOAD_BYTES

LOGGER = logging.getLogger("visionseek")
MEDIA_TYPES = {
    ".mp4": "video/mp4",
    ".m4v": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".mkv": "video/x-matroska",
}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    LIBRARY_DIR.mkdir(parents=True, exist_ok=True)
    library.mark_interrupted()
    yield
    jobs.shutdown()


app = FastAPI(title="VisionSeek AI", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _video_out(record: dict) -> VideoOut:
    return VideoOut(
        id=record["id"],
        title=record["title"],
        duration=float(record.get("duration") or 0),
        status=record["status"],
        error=record.get("error"),
        moment_count=int(record.get("moment_count") or 0),
        created_at=record["created_at"],
        frame_interval=float(record["frame_interval"]),
        job_id=record.get("job_id"),
        detail=record.get("detail") or "",
    )


def _require(video_id: str) -> dict:
    record = library.get_record(video_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Video not found.")
    return record


async def _store_upload(upload: UploadFile, destination: Path) -> None:
    size = 0
    destination.parent.mkdir(parents=True, exist_ok=True)
    try:
        with destination.open("wb") as handle:
            while True:
                chunk = await upload.read(1024 * 1024)
                if not chunk:
                    break
                size += len(chunk)
                if size > MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status_code=413,
                        detail="That file is larger than 700 MB.",
                    )
                handle.write(chunk)
    except HTTPException:
        destination.unlink(missing_ok=True)
        raise
    if size == 0:
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")


@app.get("/api/health", response_model=HealthOut)
def health() -> HealthOut:
    return HealthOut(
        status="ok",
        ffmpeg=ffmpeg_ready(),
        videos=len(library.list_records()),
    )


@app.get("/api/library", response_model=list[VideoOut])
def list_library() -> list[VideoOut]:
    return [_video_out(record) for record in library.list_records()]


@app.get("/api/library/{video_id}", response_model=VideoOut)
def read_video(video_id: str) -> VideoOut:
    return _video_out(_require(video_id))


@app.post("/api/library", response_model=VideoOut, status_code=201)
async def upload_video(
    file: UploadFile = File(...),
    frame_interval: float = Form(DEFAULT_INTERVAL),
) -> VideoOut:
    if not ffmpeg_ready():
        raise HTTPException(
            status_code=400,
            detail="Install FFmpeg and make sure ffmpeg and ffprobe are on PATH.",
        )
    original = Path(file.filename or "video.mp4").name
    suffix = Path(original).suffix.lower()
    if suffix not in ALLOWED_SUFFIXES:
        raise HTTPException(
            status_code=400,
            detail="Upload an mp4, mov, webm, mkv, or m4v file.",
        )
    interval = min(max(float(frame_interval), 1.0), 30.0)
    video_id = uuid4().hex
    folder = LIBRARY_DIR / video_id
    media_name = f"media{suffix}"
    destination = folder / media_name
    await _store_upload(file, destination)
    try:
        duration = probe_duration(destination)
    except MediaError as exc:
        library.delete_record(video_id)
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    title = Path(original).stem.strip() or "Untitled video"
    record = {
        "id": video_id,
        "title": title[:120],
        "filename": original,
        "media_name": media_name,
        "duration": round(duration, 3),
        "status": "queued",
        "error": None,
        "moment_count": 0,
        "created_at": library.utc_now(),
        "frame_interval": interval,
        "job_id": None,
        "detail": "Waiting to start",
    }
    library.create_record(record)
    jobs.launch(video_id)
    stored = library.get_record(video_id)
    return _video_out(stored or record)


@app.delete("/api/library/{video_id}", status_code=204)
def remove_video(video_id: str) -> None:
    record = _require(video_id)
    if record["status"] not in {"ready", "failed"}:
        raise HTTPException(status_code=409, detail="Wait until indexing finishes before deleting.")
    library.delete_record(video_id)


@app.get("/api/library/{video_id}/stream")
def stream_video(video_id: str) -> FileResponse:
    record = _require(video_id)
    path = library.media_path(record)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Media file is missing.")
    media_type = MEDIA_TYPES.get(path.suffix.lower(), "application/octet-stream")
    return FileResponse(path, media_type=media_type, filename=record.get("filename") or path.name)


@app.get("/api/library/{video_id}/frames/{frame_name}")
def read_frame(video_id: str, frame_name: str) -> FileResponse:
    _require(video_id)
    path = library.frame_path(video_id, frame_name)
    if path is None:
        raise HTTPException(status_code=404, detail="Frame not found.")
    return FileResponse(path, media_type="image/jpeg")


@app.get("/api/library/{video_id}/moments", response_model=MomentListOut)
def list_moments(video_id: str, q: str = "", limit: int = 8) -> MomentListOut:
    record = _require(video_id)
    if record["status"] != "ready":
        raise HTTPException(status_code=409, detail="This video is not indexed yet.")
    browsing = not q.strip()
    cap = 48 if browsing else min(max(limit, 1), 24)
    rows = search.search_moments(video_id, q, cap)
    moments = [
        MomentOut(
            id=row["id"],
            start=row["start"],
            end=row["end"],
            transcript=row["transcript"],
            caption=row["caption"],
            frame_url=(
                f"/api/library/{video_id}/frames/{row['frame']}" if row.get("frame") else None
            ),
            kind=row["kind"],
            score=row["score"],
        )
        for row in rows
    ]
    return MomentListOut(video_id=video_id, query=q.strip(), moments=moments)


@app.get("/api/jobs/{job_id}", response_model=JobOut)
def read_job(job_id: str) -> JobOut:
    job = jobs.snapshot(job_id)
    if job is not None:
        return JobOut(**job)
    for record in library.list_records():
        if record.get("job_id") == job_id:
            return JobOut(
                id=job_id,
                video_id=record["id"],
                status=record["status"],
                detail=record.get("detail") or "",
                error=record.get("error"),
            )
    raise HTTPException(status_code=404, detail="Job not found.")
