# 住民の全身スプライト

元の6役の顔イラストをImageGenの本人参照として使用し、同じ髪・服装・顔・特徴を持つ全身4方向を新規制作。既存胸像は会話ウィンドウなどでそのまま使用する。住民の役職・人物ID・個別名・音声・関係性の保存データは変更しない。6種類の役割造形であり36人分の固有新デザインではない。

| 役職 | 原画 | RGBA寸法 | SHA-256 |
|---|---|---|---|
| 宿の主人 | cx-000023.png | 1263×1246 | 9c980e18b04032080aaa4579683390378ed782f0a4ea09459d84c8b417a72fab |
| 市の仲買人 | cx-000024.png | 1235×1274 | 1744683ea81ee3404e45eb503c86cd8625f3289745221b4fb381c68b73e53763 |
| 町の工匠 | cx-000025.png | 1261×1247 | 334227973a3cda8ecb58ecc92102a9960b3938e2e9c04b0c891562b4fe8557c7 |
| 道の見張り | cx-000026.png | 1247×1261 | f80aa326312335d38d7e0d1f722f334689654c5e1eca661cd5df3e4a6bb2abac |
| 郷土の聞き書き手 | cx-000027.png | 1199×1312 | 7991f037de8d0d868ea9edfdd702a05821f661185270114acf1d06e5810d62f6 |
| 種と薬草の世話役 | cx-000028.png | 1199×1312 | 182f521db712fd58cdb95dfc5b50af446932567a63917a130aba9387a1733928 |

初稿の世話役の頭部付近にalpha6の薄い縁が外周に触れたため、ImageGenで余白を追加した修正版を使用。他も外周/中央ガターalpha≤1、意味画素が各区画内。各4方向は前後差と顔の同一性を目視確認・方向別足元基準で実サイズ調整。元の画像が欠損しないよう原画は保持し、派生WebPを可逆処理。全103派生シート136,455,572→97,574,224B。他家具は86種で不変。

ゲームの描画コンポーネントで31敵と6住民/24全身方向のnative alpha/画像decode/接地、元の効果音計画を検証。野外4画面で実旅人を見つけ、実交流と案内を行い、保存復帰に成功。歩行アニメーションや住民100種類の基準は未達。

- [実コンポーネント24方向検査](views/resident-directions-qa.jpg)
- [森林の実旅人画面](views/resident-full-body-grove.jpg)
- [雪原の実旅人画面](views/resident-full-body-alpine.jpg)

追加の実戦8/8（自動/戦術各4サイズ）で実味方のnative全身・実複数敵・選択・アンカー・効果音を検証。[戦術PC](views/resident-full-body-battle-1200.jpg)・[自動縦](views/resident-full-body-battle-390.jpg)。


## 個人専用・行商人6人（Work素材の受入）

鐘灯学園街と木影の里で、既存の `marketGuestAt(address, slot)` の個人IDにのみ紐づく6個の4方向アトラス（24方向）。Work保存ファイル `Frontier_Bellreach_guests_3.zip` と `Frontier_Grove_guests_3.zip` の元ImageGen PNG・可逆WebP・manifestを照合した。原画はWorkに保管、Gitに重複配布せずWebPのみ登録。原画とWebPのSHA-256、足位置、プロフィールは `src/mini-games/school-trpg/adventure/residentIndividualArt.ts` に記録。既存の住民名、個人ID、出身・種族・職業・趣味・会話・商品・価格・セーブは変更なし。共通の6役全身・共通職業肖像は残し、未登録個人は共通絵に戻る。

各512×512、4セル256×256の前右・前左・後左・後右をすべて目視確認。携行品、前後の服装と顔、体格・肌色を尊重した独立デザイン。外周と四分割境界のalpha 0、意味画素の足元最下端228px、各底面基準を測り投影原点へ接地する。実際の交易所で日替り行商人と同じ人物の対話欄に表示する。新規行商人の登録6人と従来の役職6種類の個人総数を混同しない。


## 水鏡港・雪鈴峠 行商人6人（2026-12-30）
既存 `marketGuestAt` のIDとプロフィールから水鏡港のリュネ（香辛料商）、カイラ（港の仲買人）、ソラト（地図商）、雪鈴峠のタリア（港の仲買人）、ネリ（巡回修繕師）、ヴェル（街道の行商人）の個別ImageGen原画を制作。前右・前左・後左・後右を独立生成し、512×512 RGBA WebP、24方向の境界と足元（y=228）、元/派生SHAを検品。既存個別6名を保持し計12名。原画は Frontier_Coast_guests_3.zip と Frontier_Alpine_guests_3.zip に保管。名前、役職、個人ID、会話、セーブは不変。実ゲーム画面検証は未実施、実機検証ケースを追加。次は朱炉谷・星架けの島の行商人6名と各地域の常住NPC。


## 鐘灯学園街・既存の仲間候補住民6人（2026-12-30）
市場の行商人と異なり既存の常住住民（仲間加入対象）にIDで紐付け。登録ID・加入条件・役職・保存形式は変更しない。既存6人のプロフィール（役職・世代・種族・文化圏）に合わせ、個別ImageGen原画6枚・4方向24ポーズ。町の各表示と仲間の全身・会話肖像を同一人物に統一し、未登録住民は既存役職素材に戻る。

|住民|役職|WebP|
|---|---|---|
|Mina|host|bellreach-resident-host-v1.webp|
|Tariq|broker|bellreach-resident-broker-v1.webp|
|Mira|smith|bellreach-resident-smith-v1.webp|
|Lyune|keeper|bellreach-resident-keeper-v1.webp|
|Noi|reader|bellreach-resident-reader-v1.webp|
|Touka|grower|bellreach-resident-grower-v1.webp|

原画・WebP・SHA・接地 manifest は Frontier_Bellreach_residents_6.zip に保管。各セル256×256、足元y=228、派生の外周alpha≤1、前後方向目視、構文解析合格。実ブラウザ・CI確認は未完了、既存の市場ゲスト用検証に常住住民と仲間描画の検証を追加。次は他5地域の既存30人、その後追加の仲間候補（既存の職業・関係・セーブ互換を維持）。


## 木影の里・水鏡港・雪鈴峠の常住住民18人（2026-12-30）
既存の仲間候補・住民IDを保持し、個別4方向アトラスを追加。鐘灯学園街6人を含め常住24/36人、個別行商12人も維持。先行の鐘灯学園街と木影の里の各検証は英語監査、ビルド、ブラウザ試験まで合格済み（Actions 52673357045、52674452944）。本ブランチの最新main上での再検証は別途行う。

|地域|住民|役職|WebP|
|---|---|---|---|
|grove|Shion|host|grove-resident-host-v1.webp|
|grove|Ivar|broker|grove-resident-broker-v1.webp|
|grove|Nino|smith|grove-resident-smith-v1.webp|
|grove|Kazari|keeper|grove-resident-keeper-v1.webp|
|grove|Theo|reader|grove-resident-reader-v1.webp|
|grove|Berna|grower|grove-resident-grower-v1.webp|
|coast|Levi|host|coast-resident-host-v1.webp|
|coast|Haru|broker|coast-resident-broker-v1.webp|
|coast|Aletta|smith|coast-resident-smith-v1.webp|
|coast|Yue|keeper|coast-resident-keeper-v1.webp|
|coast|Meina|reader|coast-resident-reader-v1.webp|
|coast|Raz|grower|coast-resident-grower-v1.webp|
|alpine|Rito|host|alpine-resident-host-v1.webp|
|alpine|Theo|broker|alpine-resident-broker-v1.webp|
|alpine|Nema|smith|alpine-resident-smith-v1.webp|
|alpine|Karen|keeper|alpine-resident-keeper-v1.webp|
|alpine|Fia|reader|alpine-resident-reader-v1.webp|
|alpine|Seth|grower|alpine-resident-grower-v1.webp|

ImageGen原画を個別に作成・目視確認し、512×512 RGBA WebP（4方向、足元y=228、外周alpha≤1）へ変換。元PNG・可逆WebP・SHAと接地manifestは Frontier_Grove_residents_6.zip、Frontier_Coast_residents_6.zip、Frontier_Alpine_residents_6.zip に保存。既存番号・名前・セーブ・ゲームシステムは変更なし。新規住民の増員ではなく専用イラストの追加。残り朱炉谷・星架けの島の常住12人、その後追加の仲間候補を制作。今回の反映先は独立ブランチのみ（mainへ追加pushしない）。


## 朱炉谷・星架けの島の常住住民12人（2026-12-30）
既存の主要住民36人全員（144方向）に専用素材を制作完了。既存の24人分の受入候補は英語UI監査、ビルド、WebP、ブラウザ実動作検証に合格（Actions 52707202663）。本追加分の全体CIは別途実施する。

|地域|住民|役職|WebP|
|---|---|---|---|
|ember|Seraf|host|ember-resident-host-v1.webp|
|ember|Irma|broker|ember-resident-broker-v1.webp|
|ember|Tariq|smith|ember-resident-smith-v1.webp|
|ember|Isana|keeper|ember-resident-keeper-v1.webp|
|ember|Soren|reader|ember-resident-reader-v1.webp|
|ember|Silke|grower|ember-resident-grower-v1.webp|
|sky|Rosha|host|sky-resident-host-v1.webp|
|sky|Luke|broker|sky-resident-broker-v1.webp|
|sky|Meina|smith|sky-resident-smith-v1.webp|
|sky|Raz|keeper|sky-resident-keeper-v1.webp|
|sky|Levi|reader|sky-resident-reader-v1.webp|
|sky|Lyune|grower|sky-resident-grower-v1.webp|

各人物の元PNGをImageGenで個別生成し、4方向の向き・外周alpha≤1・足元y=228を検品、512×512 RGBA WebP。元PNGとWebP、SHA・接地manifestは Frontier_Ember_residents_6.zip、Frontier_Sky_residents_6.zip に保存。既存個人ID、役職、会話、仲間加入条件、セーブ、ゲームシステムを変更しない。主要住民36/36・市場の既存個別旅人12/12を維持。新規住民の追加ではない。次の制作対象は追加の仲間加入NPC。mainへの反映は今回行わず、完成ブランチに保存する。


## 36人の全素材を現行開発版へ統合
先行のGrove6人とm6主人公の反転補完を維持し、残る24常住者の承認済みWebP（96方向、3,373,936B）を正確な人物IDと原画像/派生SHAで受入。常住36人・市場旅人12人の全48個人、192方向。各24新規WebPは完全デコード、512×512 RGBA、RIFFサイズ・SHA一致、セル外周alpha≤1、足元228px、4方向の同一人物性を淡色地で検品。新規NPC増員、セーブ・役職・仲間条件の変更なし。既存24人のChibiTTS声・個別会話を変更せず、新24人に本人の原画の造形・成熟度と役割に合わせた個別声設定・96個別会話（日英かな）を追加。共通絵・共通声fallbackは未登録の人物に維持し、種族や肌色から声を推定しない。正式CIの成否は別途記録する。
