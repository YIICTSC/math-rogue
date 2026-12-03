# ヒトデの観察カード
P4-MUSEUM/P6 の1展示の試作。ミニゲーム → ひろがれ学ロアイランド → 案内所の工作台 → 博物館 → 海の幸展示室。寄贈済みヒトデの水槽に近づき「展示を調べる」と、既存のヒトデ模型と観察カードが見られる。

中心から広がる形、腕の先、腕の間の3つから、気になったところを選ぶ。どれも有効で、選んだ観点に合わせた短い解説を表示する。点数、正誤判定、学習問題、報酬なし。ワールドの学習記録、エネルギー、通貨、持ち物、図鑑、寄贈数は変更しない。

最初の選択だけを島専用セーブv1の任意フィールドに記録。未寄贈、案内所から離れている場合、不正値、再選択は無変更。保存に失敗した場合は観察済み表示にせず、再試行可能。退出・再開後もカードと展示一覧に観察済み表示が残る。古いセーブは未観察扱い。日本語・英語・ひらがな表示。素材・通信・他ゲームの変更なし。

## 確認
- `node scripts/test-gakuro-island-museum-observation.mjs`
- `node scripts/test-gakuro-island-museum-observation-browser.mjs`（製品ミニゲーム選択・ルーターを使う独立ブラウザ試験）
- `node scripts/test-gakuro-island-museum.mjs` と `node scripts/test-gakuro-island-museum-habitats.mjs`
- `NODE_OPTIONS=--max-old-space-size=4096 node_modules/.bin/tsc -p tsconfig.typecheck.json --noEmit`

ブラウザは `CHROMIUM_PATH` で変更可能。ゲーム画面は `QA_OUTPUT` を指定して保存する。公開版と学校実機は別工程。
