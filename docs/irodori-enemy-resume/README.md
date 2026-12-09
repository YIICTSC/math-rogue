# 学習ローグ・敵ボイス残り320本の再開手順

**生成は停止中。この資料の作成では生成・GitHub Actionsの起動・ブランチ更新をしていません。**

- 公開用反映済みの波: [PR #275](https://github.com/YIICTSC/math-rogue/pull/275)、main `e69f059c942ad8aa3f64234ad6fab11f0f5a4e5e`。採用済み580本だけ。320本は従来音声を維持。
- 制作の正本: [生成専用PR #191](https://github.com/YIICTSC/math-rogue/pull/191)、ブランチ `voice/irodori-enemy-rf`。スナップショット [8d2f7da4](https://github.com/YIICTSC/math-rogue/commit/8d2f7da4b39438730d7cd8bdb52393236ca9924b)。このPRは全900本の制作・検査用で、公開用の580本PRとは別。
- 再開に必要な正本ファイル: [900枠の台帳](https://github.com/YIICTSC/math-rogue/blob/8d2f7da4b39438730d7cd8bdb52393236ca9924b/docs/irodori-enemy-rf-manifest.json)、[採用・試行・参照の記録](https://github.com/YIICTSC/math-rogue/blob/8d2f7da4b39438730d7cd8bdb52393236ca9924b/docs/irodori-enemy-rf-progress.json)、`docs/irodori-enemy-rf-references/`、`docs/irodori-enemy-rf-batch.json`、`scripts/irodori-enemy-rf.py`、`.github/workflows/irodori-enemy-rf.yml`。
- [残り320本の一覧](./enemy-voice-remaining-320.json) は、正本900枠から採用済み580本を差し引いて作成。通常183（高校113、マジック70）、バカンス137（高校73、マジック64）。承認済み参照あり212（発話未試行34、試行済178）、参照の合格待ち108・18話者。正本の承認済み参照132音は、Git上にすべて存在確認済み。

## 再開の判断

1. 再開を頼まれたら専用ブランチの最新HEAD・Actions稼働状況・台帳を再取得し、JSONのauthoritative snapshot以後の採用を優先する。mainから再構成せず、正本の試行記録・承認済み参照を引き継ぐ。
2. 専用ブランチの完全な対象領域をチェックアウトし、`python3 scripts/test-irodori-enemy-rf-batch.py` と `python3 scripts/irodori-enemy-rf.py --plan` で事前検査する。Planは台帳・既採用OGGのハッシュ等を確認して、生成・モデル取得をせずに終わる。
3. 現行手動バッチC106の3本はすべてround 3 seed 0を試行済みなので、そのまま再実行しない。まず承認済み参照のある未試行の発話から1話者1本、または `pending` モードのプランを再計算。JSONの `proposedNextBatchNotApplied` は未適用案で、実行前に最新台帳を再照合する。参照未合格者は同キャラの別台詞で参照を合格させてから本編へ。承認済みOggを再生成しない。品質条件を下げず、発話外ノイズを別に確認する。
4. 再開を決めた時だけ、検査済みの変更を `voice/irodori-enemy-rf` に反映。制作workflowは同枝への `docs/irodori-enemy-rf-batch.json` のpushで1回起動する。直接mainには置かない。制作workflowは現在既定ブランチにないので、既定ブランチを要求する [workflow_dispatch](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_dispatch) に依存しない。CPUのGitHub runner・書き込み権限・IrodoriとASRの依存配布への到達が必要。並行起動は避ける。
5. 成功本だけを原音・ゲームOGGの両方で確認し、公開時は生成音声専用PRと検査を残す。GitHub上の既存音源を維持し、不合格・未確認は含めない。
