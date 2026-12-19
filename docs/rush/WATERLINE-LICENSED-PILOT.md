# 学ロ水路 / Waterline source-based edition

An original Learning Rogue cabinet and world built around the actual MIT Waternet gameplay primitives. No ROM, HEX, original Arduboy assets, or original level seeds/tables are bundled.

## Licensed source and boundaries

- [Waternet (Arduboy), Willems Davy](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/README.md), catalog `Puzzle/waternet.hex`.
- Exact pinned [rule file](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/source/waternet/src/level.cpp) blob `4a847324ada37edadb59fa7a978c5a6c3f258920`: all four cyclic shifts, rotation, reciprocal flood and completion run from unchanged source function bodies in `vendor/willems-waternet/rules.cpp`. The portable header and native browser adapter replace the machine dependencies.
- Exact [MIT © 2022 Willems Davy](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/LICENSE) notice blob `da8ede189b5fe253e55a6262f8fc9ec92b611172`, with source and browser binary.
- [Original input loop](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/source/waternet/src/game.cpp), [dimensions and campaign length](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/source/waternet/src/commonvars.h). D-pad uses native wrap and release; A releases exactly once. In ROTATE, A on a pipe rotates it; in SLIDE, A on an outside arrow moves that whole row/column cyclically; ROSLID has both. In SLIDE, pipe-body A and bezel corners do not count as moves. B opens quit confirmation, A resumes the identical board and cursor, B again returns to level select; replay begins with the same board. The outer arrows occupy original-size border cells. The fixed spring always sits in the board center, just as upstream.
- Upstream Arduboy2/Tones, EEPROM, original artwork, music, font, level generator, and ROM are not imported. The original author credits Simon Tatham's Net/Netslide concept; no Tatham source is included. Audio is intentionally not reproduced.
- The first three Normal ROTATE boards retain the independently authored prototype layouts. The remainder grow new connected trees with separate seedbeds, orchards, terraces, snowmelt beds, and reservoir profiles. Reversible scrambles guarantee solvability; this intentionally does not recreate the original numbered boards.

## Playable scope

- ROTATE / SLIDE / ROSLID.
- Very Easy / Easy / Normal / Hard / Very Hard, 25 levels in each track (375 total). ROTATE dimensions 5×5, 6×6, 7×7, 8×8, 10×8. Shift modes reserve the original outside-arrow ring, reducing each pipe dimension by two. Clearing unlocks the next stage only for the current track. Final-level completion is independently saved.
- Random is available in all three modes. It generates a new solvable board after every win; in the selector, left/right generates a different board. Quitting/replaying the same Random selection keeps its layout during the session. No Random stage grants numbered campaign unlocks.
- Standalone `WaterlinePilot` takes `renderDevice` for the common physical cabinet and monochrome-by-default `palette="original"` with optional `palette="pocket"`. Both physical A/B controls stay visible. The LCD displays a board on the left and moves plus connected tiles on the right. Keyboard, touch, pointer and Gamepad API inputs are available; no physical gamepad/device verification was performed.
- Existing prototype Normal unlocks are migrated, never used as grants for other tracks. Only per-track highest unlock/completion is persisted, not partial board state. No account/network required. This branch adds no launcher/encyclopedia/Rush-trial registration; the host must integrate this standalone component separately. No main or public change.

## Validation

`sh scripts/build-waterline-pilot.sh /tmp/waterline.wasm` rebuilds the production kernel without solving exports. Native tests enable `WATERLINE_TEST` for inverses of the generated scrambles and verify all 375 campaign stages plus Random over 24 seeds (9,864 completed puzzles); the production-WASM suite verifies the same rules through 1,197 complete input solutions over three seeds with identical state to the instrumented twin. A separate actual browser test uses no solver exports: rotate on desktop, slide on portrait touch, combined controls on landscape touch, and Random on compact portrait; it covers the real native cabinet, B cancel/restart, layout hit areas, palette color equality when switching back, next-stage save/restore and former prototype progress migration. These are deterministic/browser proofs, not physical gamepad or public rollout tests.
