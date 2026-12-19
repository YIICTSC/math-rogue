# 学園・光の温室 / Academy Greenhouse Lights

The Pocket catalog title is **Laser Maze**, `Action/LaserMaze.hex`. Frank van de Ven's [pinned author source](https://github.com/FrankVanDeVen/LaserMaze/tree/46615d2a1faa765e9b7ec5addd3536ed38261546) (copyright 2025 under the [MIT license](https://github.com/FrankVanDeVen/LaserMaze/blob/46615d2a1faa765e9b7ec5addd3536ed38261546/LICENSE)) is the only reused upstream material. The complete notice is under vendor and in the public distribution. No endorsement is implied.

- `teken_laser` lines 142–222 are vendored verbatim and compiled with no import dependencies. The bridge provides newly calculated direction/wavelength rules and pixel geometry instead of copying `GameData.h`. No original levels, game data file, images, logo, sound, fonts, ROM, EEPROM, or Arduino libraries are redistributed. The trace uses a larger stack and suppresses re-queuing split branches at the original repeated-cell guard so an unsolvable loop cannot hang a browser. The cursor stops before reads outside the 5×5 garden/stock.
- D-pad moves or skips immovable tiles. A selects, places and turns mirrored optical pieces; B turns test light on/off. Solid and dotted wavelengths remain distinguishable in both palettes. Leaves accept their channel only from their aperture. When a route actually lights every leaf in full play, the next B advances the stage. Board progress is session-only; old EEPROM data is not imported.
- Rush uses the real **First Dew** board and the same compiled rules. A starts, `LDLDAAB` completes it (Left, Down, Left, Down, A place, A rotate, B test). A failed test permits editing after B turns off the beam; the host retains control of the countdown. Full play has eight entirely authored greenhouse boards from single-turn reflection to independent two-wavelength branches and emits a final state after the final clear.
- Uses the shared Pocket chassis, deterministic Japanese kana pixels in its 128×64 LCD, English labels, and mono/pocket palette without resetting gameplay.

## Verification

```sh
LASER_NATIVE=1 sh scripts/build-pocket-laser-maze.sh /tmp/laser-native
sh scripts/build-pocket-laser-maze.sh /tmp/laser-port.wasm
cmp /tmp/laser-port.wasm public/arcade/laser-maze/core.wasm
node scripts/test-pocket-laser-maze.mjs /tmp/laser-native /tmp/laser-port.wasm
node scripts/test-pocket-laser-maze-browser.mjs
```

The optional third native proof argument is a *local reference checkout* of the pinned author files; it validates the exact source line bytes and both direction/wavelength dispatches for all 88 inputs. No reference assets are read into the build or sent to a client. Side-by-side audit of the pinned game data checks all 88 logical dispatches and found zero exact layout duplicates after normalizing mirror orientation across the eight new boards versus the source table (70 levels plus its terminal row). [Core proof #50466704134](https://github.com/YIICTSC/math-rogue/actions/runs/50466704134) exercised every solution and compared 1,824 complete C++/WASM snapshots, including failed rays, exact target counts and prism output. Actual published stock Pocket, reached through normal player interaction, showed A mirror placement/rotation, B toggle, a correct reflected route and B advancing the second level [#50466676836](https://github.com/YIICTSC/math-rogue/actions/runs/50466676836), with failed routes and editing lock separately corroborated [#50466490652](https://github.com/YIICTSC/math-rogue/actions/runs/50466490652). Native port browser tests use the actual WASM and proper Pages base; they are not physical-device or production registration tests.
