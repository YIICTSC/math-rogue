# フロンティアの実プレイ画像・受入状況索引

画像は実際のブラウザ実装または明示的な画面試験から取得。各画面の見た目の証拠と、通常新規からの連続プレイの証拠は区別する。現時点のコードと正式公開の状態は PROGRESS.md を確認すること。下記は第19弾開発時点の受入状況であり、全仕様完成を意味しない。

| 指定画面 | 実画像 | 実証の範囲 |
|---|---|---|
| 草原 | [学園周辺](views/field-academy.jpg) | 広域6地域の既存投影試験 |
| 森林 | [森](views/field-grove.jpg)、[縦探索](views/trail-stable-390.jpg) | 実地形と固定移動操作、採集と保存 |
| 雪原 | [雪原の敵](views/field-enemy-snow-fixed-1200.jpg) | 実敵描画と位置・戦闘 |
| 砂漠 | [陽炎の砂丘・本物の新規から](views/independent-desert-full-entry-1200x850.jpg)・[縦](views/independent-desert-full-entry-390x844.jpg)・[短横](views/independent-desert-full-entry-568x320.jpg) | 独立7×7地域の実操作試験と本物の新規作成からの歩行・復帰、熱砂・泉・資源の採集・帰還・保存 |
| 洞窟 | [月晶の洞窟PC](views/independent-cave-1200.jpg)・[縦](views/independent-cave-390.jpg) | 独立7×7地域の実操作試験、視界と灯油・鉱石採集・帰還・保存 |
| 湿地（追加） | [本物新規から潮湿原PC](views/independent-wetland-full-entry-1200x850.jpg)・[縦](views/independent-wetland-full-entry-390x844.jpg)・[満潮](views/wetland-high-tide.jpg)・[干潮](views/wetland-low-tide.jpg) | 独立7×7と本物新規からの実移動・時間消費・潮の通行制御・薬草・保存帰還 |
| 火山（追加） | [噴気原PC](views/independent-volcano-1200.jpg)・[活性噴気](views/volcano-active-vent.jpg) | 独立7×7の予告・実HP−3・冷岩・遺物・保存帰還 |
| 遺跡 | [通常新規から地下へ](views/ruins-1200x850.jpg) | 実移動・保存・復帰 |
| 街 | [町広場](views/plaza-1200.jpg) | スケジュールに従う住民と実会話 |
| 農園 | [播種後に実成熟](views/farm-journey-ripe-1200.jpg) | 新規資源から入手・住居・播種・異地域旅行・帰還・収穫 |
| 屋内 | [住居](views/household-yard-1200.png)・[書斎](views/study-yard-1200.jpg) | 閉じた屋内と実家具、読書効果は独立実操作 |
| 建築 | [拡張された敷地](views/expanded-yard-1200.jpg)・[建築UI](views/yard-workspace-1200.png) | 素材・占有・履歴・地形・壁・屋根 |
| 戦闘 | [全身住民と実敵](views/resident-full-body-battle-1200.jpg) | 敵固有絵、戦術・効果・位置 |
| インベントリ | [装備比較](views/gear-inventory-390.jpg)・[精密分解](views/gear-recovery-390.jpg) | 実比較・装備・分解・保存 |
| クラフト | [工房](views/workshop-390.jpg) | レシピ選択・材料・まとめ制作 |
| 拠点経営 | [浮島の貨物拡張](views/one-block-freight-expanded-1200x850.jpg)・[パン店受領](views/one-block-bakery-receipt-1200x850.jpg) | 実資材・運営・経済 |
| 縦画面 | [固定探索](views/trail-stable-390.jpg) | スマホ縦 |
| 横画面 | [固定探索](views/trail-stable-844.jpg) | スマホ横 |

## 通常新規からの連続プレイ
- 冒険者：実新規 → 学習 → 実採集 → 制作・装備 → 地下 → 保存復帰・帰還。scripts/test-frontier-normal-journey.mjs、4画面。
- 農家・料理人志向：実新規 → 学習 → 仕事 → 採集 → 住居/菜園 → 播種 → 旅行・帰宅 → 収穫 → 販売 → 調理・食事 → 復帰。scripts/test-frontier-farming-journey.mjs、4画面。 [食事](views/farm-journey-cooked-390.jpg)。
- 商人・運び屋志向：実新規 → 学習 → 仕事 → 採集・販売 → 依頼 → 別地域 → 仕入と貨物実歩行 → 途中保存復帰 → 受領・利益。scripts/test-frontier-merchant-journey.mjs、4画面。 [輸送復帰](views/merchant-cargo-resumed-1200.jpg)。
- ワンブロック：実新規の21床到達/900操作、第14弾の定期仕事1028実操作、25床の有料貨物増便と保存。標準の10職とは別モード。
- 学者：本物の新規作成 → 学習 → 海岸調査・報告 → B1刻印史解読・水門操作・実保存。4画面（統合追試中）。
- 職人／建築家志向の複合実証：本物新規Gearwright → 学習 → 労働/採集/購入 → 実住居/矩形床・Undo/Redo/歩行 → 鍛冶・装備威力2→3 → 正確な途中/最終保存復帰、4画面。 [床施工](views/wave19-artisan/artisan-floor-1200x850.jpg)・[装備効果](views/wave19-artisan/artisan-power-390x844.jpg)。
- 魔法志向Relic Scholarの通常新規から実学習・採集・弱点研究・魔法撃破・戦闘途中と最終保存を4画面実証。[実魔法](views/wave20-magic/magic-cast-1200x850.jpg)。
- 調教師・街の経営志向の通常新規短期ルートを第21弾で追加したが、全10志向の中長期連続試験は未達。実機iOS/低スペック端末、長時間FPS・メモリも未達。

## 第二十弾の追加実画面
- 9×9建築 [全景](views/large-yard-1200.png)・[追従拡大](views/large-zoom-390.png)：実購入、旧セルを保った増築、操作・保存。
- 11×11雲上稜線 [全景](views/skyreach-overview-1200.jpg)・[橋の架設](views/skyreach-bridge-390.jpg)・[観測](views/skyreach-observatory-1200.jpg)：独立地域の合法経路、天候景観と資材、観測と再訪保存。通常新規からの同地域全通しとは区別。
- [公共事業](views/public-works-1200.jpg)・[陶工房](views/one-block-ceramics-firing-1200x850.jpg)：住民と実資源による継続経営。公開処理は別途記録。

## 第二十一弾の追加実画面（担当試験合格、親統合を確認中）
- [氷河全景](views/glacier-overview-1200.jpg)・[風除け](views/glacier-windbreak-390.jpg)・[寒冷](views/glacier-cold-568.jpg)：実温度・採集と復帰。
- [温室](views/greenhouse-yard-1200.jpg)・[霜の週の作物](views/greenhouse-crops-390.jpg)：屋根/窓/水場/通路のある室内と実播種・収穫。
- [公共事業資材帳](views/wave21-civic/manager-ledger-planning-1200x850.jpg)：本物の新規から公共事業の費用・建設・翌日の実購入まで。
- [雲水設備](views/one-block-cloudwater-filter-1200x850.jpg)・[給水した畑](views/one-block-cloudwater-garden-390x844.jpg)：実資材・保存・給水で収穫増加。

- [魔物の勧誘](views/wave21-tamer/tamer-recruit-1200x850.jpg)・[世話](views/wave21-tamer/tamer-care-390x844.jpg)・[実戦](views/wave21-tamer/tamer-trained-battle-1200x850.jpg)：本物の新規Lantern Envoyから澄み水を使う勧誘、2日/弁当2の育成、実戦、保存復帰。先行全4成功後の最終版を親で再追試。

## 第二十二弾の実画面（担当試験、親統合確認中）
- [壁の範囲プレビュー](views/perimeter-preview-1200.jpg)・[施工済み](views/perimeter-confirmed-390.jpg)：既存扉窓を守る一括施工。
- [地下森の全景](views/sporegrove-overview-1200.jpg)・[胞子防護](views/sporegrove-filtered-390.jpg)・[泉](views/sporegrove-spring-390.jpg)：危険・回り道、薬草消費と採集。
- [定期納入](views/wave22-civic/civic-order-ready-390.jpg)・[通常新規からの実納入](views/wave22-civic/manager-delivered-1200x850.jpg)：町の繰り返し仕事。
- [装備整備](views/wave22-gear-service/gear-service-quote-390.jpg)：実素材と効果、同乱数実戦reducer比較（通常新規の全実戦の撮影とは区別）。
- [浮島養鶏](views/one-block-henhouse-feeding-1200x850.jpg)・[卵の料理](views/one-block-henhouse-cooking-390x844.jpg)：有料の給餌/給水→時間→卵→保存食。

## 第二十三弾の追加実画面（担当試験、親統合確認中）
- [珊瑚礁の全体](views/reef-overview-high-1200.jpg)・[満潮時の息予備](views/reef-air-reserve-568.jpg)・[海底採集](views/reef-fish-1200.jpg)；実潮汐、呼吸の足場、危険のない帰路。
- [部屋の設計図プレビュー](views/blueprint-preview-1200.jpg)・[複製施工](views/blueprint-confirmed-390.jpg)；実資材と床・壁・窓・扉・屋根、家具の無償複製なし。
- [浮島の新規](views/one-block-lifecycle-start-1200x850.jpg)・[14日までの実進捗](views/one-block-lifecycle-journal-1200x850.jpg)；262DOM操作、98採取、4回保存復帰。
