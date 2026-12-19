# Licensed Pocket ports: second cohort

Only the normal Mix Rush trial qualifies as an encounter; visiting the title, viewing locked items or launching UI previews never marks them. A real play encounter records the game even on a loss. Subsequent full play opens from each title's encyclopedia item. Prior Hopper progress uses its original key unchanged; the two new games keep separate best scores under a versioned local save. Legacy story entries, the eight-round Rush blocks, their bosses and study screens are untouched.

- **魔法科のクリスタルラリー**: the actual licensed Breakout-V native iteration, starting from the representative 50-crystal board. The short Rush clears after an actual brick removal, not just a timer. The standalone continues beyond the first brick with the native multiball/lives/refill rules. See [the pinned author source, preserved copyright, and reproducibility record](POCKET-BREAKOUT-V-PILOT.md).
- **放課後の標本回廊**: the actual licensed Hollow Seeker movement, changing cave geometry and fatal collapse. The Rush clears after scoring at least 12 and withstanding the first full closure; racing to a score and getting crushed does not clear. The standalone is the continuous score-attack game. See [the pinned author source and reproduction instructions](HOLLOW-LICENSED-PILOT.md).

Both editions use the existing GAKURO POCKET physical presentation, not its emulator or original ROMs. Display/audio/characters are Learning Rogue renderers and the original game instructions execute in locally reproduced WASM. The build is offline after dependencies are installed; bundled WASM is independently matched against each author-port build. Each title keeps an accessible public source/license link in standalone play.

The Pocket monochrome/color switch appears with the title's encyclopedia entry and in the native Rush pause menu. Its separately versioned preference changes LCD rendering only; toggling it does not reset WASM or unlock titles.
