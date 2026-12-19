# Spellwing Courier / 魔法科の風渡り

A Learning Rogue court and Mix Rush trial for the original [Flappy Ball gameplay](https://github.com/MLXXXp/FlappyBall/blob/263e70f240a6811541c3794d2d27bf8323d347a6/FlappyBall.ino), listed in Pocket as `Arcade/Flappyball.hex`. It is not a substituted Flappy title. Original work ©2014 Chris Martinez; modifications ©2016–2017 Scott Allen. This attribution does not imply endorsement.

## Exact retained source

Three byte-exact extracts are stored under `vendor/flappy-ball` with their full BSD-3-Clause header. The source manifest records path, commit, line spans and SHA-256. The public binary distribution ships the complete copyright, conditions and disclaimer under `public/licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt`. No original ROM, Arduboy dependency, bitmap, note sequence or typeface was copied. The player is a pointed-hood spell courier and obstacles are newly drawn gates.

The original integer/fixed-point jump, hold/rising check, gravity, ceiling and floor, gate pairs/caps, scrolling, scoring, shrinking gap and reset loop are compiled as C++, not translated to TypeScript. 30 FPS / 128×64 coordinates / a 2-pixel scrolling step are retained. The Arduino shim supplies just a frame counter and AVR-compatible range sampling: `(seed * 16807) % 2147483647` with one-step interval reduction. The browser yields between Game Over fall, wait and retry instead of blocking on device delay/busy-wait. Left toggles sound with a release latch; runtime audio consists of different brief web effects. Seeds are random in whole runs (or supplied by the host), deterministic in the short Rush trial.

## Play contracts

Both red A/B buttons and Up/Down perform the original flap. The full run plays until a collision, shows both current/best native scores, allows retry after the original result wait, and narrows the gate after every five passes. Retry first returns to the ready screen; the next flap starts the next run. Physical Right has no gameplay function. On PC, Z, X and Up/Down flap (Space is an alternative).

Rush mounts the same game and only asks for one genuine native gate. It notifies once when a flap actually starts the original native flight; mere loading and readiness do not unlock it. Midflight loss still records an encounter. The full flight and durable best score are available from the encyclopedia afterward. Parent pause and time limit are separate from the kernel. An original fatal collision fails the trial; a real gate during active play wins it. Whole-screen colors are chosen by the host via `palette: original|pocket`: original is two LCD inks (black/white); pocket is the Learning Rogue colored edition. Neither changes or restarts game physics. The cabinet is shared with GAKURO POCKET, in portrait and landscape. Color settings stay in the shared pause/encyclopedia flow.

## Verify

```sh
FLAPPY_NATIVE=1 sh scripts/build-pocket-flappy-ball.sh /tmp/flappy-native
sh scripts/build-pocket-flappy-ball.sh /tmp/flappy-port.wasm
cmp /tmp/flappy-port.wasm public/arcade/flappy-ball/core.wasm
node scripts/test-pocket-flappy-ball.mjs /tmp/flappy-native /tmp/flappy-port.wasm
node scripts/test-pocket-flappy-ball-browser.mjs
```

Pass the upstream pinned `FlappyBall.ino` as the third argument of the native parity test to compare exact line bytes against the upstream source, not just the manifest. The browser test uses the source-built WASM and real keyboard/touch inputs inside the same cabinet. Browser touch is simulated device input, not a physical phone.

Build toolchain: Ubuntu clang 21.1.8 and LLD, no linked runtime, no imports. The first proof build compared native vs browser snapshots in [GitHub Actions](https://github.com/YIICTSC/math-rogue/actions/runs/50449087734). Original-catalog controls and result were observed independently in the [normal GAKURO POCKET emulator UI](https://github.com/YIICTSC/math-rogue/actions/runs/50448913635); no emulator or ROM data is used to run this candidate.
