# Breakout‑V direct-source pilot

This candidate is independent of earlier Pocket-inspired rounds and the Hopper first pilot. Not registered in main. Cartridge catalog entry `Action/Breakout-v.hex` is **Breakout‑V by boochow**, not ArduBreakout.

## Original code
Original source: [boochow/breakout-v at ef2570848c8b49373d887a5f67f716003eacb56d](https://github.com/boochow/breakout-v/tree/ef2570848c8b49373d887a5f67f716003eacb56d). [MIT notice](https://github.com/boochow/breakout-v/blob/ef2570848c8b49373d887a5f67f716003eacb56d/LICENSE) is reproduced verbatim in `vendor/breakout-v/LICENSE` and the portable public credits path. Copyright (c) 2016 boochow. `Breakout-v.core.inc` concatenates only exact source spans listed in `source-manifest.json`, preserving bytes and line endings. It retains the author's complete ball, blocks, control, scoring, life and round progression functions. It omits the original board stack, routines derived from Arduboy drawing code, glcdfont, ROM, display resources, and actual audio.

Before native/WASM builds one only declaration is padded with a zero sentinel because a boundary probe from the right edge can produce unused block index 50 in the source. The 50 legal slots, all branching functions and game loop remain the original C++. The host binds native button/frame flags and dispatches newly authored optional UI sound effects, not the author's sound constants. The resulting freestanding browser binary imports nothing.

The published GAKURO POCKET reference was independently played in test run #50446479735, including actual 90-degree LCD layout, upward/downward paddle limits, release holding position, an A start, initial five dots with losses, and real brick hits/scoring. The native author's README and start logic provide the 30/60 Hz speed chord, demo, and no-sound startup; a speed-choice screen was not observed in the published original. The web host exposes these startup options explicitly.

The web's default 128×64 cabinet preserves the original display orientation (racket left, bricks right); use ↑ / ↓. Optionally display the same field upright with left/right, without changing actual collision state, timing, or brick geometry. The new art, UI colors, pause menu, and labels are Learning Rogue host work. The full game preserves five balls, thirty ticks of replacement wait, row-weighted points, and automatic new board once the clear and safe-motion conditions occur.

## Reproduce
- `BREAKOUT_NATIVE=1 sh scripts/build-pocket-breakout-v.sh /tmp/breakout-v-native`
- `sh scripts/build-pocket-breakout-v.sh /tmp/breakout-v-core.wasm` with a host-provisioned Clang/LLD (the standard Ubuntu GitHub runner used by the Hopper pilot).
- `node scripts/test-pocket-breakout-v.mjs /tmp/breakout-v-native /tmp/breakout-v-core.wasm` compares all 64 state values across over 26,000 original compiled native and WASM frames. Native-only run also works without a WASM compiler. Check first boot, immutable 50 slots, paddle clamps, release, turbo/hardware chirality, five misses, score weights, demo takeover, muted mode, and board repopulation.
