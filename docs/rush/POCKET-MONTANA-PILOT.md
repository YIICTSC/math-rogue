# Montana：学園のカード文庫 / Montana: Academy Card Library

Based on the stock Pocket **Montana** (`Puzzle/Montana.hex`), [Frank van de Ven's original pinned source](https://github.com/FrankVanDeVen/Montana/tree/35810a194a4cbe2ae71d4fb663dc78ebd32cb218), copyright 2026 and [MIT licensed](https://github.com/FrankVanDeVen/Montana/blob/35810a194a4cbe2ae71d4fb663dc78ebd32cb218/LICENSE). Author credit does not imply endorsement.

- `Montana.ino` lines 326–355 are byte-exact `verplaats()` and retained as `vendor/montana/move.inc`; no other author code is built. No `data.h`, author chip/device code, ROM, game screens, fonts, card art or audio. The project's original 128×64 SVG depicts library cards with distinctive leaves, crystals, stars and lanterns. All suits remain distinguishable in the monochrome palette. Japanese LCD labels are compact offline kana glyphs; English is preserved.
- The D-pad selects a card; A sends it directly to its genuine legal gap. A 2 may enter a left-edge gap. Other cards need their same-suit predecessor at the left edge of the gap; a gap directly after a King cannot be filled. No legal premove on the wrong suit or right column. In enabled hint mode an invalid A marks the qualified cards by actually evaluating the original move on a scratch copy; it does not mutate the table.
- The same WASM runs six independently authored study decks (solutions of 3, 6, 9, 12, 17 and 24 genuine moves) and a full free-play deal of 48 cards and four gaps. Free Play offers hints and a limit of three **total deals** (initial plus 2 reshuffles), or unlimited redeals. B retains settled row prefixes while reshuffling the remaining cards in Free Play. B returns to the selection list in a fixed standalone practice; it is visible but inert in the one-board Rush. The original card motion is shared; the deal generation, prefix handling, session progression and any on-screen feedback are the new adapter.
- Rush starts the exact same first study board; independently return its 2, 3 and 4. After A starts the scene, the genuine inputs are **A, Down, A, Down, A**. All three destination cells must be completed through the original movement rule. Host handles timed loss; there are no fabricated fails. Progress callbacks are not sent before actual play.

## Verification

```sh
MONTANA_NATIVE=1 sh scripts/build-pocket-montana.sh /tmp/montana-native
sh scripts/build-pocket-montana.sh /tmp/montana-port.wasm
cmp /tmp/montana-port.wasm public/arcade/montana/core.wasm
node scripts/test-pocket-montana.mjs /tmp/montana-native /tmp/montana-port.wasm
node scripts/test-pocket-montana-browser.mjs
```

Native proof can accept the author's exact local pinned checkout as a third argument for byte comparison. [Source proof #50471997760](https://github.com/YIICTSC/math-rogue/actions/runs/50471997760) checks all six study deck routes, the original key targeting and cross-suit gap negatives, hit-only hints, limited/unlimited and prefix-preserving redeals, and 2,204 matching native/WASM states, with no outside WebAssembly imports. The browser fixture serves the actual kernel and full public MIT notice at the Pages path (`/math-rogue/`) rather than passing mock core bytes.
 
[Independent stock Pocket #50471731725](https://github.com/YIICTSC/math-rogue/actions/runs/50471731725) showed title, the two sequential hint/limit questions, the 4×13 matrix, cursor moves and a B-triggered redeal animation. Per-card rank motion and stock redeal completion were not yet validated in that run. No live integration, checkout changes, physical phone validation or ROM asset use is claimed.
