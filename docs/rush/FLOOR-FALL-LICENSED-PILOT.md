# Floor Fall licensed standalone pilot

**フロアフォール（Floor Fall）｜学ロ 灯りの地下水路** is an 8×4 edge-input route puzzle.
Light every switch at once without falling. Tap a direction for one step.
A retries during play or advances after a clear; B returns to the full-edition shelf.
The three-step trial is separate from twelve progressively unlocked, original full-edition boards.
Each mode renders genuine 128×64 kana or English and grayscale or pocket color.
Lamps use a filled centre and rays, while fragile tiles use cracks and one to three durability pips.
Sound uses original synthesized footsteps, switch tones, falling and clear notes.

## Provenance and distribution boundary

Pharap, © 2021; pinned [pure action-state source](https://github.com/Pharap/FloorFall/blob/939195e13fc2f8a32b5a459aa6b392a295632ca8/FloorFall/src/States/GameplayState.cpp),
including the [switch and durability methods](https://github.com/Pharap/FloorFall/blob/939195e13fc2f8a32b5a459aa6b392a295632ca8/FloorFall/src/States/GameplayState.cpp#L266-L374).
Root Apache-2.0 is kept byte-for-byte; original per-file Apache attribution and prominent modification notes are retained.
Neither the separately restricted [CC BY-NC-ND art directory notice](https://github.com/Pharap/FloorFall/blob/939195e13fc2f8a32b5a459aa6b392a295632ca8/FloorFall/Images/CC%20BY-NC-ND%204.0.txt)
nor any associated upstream visual is used. No upstream layout, image header, audio/ROM, title art, hardware dependency or referenced Button Trail work was copied.
Just-pressed direction ordering, simultaneous directional behavior, departure before arrival, switch toggle, durability and all-on are preserved.
Browser screens, relative control bindings, short trial, unlock persistence and all visual/audio content are new.

## Standalone status

The standalone proof registered no title. This release candidate adds it to the Puzzle shelf and Mix rotation through FloorFallPilot;
Rush awards discovery on entering the live trial, whether the player clears or falls. The full original 12-board version has its own local unlock.
The three notice files are packaged. The existing debug-only doorway remains unchanged.
The developer-only GitHub browser fixture runs actual WASM in Playwright Chromium, not physical phone runtime.
