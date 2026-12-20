# 雨粒温室便 / Rain Garden Relay
Catalog integration candidate: Care shelf, debug-only until the wider migration is released. No built-in module, ROM,
art, sounds, screen layouts or level data are used from any original game.

Four glasshouse drip points and two plant beds: stand in the falling water's contact
band, carry only what your can can hold, and find a ready bed at one of the edges.
The ready bed has a downward triangle, the waiting bed has a visible hourglass,
and each bed has its own filled count. These are shape/luminance cues, not color
rules. Press A or the outward direction while ready. No water is lost on bad timing.
B also moves right. Pause applies to the full edition's MENU action, or to the host
pause in an embedded trial. A real accepted handoff is the only qualifying action;
mere movement, attempted empty handoff, or a catch are not qualification.

- Short: 25 seconds, one delivered unit in both beds, no spills-based defeat. The
  caller may own the outer time limit via `hostOwnsDeadline`. Rush gives the 25-second
  native session one additional host second to display timeout even at cold mount.
- Full: eight hand-authored stages with independent rain patterns, tempos, holding
  capacities, plant goals and receiver windows. Each stage has its own spill budget
  and countdown. Clear to unlock the next stage; progress persists locally.
- 128×64 kana/English pixel LCD, authored greenhouse and plant silhouettes, shared
  GAKURO POCKET D-pad and red A/B frame, fed by keyboard, touch or standard Gamepad API.
- Capturing and delivering have distinct original sound envelopes. No BGM; the full
  local mute persists and Rush scoped SE is honored. Browser gamepad hardware is not
  required, but the Playwright proof uses keyboard and touch, not a physical gamepad.
- Scope source: creator’s Arduboy release [publisher page](https://www.bloggingadeadhorse.com/ppot/arduboy_oilpanic.php);
  historical game title is factual only. [Pinned exact implementation and license](https://github.com/Press-Play-On-Tape/OilPanic/tree/fd9bf233d9d49cae80e84e27fb151f186b181d8b).
  Press Play On Tape ©2020 Simon Holmes, BSD-3-Clause. Adaptation uses only abstract
  bounded capacity, location/time contact, and accepted-recipient handoff. No right
  or association is claimed concerning any third-party brand/historical inspiration.
- All eight full stages are exercised in deterministic native and WASM replay;
  browser opens the actual standalone component with genuine native kernel,
  D-pad/A/B events, viewport-scale checks, and clickable credit notices.
