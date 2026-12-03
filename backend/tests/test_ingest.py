"""URL checks for linked videos. These tests do not download anything."""

from __future__ import annotations

import unittest

from app.ingest import validate_video_url
from app.media_tools import MediaError


class UrlTests(unittest.TestCase):
    def test_rejects_local_and_private_targets(self) -> None:
        for url in (
            "file:///C:/video.mp4",
            "http://localhost/video.mp4",
            "http://127.0.0.1/video.mp4",
            "http://10.1.1.1/video.mp4",
            "http://192.168.0.8/video.mp4",
        ):
            with self.assertRaises(MediaError):
                validate_video_url(url)

    def test_rejects_a_missing_host(self) -> None:
        with self.assertRaises(MediaError):
            validate_video_url("https://")


if __name__ == "__main__":
    unittest.main()
