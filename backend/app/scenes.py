"""Natural-language captions for sampled frames."""

from __future__ import annotations

import gc
from pathlib import Path

from app.settings import CAPTION_MODEL


def caption_frames(frames: list[dict], frame_dir: Path) -> list[dict]:
    if not frames:
        return []
    import torch
    from PIL import Image
    from transformers import BlipForConditionalGeneration, BlipProcessor

    processor = BlipProcessor.from_pretrained(CAPTION_MODEL)
    model = BlipForConditionalGeneration.from_pretrained(CAPTION_MODEL)
    model.eval()
    noted: list[dict] = []
    try:
        for frame in frames:
            image = Image.open(frame_dir / frame["file"]).convert("RGB")
            inputs = processor(images=image, return_tensors="pt")
            with torch.no_grad():
                tokens = model.generate(**inputs, max_new_tokens=30)
            caption = processor.decode(tokens[0], skip_special_tokens=True).strip()
            noted.append({**frame, "caption": caption})
        return noted
    finally:
        del model
        del processor
        gc.collect()
