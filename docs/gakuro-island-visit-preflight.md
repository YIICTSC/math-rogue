# 友だち訪問：独立したHTTPS事前検収（試験用）

この試験は通常の学ロアイランド、公開先、既存のオンラインサーバーを変更しない。独立したループバック専用 HTTPS サーバーで、既存の見学画面を合成の島に対して操作する。共同観察・宝探し・協力工作・池釣りは含めない。

## 試験結果の再現

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
QA_OUTPUT=/tmp/island-preflight node scripts/test-gakuro-island-visit-preflight.mjs
```

OpenSSL で一時証明書を作る。Node は明示した証明書を検証し、Chromium はその公開鍵だけをピン留めする。ホスト・ゲストを別々の Chromium インスタンスで起動する。合成の島と試験用の入場鍵だけを使い、承認前に地形が送られず、承認後の地形が確認された範囲だけであること、散策・再接続・取消・再起動後の失効を検査する。ブラウザの通常島セーブは読み書きせず、学習・所持品・名前を送らない。

## 手動起動と停止

`scripts/run-island-visit-preflight.mjs` は明示的に `ISLAND_PREFLIGHT_LOOPBACK=1` が設定され、証明書ファイル `ISLAND_PREFLIGHT_TLS_CERT`、秘密鍵ファイル `ISLAND_PREFLIGHT_TLS_KEY`、ランダム32バイトのbase64url値を保存した権限0600の `ISLAND_PREFLIGHT_ADMISSION_KEY_FILE` が指定された場合だけ起動する。ブラウザが信頼する試験用証明書を使用する。通常のセーブや本番用証明書・本番用秘密は使用しない。終了は Ctrl+C。試験URL、入場鍵、招待コードは配布せず、有効期限後に破棄する。

- HTTPS は `127.0.0.1` にのみ bind。HTTP・旧ループバックパス・他のURLを外側に転送しない。
- 入場後だけ一時 Cookie（Secure / HttpOnly / SameSite Strict）を発行。WSS接続は入場 Cookie、正確な同一Origin、専用パスをすべて必要とする。Cookie と入場鍵は内部訪問サーバーに転送しない。入場鍵やセーブ内容をログに書かない。
- 島の招待とホストの承認は入場とは別。地形は承認後にだけ選んだ範囲が送られ、取消時には隠れる。

## 実回線で残るもの

これは同じ機械の別ブラウザプロセスを使う事前検収であり、インターネットからの参加、本番公開、実アプリ統合ではない。承認後、試験用のHTTPSオリジンと正規証明書、通常公開先から独立した招待者限定の入口・停止スイッチ、運用終了時のアクセス失効・監視/件数計測、別端末・別回線が必要。クラス島、交換、共同建築、8〜12人は別判定。既存の公開先設定と外部サービスは変更していない。
