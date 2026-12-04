# Gakurodia｜開発手帳

更新：2026-12-04 09:23 JST ｜ [開発手帳の一覧](README.md)

- **main反映済み：** 名称「Gakurodia」と世界観イラスト [#251](https://github.com/YIICTSC/math-rogue/pull/251)。一般プレイヤーへの開放ではない。
- **反映待ち：** 昼夜・穏やかな天候 [#257](https://github.com/YIICTSC/math-rogue/pull/257)、既存3D主人公選択 [#260](https://github.com/YIICTSC/math-rogue/pull/260)、訓練場 [#261](https://github.com/YIICTSC/math-rogue/pull/261)。依存順で反映する。3件はそれぞれの開発ブランチで検査済み。
- **後続開発版 [#269](https://github.com/YIICTSC/math-rogue/pull/269)：** 宿で翌朝まで休む、石門の番人、古い水路図と分水路、探索手帳の横画面修正。実入口から通常モードで表示・起動しないこと、デバッグ時のみ遊べること、手帳の保存・復元をPCとスマホ幅で確認。既存チェックと追加の探索チェックは[GitHub Actions](https://github.com/YIICTSC/math-rogue/actions/runs/47232995822)で合格。先行3件の反映待ち。
- **次／完成条件：** 開発版の依存順を守って反映し、同じ条件で入口・操作・セーブ互換を再確認。一般公開は別判断。

[既存ロードマップ](../gakuro-fantasia-roadmap.md)

## 作業方針の切替（2026/12/05 02:47 JST）
**一時停止。** アイランド完了後に、ほかの保留項目と同時に再開せず、この項目を引き継ぐ順番が来てから完了まで進める。以下が最新欄。上は履歴。

- 旧候補の統合と両手装備はmainに入り、公開側のデバッグ動作を先行確認。通常の一覧は非表示。
- 次のトワの分かれ道の依頼はデバッグ限定の作業枝に保全。[Actions #47308856734](https://github.com/YIICTSC/math-rogue/actions/runs/47308856734)合格、未反映。再開後は通常非表示、旧セーブ、受注・完了・中断の実ブラウザ回帰をまとめて確認。
