# Tackle Box: Learning Rogue Moonwake Pier

Original **Tackle Box** by Matt Greer. Only the compact original reel
rule is adapted: every 30 ticks the fish reduces the gauge; a fresh A
press restores 10, or 15 with the stronger rod; 0 loses the line and
126 lands the fish. The reel begins at 64.

In this exploration/care adaptation, five original locations contain
three new fish each. Hold A, choose range and row, then release A to
cast. B cancels the cast before a bite; tap A repeatedly when the float
sinks. Catching any fish in a location unlocks the next location, and
the separate journal keeps each record length. The original game, level
data, fish table, ROM, characters, artwork and audio are not included.

The embedded trial starts on the Moonwake dock with 22 seconds to fish.
Actual reeling (fresh A input once hooked) qualifies; merely casting,
canceling, waiting, turning pages, or holding A before a bite does not.
The trial never writes full-game save data. The full game uses
`learning-rogue:tackle-box-moonwake:v1`. The cabinet supports keys, D-pad
gamepad, multi-touch, clipped safe input, host pause, LCD kana/English
and original/pocket palette.

## Scope and verification

* The author's explicit MIT grant for C++ (including commercial use) and
  the separate original completed-game/graphics restrictions are copied
  unmodified in `COPYING.txt`. Only `src/player.cpp` lines 596–604
  are reused; the fixed author commit and independent identical license
  snapshot are in `SOURCE.txt`.
* `sh scripts/build-tackle-box-pilot.sh` builds the zero-import module.
  The isolated GitHub proof compares both preserved license originals
  and the exact rule bytes, rebuilds the module twice and runs all
  fifteen catches and rule input parity.
* The isolated Chromium fixture uses real controls to verify casting,
  simultaneous input, gauge tap/escape, progression, collection reload,
  journal, visible original/pocket LCD and accessible local credits.
  It does not register the game, modify the launcher, or deploy to Pages.
