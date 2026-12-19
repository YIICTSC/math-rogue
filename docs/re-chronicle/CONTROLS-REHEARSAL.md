# RE:CHRONICLE controls and the Paper Bird rehearsal
## R06 — device accessibility
- **Controls & accessibility** is available both from the title and in-game. Open pauses movement and clears held buttons/command history to avoid a stuck move.
- Rebind the seventeen keyboard actions. A key already assigned to another primary action swaps the two bindings. Existing default aliases stay available until the corresponding action is customized; browser/system shortcuts and Escape are not taken over.
- Choose default or left-hand action placement. Direction icons keep their actual orientation; the movement/action groups switch sides. Defaults never change automatically.
- The short-press jump option holds the game input briefly after a tap. This does not execute repeated jumps. High contrast adds larger outlines and explicit markers as well as text. Voice and effect channels can be set separately or both stopped; the enclosing app's BGM and global volume remain unchanged.
- Settings are device-local and stored under a different key from A/B/C adventure files. Restore defaults resets these controls only. The Gamepad tab remaps the eight existing gameplay actions on a standard controller. Directional sticks and D-pad movement, Menu/System buttons, and the app’s menu navigation stay the same. Pick another action’s button to swap assignments, or use a free RB/L3/R3 button. Previously saved custom bindings stay in effect; obsolete manual Study assignments are ignored. “Reset gamepad only” leaves the keyboard, layout, audio and saves unchanged. R06 verifies independent reset, old profile fallback and standard pad samples in `scripts/test-re-chronicle-gamepad.mjs`; physical controllers and nonstandard mappings require separate testing.

## R08 — optional no-save rehearsal
- After qualifying for the final echo, choose **Hero practice → Paper Bird Rehearsal**. This opens the empty landing with no creatures or time pressure. Mirror, paper bird, and window activities can be repeated.
- Real **Continue** skips rehearsals and continues the original campaign. Rehearsal uses a fresh temporary copy with the side story reset, restricts interactions to the practice sequence, cannot cross portals or rest to save, and never writes progress to any of the three slots. Returning to title restores the usual choice of save slot.
- This is not a global new-game-plus reset, nor an altered original prologue.

Reproducible state checks: `node --experimental-strip-types scripts/test-re-chronicle-input-profile.mjs` and `node --experimental-strip-types scripts/test-re-chronicle-final-echo.mjs`.
