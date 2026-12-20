# Peg Solitaire: Learning Rogue Star Lanterns

An isolated, author-credited Pocket cabinet. Not in any menu, game registry or
debug launcher. No parent route or shared assets are modified by this pilot.

- **Original mechanics.** One D-pad step on each press, ordered Up, Down,
  Left, Right before A then B, as on the original. A selects a peg or jumps
  over exactly one adjacent peg into a vacant hole two spaces away. B walks
  backward through the complete move history and returns the cursor to the
  restored peg. Wrong-hole and stuck positions keep the board playable for undo.
- **Original content.** 16 independent layouts (3–17 jumps), plus a separate
  two-jump, 29-second trial; all use the visible centre goal. It is the intended
  finishing position on all 17 layouts. The LCD graphics and Japanese 7×7 pixel
  glyphs do not use upstream artwork or fonts.
- **Owned chassis.** Native GAKURO POCKET, 128×64 integer LCD, keyboard,
  D-pad/A/B touchscreen or gamepad. The main language modes switch in-game
  kana or English and preserve the board. Original and subdued color both
  retain distinct shape signals for cursor, selection, peg and goal.
- **Loop.** Original A rules/B play title flow. On the rules panel choose A
  for a new first board, B for continuing. A centred final peg clears,
  progresses and saves the next board. Use either button on All Clear to
  return to the title. The trial neither creates nor writes a campaign save;
  first successful jump qualifies the callback, not opening/selecting the board.
- **Scope.** MIT © 2023 FrankVanDeVen; pinned authored source and reproduced
  MIT notice in [the local licence bundle](../../public/arcade/star-peg-solitaire/SOURCE.txt).
  Upstream campaign layout/title images are not copied. Exact CI compares 49
  cells, cursor, selected peg and undo depth per input frame against actual
  extracted upstream routines driven over the new layouts.
