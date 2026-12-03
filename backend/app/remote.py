"""Optional Groq vision captions and search reranking. The key stays on disk."""

from __future__ import annotations

import base64
import json
import urllib.error
import urllib.request
from pathlib import Path

from app.settings import DATA_DIR

VISION_MODEL = "qwen/qwen3.8-27b"
REASON_MODELS = ("openai/gpt-oss-120b", "qwen/qwen3.8-27b")
_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions"


class GroqError(RuntimeError):
    """The Groq request cannot continue with this key or model."""


def key_path() -> Path:
    return DATA_DIR / "groq_key.txt"


def read_key() -> str:
    path = key_path()
    if not path.is_file():
        return ""
    return path.read_text(encoding="utf-8").strip()


def write_key(value: str) -> None:
    path = key_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    cleaned = value.strip()
    if not cleaned:
        path.unlink(missing_ok=True)
        return
    path.write_text(cleaned, encoding="utf-8")


def masked_key(value: str) -> str:
    if len(value) > 8:
        return f"{value[:4]}...{value[-4:]}"
    return "Configured" if value else ""


def caption_with_groq(
    frames: list[dict],
    frame_dir: Path,
    api_key: str,
    context: str,
    progress,
) -> list[dict]:
    """Describe each sampled frame. Raises GroqError if the key is rejected."""
    noted: list[dict] = []
    total = len(frames)
    background = context.strip() or "None"
    for index, frame in enumerate(frames):
        progress(f"Groq vision is reading frame {index + 1} of {total}")
        image_path = frame_dir / frame["file"]
        encoded = base64.b64encode(image_path.read_bytes()).decode("ascii")
        prompt = (
            f"Video background: {background}\n"
            f"Timestamp: {frame['time']} seconds.\n"
            "Describe the exact action in this frame in one or two factual sentences, under 40 words. "
            "Include people, posture, and what they are doing."
        )
        try:
            text = _complete(
                api_key,
                VISION_MODEL,
                [
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {
                                "type": "image_url",
                                "image_url": {"url": f"data:image/jpeg;base64,{encoded}"},
                            },
                        ],
                    }
                ],
                max_tokens=90,
                temperature=0.2,
            )
            caption = " ".join(text.split())
        except GroqError:
            raise
        except Exception:
            caption = f"Frame at {frame['time']}s"
        noted.append({**frame, "caption": caption})
    return noted


def rerank(query: str, context: str, rows: list[dict], api_key: str) -> dict | None:
    """Ask Groq which candidate matches the query. Returns None if the call fails."""
    if len(rows) < 2 or not api_key:
        return None
    lines = []
    for index, row in enumerate(rows):
        text = _row_text(row)
        lines.append(f"[{index}] {row['start']:.1f}s: {text}")
    prompt = (
        "You rank moments inside one video.\n"
        f"Video context: {context.strip() or 'None'}\n"
        f"Search query: {query}\n\n"
        "Candidates:\n"
        + "\n".join(lines)
        + "\n\nPick the candidate that best matches the query. "
        'Reply with JSON only: {"best_index": 0, "reasoning": "one or two sentences"}'
    )
    messages = [{"role": "user", "content": prompt}]
    for model in REASON_MODELS:
        try:
            raw = _complete(api_key, model, messages, max_tokens=220, temperature=0.1, json_mode=True)
            return _parse_choice(raw, len(rows))
        except GroqError:
            raise
        except Exception:
            continue
    return None


def _row_text(row: dict) -> str:
    transcript = (row.get("transcript") or "").strip()
    caption = (row.get("caption") or "").strip()
    if transcript and caption:
        return f"{transcript} Visual: {caption}"
    return transcript or caption or "Untitled moment"


def _parse_choice(raw: str, count: int) -> dict | None:
    start = raw.find("{")
    end = raw.rfind("}")
    if start < 0 or end <= start:
        return None
    payload = json.loads(raw[start : end + 1])
    best = int(payload.get("best_index", 0))
    if best < 0 or best >= count:
        return None
    reasoning = str(payload.get("reasoning") or "").strip()
    return {"best_index": best, "reasoning": reasoning}


def _complete(
    api_key: str,
    model: str,
    messages: list[dict],
    max_tokens: int,
    temperature: float,
    json_mode: bool = False,
) -> str:
    body: dict = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "max_completion_tokens": max_tokens,
    }
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    request = urllib.request.Request(
        _ENDPOINT,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:300]
        if exc.code in {401, 403}:
            raise GroqError("Groq rejected the API key.") from exc
        raise RuntimeError(f"Groq returned {exc.code}: {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError("Could not reach Groq.") from exc
    content = payload["choices"][0]["message"].get("content") or ""
    return str(content).strip()
