"""Speech-to-text with timestamps."""

from __future__ import annotations

import gc
import wave
from pathlib import Path

import numpy as np

from app.settings import WHISPER_COMPUTE, WHISPER_DEVICE, WHISPER_MODEL


def _load_pcm(wav_path: Path) -> np.ndarray:
    """Read the 16 kHz mono WAV produced by FFmpeg."""
    with wave.open(str(wav_path), "rb") as handle:
        channels = handle.getnchannels()
        rate = handle.getframerate()
        width = handle.getsampwidth()
        frames = handle.readframes(handle.getnframes())
    if channels != 1 or rate != 16000 or width != 2:
        raise RuntimeError("Expected 16 kHz mono 16-bit audio.")
    return np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0


def transcribe(wav_path: Path) -> list[dict]:
    from faster_whisper import WhisperModel

    model = WhisperModel(
        WHISPER_MODEL,
        device=WHISPER_DEVICE,
        compute_type=WHISPER_COMPUTE,
    )
    try:
        audio = _load_pcm(wav_path)
        limit = len(audio) / 16000
        segments, _info = model.transcribe(
            audio,
            vad_filter=True,
            beam_size=1,
        )
        rows: list[dict] = []
        for segment in segments:
            text = segment.text.strip()
            if not text:
                continue
            start = min(max(float(segment.start), 0.0), limit)
            end = min(max(float(segment.end), start + 0.2), limit)
            rows.append({"start": start, "end": end, "text": text})
        return rows
    finally:
        del model
        gc.collect()
