# Pages 容量対策: 読み取り専用の分離台帳
このツールは分類・ハッシュ・総和の確認だけを行う。既存ファイルを書き換えない。配信バンドル、別ホスト用リスト、ルーティング設定は生成しない。optional-candidate は検討候補であり、削除、外部配信、デプロイの承認ではない。

入力は固定 main `bb7c282457252a7fd13cdf5fa2009ae1f0ed7019` を既存 Pages と同じ条件でビルドし後処理した dist。入力元は CI のチェックアウトで確認する（CLIのSHA引数は呼出側の宣言で、dist単体にはコミット証明がない）。台帳はコピー、音源変換、Opus除外、ファイルの移動、公開操作を一切行わない。出力は入力から独立した、親ディレクトリが存在する未作成のフォルダに限る。

```sh
node --test scripts/test-pages-partition-ledger.mjs
node scripts/pages-partition-ledger.mjs /absolute/path/to/exact/dist /tmp/pages-ledger-exact-result bb7c282457252a7fd13cdf5fa2009ae1f0ed7019
```

出力は `local.json` と `optional-candidate.json`。各ファイルの相対パス、実測バイト、ストリーミングSHA-256、manifest照合、分類または保留理由。両者のパスは相互排他・網羅であり、総件数と総バイトは独立に集計して突合する。同一SHAの別名は診断だけで、別パスとして数え、重複分を消さない。

候補/除外ルールの根拠は監査固定コミット [131af2ee](https://github.com/YIICTSC/math-rogue/commit/131af2ee9113bdabe7b9cab2bd05dd0cc6db9593) の `scripts/measure-pages-partition-candidates.mjs`（主3群、追加4群、追加からのタイトル/入口等の除外と12保護）。島専用25 GLBと26主人公の各GLB/PNG計52点は証拠の固定版 `89b9ff05061fcd89` から77点・9,633,993 Bを追加で保護。これら89点はmanifestと突合され、有効なSHAとサイズが一致しない、または欠けた場合は失敗にする。島77点のサイズは固定証拠値とも照合する。すべてのBGM（従来MP3・ブラウザ向けOggを含む）とタイトル/バナーは現在のまま。manifest未掲載、無効/異なるSHAやサイズ、不明分類は現行側。後処理でmanifestだけに残った通常ファイルは欠落一覧に出し、存在しないファイルを台帳に足さない。パス重複/ケース別名、非正規パス、シンボリックリンク、重なる規則は失敗とする。

ローカルで実施済み: fixture 7件、保護89点に対する通常CLI、公開manifest 27,661点とのルール/構造/島サイズ照合。実dist全量はこの作業環境から得られなかったので全バイトの合計やPages上限は未検証。CIに組み込む場合も最初は既存の非デプロイ監査の後段限定。生成JSONの計測後に、新しい配信先や分離可否を決める。学校端末・PWA・実ゲームの追加画面回帰とは別の検証。
