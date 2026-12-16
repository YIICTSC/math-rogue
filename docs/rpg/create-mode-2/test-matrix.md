# クリエイトモード2.0 — P6検証マトリクス

**P6未完了。** 現時点の対象は比較基線 `991a630fd7e65923299a93a16f4996578b39422f` にある従来の自由クリエイト。新機能・公開環境の合格には流用しない。

## 比較基線の再現

```sh
node scripts/test-rpg-creative-scenario.mjs
node scripts/test-rpg-creative-scenario-storage.mjs
node scripts/test-rpg-creative-scenario-runtime.mjs
node scripts/test-rpg-world-save.mjs

RPG_CREATE_CLASSROOM_PEERS=3 node scripts/test-rpg-create-2-classroom-baseline.mjs
RPG_CREATE_CLASSROOM_PEERS=8 node scripts/test-rpg-create-2-classroom-baseline.mjs
RPG_CREATE_CLASSROOM_PEERS=30 node scripts/test-rpg-create-2-classroom-baseline.mjs
RPG_CREATE_CLASSROOM_PEERS=40 node scripts/test-rpg-create-2-classroom-baseline.mjs
```

最初の4スクリプトは比較基線で通過。既存の `test-rpg-custom-room-phase1-browser.mjs` も Chromium 145 と同一実行環境で起動したループバックTURNで通過（初期在庫・ホスト限定開始、採集と途中参加、無限素材とゲスト建築、通常RPGと従来自由クリエイト）。別々の実行環境で起動したTURNはChromiumから到達せず、直接ICEも今回の環境では確立しなかった。負荷の既定人数は40。Playwright標準以外のChromiumを使う場合は `CHROMIUM_PATH` を指定する。直接ICEが通らない環境では、ループバックのみのテスト用TURNを起動し、`RPG_CREATE_LOCAL_TURN_PORT` にポート番号を指定する。資格情報は試験専用の `classroom-test`／`classroom-test-password`。試験用シグナリング、Viteともに `127.0.0.1` に限定し、本番アクセスを行わない。

TURNが必要な場合は、既にインストール済みの `node-turn@0.0.6` の絶対パスを `NODE_TURN` に指定し、同じシェルから再現できる。外部公開・依存ファイルの変更は不要。

```sh
NODE_TURN=/absolute/path/to/node-turn
node -e 'const Turn=require(process.argv[1]);new Turn({listeningIps:["127.0.0.1"],relayIps:["127.0.0.1"],listeningPort:34784,authMech:"long-term",credentials:{"classroom-test":"classroom-test-password","earth-test":"earth-test-password"}}).start()' "$NODE_TURN" &
TURN_PID=$!
trap 'kill "$TURN_PID" 2>/dev/null || true' EXIT
RPG_EARTH_TURN_URL=turn:127.0.0.1:34784 node scripts/test-rpg-custom-room-phase1-browser.mjs
for count in 3 8 30 40; do
  RPG_CREATE_LOCAL_TURN_PORT=34784 RPG_CREATE_CLASSROOM_PEERS="$count" node scripts/test-rpg-create-2-classroom-baseline.mjs
done
```

### 負荷の測定結果

Chromium 145、同一ホストのループバックTURN、従来自由クリエイト。同期時間は40ms間隔の確認処理を含む観測値で、授業での応答時間の保証ではない。

| 同時参加（ホストを含む） | 結果 | 入場完了 | 飛行同期 | 解答更新8回の範囲 | 設置同期 |
|---|---|---:|---:|---:|---:|
| 3 | 途中参加・切断復旧まで合格 | 265 ms | 246 ms | 242–286 ms | 258 ms |
| 8 | 途中参加・切断復旧まで合格 | 377 ms | 214 ms | 215–276 ms | 278 ms |
| 30 | 途中参加・切断復旧まで合格 | 2,941 ms | 1,339 ms | 508–1,250 ms | 488 ms |
| 40 | 41人目拒否・途中参加・切断復旧まで合格 | 4,367 ms | 1,823 ms | 2,246–3,124 ms | 1,600 ms |

| 検査 | 対象・判定 |
|---|---|
| 接続・同時入場 | 既存 `RpgRoom` とPeerJS/WebRTCを使用。誤コード拒否、設定の事前受信、5人ずつの同時参加と全員の名簿・設定一致。40人時は41人目が拒否され、受入済の人数が変わらない。 |
| 開始と共有状態 | ゲストが開始できない。ホスト開始、各参加者の飛行状態、8回の解答数更新、木材ブロック設置が全視点で一致。 |
| 退出・途中参加・切断 | 退出した人が全視点から消える。途中参加者が開始済のワールドと共有編集を受け取る。ゲスト通信を切って同ID・状態で再接続し、再度行動できる。 |
| 測定の限界 | 1台・1 Chromiumページ内の独立したWebRTC接続。実ブラウザーを使うが、個別実機40台の描画速度、学校回線、i-FILTER、別ネットワーク、実授業の負荷ではない。 |

## 新版の受入ゲート（未検証）

| 対象 | 判定条件 |
|---|---|
| 端末・操作 | PC、スマホ縦横、低スペックWindowsタブレット実機で新規作成、保存・再開、招待参加、制作・試遊・退出。キーボードとタッチそれぞれを確認し、保存・権限・接続失敗から画面上で復帰できる。 |
| 30人／40人、学校通信 | 独立クライアントで30人と40人を別々に再現。入場、名簿、役割、編集、ルール状態、終了・結果、再戦が全視点で一致。参加成功率、同期時間のp50/p95・最大値、転送量、ホスト負荷を記録。学校のWindowsタブレットとi-FILTER通過は別途実測し、ループバック/WebRTC代替試験で合格扱いにしない。 |
| 失敗型 | 誤った招待、定員超過、壊れた保存／取り込み、非公開・権限外の操作、無断編集、ゲスト／ホスト切断、再接続、再戦。ホストが戻らないケースは新版の仕様に沿い安全に終了または復帰し、編集や結果を二重適用しない。旧カスタムルームはゲストによるホスト引継ぎを行わないため、基線とは別判定。 |
| 互換性 | 旧セーブ・従来の自由クリエイト・地球ワールドを分離。従来の入口、無限素材、保存後の再読込、および新版を入れても旧データを書き換えないことを確認。 |
| 実サンプルA–G | 天空アスレチック大会／無人島サバイバル／学ロバトルアリーナ／学ロ勝ち抜きトーナメント／算数ダンジョン脱出／赤青チーム旗取り合戦／学習建築グランプリを実データで作成・保存し、独立クライアントで起動、途中行動、終了・結果、再戦まで確認。テンプレの一覧表示だけでは合格にしない。 |
| 公開判断 | 全6フェーズ・全7サンプル・必要なCIに合格し、開発画面と公開画面の証拠を区別。実機や通信が未試験の場合は未確認のまま残す。 |
