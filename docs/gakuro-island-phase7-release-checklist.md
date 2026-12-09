# 学ロアイランド フェーズ7：友だちとの島暮らし

クラス島は廃止。試験用組織、管理ポータル、教員・学習者の認証は対象外。既存の本編・アイランドの学習機能とセーブを変更しない。

## 公開に残すもの

- 招待と承認、訪問・退出、取り消し、再接続。本来の個人セーブは共同広場と分離する。
- 共同の畑、釣りと調理、虫と宝探し、風景アルバム、建築と開場、3Dの散策・入退室、同意した贈答と交換。
- 閉鎖環境で検収した8・10・12接続はホスト込み。定員の順守、同時作業、再接続、保存と復元を確認する。

## 次の検収と公開

1. 通常ゲームと分離した友だち用 HTTPS/WSS サービスと私有の保存先を用意し、試験用クライアントから接続する。本番の通常サーバーに検査用フラグやキーを混ぜない。
2. 別々の実ブラウザで、招待→承認→共同作業→切断・再接続→取り消し→一人の島に戻る。個人セーブが変わらず、別の部屋から干渉できないことを確認する。既存の通常機能、キーボード・タッチも回帰検査する。
3. 友だち用の参加手段、部屋の期限と定員、荒らしへの対応、保存と復元を運用できる状態にし、同じ公開候補で検証する。学校用の認証や名簿連携は行わない。
4. 検収後に main と公開へ反映し、通常の公開入口で実プレイを確認する。それまでは閉鎖試験と通常公開を区別する。

開発記録は [共同生活の検収台帳](./gakuro-island-phase7-acceptance.md)。

## 友だち用試遊クライアントの独立ビルド

`VITE_ISLAND_VISIT_TRIAL=1` と、試遊専用の厳密な HTTPS オリジンを `VITE_ISLAND_VISIT_TRIAL_ORIGIN` に設定し、`pnpm exec vite build --config build-tools/vite-island-social-pilot.ts --mode island-closed-trial` で作る。配布物は `dist-island-social-trial/` のみに生成され、通常版・public ディレクトリはコピーしない。試遊側のリバースプロキシは `/island-visit-trial` の WebSocket を専用のループバックサービスに転送する。通常の本編や学校ポータルを接続しない。テスト資格は試遊の管理者が発行し、URLやログに残さない。

`ISLAND_VISIT_BUILT_SOCIAL=1 ISLAND_VISIT_TLS_PROOF=1 node scripts/test-gakuro-island-visit-dev-browser.mjs` は、独立したプレイヤー2画面がビルド済みの入口から招待・承認・共同作業・再接続・取り消しを行い、通常のセーブを書き換えないことを確認する。ローカルの専用証明書で行うため、外部ホスティングの検収は別に実施する。


### 独立した1ポートの試験ホスト

試験用サービスは `node server/build-island-visit-trial.mjs` の後に `node server/dist/island-visit-pilot.mjs` で起動できる。既存ゲームサーバーとは別サービスにする。ステージだけ `ISLAND_SOCIAL_PILOT_ENABLE=1` を明示し、上でビルドした配布物と同じ `ISLAND_TRIAL_ORIGIN`、秘密の `ISLAND_TRIAL_SIGNING_KEY`、専用の絶対パス `ISLAND_TRIAL_STORE` を指定する。ホスト型サービスを利用する場合は HTTPS を終端するホスティング基盤の裏で `ISLAND_SOCIAL_PILOT_BIND=edge` と `PORT` を使用する。指定しなければループバックのみ。ホスト基盤に同一の外部 URL が明示されるときだけ `RENDER_EXTERNAL_URL` を代替に使える。

`/health` は起動確認のみ。試遊HTML、ビルド済みJS/CSSと資格を検証する WebSocket 以外は配信しない。起動時にビルドと実際の試遊オリジンが一致することを検査する。無料・一時保存の環境は外部試験に限り、本番の保存や再起動までの耐久性を約束しない。
