"""FFmpeg duration and frame sampling against a generated clip."""

from __future__ import annotations

import os
import subprocess
import tempfile
import unittest
from pathlib import Path

from app.media_tools import extract_frames, ffmpeg_ready, probe_duration


def _sample_clip(destination: Path) -> None:
    flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
    completed = subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "testsrc=size=320x180:rate=10:duration=2",
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=440:duration=2",
            "-shortest",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            str(destination),
        ],
        capture_output=True,
        text=True,
        creationflags=flags,
        check=False,
    )
    if completed.returncode != 0:
        raise RuntimeError(completed.stderr)


class MediaTests(unittest.TestCase):
    def test_probe_and_frames(self) -> None:
        if not ffmpeg_ready():
            self.skipTest("ffmpeg is not installed")
        with tempfile.TemporaryDirectory() as temporary:
            clip = Path(temporary) / "clip.mp4"
            _sample_clip(clip)
            duration = probe_duration(clip)
            self.assertGreater(duration, 1.5)
            frames = extract_frames(clip, Path(temporary) / "frames", 1)
            self.assertGreaterEqual(len(frames), 2)
            self.assertEqual(frames[0]["file"], "frame_0001.jpg")
            self.assertEqual(frames[0]["time"], 0.0)


if __name__ == "__main__":
    unittest.main()
