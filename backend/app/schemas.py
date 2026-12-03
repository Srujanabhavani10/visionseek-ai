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
    context: str = ""
    ai_mode: bool = False
    frame_count: int = 0
    segment_count: int = 0
    device: str = "cpu"


class MomentOut(BaseModel):
    id: str
    start: float
    end: float
    transcript: str = ""
    caption: str = ""
    frame_url: str | None = None
    kind: str
    score: float | None = None
    distance: float | None = None
    preferred: bool = False
    reasoning: str = ""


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


class WorkflowStepOut(BaseModel):
    id: str
    title: str
    detail: str = ""
    engine: str = ""
    active: bool = True


class SettingsOut(BaseModel):
    groq_configured: bool
    groq_key_masked: str = ""


class MomentListOut(BaseModel):
    video_id: str
    query: str = ""
    context: str = ""
    ai_mode: bool = False
    groq_active: bool = False
    workflow: list[WorkflowStepOut] = Field(default_factory=list)
    moments: list[MomentOut] = Field(default_factory=list)
