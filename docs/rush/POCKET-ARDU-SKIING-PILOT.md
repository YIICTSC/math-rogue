# Ardu Skiing：雪原スラローム / Ardu Skiing: Snowfield Slalom

The stock Pocket game is **Ardu Skiing** (`Sports/ArduSkiing.hex`). [Pinned original](https://github.com/FrankVanDeVen/ArduSkiing/tree/1ee223911be2bb70070179c70ffbcc833e19dc9a) by Frank van de Ven, copyright 2026 under [MIT](https://github.com/FrankVanDeVen/ArduSkiing/blob/1ee223911be2bb70070179c70ffbcc833e19dc9a/LICENSE). The port ships the full MIT notice with its source and public payload. Credit is not endorsement.

- Three state-only snippets of `ArduSkiing.ino` are byte-for-byte: score (73–82), pole/check window (219–228), and held steering (252–262). The port preserves the original left/right speed of 4 world units per 40 Hz tick, edge clamping, cases for contact on two poles, seven-check gate passage, +1/−1 score and ±99 bounds. The original score test uses seven position checks, so a near-pole visual touch is not a separate veto in the original rule. No `ArduSkiing.h`, Arduboy2, camera and drawing code, game asset, ROM, original font, course or EEPROM is reused.
- Our authored snowfields, slalom patterns, course selection, masks, motifs, skier and HUD are independent. Full mode offers six new courses at 2 minutes each, with the original-style five-second start and optional session-only records. A/B are visible in both orientations; play uses held Left and Right. The monochrome flags have two different shapes, so finish conditions do not depend on color. Kana/English and monochrome/optional Pocket palette use the same core.
- Rush uses the first three gates of the first full slope. It starts after a 1.5-second visual countdown; successful passage through at least two of the genuine three gates is required. Input reference at 40 Hz is Right for 6 ticks, idle 40, Left for 7, idle 39, Right for 13, idle 33. The standalone game continues on that same slope after the first three gates instead of running a different engine. No progress is granted before actual play.

## Reproduce the proof

```sh
SKI_NATIVE=1 sh scripts/build-pocket-ardu-skiing.sh /tmp/ski-native
sh scripts/build-pocket-ardu-skiing.sh /tmp/ski-port.wasm
cmp /tmp/ski-port.wasm public/arcade/ardu-skiing/core.wasm
node scripts/test-pocket-ardu-skiing.mjs /tmp/ski-native /tmp/ski-port.wasm
node scripts/test-pocket-ardu-skiing-browser.mjs
```

Pass the pinned author source directory as an optional third native argument to check exact line bytes. [Kernel proof #50473091087](https://github.com/YIICTSC/math-rogue/actions/runs/50473091087) compares 37,899 native/WASM snapshots; it solves the true Rush scene and completes all six full-length courses with 104 genuine passages each, and checks failure, left and right bounds, score clamp, flag feedback and window timing. The portable kernel is 1,793 bytes without external imports. Browser fixture puts the exact kernel and official MIT notice on the Pages `/math-rogue/` base; no production integration or deployment is performed here.

Strict TypeScript plus real Chromium: 390×844 and 320×568 portrait touch, 568×320 and 844×390 landscape touch, and 1024×768 keyboard. Covered hold steering, a three-gate sweep, a miss followed by a real two-pass recovery, a one-pass failure with exactly one loss callback, pause preservation, native A/B targets at least 44 px, centered landscape LCD, original monochrome and Pocket colors, kana/English, and the served WASM and MIT license paths. Public stock emulator play and physical hardware testing were not part of this isolated proof.
