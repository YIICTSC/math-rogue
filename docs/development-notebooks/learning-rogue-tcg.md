# 学習ローグTCG｜開発手帳

更新：2026-12-04 09:23 JST ｜ [開発手帳の一覧](README.md)

- **反映待ち：** 全584枚の台帳、配置支援、二重発動修正 [#256](https://github.com/YIICTSC/math-rogue/pull/256)。PRの検査は合格、main・公開未反映。
- **後続開発版 [#268](https://github.com/YIICTSC/math-rogue/pull/268)：** 個別の効果を **211/584枚** 検証、残り373枚。原画64件の参照、配置UIと攻撃演出の改善を既存素材だけで統合。全体型検査・回帰と、PCおよびスマホ縦横のブラウザ入力を確認。横844×390では、盾の消費と攻撃後の操作継続まで確認。[GitHub Actions](https://github.com/YIICTSC/math-rogue/actions/runs/47230629869)は合格。物理端末と公開版は未確認。
- **次／完成条件：** まず基盤をmainへ。後続の正確な差分でCI・Webを確認してから、残るカード固有効果を単位ごとに進める。全584枚の効果・説明・演出、対戦進行と既存カード回帰を確認する。

[既存のカード効果再設計計画](../placement-tcg-unique-card-effect-redesign-plan.md)
