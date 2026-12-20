# Octet Night: Learning Rogue Evening Wind Gardens

Reimagines Fran J. Alvarez's miniature farming adventure on eight newly
authored garden maps. Only the pinned BSD-3-Clause `Cycle.h` and its
15-frame period are incorporated. No source from the original movement,
maps, assets, data, sounds, characters or executable is included.

Hold a direction to move. Use B on a sunny or moonlit bed to plant, and
again to harvest when the corresponding light matures it. Use B at the
crate to submit both kinds of crops. Eight beats drive the daylight and
nighttime schedule and the bridge gates; look at the sun/moon shapes and
the in-game kana/English labels, not just the palette. A pauses and
resumes the native clock. A or B opens the full course list; each delivery
unlocks another garden. The separate full save is
`learning-rogue:octet-night-evening-wind:v1`.

The unique short course starts on the path and asks you to deliver a sun
crop and a moon crop in 22 seconds. Moving or pressing B on plain paths
does not qualify. Actual sowing or harvesting is necessary. The short
course never writes full campaign progress. The native module can either
count its own deadline when standalone or leave it to the host.

The build-only workflow matches the upstream license and header bytes,
rebuilds exact no-import WASM and tests 6,000 source-clock frames, all
eight full maps, each growing phase, and the separate trial. The
Chromium fixture runs keyboard and touch, save/restore, pause and local
source/license links in five viewport configurations. The isolated pilot
branch originally used that fixture without registering or deploying the title.

### Rush integration

The Care shelf uses the separate 22-second native trial. The normal timer belongs to Rush. Only a real planting marks discovery; moving, standing still, or pressing B on a non-bed tile does not. A planted crop still unlocks the encyclopedia if the timer runs out. Trial crops and records do not leak into the eight-field full edition.
