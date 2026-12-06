import runpy
import unittest
from pathlib import Path

module = runpy.run_path(Path(__file__).with_name("irodori-enemy-rf.py"))
plan_batch = module["plan_batch"]
selected_utterances = module["selected_utterances"]
CONFIG = {"mode": "pending", "max_speakers": 4, "retry_slots": 1}


class BatchPlanning(unittest.TestCase):
    def setUp(self):
        self.groups = {x: [{"id": x + "-spawn"}, {"id": x + "-defeat"}] for x in "ABCDEFG"}

    def plan(self, accepted=(), attempted=()):
        return plan_batch(self.groups, CONFIG, {"accepted": dict.fromkeys(accepted), "attempts": dict.fromkeys(attempted)})

    def test_daily_work_advances_despite_repeat_miss(self):
        accepted = ["A-spawn", "B-spawn", "B-defeat"]
        attempted = ["A-defeat-r4-0", "A-defeat-r4-1", "B-spawn-r1-0", "A-defeat-r3-0"]
        self.assertEqual(self.plan(accepted, attempted), [("C", 0), ("D", 0), ("E", 0), ("A", 5)])
        accepted.extend(x + suffix for x in "CDE" for suffix in ("-spawn", "-defeat"))
        self.assertEqual(self.plan(accepted, attempted + ["A-defeat-r5-0"]),
                         [("F", 0), ("G", 0), ("A", 6)])

    def test_failed_reference_counts_as_attempt_and_retries_rotate(self):
        attempts = ["A-ref-r0-0", "A-ref-r1-0", "B-ref-r0-0"]
        self.assertEqual(self.plan(attempted=attempts), [("C", 0), ("D", 0), ("E", 0), ("B", 1)])

    def test_fills_slots_with_new_work_or_retries(self):
        self.assertEqual(self.plan(), [("A", 0), ("B", 0), ("C", 0), ("D", 0)])
        self.assertEqual(self.plan(attempted=[x + "-ref-r0-0" for x in self.groups]),
                         [("A", 1), ("B", 1), ("C", 1), ("D", 1)])

    def test_bounded_manual_utterances_and_legacy_group(self):
        config = {"mode": "manual", "speakers": ["A", "B"], "round": 2, "utterances": ["A-spawn", "B-defeat"]}
        self.assertEqual(selected_utterances(self.groups, config), {"A-spawn", "B-defeat"})
        self.assertIsNone(selected_utterances(self.groups, CONFIG))
        for value in [[], None, ["A-spawn", "A-spawn"], ["A-spawn"], ["C-spawn", "B-defeat"]]:
            with self.subTest(value=value), self.assertRaises(AssertionError):
                selected_utterances(self.groups, dict(config, utterances=value))

    def test_completed_manifest_does_nothing_and_manual_mode_is_preserved(self):
        self.assertEqual(self.plan(accepted=[row["id"] for group in self.groups.values() for row in group]), [])
        self.assertEqual(plan_batch(self.groups, {"speakers": ["A"], "round": 5}, {}), [("A", 5)])


if __name__ == "__main__":
    unittest.main()
