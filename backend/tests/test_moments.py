"""Moment assembly does not need the speech or vision models."""

from __future__ import annotations

import unittest

from app.moments import assemble_moments, moment_text


class AssembleTests(unittest.TestCase):
    def test_speech_picks_up_the_nearest_caption(self) -> None:
        speech = [{"start": 0.4, "end": 2.0, "text": "boats in the harbour"}]
        scenes = [{"file": "frame_0001.jpg", "time": 0.0, "caption": "a red boat"}]
        moments = assemble_moments(speech, scenes, 4)
        self.assertEqual(len(moments), 1)
        self.assertEqual(moments[0]["transcript"], "boats in the harbour")
        self.assertEqual(moments[0]["caption"], "a red boat")
        self.assertEqual(moments[0]["kind"], "mixed")
        self.assertIn("harbour", moment_text(moments[0]))
        self.assertIn("red boat", moment_text(moments[0]))

    def test_silent_frames_remain_searchable(self) -> None:
        scenes = [{"file": "frame_0002.jpg", "time": 4.0, "caption": "an empty platform"}]
        moments = assemble_moments([], scenes, 4)
        self.assertEqual(moments[0]["kind"], "scene")
        self.assertEqual(moments[0]["caption"], "an empty platform")
        self.assertFalse(moments[0]["transcript"])

    def test_blank_inputs_produce_nothing(self) -> None:
        self.assertEqual(assemble_moments([], [], 4), [])


if __name__ == "__main__":
    unittest.main()
