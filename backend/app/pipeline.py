"""Index one uploaded video into moments and embeddings."""

from __future__ import annotations

import logging

import numpy as np

from app import library, scenes, speech
from app.media_tools import MediaError, extract_audio, extract_frames, probe_duration
from app.moments import assemble_moments, moment_text
from app.remote import GroqError, caption_with_groq, read_key
from app.settings import WHISPER_DEVICE
from app.vectors import embed_texts, release_encoder

LOGGER = logging.getLogger("visionseek.pipeline")


def index_video(video_id: str, report) -> int:
    record = library.get_record(video_id)
    if record is None:
        raise KeyError(video_id)
    source = library.media_path(record)
    folder = library.folder_for(video_id)
    interval = float(record["frame_interval"])

    if record.get("source_url") and not source.is_file():
        report("preparing", "Downloading the video")
        from app.ingest import download_video

        saved, title = download_video(record["source_url"], folder)
        duration = probe_duration(saved)
        fields = {
            "media_name": saved.name,
            "duration": round(duration, 3),
            "filename": saved.name,
        }
        if title and record.get("title") in {"", "Linked video"}:
            fields["title"] = title
        library.update_record(video_id, **fields)
        record = library.get_record(video_id) or record
        source = library.media_path(record)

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

    described = _describe(video_id, record, frames, folder, report)
    moments = assemble_moments(transcript, described, interval)
    texts = [moment_text(moment) for moment in moments]
    texts = [text for text in texts if text.strip()]
    if len(texts) != len(moments):
        paired = [(moment, moment_text(moment)) for moment in moments]
        paired = [(moment, text) for moment, text in paired if text.strip()]
        moments = [moment for moment, _text in paired]
        texts = [text for _moment, text in paired]

    library.update_record(
        video_id,
        frame_count=len(frames),
        segment_count=len(transcript),
        device=WHISPER_DEVICE,
    )
    report("indexing", f"Embedding {len(moments)} moments")
    if texts:
        matrix = embed_texts(texts)
    else:
        matrix = np.zeros((0, 384), dtype=np.float32)
    np.save(library.embeddings_path(video_id), matrix)
    library.save_moments(video_id, moments)
    release_encoder()
    return len(moments)


def _describe(video_id: str, record: dict, frames: list[dict], folder, report) -> list[dict]:
    if not frames:
        report("captioning", "No frames to caption")
        return []
    api_key = read_key() if record.get("ai_mode") else ""
    if api_key:
        report("captioning", f"Groq vision is reading {len(frames)} frames")
        try:
            return caption_with_groq(
                frames,
                folder / "frames",
                api_key,
                record.get("context") or "",
                lambda message: report("captioning", message),
            )
        except GroqError:
            LOGGER.exception("Groq vision failed for %s", video_id)
            report("captioning", "Groq vision was unavailable, so local captions are being used")
    report("captioning", f"Captioning {len(frames)} frames on this machine")
    return scenes.caption_frames(frames, folder / "frames")


def failure_message(exc: Exception) -> str:
    if isinstance(exc, MediaError):
        return str(exc)
    return "Indexing failed. Check the server log for the model or media error."
