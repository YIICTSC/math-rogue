# JelliBoi: Learning Rogue Lantern Tide

The original FreezingSnail MIT lifecycle drift, clock, impulse and contact
rules are pinned at `a13223c8`; the rest of the implementation is new.
Nothing ships the original ROM, original sprites, menus, map, music, FX
or EEPROM. The four life stages each have their own native 128×64 display
and newly designed creature: drift to the floor, grow through the polyp
stage, steer the small bud and mature into a bell-and-tentacle swimmer.

B is a fresh directional pulse; it is gated by early bud growth. A held
in the adult stage dives. The adult's tentacles collect new light pearls
and can independently repel fish, but a hit on the bell always takes
priority. New sea-floor motifs, color kit, pebbles, fish and eight distinct
current expeditions make an actual complete edition, with localized
kana LCD art and an English alternative. The short course starts midway
through bud growth and asks for one pearl and reaching the lantern gate.
An actual pulse or contact qualifies; idle growth and steering do not.
Full progress uses its own save; the embedded trial never writes it.

This is an isolated prototype, with no shared registry or publication edits.
