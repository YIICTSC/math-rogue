# 湯けむりの標本道 / Thermal Specimen Trail

MiniGameRush candidate 120, puzzle. Standalone package intentionally does not edit the shared
registry, native wrapper switch, build/version, or other games. Planned key:
`lab/pocket-thermal-specimen-trail`.

- Upstream credit is first-party Arduboy Minesweeper, Sergei Petrov (SuperSolik), MIT ©2023.
  Exact pin `523b23abb239f0e520a01073acc92cb24fb262b4`, LICENSE blob
  `db81893c820226302f7bff3ae89a12f42fed21c4` and `minesweeper/game.h` blob `0d015883df5b194f9e7f23a8e3519c531bc7abcc`.
  Narrow abstract neighborhood count and mark/reveal behavior only; no upstream code, artwork,
  layouts, fonts, binaries, ROM, brand, music or sounds. Other projects in the repo are out of scope.
- Deduplication at audited 117 branch `377d93032e758829db0061401bb4a60002ed08e7`.
  Rule boundary: Hashi connects by placing bridges; Starlight reconstructs a recalled path;
  Thermal surveys physical orthogonal trails through hidden vent terrain, requiring an exact local
  calibrated sweep after flagging the real vents. Neither bulk revealing nor flag totals alone can win.
- One dedicated trial and eight original persistent full surveys. Start hut and one perceived clue
  are already surveyed. Selected tile can be scouted freely, but a destination only counts as a beacon
  when traced through orthogonally connected surveyed safe ground back to the hut.
- A surveys a square. B flags/unflags a suspect vent. A on a surveyed clue probes its surrounding
  open neighborhood only when flagged/identified vents equal its count. A successful *positive*
  count sweep must uncover real adjacent ground and is required for completion. An exact flag count
  with the wrong squares can really burn one shield. Two distinct heated vents cause a genuine loss
  even during Jikkuri. Known hot vents are distinct from merely flagged sites and do not deal
  repeated heat on rescanning.
- No native countdown in either mode. Rush keeps its round timer in the existing host;
  Jikkuri does not use it. Neither idling nor reaching two isolated targets unlocks. Successful
  trial invokes `onPlayable` and `onTrialEnd(true)` once; two heat strikes invoke only
  `onTrialEnd(false)`. Full rooms unlock on success under
  `learning-rogue:thermal-specimen-trail:v1`, with distinct validated `open` and `best` fields.
- Kana is in the LCD, not just the HTML. Palette shapes differentiate covered cells, flags,
  vents, connectors and beacons. Own event sounds are synthesized and respect master/local mute;
  no other game's sound or upstream recording is played.
- `scripts/fixtures/rush-cohort121-thermal.mjs` gives natural input tapes, terminal negatives, and
  `thermalThumbRecipe` matching the standard 2:1 action-frame capture input. The action witness
  requires an actual positive-count sweep while the game remains active, not gameplay boot or title art.
