# Display Shelf Studio / 図工室・かざり棚

A classroom shelf puzzle. Arrange the ornaments in the same order as the sample,
and press A to check. The two columns show the *count* of marks already in
their correct places and the count of matching marks that belong elsewhere.
Matching marks are compared once only, even when two or more look the same.
No row identifies which particular position is correct. Left/right chooses a
slot, up/down changes its ornament, and B reviews earlier check records.
An invalid repeat on a beginner shelf or a row already in the log doesn't
use a check. A valid attempt becomes a real row; exhausting the budget loses.

Two worked examples start each shelf. The narrow short puzzle has 3 spots,
5 possible marks, no repetitions, 4 checks and 2 possibilities after its
worked examples. The eight full shelves expand to 4 spots, 6 marks and
controlled repetition; the number of possibilities after their built-in
examples increases from 2 through 42. The examples are self-checked when
building the game, and an independent multiset oracle checks their grading.
One training row cannot accidentally clear the game or count as a player's win.
Every graphic uses a distinct ornament outline in both color and monochrome.

The limited rules reference is Mastermind by Frank van de Ven on Arduboy, MIT,
source pinned in the release notice. Neither its code, named product, artwork,
probability/state declarations, controls implementation nor external resources
are used. All fixed shelves, original example records, glyph pixels and effects
are new. This is a classroom ornament arrangement, not a cipher or authentication.

## Integration
- lab/pocket-display-shelf, chapter 8, puzzle/lab, ordinary 16 seconds.
- JA: 見本と同じならびを見つけよう。
- EN: Match the sample's ornament order.
- Kana: みほんと おなじ ならびを みつけよう。
- Pass actual Jikkuri as untimedTrial. True trial win reports onPlayable,
  onScore, onTrialEnd(true); four genuine wrong checks report only false.
  Ordinary host timeout shows the time-over phase, with the host settling.
- Short physical witness: [1,2,4] yields exact 1 / elsewhere 1; [3,1,4]
  succeeds thereafter with 280 (300 for the direct valid solution).
- The first full solution [2,4,1] records {open:2,best:300} in
  learning-rogue:display-shelf:v1. There is one save independent of locale,
  and trial success does not alter it.
- Use the common native A/B frame slot, scoped effects only, no BGM. Source,
  copying, build and core release files are captured in public/arcade/display-shelf.
- lab--pocket-display-shelf.webp is a genuine 256 × 128 capture with two
  starter records and one true player check. Fixture shelfThumbRecipe reproduces it.
