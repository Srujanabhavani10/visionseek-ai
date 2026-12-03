"""Runtime paths and model choices."""

from __future__ import annotations

import os
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = Path(os.environ.get("VISIONSEEK_DATA", BACKEND_ROOT / "data"))
LIBRARY_DIR = DATA_DIR / "library"

MAX_UPLOAD_BYTES = 700 * 1024 * 1024
ALLOWED_SUFFIXES = {".mp4", ".mov", ".webm", ".mkv", ".m4v"}

WHISPER_MODEL = os.environ.get("VISIONSEEK_WHISPER_MODEL", "base")
WHISPER_DEVICE = os.environ.get("VISIONSEEK_WHISPER_DEVICE", "cpu")
WHISPER_COMPUTE = os.environ.get("VISIONSEEK_WHISPER_COMPUTE", "int8")
CAPTION_MODEL = os.environ.get(
    "VISIONSEEK_CAPTION_MODEL", "Salesforce/blip-image-captioning-base"
)
EMBED_MODEL = os.environ.get(
    "VISIONSEEK_EMBED_MODEL", "sentence-transformers/all-MiniLM-L6-v2"
)
DEFAULT_INTERVAL = 5.0
