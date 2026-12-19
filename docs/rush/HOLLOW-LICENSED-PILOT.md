# Hollow Seeker licensed pilot: 放課後の標本回廊

- Primary source: [Hollow Seeker, by OBONO](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/hollow/game.cpp), OBN-Y01. Git blob `65e8aa47661b983298e2df818ea9dd857170d763`. The catalog row is `Arcade/hollowseeker.hex`. This package does not use the ROM.
- License: exact [MIT notice © 2016–2026 OBONO](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/LICENSE), Git blob `3657729a686db9f9184055fb51b78417672e3849`, retained with source and browser public distribution.
- What remains upstream: the game-state layout, `initGame`, `updateGame`, procedural shelter selection/generation, debris state and movement/overlap/death/score/pressure rules in `vendor/obono-hollow/game.cpp`. The input predicates preserve the authored edge versus held distinction. The AVR-sized score and signed-char values retain their widths. The portable runtime uses its own small Park–Miller 15-bit rand adapter, bounded deterministic seed and host cosine. No claim of bit-for-bit timing against the catalog HEX is made.
- Removed: original machine implementation, bitmap/dither arrays, font, score/title art, audio arrays and playback API, machine menu/ROM. Original audio calls are reduced to event IDs only. This port does not play the original sounds; a future host may use Learning Rogue cues via `onCue`.
- Verified rules: opening walk is 120 ticks at 60 Hz. After that move with held left/right; up/down has no gameplay effect. World geometry scrolls when the player progresses, and pressure progresses even while idle. 512 ticks per full pressure cycle; the first playable cycle has already advanced on the intro-to-play tick. Only a recess at least 4 pixels deep blocks lethal crushing. The pinned source only paints a score, not level select. The attached cabinet shows the actual pressure cycle numbered from one as `CYCLE`. On death, A/B is a new press to restart; after 480 dead ticks the wrapper shows a non-upstream simple retry prompt with the same A/B re-entry.
- Expressive assets: Learning Rogue's **生物部の先輩**, referenced from its authorized existing `public/sprites/go-home-dash/heroes/high-school-caretaker.webp` (blob `8bb1217bae98fdd1578241d55d1e1ed7fe2ef882`). The ponytail, field coat and satchel were drawn as new 8-pixel authored motifs, alongside new stratified wall textures and original pixel lettering. No upstream expressive asset is bundled. The HTML supports horizontal keyboard, controller and independently sized touch controls. Pause and route score limits are optional host UI shells and do not modify the simulation.

Standalone component: `src/mini-games/after-school-rush/pocket/hollow/HollowPilot.tsx`. Build: `sh scripts/build-hollow-pilot.sh /tmp/hollow-core.wasm`. Validate with g++ native smoke from `vendor/obono-hollow/` and browser replay `node scripts/test-hollow-browser-pilot.mjs /tmp/hollow-core.wasm`. This branch does not register a launcher, alter the Hopper pilot, or deploy. The optional renderDevice adapter accepts the existing Pocket cabinet's lcd/directions/actions/menu/native/compact slots with noninteractive Up and Down placeholder positions and permanent A/B physical buttons in console order. Standalone sends the original native A and B masks on the two buttons: ordinary play ignores them, a fresh edge on either retries after death. In one-shot Rush, both physical button faces remain present but inactive (retry belongs to the host). No emulator is instantiated by the presentation callback. Direction targets remain fixed between normal play and retry (including native touch release at death). Set HOLLOW_DEVICE_FRAME to the exact shared PocketDeviceFrame.tsx path to verify native cabinet rendering as a separate fixture.

For an embedded Rush audition, use `seed={1}` and `goalScore={12}`. Clear requires
both earning 12 points and still being alive after the first complete source
squeeze; a fatal squeeze never counts even at a higher score. The real native
route is Ready 120 ticks, Right 174 ticks, then no input 337 ticks in the recess
(12 points, cycle 2, frame 631). Holding Right continuously instead is an actual
loss at 43 points on the same frame. This is a host evaluation rule only; it
does not change the original standalone game or the WASM kernel.

A host may supply `palette="pocket"` to tint only the authored LCD artwork in
moss, shale, chalk and warm field-kit shades. Omitted or explicit
`palette="original"` preserves the same grayscale raster commands and the
same source gameplay. This live presentation input does not recreate the
kernel, alter collision markers, or change the case and physical buttons.
