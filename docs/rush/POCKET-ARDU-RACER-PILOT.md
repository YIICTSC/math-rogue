# 学園・試験車ラリー / Academy Research Rally

The stock Pocket title is **ArduRacer** (`Racing/ArduRacer.hex`). Author Tony Mamacos (©2020, [MIT](https://github.com/tonym128/ArduRacer/blob/8a661c0fb50edc51eac80b0285b6dbbc1b6843e0/LICENSE)); [pinned racer.cpp](https://github.com/tonym128/ArduRacer/blob/8a661c0fb50edc51eac80b0285b6dbbc1b6843e0/racer.cpp). This is not Street Racer. Normal and FX catalog builds are related editions of one game; no FX data is included, nor does the port count them as separate original adaptations.

## Rules and license boundary

- Three source excerpts of `racer.cpp` are retained byte-for-byte: held steering plus wrap (135–148), pedals (159–167), and vehicle position, hard bounds, drag, signed speed cap and off-road resistance (175–244). `car.h` actually contains sprite/mask data and sprite-facing selection, not vehicle physics, so none of that header is included. The new deterministic fixed-point/trigonometric bridge is separate and copies no `fixpoint.h`, `structs.h`, controller hardware, original route/checkpoint tables, images, fonts, portraits, audio, title code, ROM, EEPROM, or original saved scores. The full MIT notice accompanies both source and public asset.
- Left/right steer, A accelerates, B brakes then reverses. Releasing either leaves inertia with drag. A start, select, initial countdown and a following overhead camera keep the feel of the original. In full play Up pauses, A resumes, and Down while paused returns to the course list. The browser mode has six entirely new circuits with one or two completed laps, ordered checkpoints, session-only times and progressive selection. Courses have visibly different width, shape and checkpoints; no collision outcome depends on color.
- Rush uses the same **Schoolyard Circuit** first two real checkpoints, not a separate simulated scene. A arms the countdown; source physics become playable on GO. The deterministic reference is hold throttle for 32 30-ms ticks, throttle plus left for 6, and throttle for 24. In standalone the player continues around the full circuit. The host retains control of automatic countdown failure and the start event occurs on first playable drive. The original parked shape is replaced by a Learning Rogue research buggy; LCD kana works offline from pixel geometry, English and true monochrome stay available.

## Evidence

```sh
RACER_NATIVE=1 sh scripts/build-pocket-ardu-racer.sh /tmp/racer-native
RACER_NATIVE=1 RACER_ORACLE=1 sh scripts/build-pocket-ardu-racer.sh /tmp/racer-oracle
sh scripts/build-pocket-ardu-racer.sh /tmp/racer-port.wasm
cmp /tmp/racer-port.wasm public/arcade/ardu-racer/core.wasm
node scripts/test-pocket-ardu-racer.mjs /tmp/racer-native /tmp/racer-port.wasm /tmp/racer-oracle
node scripts/test-pocket-ardu-racer-browser.mjs
```

An optional fourth native proof argument is a local copy of the pinned `racer.cpp` repository for exact source bytes. [Core proof #50467406703](https://github.com/YIICTSC/math-rogue/actions/runs/50467406703) completes all six full circuits and the 1,710 ms genuine short trial. It compares 7,746 native/WASM states with zero mismatches, including held turn, forward/reverse, inertial glide, road resistance and pause. Independent native standard-library trigonometry differs by at most 1 Q16 unit in a sampled vector and 0 Q16 units in tested vehicle positions. The checked-in kernel is 3,815 bytes with zero imports.
 
[Independent live stock Pocket #50467246782](https://github.com/YIICTSC/math-rogue/actions/runs/50467246782) showed title, course selection, countdown, held throttle and steer, coast and movement consistent with reverse, plus pause/return to course selection. That stock session did not finish an original lap, verify original replay persistence, or observe A resume. Those stock limits do not replace the port's separate native/browser tests. No physical phone or gamepad check, registry change or production deployment is claimed.

Local Chromium verification: 390×844 and 320×568 phone portrait touch, 568×320 phone landscape touch, and 1024×768 keyboard. It checks simultaneous held A+left through the real second checkpoint, countdown before the discovery callback, native brake/reverse/pause, A/B touch targets at least 44 px, centered landscape LCD, kana and English, live mono/color switch, and `/math-rogue/` binary and notice URLs. The separate native test covers the six full-course finishes.
