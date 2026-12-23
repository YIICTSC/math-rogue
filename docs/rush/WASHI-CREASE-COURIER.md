# Washi Crease Courier / 和紙の折り筋便

An original Learning Rogue paper workshop. D-pad moves. A switches between
walking and pressing a crease. Walking never consumes a fold; crossings remain
reusable. When the press is on, a crossed cell edge becomes a permanent wall
from both sides. Fold stamp 1, then stamp 2, then carry the letter to the mailbox.
B highlights the current stamp. Prematurely creasing stamp 2, running out of
folds, or permanently cutting off the remaining route is a real loss. Merely
passing a stamp with the press off, or reaching the mailbox before both stamps,
does not win. Every successful run has two physical wall changes.

The eight full sheets are distinct authored boards; full play is untimed and
save is advanced after actual delivery. The short sheet is playable in ordinary
Rush with the host's 12-second deadline or in Jikkuri without any deadline, but
Jikkuri must still deliver or lose. No game BGM; only original local cues. Walk
mode and fold mode use text and line shapes, not color alone. The LCD switches
between hiragana/katakana and English. The common hardware-style shell has
A/B and 2:1 pixel artwork in both orientations.

The 12-second short objective:
- 2つのしるしを順に折り、手紙を届けよう。
- Fold both stamps in order and deliver the letter.
- ふたつの しるしを じゅんに おり、てがみを とどけよう。

Integration handoff (do not publish ahead of the parent wave):
- Key `lab/pocket-washi-crease-courier`, puzzle, chapter 8, 12 seconds.
- `WashiCreaseCourier` product bridge accepts `embedded`, `paused`, `palette`,
  `languageMode`, `hostTimedOut`, `untimedTrial`, native `getSfxLevel` and frame
  callback. Pass the host's actual Jikkuri flag for embedded untimed play.
- Short win scores 266; full stage 1 win scores 266 and persists {open:2,best:266}
  under `learning-rogue:washi-crease-courier:v1`. Fold failure unlocks nothing.
- Source LongCat / jaguile6 / MIT reference only; preserve original OBONO notice
  byte-for-byte. Add all files under public/arcade/washi-crease-courier to the
  distribution/Android plans; no registry changes included in this draft.
- Thumb `lab--pocket-washi-crease-courier.webp`, actual live fold 1, 256 × 128.
  Fixture exports `washiDriver` and `washiThumbRecipe`. Grid solver sees actual
  geometry and issues physical inputs. The proof checks an unreachable wrong
  order and full save/re-entry, not only an on-screen success message.

Only the abstract persistent movement obstruction was consulted in LongCat.
In contrast with Fold Atlas Circuit's graph-covering itinerary, player travel
does not consume edges without active folding, and the object of this game is
ordered sealing and postal delivery rather than visiting every graph edge.
No original source, levels, ROM files, imagery or sound have been copied.
