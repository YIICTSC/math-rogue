# Academy Lantern Paths / 学園・灯旗の小径

Based on Fran J. Alvarez's [Pawn Path at the pinned release](https://github.com/franalvarez21/PawnPath/tree/2f9444ed24fd322a803f18c9fe090ad36877cffb), the exact GAKURO POCKET catalog entry `Puzzle/PawnPath.hex`. Original author copyright and complete conditions/disclaimer are in `vendor/pawn-path/LICENSE` and in the binary distribution's public license folder. This attribution does not imply endorsement. No original Arduboy ROM, original board arrays, drawings, sounds, fonts, or dependency was copied.

## Source-native behavior

- Exact BSD-3-Clause `Dungeon.h` methods power cardinal input and one-/two-use tiles, fixed ground, broken-tile falls, pickups, spikes, toggled goals, and the random-walker generator. Exact `Actions.h` controls HP and scores and advances the level.
- Exact non-rendered `Stats.h` code preserves eight lives, a 10-frame damage cooldown and score bounds. The browser loop uses the original 15 Hz and directional release edges. Standard solid and timer behavior are unchanged.
- ENDLESS uses the original walker/scaling functions and ends on zero lives or at the original 999 limit. A bounded 128-try loop replaces the sketch's recursive generation retries; in the exceptional case no valid board is created, it uses a new playable ADVANCE starter board. Each attempt is otherwise in the source order. Browser break/fall draws directly from native tile state.
- CLASSIC (21 playable levels) has no spikes, health pickups or board restores. ADVANCE (15 playable levels) includes all three on distinct levels. These match the actual thresholds in `Game.h`/`Game.cpp`, rather than the unused bulk map table. Their new board layouts are intentionally not copies. Native input traces complete all **36** levels. The boards use the same source logic, including turning a previously lit flag back off.
- After A starts an actual stage, the Rush trial uses a short first CLASSIC stage with three flags and advances only on a real clear. The full version keeps the mode selection, health, high-score rules and multi-stage run. On the public Pocket wrapper A starts/confirms and B pauses/resumes, polled through the D-pad and turn edges. The source's internal A/B constant nomenclature for menu confirm/pause is reversed; we preserve the physical behavior observed in GAKURO POCKET rather than silently relabeling buttons. The menu engine and artwork are new. Black/white or Pocket tints never reset gameplay.
- Original public observations: [ENDLESS movement/scoring/pause](https://github.com/YIICTSC/math-rogue/actions/runs/50450047015) and [physical mode-selection text](https://github.com/YIICTSC/math-rogue/actions/runs/50450335106). The original CLASSIC/ADVANCE *board gameplay* was not established by those captures; the two new full campaigns are validated against the pinned code and their own native simulations.

## Build & tests

```sh
PAWN_NATIVE=1 sh scripts/build-pocket-pawn-path.sh /tmp/pawn-path-native
sh scripts/build-pocket-pawn-path.sh /tmp/pawn-path.wasm
cmp /tmp/pawn-path.wasm public/arcade/pawn-path/core.wasm
node scripts/test-pocket-pawn-path.mjs /tmp/pawn-path-native /tmp/pawn-path.wasm
node scripts/test-pocket-pawn-path-browser.mjs
```

The optional third argument of the native test is a local checkout of the pinned upstream root. It confirms raw line equality against the manifest, in addition to stored SHA-256. [Source-core proof](https://github.com/YIICTSC/math-rogue/actions/runs/50450575019) checks all 36 routes, map transitions, original Endless layouts, and 6,050 native ↔ WASM snapshots. Browser captures run real WASM in an isolated local console, not in main's game selector or on physical devices. This candidate does not register Rush modes, publish a preview, or deploy.
