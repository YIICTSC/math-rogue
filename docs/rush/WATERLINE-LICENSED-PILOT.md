# Waterline licensed ROTATE pilot

This is an independent prototype, not a complete release of every Waternet mode.

## Licensed source and dependency boundary

- [Waternet (Arduboy), Willems Davy](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/README.md), catalog `Puzzle/waternet.hex`.
- Exact pinned [`source/waternet/src/level.cpp`](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/source/waternet/src/level.cpp) blob `4a847324ada37edadb59fa7a978c5a6c3f258920`. These source function bodies are imported: `moveBlockDown`, `moveBlockUp`, `moveBlockRight`, `moveBlockLeft`, `rotateBlock`, `handleConnectPoint`, `updateConnected`, `isLevelDone`. The original closed-side masks, rotations, reciprocal flood, and completion condition are authoritative.
- Exact [MIT text © 2022 Willems Davy](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/LICENSE) blob `da8ede189b5fe253e55a6262f8fc9ec92b611172` is included with the source and the browser kernel.
- The [original game loop](https://github.com/joyrider3774/waternet_arduboy/blob/2f5e8ce47f9bb292a8c30fdf04f91988f0c2a300/source/waternet/src/game.cpp) uses released edges: D-pad wraps in ROTATE, A performs one rotation and increments moves on release, B opens a quit confirmation, A resumes unchanged, a second B leaves. The browser adapter preserves those observed controls and exact rule evaluation, not the old machine runtime.
- No Arduboy2, ArduboyTones, EEPROM, original Cabi art, font, music, bitmaps, generator or cartridge files are bundled. Minimal portable globals and memmove-compatible byte shifting replace the machine-only header. Generated WASM has zero external imports. The upstream implementation credits Tatham's Net/Netslide concept; this pilot uses no Tatham code.
- The independent seedbeds, vertical terraces and spiral spring boards are new 7×7 authored trees. Each holds 48 reciprocal edges, the water source in the center, and new deterministic reversible scrambles. The three available stages/unlocks and new browser title/menu are not representations of all original Waternet levels or levels reproduced from the cartridge.

## Usable scope

A moves through START → ROTATE → NORMAL → LEVEL. Use the D-pad to move focus and release A to rotate one cell. Successfully connecting every tile from the source advances the pilot stage with A. Highest unlocked stage is saved locally. B then A leaves pipes, move count and pointer unchanged; B twice returns to level select, and restarting a stage deliberately resets its deterministic board. Both physical A/B slots stay visible on the optional common cabinet; left board/right status remain visible in all play layouts. The default original palette is monochrome; optional `palette="pocket"` adds dark slate and mint water without changing tile forms or state. The browser module has no launcher registration in this branch; a host can inject its shared cabinet through the same native slot contract.

**Not implemented in this pilot**: selectable SLIDE or ROSLID modes, other difficulty sizes, original game's full level/progress/profile library, or its audio. The four cyclic shift primitives remain in licensed source and are verified natively in both directions; the browser ROTATE build does not expose them. No claim of original ROM bit compatibility or a complete re-release.

## Reproduction

`sh scripts/build-waterline-pilot.sh /tmp/waterline.wasm` rebuilds and checks 384 complete source-WASM solutions (three new boards × 128 seeds), including true A release, cursor wrap, B confirmation and saved unlocks. Native smoke test links only `vendor/willems-waternet/{rules,adapter,smoke}.cpp`. `node scripts/test-waterline-browser-pilot.mjs /tmp/waterline.wasm` drives actual keyboard/Touch events through the native cabinet and checks a visible finish, next level, reload/unlock, color equality on return, and 1280×800 / 390×844 / 568×320 / 320×568 bounds. Physical hardware, real public routes and later modes are outside this branch.
