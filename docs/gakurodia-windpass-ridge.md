# Gakurodia: Windpass Ridge discovery

Phase 3 local prototype. The Windpass ruin inscription points back through the village fork and along the north road. A scenic discovery now uses the existing bend at `FANTASIA_ROADS[0][7]` (`-11, -50`). There is no new mesh, terrain, collider, shortcut, objective or quest. The surrounding road and ridgeline supply the scenery.

Within 2.5 units of the bend, while stationary and grounded in the ridge region, the context button (or R) opens two short lines. Escape or Back closes it and returns control; it can be read again. The lookout and ruin are independent of each other and of Mina's request. Japanese, English and easy Japanese are available. This changes no save field, quest stage, reward, learning state, controls or mode gate.

- `node scripts/test-gakuro-fantasia-ridge.mjs`: actual motion from spawn, point on the north road and unblocked, exact radial boundary, invalid/location/airborne/moving cases.
- `CHROMIUM_PATH=... node scripts/test-gakuro-fantasia-ridge-browser.mjs`: runs the real mini-game selection/router through the local fixture. Japanese desktop starts a new game and walks to the ruin, reads the clue, retraces past the village fork, then walks to the ridge. English portrait and easy Japanese landscape continue from a valid v1 seed save *outside* the reach and walk by CDP touch. Checks read/close/re-entry and persisted v1 keys. `FANTASIA_RIDGE_SHOTS` optionally captures the in-game scene and dialogs.
- This fixture is not a public deployment, does not exercise a physical handset and does not expose the debug entry in normal play.
