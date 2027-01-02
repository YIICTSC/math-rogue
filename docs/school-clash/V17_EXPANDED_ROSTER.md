# V17: 扉を越えた放課後クラッシュ
The original roster indexes 0–5, saves, dedicated pair art and the debug-only
entry are retained. Six crossover fighters are appended, never renumbered.
Magic's official character illustrations and Dungeons 2's independent
character illustrations and recorded voices are the reference material.
No elementary protagonist's voice is introduced.

| Index | Fighter | Individual specialty |
|---:|---|---|
| 6 | 星宮あかり | 星冠スタークラウン・リンク: five advancing star strikes |
| 7 | 花咲ひより | 命花ブルームガーデン: extended reach and confirmed finisher heals 6HP |
| 8 | 朝霧 蓮 | 蒼風ストームブレイド: six close high-speed strikes and faster normals |
| 9 | 御影 颯真 | 氷律フロスト・オーダー: three travelling ice strikes and extended final stagger |
| 10 | リリア | 天極グランドクロス: sword reach and a grounded-to-air finisher |
| 11 | オーレネ | 聖日の祝祭: long-range dawn magic and confirmed finisher heals 8HP |

Each newcomer uses 48 core, 12 chain, 8 dash/throw, and 8 walk cels, 9 effect
cels and a dedicated portrait. New defeated poses are authored horizontal art;
the renderer does not apply the old simulated rotation to them.

132 ordered leader/partner campaigns (66 unordered pairs) support specific
opening/ending stories, with 132 illustrated scenes, 528 actual JA recordings,
localized Japanese/English/kana subtitles, and three distinct solo rivals
excluding the selected two. The original 15 dedicated duo moves are intact.
The 51 new duo techniques combine the two original animated subjects and each
hero's actual VFX into pair-specific, eight-cel translucent action sheets and
dedicated split-panel cut-ins at runtime; they are not reuse of OP/ED art.
Each has a distinct name, strike family and two real voice calls. The bounded
art cache holds at most five composed pairs. The three separate audio groups
have an exact local allowlist; no arbitrary or unlisted voice paths accepted.

## Verification
Existing V16 tests remain, including old 15 dedicated asset sets, dual voice
order and captions, interruption and cover, as well as V10–V15 tests.
Expanded tests include:

- test-school-clash-expanded-roster.mjs: all 132 ordered pair scripts/rival
  ladders/serialize-restore, twelve distinct techniques and real damage,
  healing, launch behavior, strict local voice paths and rejects.
- test-school-clash-pair-assists.mjs: all 66 pairs in both lead orientations,
  actual duel/belt/rpg/rogue damage, timing/cooldown/rejection.
- CLASH_EXPANDED_CAMPAIGN=1 test-school-clash-rpg-full-campaign.mjs:
  24 full campaigns, 240 exact save restores, 36 actual solo CPU victories;
  original 60 campaigns remain separately tested.
- test-school-clash-expanded-assets.mjs verifies the 702 new encoded distinct
  local files, atlas dimensions/separation/ground and motion cels, Ogg
  signatures and physical dialogue/duo asset coverage.
- Browser tests: expanded picker, sprite, illustrated OP and pair assists,
  plus test-school-clash-composed-browser.mjs for every one of the 51 composed
  action/cut-in assets. The latter is a source-level browser canvas proof
  complementing actual gameplay.

The 132 pair calls have their own Japanese, English and kana captions. Japanese
matches the exact final audio provenance, and no auto-translator may substitute
a menu label. The original V16 pair strike timing and all 15 voiced calls are
preserved exactly. The new voice assets are 564 unique files with physical Ogg
length and SHA verification, 530 independent ASR matches and 34 phonetic
same-reading reviews (not a substitute for human listening). Every original
reference checksum is retained.

### Story dialogue cold-start resilience
A real cold HTML audio decoder could take longer than the old 1.5s start timeout and silently skip a 4.5s line. Story-only playback now allows up to 6.5s HTML startup and an 8s overall startup budget before completion/fallback, with its lane lifetime covering startup plus the existing maximum speech duration; combat/assist deadlines remain unchanged. Active voice mode never auto-advances an unavailable line: the visible localized message keeps Replay/Next usable. Muted dialogue preserves the automatic text timing. Pause/replay/skip and visibility/scene cleanup cancel pending starts. Formal browser checks deliberately delay only the real first Ogg response by 2.7s, deny/recover the same real file, pause during pending load, and verify muted automatic progression and actual successful voice completion. Full new-character campaign tests independently verify actual opening and ending voice completion.
