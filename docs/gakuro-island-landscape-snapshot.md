# 島の暮らしメモ：景観の記録
P4-EDIT / 21,30 の小さな改善。アイランドノート → 島の記録 → 島の暮らしメモ。
既存の道・住民・寄贈・畑を維持し、最後のカードで「屋外に置いた設備」の総数、
設置済みの種類数、従来の室内家具数を別々に表示する。屋外設備ゼロなら地図の
屋外設備へのヒントを表示。たとえばランタン2個とベンチ1個は屋外3個・2種類。
点灯・回転では数は変わらず、撤去では現在の状態に更新する。
道・橋・室内家具・持ち物は屋外設備として数えない。旧v1の屋外設備未設定はゼロ。
記録は読み取り専用で、点数・順位・罰則・時刻による評価・通貨・ごほうび・解放・
学習達成率・通信・保存スキーマを変更しない。景観や段階解放全体の完成ではない。

## 確認
- `node scripts/test-gakuro-island-checkup.mjs`
- `node scripts/test-gakuro-island-checkup-browser.mjs`
- `node scripts/test-gakuro-island-outdoor-furniture.mjs` と `node scripts/test-gakuro-island-study-desk.mjs`
- `NODE_OPTIONS=--max-old-space-size=4096 node_modules/.bin/tsc -p tsconfig.typecheck.json --noEmit`

ブラウザーは既存の製品 MiniGameSelectScreen → MiniGameRouter フィクスチャ。
Playwright標準のChromiumまたは `CHROMIUM_PATH` で指定したChromiumを使用。
`QA_OUTPUT` で画像の出力場所を指定できる。学校端末・公開サイトは別途確認。
