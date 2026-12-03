"""FFmpeg helpers for duration, audio, and still frames."""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path


class MediaError(RuntimeError):
    """Raised when a local media tool cannot process a file."""


def ffmpeg_ready() -> bool:
    return shutil.which("ffmpeg") is not None and shutil.which("ffprobe") is not None


def _run(args: list[str]) -> subprocess.CompletedProcess[str]:
    flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
    return subprocess.run(
        args,
        capture_output=True,
        text=True,
        creationflags=flags,
        check=False,
    )


def probe_duration(video: Path) -> float:
    if not ffmpeg_ready():
        raise MediaError("Install FFmpeg and make sure ffmpeg and ffprobe are on PATH.")
    completed = _run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(video),
        ]
    )
    if completed.returncode != 0:
        message = completed.stderr.strip() or "FFprobe could not read that file."
        raise MediaError(message)
    try:
        duration = float(completed.stdout.strip())
    except ValueError as exc:
        raise MediaError("FFprobe did not return a duration.") from exc
    if duration <= 0:
        raise MediaError("The file has no playable duration.")
    return duration


def extract_audio(video: Path, wav_path: Path) -> bool:
    """Write 16 kHz mono PCM. Return False when the file has no audio stream."""
    wav_path.parent.mkdir(parents=True, exist_ok=True)
    completed = _run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "16000",
            "-c:a",
            "pcm_s16le",
            str(wav_path),
        ]
    )
    if completed.returncode != 0 or not wav_path.exists():
        wav_path.unlink(missing_ok=True)
        return False
    # A header-only WAV is not worth transcribing.
    if wav_path.stat().st_size <= 44:
        wav_path.unlink(missing_ok=True)
        return False
    return True


def _fps_filter(interval: float) -> str:
    if float(interval).is_integer():
        return f"fps=1/{int(interval)}"
    return f"fps={1 / interval:.6f}"


def extract_frames(video: Path, frame_dir: Path, interval: float) -> list[dict]:
    if not ffmpeg_ready():
        raise MediaError("Install FFmpeg and make sure ffmpeg and ffprobe are on PATH.")
    frame_dir.mkdir(parents=True, exist_ok=True)
    pattern = frame_dir / "frame_%04d.jpg"
    completed = _run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video),
            "-vf",
            _fps_filter(interval),
            "-q:v",
            "3",
            str(pattern),
        ]
    )
    if completed.returncode != 0:
        message = completed.stderr.strip() or "FFmpeg could not sample frames."
        raise MediaError(message)
    frames: list[dict] = []
    for index, path in enumerate(sorted(frame_dir.glob("frame_*.jpg"))):
        frames.append({"file": path.name, "time": round(index * interval, 3)})
    return frames
