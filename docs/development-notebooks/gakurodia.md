# Gakurodia｜開発手帳

更新：2026-12-04 09:23 JST ｜ [開発手帳の一覧](README.md)

- **main反映済み：** 名称「Gakurodia」と世界観イラスト [#251](https://github.com/YIICTSC/math-rogue/pull/251)。一般プレイヤーへの開放ではない。
- **反映待ち：** 昼夜・穏やかな天候 [#257](https://github.com/YIICTSC/math-rogue/pull/257)、既存3D主人公選択 [#260](https://github.com/YIICTSC/math-rogue/pull/260)、訓練場 [#261](https://github.com/YIICTSC/math-rogue/pull/261)。依存順で反映する。3件はそれぞれの開発ブランチで検査済み。
- **後続開発版 [#269](https://github.com/YIICTSC/math-rogue/pull/269)：** 宿で翌朝まで休む、石門の番人、古い水路図と分水路、探索手帳の横画面修正。実入口から通常モードで表示・起動しないこと、デバッグ時のみ遊べること、手帳の保存・復元をPCとスマホ幅で確認。既存チェックと追加の探索チェックは[GitHub Actions](https://github.com/YIICTSC/math-rogue/actions/runs/47232995822)で合格。先行3件の反映待ち。
- **次／完成条件：** 開発版の依存順を守って反映し、同じ条件で入口・操作・セーブ互換を再確認。一般公開は別判断。

[既存ロードマップ](../gakuro-fantasia-roadmap.md)

## 2026-12-17：3D探索の見直し

- Skyrimの[公式PCマニュアル](https://assets.ctfassets.net/rporu91m20dc/1poliwondakI2QwKQMY2QI/b79ecee4541dd1ba7c7a85b453f0e9b2/manual_skyrim-le_pc_en-us.pdf#page=4)から、画面中央を空け、方位と向かうべき場所を上端で確認する考え方を参照。素材・意匠はGakurodia独自。
- カメラに追従する方位帯と、村の依頼の進捗に合わせた目印。既存の操作、セーブ形式、デバッグ専用導線は変更しない。
- 二層の雪山の稜線、夜空のオーロラ、草の密度、旅人の刺繍入りマントと村人の表情を改良。既存の選択式主人公モデルはそのまま。

## 2026-12-17：冒険システム拡張 第1弾

- [比較・受入条件表](../gakurodia-feature-parity.md)に本編20分野と公式追加コンテンツ系4分野を整理。比較表の状態は着手前の基準。
- 開発版では、フィールドの探索手帳から「旅の支度」を開き、地図・発見済み地点への移動、採集・所持品・装備・売買・制作、成長・分岐依頼、住人の予定を確認・操作できる。旅の支度での変更は以前のセーブ形式に任意欄として保持。
- 未完了：装備と魔法・隠密・敵AIの野外戦闘連携、住人の3D移動・追従・現場での治安判定、広域マップと乗騎・住居、追加シナリオなど。デバッグ専用入口を維持。
