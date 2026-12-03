"""Index one uploaded video into moments and embeddings."""

from __future__ import annotations

import logging

import numpy as np

from app import library, scenes, speech
from app.media_tools import MediaError, extract_audio, extract_frames
from app.moments import assemble_moments, moment_text
from app.vectors import embed_texts, release_encoder

LOGGER = logging.getLogger("visionseek.pipeline")


def index_video(video_id: str, report) -> int:
    record = library.get_record(video_id)
    if record is None:
        raise KeyError(video_id)
    source = library.media_path(record)
    folder = library.folder_for(video_id)
    interval = float(record["frame_interval"])

    report("preparing", "Reading audio and choosing frames")
    wav_path = folder / "audio.wav"
    has_audio = extract_audio(source, wav_path)
    frames = extract_frames(source, folder / "frames", interval)

    transcript: list[dict] = []
    if has_audio:
        report("transcribing", "Transcribing speech")
        try:
            transcript = speech.transcribe(wav_path)
        except Exception:
            LOGGER.exception("Transcription failed for %s", video_id)
            raise
    else:
        report("transcribing", "No audio stream found, skipping speech")

    report("captioning", f"Captioning {len(frames)} frames")
    described = scenes.caption_frames(frames, folder / "frames") if frames else []
    moments = assemble_moments(transcript, described, interval)
    texts = [moment_text(moment) for moment in moments]
    texts = [text for text in texts if text.strip()]
    if len(texts) != len(moments):
        paired = [(moment, moment_text(moment)) for moment in moments]
        paired = [(moment, text) for moment, text in paired if text.strip()]
        moments = [moment for moment, _text in paired]
        texts = [text for _moment, text in paired]

    report("indexing", f"Embedding {len(moments)} moments")
    if texts:
        matrix = embed_texts(texts)
    else:
        matrix = np.zeros((0, 384), dtype=np.float32)
    np.save(library.embeddings_path(video_id), matrix)
    library.save_moments(video_id, moments)
    release_encoder()
    return len(moments)


def failure_message(exc: Exception) -> str:
    if isinstance(exc, MediaError):
        return str(exc)
    return "Indexing failed. Check the server log for the model or media error."
