# 学ロアイランド：招待制の公開訪問を準備する

## 現在の公開状態

まだ未公開。既存 Render の `learning-rogue-online` は RPG・ほかのオンラインゲームと共用するため、そのサービス・設定・サーバーのエントリーは変更しない。ソースを `main` に反映するだけでは公開されない。別回線の実機試験は行わず、隔離したブラウザで公開版と同じ HTTPS Origin / WSS を確認する。

## 第1段階の範囲

同じ招待コードを知るホスト1人・訪問者最大3人。ホストがプレビューした 7×7 / 13×13 / 島全体の地形を、個別承認後だけ静的に見学する。見学者どうしの位置共有はしない。名簿・氏名・学校情報・セーブ・所持品・学習記録・チャットを送らない。招待一覧は作らない。招待は15分で失効し、再接続猶予は45秒。切断、個別取消、部屋終了を備える。地形はプロセスのメモリーにだけ保持され、サーバー再起動で消える。

共同観察・宝探し・協力工作・池の釣り／虫とり・畑・料理・贈り物は引き続きローカル試験専用。共同生活・自由編集・クラス島は含めない。

## 配置手順（設定変更をする担当者用）

1. 既存マルチとは分離した Web Service を使用できることを確かめる。Render の無料稼働時間はワークスペース内で共有されるため、既存マルチと同じワークスペースには新設しない。独立した無料の試験先が運用上許可され、予算内と確認できない場合は自動的に有料にしたり既存サービスを置き換えたりしない。
2. Build Command: `corepack enable && pnpm install --frozen-lockfile && node server/build-island-visit.mjs`。Start Command: `node server/dist/island-visit.mjs`。Health Check: `/health`。自動デプロイはオフ。
3. 最初は `ISLAND_VISIT_PUBLIC` 未設定（既定オフ）。許可する本番ゲームページの正確な HTTPS Origin のみをカンマ区切りで `ISLAND_VISIT_ALLOWED_ORIGINS` に記入し、`ISLAND_VISIT_PUBLIC=1` を入れた時のみ公開経路が起動する。パス付きURL、HTTP、ワイルドカードは不可。既存サーバーではこれらを変更しない。
4. 許可 Origin から `GET /island-visit/v1/availability` がキャッシュ不可、CORS 許可、`{"version":1,"mode":"terrain-read-only"}` になることを確認。異なる Origin からは情報が返らず WSS も拒否される。使い捨ての合成島・別ブラウザで、承認前非公開、承認後に確認した地形のみ、再接続、取消、終了、再起動で旧コード失効を確認。
5. 公開クライアントで `VITE_ISLAND_VISIT_PUBLIC=1` と `VITE_ISLAND_VISIT_PUBLIC_URL=https://<island-service>` を入れてビルド。既定ではどちらも未設定。許可した公開HTTPSページで掲示板を開いた時だけ、公開入口が応答確認後に出る。失敗、未対応、停止時は未表示。通常セーブとは別経路。アプリ内 WebView での開放は別確認。
6. 停止は独立サービスの `ISLAND_VISIT_PUBLIC` を外して再デプロイ、またはそのサービスを停止。公開クライアントのフラグを外せば後続ビルドも既定状態に戻る。招待コード・再接続情報・送信地形を試験ログや画面写真に残さない。

ローカル通信のルール検査: `node scripts/test-gakuro-island-visit-public.mjs`。隔離した HTTPS/WSS の公開フロント検査: `node scripts/test-gakuro-island-visit-public-browser.mjs`（Chromium・OpenSSL 必須）。どちらの検査でも公開サービスの稼働は宣言しない。
