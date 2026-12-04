# 主人公イラストコレクション

既存ポイント交換の40商品と、公開済みの壁紙はそのまま残す。新規壁紙は **高校編9人・マジック編17人・ダンジョンズ2の9人・星潮の航路3人・継界戦記2人（アステル・リュラ）**、計40人の主人公のみ。継界戦記の後から加入する人物や別シリーズの登場人物は新規壁紙の対象に含めない。共演者も同じ40人から選ぶ。各主人公2テーマ（単独1・共演1）、計80組、縦横を別構図で制作し160枚を目標とする。現行の日本語画風28種から割り当て、共演しても相手の主役枠には数えない。対象の正本は `src/point-exchange/heroGalleryScope.json`、テーマ割り当ては `src/point-exchange/heroThemePlan.json`。

## 追加手順

1. `node scripts/verify-point-hero-gallery.mjs --next` で不足分を確認する。割当表に沿って、全員に早めに行き渡るよう先に1テーマずつ提示する。ゲスト指定がある場合は指定の人物を共演させる。
2. `src/point-exchange/cast.json` の主役と共演者の既存公式肖像を参照する。縦用と横用を独立して描き、人物を中央から少しずらすなど問題画面の可読性を保つ。各辺800px以上、長辺1536px以下を目安に既存と同じWebPで保存する。
3. `public/sprites/point-exchange/hero-{heroId}-{styleId}-landscape.webp` と `…-portrait.webp` の両方がそろってから `src/point-exchange/heroBackgrounds.json` に1件登録する。キーは `heroId`、`styleId`、`name:[日本語,English,ひらがな]`、任意 `guests:主人公ID[]`。画風IDはその日本語名称が既存一覧に初登場した背景ID。既存価格には触れず、新規作品は80ポイント。
4. `node scripts/verify-point-hero-gallery.mjs` で縦横・解像度・WebP・内容重複・孤立画像・人物/画風対応・既存40商品保持を検査する。実際の画像で、縦横構図の違いと人物の一致も目視する。
5. `node scripts/test-point-exchange-browser.mjs --hero-gallery-only` でポイント交換入口、絞り込み、縦横プレビューを確認する。全組がそろった時には `node scripts/verify-point-hero-gallery.mjs --require-complete` で全マスの完成を確認する。

## 配信容量と版の管理

横 1536×1024・縦 1024×1536 の別構図を優先する。自動クロップで縦横を代用せず、すべての公開ペアを目視する。WebPは既存と同じ品質86を基準にする。

少数ずつPRにまとめ、1組につき「登録・縦・横」の3点が同時に入るようにする。全作をWebビルドへ直接入れ続ける前に、現行GitHub Pagesの公開サイズ1 GB制限とAndroidの配信サイズを実測し、必要なら任意ダウンロード式のイラスト用アセットを検討する。あらかじめ有料契約や無断の公開先変更をしない。
