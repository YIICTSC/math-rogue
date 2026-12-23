# Greenhouse Switch Carts / 温室の席替え台車

Two seed trays are on separate, constrained physical rail grids. Select the cart being driven with A; drive with the D-pad. B exchanges the carts only if both stand at the two oppositely paired stations for the current numbered bridge. The bridge has a physical gap, so it cannot be crossed by directional movement. Trying it at the wrong spot uses one of three batteries. A bridge is used once, with links solved in order. Cart identities do not change: each must be moved to its own matching shape on the other side or back after multi-link rooms. The single-link short and eight differently laid-out complete puzzles have real wins and losses. A partial exchange never discovers the cabinet. Nothing here implements a battle or repeats an existing one-cart maze or carry-and-dock palette puzzle.

Rules are original except the abstract exchange of two occupied positions from Creapawn, an Apache-2.0 Arduboy game by Revlis64. The game does not reuse any upstream code, movement, facing/damage logic, art, audio, name, levels, ROM, or other data. See SOURCE, COPYING, and BUILD in the shipped assets.

Short is silent. Full uses original event tones on the existing scoped SFX bus and honors both user volume and cabinet mute. Complete-level records and the selected maximum stage are saved only after true completion. Untimed Jikkuri never applies either timer, but a third battery loss ends the attempt; ordinary short timers remain in effect. All labels have Japanese, kana, English variants; device layout uses the shared 2:1 GAKURO POCKET shell.

At integration use key `yard/pocket-greenhouse-switch-carts`, id `pocket-greenhouse-switch-carts`, genre puzzle, inner logic, 12 seconds. Short score 235; first full room score 275 and open = 2.
Goal text: 「台車を入れ替えて、苗をふたつ届けよう。」 / “Swap the carts and dock both seed trays.” / 「だいしゃを いれかえて、なえを ふたつ とどけよう。」.
Control cue: 「十字で移動、Aで台車切替。同じ番号の向かいの端でB。」 / “D-pad moves; A selects a cart. Press B on both ends of a numbered link.” / 「じゅうじで うごく。Aで だいしゃを かえる。おなじ ばんごうで B。」.
