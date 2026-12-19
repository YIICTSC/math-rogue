# Academy Unicycle Maze / 学園・一輪車の迷路

The Pocket catalog lists **Maze Runner**, `Action/MazeRunner.hex`, by FreezingSnail. It links to the author's **[Maze-Rider](https://github.com/FreezingSnail/Maze-Rider/tree/ceac94d301f97e0bcf91a3df158e5283942ce1f7)** repository and [control notes](https://github.com/FreezingSnail/Maze-Rider/blob/ceac94d301f97e0bcf91a3df158e5283942ce1f7/README.md). Copyright ©2018 FreezingSnail; complete MIT license in the vendored source and public distribution. Credit does not imply endorsement.

## Native rules, newly drawn mazes

- Six byte-exact source extracts retain direction checks, coordinate and step updates, one-way gate entry, 5-part collection and removal, switches, floor loading, pause/return, and next-level rules. They are compiled to WebAssembly and called at the source's 30 Hz. Moving into a wall or a wrong-way gate is not a move. Holds don't create repeat edges. Inputs are serialized to one cardinal direction per sample rather than triggering the original simultaneous-D-pad edge-case, which could move in unchecked directions.
- Climb or descend at the authored matching coordinates. Floors reload their switch state exactly as in the source and retain acquired parts. A button toggles the original closed/open gate symbols. The whole mode has eight distinct new mazes on one to four floors, original stage-selection behavior and session-local best step counts. No original maps, graphics, typefaces, audio, ROMs, EEPROM code or Arduino libraries are copied into the port.
- Rush is the same **First Bell** two-floor board, with a real one-way gate, switch, staircase and all five parts. The reference path is **RRDRRURDR** (separate presses). It resolves when the source state records a clear. Host may pause or enforce the clock; the maze has no invented fatal events. In the timed trial A begins the stage, then A/B remain visibly inert while active; the player's choices are cardinal direction edges. Full play uses A to show stage select, then A starts; A pauses, B resumes, and A+B returns to select.
- The 128×64 LCD is owned by the shared cabinet, with a choice of pure black/white paint or authored Pocket tints. Short Japanese kana are offline pixel-shaped paths. English remains available. The binary and complete MIT notice resolve using Vite's public base, including `/math-rogue/`.

## Evidence and reproduction

```sh
MAZE_NATIVE=1 sh scripts/build-pocket-maze-rider.sh /tmp/maze-native
sh scripts/build-pocket-maze-rider.sh /tmp/maze-port.wasm
cmp /tmp/maze-port.wasm public/arcade/maze-rider/core.wasm
node scripts/test-pocket-maze-rider.mjs /tmp/maze-native /tmp/maze-port.wasm
node scripts/test-pocket-maze-rider-browser.mjs
```

The optional third script argument points to a local checkout of the pinned author files, to compare exact line bytes, not just stored hashes. The first [source proof](https://github.com/YIICTSC/math-rogue/actions/runs/50465953916) compares 2,972 full native/WASM snapshots, covers real closed/reverse gate, switch reentry, staircase behavior and completes all eight new mazes. [Independent public Pocket observation](https://github.com/YIICTSC/math-rogue/actions/runs/50465866948) confirmed two A selections, blocked inputs and genuine tile movement via normal play; it did not directly observe all original ROM gates. Browser fixture exercises this port's actual WASM through `/math-rogue/` at PC and phone sizes, but is not a physical mobile device, public listing or main release.
