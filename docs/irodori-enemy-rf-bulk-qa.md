# RF 生成後の一括検品

1. 未採用320本のWAVを生成し終えてから、各shardのZIPを別々のディレクトリーに展開（同名のraw-index.jsonを上書きしない）。
2. 参照の出自は、生成計画と同一バイトの旧QA ledger（`--reference-ledger`）で照合する。承認済み212 IDは旧FLACのSHAと一致、仮参照108 IDは個々に `reference_status=provisional` と参照WAVのSHAを必須化。仮参照は音声・読みが合格域でも `hold_provisional_reference` に留める。
3. 生成ブランチにある900件の manifest を読み取り、main の採用済み580件の照合データを `--accepted` で渡す。新版の準備は旧採用音声・正本を書き換えない。
4. 最初に `--plan` で320 ID、SHA、モデル、同一IDの台詞と話者を検証する。1 IDでも欠けているとASRを起動せず、欠けたIDを coverage.json に書く。
5. `--plan` を外すと原WAVと音量調整済みOGGを1つの独立ASRで検査。報告は1候補ずつ保存。同じWAVと設定なら途中から再開できる。
6. `summary.json` の `candidate_pass` は採用ではない。原音/OGG双方が合格し、語尾と転写に疑わしい点がない候補のみ。促音の表記揺れ、疑わしい尾、低信頼、読み違い、余分な声は別分類でまとめて確認する。語尾やノイズの聴感、演技、声の印象をASRのみで断定しない。

```sh
python scripts/irodori-enemy-rf-bulk-qa.py \
  --index /staging/shards/*/raw-index.json \
  --manifest docs/irodori-enemy-rf-manifest.json \
  --reference-ledger /staging/irodori-enemy-rf-progress.json \
  --accepted /staging/irodori-enemy-release-580.json \
  --out /staging/RF-QA --plan
```

実行時は ffmpeg、faster-whisper 1.2.1、pykakasi 2.3.0 を使用する既存ASR環境を用意し、必要なら `--asr-python` でそのPythonを選ぶ。本作業では main への書き込み、採用マニフェスト更新、旧採用580本の再生成は行わない。
