# Go Home：学ロ 標本搬送ラボ

**Original:** Go Home, Frank van de Ven (FrankVanDeVen), MIT © 2026. Catalog: Puzzle/GoHome.hex.
This candidate registers Go Home on the debug Rush Puzzle shelf and Mix rotation, as `lab/pocket-go-home-specimen-lab`. Its title suffix and persistence are distinct from Go Home Dash and the ordinary app's launch rules are unchanged. A real legal slide qualifies discovery; an untouched or reset-only trial never writes discovery on timeout. A qualified finish or timeout unlocks the separate full version after refresh. This branch is not itself a public deployment.

- Slide all three specimen couriers together in the D-pad direction, until a wall or a stationary courier stops each one. A target does not itself stop a courier.
- A in play returns only to the last successful slide, repeatedly pressing it is idempotent. A blocked direction cannot overwrite the stored undo. B resets the same board and does not go back a level.
- Preserve the original just-pressed priority on multiple input edges; on the title A starts from the beginning and B continues from the last reached stage.
- The full version automatically advances after 90 updates on a successful board, and returns to the title after clearing the last of the 16 new boards.
- The short 4-move trial is a different board and never writes full progress. Genuine 128×64 Kana/English, optional tinted color and original scale grayscale known-shape cues; no full colour is required for play.
- Boards are independently synthesized and selected from a local reachable-state search, then checked by scripted actual WASM clears; no upstream board or sprite data was loaded for design. These 16 full boards are not the original 60.
- The kernel, rules, and licence are fixed. Chromium verifies PC and phone portrait/landscape touch; this is not a physical-device claim.

[Exact source](https://github.com/FrankVanDeVen/GoHome/blob/4fda4c85657aff0186f5bfc1d557298b78ab82ee/GoHome.ino#L165-L251), [MIT](https://github.com/FrankVanDeVen/GoHome/blob/4fda4c85657aff0186f5bfc1d557298b78ab82ee/LICENSE).
The source author credits [HAKOSAN by ABA Games](https://abagames.itch.io/hakosan) for the idea and layouts in his version. We did not use GoHome.h, any of the layouts derived from HAKOSAN, or HAKOSAN source, UI or assets.
The CI proof extracts exact original MIT source snippets exclusively into a temporary test oracle and checks them against the new maps. It does not package that oracle or any additional upstream source with the game.
