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


class ReferenceAnchors(unittest.TestCase):
    def setUp(self):
        self.groups = {speaker: [
            {"id": speaker+"-spawn", "action": "spawn"},
            {"id": speaker+"-defense", "action": "defense"},
            {"id": speaker+"-attack", "action": "attack"},
        ] for speaker in ("A", "B", "C", "D", "ENEMY_VACATION_HS_02")}
        self.cfg = {"mode": "manual", "speakers": ["A"], "reference_anchors": {"A": "A-defense"},
                    "round": 2, "attempts": 1, "utterances": ["A-attack"]}
        self.ledger = {"accepted": {}, "references": {}, "attempts": {}}

    def test_reference_is_canonical_and_independent_of_scope(self):
        module["validate_reference_anchors"](self.groups, self.cfg)
        self.assertEqual(selected_utterances(self.groups, self.cfg), {"A-attack"})
        self.assertEqual(module["reference_anchor"]("A", self.groups["A"], self.cfg)["id"], "A-defense")
        module["validate_scoped_reference_readiness"](self.groups, self.cfg, self.ledger)

    def test_legacy_default_spawn_and_existing_special_defense(self):
        self.assertEqual(module["reference_anchor"]("B", self.groups["B"], self.cfg)["id"], "B-spawn")
        special = "ENEMY_VACATION_HS_02"
        self.assertEqual(module["reference_anchor"](special, self.groups[special], {})["id"], special+"-defense")

    def test_invalid_unknown_cross_speaker_unscoped_and_oversize(self):
        for patch in [
            {"reference_anchors": {"A": "B-defense"}}, {"reference_anchors": {"B": "B-defense"}},
            {"reference_anchors": {"A": "unknown"}}, {"reference_anchors": []}, {"reference_anchors": {}},
            {"mode": "pending"}, {"attempts": 2}, {"utterances": None},
            {"speakers": list("ABCD"), "reference_anchors": {s:s+"-defense" for s in "ABCD"},
             "utterances": [s+"-attack" for s in "ABCD"]},
        ]:
            with self.subTest(patch=patch), self.assertRaises(AssertionError):
                module["validate_reference_anchors"](self.groups, dict(self.cfg, **patch))

    def test_missing_or_unusable_reference_remains_blocked(self):
        legacy = {key:value for key,value in self.cfg.items() if key != "reference_anchors"}
        with self.assertRaisesRegex(AssertionError, "No approved or explicitly planned reference"):
            module["validate_scoped_reference_readiness"](self.groups, legacy, self.ledger)
        with self.assertRaisesRegex(AssertionError, "Cannot alter a used reference"):
            module["validate_scoped_reference_readiness"](self.groups, self.cfg, dict(self.ledger, accepted={"A-spawn": {}}))
        with self.assertRaisesRegex(AssertionError, "Reference seed already tried"):
            module["validate_scoped_reference_readiness"](self.groups, self.cfg, dict(self.ledger, attempts={"A-ref-r2-0": {}}))

    def test_reference_trial_cannot_repeat_failed_utterance_seed(self):
        ledger = dict(self.ledger, references={"A": {"sha256": "stored"}}, attempts={"A-attack-r2-0": {}})
        with self.assertRaisesRegex(AssertionError, "Utterance seed already tried"):
            module["validate_scoped_reference_readiness"](self.groups, self.cfg, ledger)
        module["validate_scoped_reference_readiness"](self.groups, self.cfg, dict(ledger,accepted={"A-attack": {}}))

    def test_passing_reference_always_allows_existing_scoped_job(self):
        ledger = dict(self.ledger, references={"A": {"sha256": "stored"}}, attempts={"A-ref-r2-0": {}})
        module["validate_scoped_reference_readiness"](self.groups, self.cfg, ledger)
        legacy = {key:value for key,value in self.cfg.items() if key != "reference_anchors"}
        module["validate_scoped_reference_readiness"](self.groups, legacy, ledger)


if __name__ == "__main__":
    unittest.main()
