# Pocket fifth wave: optical greenhouse, Starcross, research rally

This wave adds a short native trial in normal Mix Rush and the independent full edition in the encyclopedia for each port. The trial unlocks the encyclopedia only after entering native play. Neither Ready nor a countdown is a discovery. A genuine win or a genuine time/failure result leaves discovery intact. The game's full edition uses the identical source-derived WASM. Skipping unrelated story modes, adding an import file or using debug menus is not required.

| Title | Short trial | Full edition | Original license and source |
| --- | --- | --- | --- |
| [学園・光の温室](POCKET-LASER-MAZE-PILOT.md) | Turn real mirrors, shine light onto the first seedling | Authored optical-garden puzzles | Frank van de Ven, Laser Maze, MIT, fixed 46615d2a |
| [学ロ星読みパズル](STARCROSS-LICENSED-PILOT.md) | Solve the unique native 5×5 constellation | 12 authored 5×5–12×12 boards with per-board progress kept in local storage | Press Play On Tape, PiCross, BSD-3-Clause, fixed 4dfa9046 |
| [学園・試験車ラリー](POCKET-ARDU-RACER-PILOT.md) | Drive through two ordered directional checkpoints | Six authored one/two-lap courses with session-local records | Tony Mamacos, ArduRacer, MIT, fixed 8a661c0 |

The first two ports open their actual first board; the rally uses the same Schoolyard Circuit as the full edition. The curated route is selected only before the usual start button in the browser fixture. Ordinary randomness is restored before any input, and all wins and losses are driven by the regular Rush flow plus actual keyboard or touchscreen input.

The release check verifies the core and complete copyright/provenance bytes, exercises the clickable notices under the Pages subpath, and does not bundle original maps, art, audio or ROM/HEX. No game calls an external emulator or leaderboard.

## Rotation protection

The old relative title order is unchanged. New titles are inserted using a separate mix, rather than replacing the old shuffle with one based on the larger number of titles. Observation and memory do not change. A 512-consecutive-seed smoke test reaches every title in the first block. A separate 32,768-seed check preserves the old order and checks normalized selection shares against the actual previous pool; the range relative to the mean decreases in both affected categories (planning 5.03% → 3.88%, timing 2.95% → 2.76%). These are sample results, not a claim that absolute frequency per old title can stay unchanged after adding games to the same three decision slots. The eight-round order, end boss, and study break remain unchanged.
