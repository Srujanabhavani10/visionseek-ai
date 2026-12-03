"""API response shapes."""

from __future__ import annotations

from pydantic import BaseModel, Field


class VideoOut(BaseModel):
    id: str
    title: str
    duration: float
    status: str
    error: str | None = None
    moment_count: int = 0
    created_at: str
    frame_interval: float
    job_id: str | None = None
    detail: str = ""


class MomentOut(BaseModel):
    id: str
    start: float
    end: float
    transcript: str = ""
    caption: str = ""
    frame_url: str | None = None
    kind: str
    score: float | None = None


class JobOut(BaseModel):
    id: str
    video_id: str
    status: str
    detail: str = ""
    error: str | None = None


class HealthOut(BaseModel):
    status: str
    ffmpeg: bool
    videos: int


class MomentListOut(BaseModel):
    video_id: str
    query: str = ""
    moments: list[MomentOut] = Field(default_factory=list)
