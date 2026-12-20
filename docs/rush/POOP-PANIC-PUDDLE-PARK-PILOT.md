# Poop Panic / 学ロ・どうぶつ広場のおそうじ当番

Independent pilot, no new activity or registry on this branch. Original credit
stays visible, but the friendly school animal park uses only scraps of paper,
feathers and straw. It is about cleaning, not feeding animals.

- Creator and pin: **inajob**, MIT ©2018. `c0c44a89c897e1c7ab9026c7db74ef9a1bc51d84`.
  From `poop-panic/poop-panic.ino` only the proximity pickup (inclusive ±8 pixels
  in each axis; lines393–399) and counting still-visible items (443–450). No
  original character/animation, graphics, tunes, tables, hardware, ROM, gameplay
  state machine or slot-allocation logic.
- New didactic rules: directions hold to move like the original; A is only the
  start/retry action, B is a non-qualifying help card. Motion near a marked
  piece tidies it automatically. Both score and pending pile meter have noncolor
  signals; only a real proximity pickup after actual movement qualifies for
  later Rush discovery. Walking, opening help and waiting cannot unlock it. Short-help leaves the clock running.
- New authored short layout is 9 seconds / 10 possible items / 7 clean target.
  The full game has six independent routes with 14–22 second rounds. Reaching
  the goal and maintaining low pending debris until the end passes the level.
  Progress is stored only in the full-route key. Full parks showcase original
  LCD kana, English, monochrome or themed colour, responsive GAKURO POCKET.
- Visual character design: a student caretaker, six stylized herbivore/bird
  silhouettes, and leaves/fences. No crude graphics or dialogue. Decorative movement is
  suppressed with reduced motion; original gentle foley uses the optional native
  Rush mixer and has no background music.
- Commands: `sh scripts/build-poop-panic-puddle-park.sh`, native mode via `PUDDLE_NATIVE=1`.
  Unit proof sweeps the boundary mechanically and compares native/WASM states.
  Browser fixture drives real keyboard/touch, can sample colour/English,
  checks two pause types, and records cover, live movement and outcome screenshots.
