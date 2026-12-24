# Single Ennead: Starcard Court / シングル・エネアド 星札の盤
A new classroom constellation card game. Both players start with five cards.
Use directions to choose one of the remaining cards and press A. Move the
cursor to an empty space on the three-by-three board and press A again.
B returns to card selection before placing. The rival responds after a clear
visual turn. For each touching edge, the placed card captures an opposing
card when its edge is stronger than the opposing edge; no chain captures.
After nine placements, all owned board cards and remaining hand cards count.
The player must have a true strict majority to win. Draws and defeats do not
unlock a title or award a consolation score. No wager, ownership transfer,
purchased item, coin, or currency appears.
Eight full matches: ordinary comparisons for 1–3, equal comparisons also
capture for 4–6, and 1 can also capture 9 in 7–8. Every deck is newly authored.
The short match has six valid historical placements and three empty positions.
It is a real endgame with two selectable cards, actual deterministic rival
moves, and both genuine win and loss/draw paths; Jikkuri removes the deadline.
The rival maximizes captured adjacent cards, then exposed edge strength.
A full win saves the next match and best score; short attempts do not alter
the full save. Three visible language options keep the open board intact.
Owner borders use two bars for the player and a crossed corner for the rival.
The game is intentionally silent: no unlicensed original audio, generated
music, or generated effects are included.
Reference: Single Ennead, Jay Chan (Corruptio), MIT source pin in SOURCE.txt.
Only the abstract adjacent-edge comparisons, 3x3 board and tally were studied;
no original implementation, data tables or media reproduced. The classroom
card decks, symbolic faces, stage configuration, animations and UI are new.
The repo's upstream author describes an FF demake; none of that franchise's
characters, artwork, branding, card names, values or music are incorporated.

## Integration
- yard/pocket-single-ennead-starcard, Puzzle / yard, chapter 8; ordinary time 16 seconds.
- JA: 星札を取り合い、多数で勝とう。
- EN: Capture cards and win the majority.
- Kana: ほしふだを とりあい、おおいほうで かとう。
- Use the native cabinet, pass actual Jikkuri as untimedTrial, callback win
  only after a strict majority. No BGM/SFX.
- Short legal winner: zero-based card/cell [[3,2],[4,5]]; true failure:
  [[4,5],[3,8]] (4:6), and draw [[3,5],[4,8]] (5:5). Full level one: [[0,0],[1,6],[2,3],[3,2],[4,8]].
- Last three empty positions start at cells 2,5,8. Remaining hand is cards 3,4.
- WASM, SOURCE, BUILD, COPYING and actual gameplay thumb are the five
  public files. Fixture starThumbRecipe captures the first real choice and
  AI response while the match has one remaining empty position.
- Catalog wrapper: StarcardCourt, export StarcardSlots. Id and driver in
  scripts/fixtures/single-ennead-starcard-driver.mjs. Local storage key
  learning-rogue:single-ennead-starcard:v1.
