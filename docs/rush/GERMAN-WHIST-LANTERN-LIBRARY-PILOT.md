# German Whist | 学ロ・灯りの書庫
Standalone GAKURO POCKET adaptation. This branch intentionally does not register
a tile or change Rush progression/release visibility.

- Pinned first-party code: Press Play On Tape / Filmote `b4651f281c1523ab5e8950f602e9c1e264599412`,
  only trick-winner/follow-suit decisions. Keep the exact BSD-3 redistribution
  notice in both source and public package. No original art, faces, AI, audio,
  fonts, levels/deals, ROM or hardware code. Vampirics is credited only as the
  original game's graphics artist; those graphics are not distributed here.
- Original presentation: Lantern Library setting, four original leaf/bloom/dew/star
  pixel suit silhouettes, custom slim covers/tables/luminance palette, a
  palette-independent legal-move treatment, kana inside the 128×64 LCD, English option.
- Directions: left/right select cards, up/down skip four; A plays/confirms results,
  B is the in-table rule card; MENU pauses the full game. The shape and border
  indicate suit and validity without depending on color. All play is for points
  toward a result, no stakes, wagers or purchases.
- Full game: five independent 52-card deals, play 13 draft tricks and then
  13 scored tricks to majority; choose next table after a win. Only the full mode
  writes its unlocked table count to its private save key.
- Short trial: two draft tricks + three scored tricks (target two). An actual
  legal submission in scoring is the single qualification threshold (draft,
  hover, browse, rules, pause and idle never qualify). The score/success callback
  occurs only after review of the final resolved trick.
- Standalone deterministic build and UI tests: see `scripts/build-german-whist-lantern-library.sh`,
  `scripts/test-german-whist-lantern-library-native.mjs` and
  `scripts/test-german-whist-lantern-library-browser.mjs`. On eventual integration
  use the existing shared full navigation and optional Rush-only native bus. This
  pilot has its own library-card taps, not unrelated ambient/menu music.
