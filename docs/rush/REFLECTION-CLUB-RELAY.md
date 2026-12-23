# Reflection Club Relay / 反射クラブ・往復パス

Eight authored full courts and one short trial. Left/right selects which paddle
to move with up/down. A returns only from the left, B only from the right.
A held correct-side input at a real contact can launch a ball back. Off-centre
hits change the angle. Faster consecutive contacts eventually hit a speed cap.
A leg counts only if the ball crosses an open central aperture then physically
reaches the opposite paddle at the right position with the correct return held.
Touching or crossing the final gate without receiving does not unlock anything.

Short goal (ja/en/kana):
- 左右の台で返し、中央ゲートを3回通そう。
- Return from both paddles and cross the middle gate three times.
- さゆうの だいで かえし、まんなかの ゲートを 3かい とおろう。

Time trial: 12s host deadline, no second native countdown. In Jikkuri the
ball may remain on its serve mark indefinitely; real flight and missed-plate
outcomes still happen after serving. Full mode is untimed, begins with 3 chances,
uses local best/stage save `learning-rogue:reflection-club-relay:v1` and only
stores a new stage after a genuine completion. Full stage one earns 201 on a
perfect rally; first normal/untimed short clear earns 188 and needs 4 real
contacts (the initial reflection plus 3 qualifying receivings).

Registration handoff (do not land these independently ahead of the parent wave):
- Key `gym/pocket-reflection-club-relay`, subject Sports, 12 seconds, chapter 8.
- Wire `ReflectionClubRelay` into `LicensedPocketGame` with native frame/audio,
  onTrialEnd/onPlayable/onScore and actual host`untimedTrial`, not just paused.
- Three exact objective variants above; local-only audio, old BGM silence during
  the match and normal return, same save and master sound controls.
- Add SOURCE/COPYING/BUILD to dist notices and include core in Android manifest.
- Add `relayThumbRecipe` to the recent authentic screenshot registry. Capture
  only with real short first return and aperture hit; preserve this 2:1 screen.
- Add positive touch/keyboard, gate-only/idle/actual loss negative, first full save
  -> reload stage 2, and genuinely delayed Jikkuri into the wave's host gates.

Verification at checkpoint: native JIT and real packaged WASM agree on all 25
fields at 37,949 transitions (55 scenarios); no external imports. The source was
read on a read-only computer. The larger browser chassis/thumbnail capture and
new wave registration have not yet run.

The shipped 256 × 128 WebP is the Chromium screenshot's actual 128 × 64 LCD
scaled with nearest-neighbor. Capture at the first real return and aperture
crossing, before receiving the other side. Two separate Chromium runs
produced the same SHA-256:
`172c378dbb4d6c16f7e5b7f4abb9b5c6f5ae74d6cb82c461f83f0cd8341134cc`.
Browser proof: `scripts/test-reflection-club-relay-browser.mjs`. Capture-only
runs accept `RELAY_THUMB_ONLY=1` and a `RELAY_PROOF` output directory.
