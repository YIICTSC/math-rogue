# MiniGameRush gameplay thumbnail receipts

Published frames are LCD screenshots of the adapted games, not covers, illustrations, original Arduboy art, or ROM previews. A single frame is shared by the library, the appropriate round opening, and the title reel. The artwork outside the reel is unchanged.

## Add screenshots alongside each batch of new games

1. Append one recipe per new active cabinet ID to `rush-thumb-recent.mjs`. Record the visible gameplay moment and a short actual input tape (held inputs `{keys:['z'],ms:480,after:36}`, for example). For games exposing a playable phase, use it to gate the capture. Do not seed saves, override simulation, screenshot the cover/selection/result, or fake visible canvas content.
2. Run `RUSH_CAPTURE_ONLY=yard/pocket-foo,lab/pocket-bar node scripts/capture-rush-gameplay-thumbs.mjs` from the packaged checkout. It mounts the real cabinet in Chromium, presses normal input, checks a changed playable LCD, and writes loss-controlled 2:1 WebP frames plus receipts under `tmp/rush-gameplay-thumbs/`. Set `CHROMIUM_PATH` only if using a system Chromium. The dedicated GitHub capture workflow can also be run on demand with the same optional cabinet filter. Without the filter, all active games are taken; optionally use `RUSH_CAPTURE_SHARD=1/6` through `6/6`.
3. Inspect each frame, copy it to `public/sprites/after-school-rush/gameplay-thumbs/`, merge its receipt by cabinet ID into `pocket/gameplayThumbs.json`, and run the scoped web and Android asset-manifest generators. No fallback asset is allowed for a missing title.
4. Run `node scripts/test-rush-gameplay-thumbs.mjs` to check exact registry coverage, distinct byte receipts, size, 2:1 and recipe provenance; optionally produce a contact sheet by setting `RUSH_THUMB_PROOF_OUTPUT`. Run `QA_TITLE_ONLY=1 QA_OUTPUT=tmp/rush-launcher-proof node scripts/test-mini-game-rush-browser.mjs` for title, encyclopedia and actual round-opening rendering across mobile and desktop sizes.
