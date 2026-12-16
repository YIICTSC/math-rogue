# Irodori pending-wave release gate

This is a read-only verifier, not an approval decision or a workflow that runs on the production branch. No accepted wave is provided by this change. Do not merge the generating PR (#191).

## Inputs from independent review

- Canonical 900-row RF catalog, from the pinned production manifest (the verifier pins the hash recorded by release #275).
- An independently produced JSON report with `approved` rows, one actual approval per ID. Its exact SHA-256 is supplied in the wave manifest. The verifier cannot determine reviewer identity or acting quality: record the independent review's decision and provenance before forming a wave.
- Once approved only, on a branch based on the exact latest main SHA, stage the adopted OGGs and `docs/irodori-enemy-release-approved-wave.json`. That manifest has `schema:1`, `baseCommit`, `productionCommit` (40-character git SHAs), `catalogSha256` and `approvalReportSha256`, and `approved`. Every approved row is the identical report row: `id`, canonical `path`, `oldSha256` (OGG in base), `newSha256` (approved encoded bytes), `rawSha256` (ear-reviewed raw candidate), `decision:"passed"`, `reviewEvidence` (artifact/path reference without spaces), and `runtimeCapMs`. Do not record pending, unknown, or failed rows. Prior approvals from the 580 wave and their manifest must stay untouched.
- Standard cap is 2600 ms; all current App.tsx humanoid enemy voice callers pass 2600. Vacation mode is clamped to at least 7500 ms by `audioService.playHumanoidEnemyVoice`, so it is checked against 7500. Check these independent constants against current source when rebasing; a label in an approval file cannot raise them.

## Run manually before opening the audio-only check PR

```sh
python3 -B scripts/test-irodori-enemy-wave.py
python3 -B scripts/verify-irodori-enemy-wave.py \
 --base <40-char-main-sha> --head <40-char-prepared-head-sha> \
 --catalog /read-only/irodori-enemy-rf-manifest.json \
 --approval-report /read-only/independent-approved.json \
 --support scripts/verify-irodori-enemy-wave.py \
 --support scripts/test-irodori-enemy-wave.py \
 --support docs/irodori-enemy-wave-gate.md
```

Only list support files actually differing against base. If a later authorized read-only PR check adds `.github/workflows/irodori-enemy-wave.yml`, add its `--support` flag. Do not add job that can synthesize, publish, or write to the branch. Exact base must be a direct ancestry of head. If main moved, recompute wave base/hash evidence and retest. ffprobe and ffmpeg must be available; the verifier only uses pipes (no synthesized files, side-effect-free). Run game browser routing separately: regular and vacation voices both editions; OGG loads first, no WAV fallback; confirm sound follows settings and does not clip. Do not infer all 320 are ready from generated raw assets alone.
