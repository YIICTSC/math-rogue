# 地球ワールド／RPGオンライン3D｜開発手帳

更新：2026-12-04 08:07 JST ｜ [開発手帳の一覧](README.md)

- **main・Web配信確認済み：** [#244](https://github.com/YIICTSC/math-rogue/pull/244) 滑らかな360度操舵、長押しで加速、離すと減速、ラリー風3D車体。反映後の [Actions 47003974831](https://github.com/YIICTSC/math-rogue/actions/runs/47003974831) 成功。物理ハンドルや学校端末での試乗は未確認。
- **先行反映：** 3DのPC画面で視点リセットと素材ボタンの重なりを解消し、W二度押しダッシュを修正 [#195](https://github.com/YIICTSC/math-rogue/pull/195)。地図検索後にクリックした場所を開始位置にする機能 [#196](https://github.com/YIICTSC/math-rogue/pull/196)。水や建物などでは安全な近傍点を案内。車の長押し操作は [#198](https://github.com/YIICTSC/math-rogue/pull/198) から段階的に改善。
- **次／保留：** 配信と既存操作を監視。旧統合PR [#168](https://github.com/YIICTSC/math-rogue/pull/168) の共同ワールド、サーバー永続化、Render変更はこの車の改修には含めない。学校端末での既存操作と同一地図の2D/3D表示は別確認。

[既存RPGオンライン手帳](../rpg-online-development.md) ｜ [車体と操作](../rpg-earth-road-car-visual.md)

### RPGオンライン共通：建材を立体サムネイルで表示
- 建築工房の全221建材と3D画面の素材・ショートカットに、既存のワールド用形状と素材をレンダリングした立体画像を使用。木材・石材を先に並べ、板、縁、階段、柵や装置の違いを一覧で見分けやすくした。
- サムネイルはWebPの画像1枚にまとめて共有。ゲーム中にサムネイル用の3D描画を追加せず、画像が取得できない場合は従来のアイコンで選択・登録が可能。素材数、消費、配置、セーブ形式は変更なし。
