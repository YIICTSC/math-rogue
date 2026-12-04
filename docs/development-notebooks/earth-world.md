# 地球ワールド／RPGオンライン3D｜開発手帳

更新：2026-12-04 08:07 JST ｜ [開発手帳の一覧](README.md)

- **main・Web配信確認済み：** [#244](https://github.com/YIICTSC/math-rogue/pull/244) 滑らかな360度操舵、長押しで加速、離すと減速、ラリー風3D車体。反映後の [Actions 47003974831](https://github.com/YIICTSC/math-rogue/actions/runs/47003974831) 成功。物理ハンドルや学校端末での試乗は未確認。
- **先行反映：** 3DのPC画面で視点リセットと素材ボタンの重なりを解消し、W二度押しダッシュを修正 [#195](https://github.com/YIICTSC/math-rogue/pull/195)。地図検索後にクリックした場所を開始位置にする機能 [#196](https://github.com/YIICTSC/math-rogue/pull/196)。水や建物などでは安全な近傍点を案内。車の長押し操作は [#198](https://github.com/YIICTSC/math-rogue/pull/198) から段階的に改善。
- **次／保留：** 配信と既存操作を監視。旧統合PR [#168](https://github.com/YIICTSC/math-rogue/pull/168) の共同ワールド、サーバー永続化、Render変更はこの車の改修には含めない。学校端末での既存操作と同一地図の2D/3D表示は別確認。

[既存RPGオンライン手帳](../rpg-online-development.md) ｜ [車体と操作](../rpg-earth-road-car-visual.md)

## 作業方針の切替（2026/12/05 02:47 JST）
**一時停止。** アイランド完了後に、ほかの保留項目と同時に再開せず、この項目を引き継ぐ順番が来てから完了まで進める。以下が最新欄。上は履歴。

- ギザの景観改善は先行配信済み。成田・富里の記録地図で、遠景の描画時に実在の建物セルを欠落させない候補を確認、[Actions #47316843889](https://github.com/YIICTSC/math-rogue/actions/runs/47316843889)合格。開発版のみ。
- 再開は建物の遠景改善について、古い地物や道路・衝突に影響しないことと、実サイト・複数地域での描画確認。必要なら地表・建物形状・テクスチャを一つの地域表現フェーズにまとめる。
