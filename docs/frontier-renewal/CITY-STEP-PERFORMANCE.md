# 第75弾：市街の静的描画を再利用し、一歩入力の遅延を低減

基点 W71 core `6b508902866ba66eaf69a847026bded4d03fd010`。W71の通常新規25歩（同じキャラUUID、16時、同じ店舗ドア、320/390/568/844交互、タッチ/矢印/クリック混用）を比較試験として再利用。Linuxクラウド Chromium headless shell 1228、同じproduction React・CSS・正規WebP、CPU既定とCDP CPU2低減で各2回。独立のCPUプロファイルを各比較版でさらに1回採り、サンプラー負荷をタイミング表の試行へ混ぜない。

## ボトルネックと限定修正

基準CPU2の24.2秒サンプリング（非idle/非program約6258ms）では、CityMapLabels の同期fit包含1535ms（getBoundingClientRect自己1464ms、主にReact layout effectでのSVG変更後の同期レイアウト）、React beginWork包含1454ms、renderWithHooks985ms、CityField529ms、CityGround187ms、commitHostUpdate自己346ms、updateProperties自己386ms。ラベルの正確な寸法と同期配置を遅延させて見かけ上の速度だけ改善するのは避けた。

CityField内の3つの静的描画だけにReact.memoを適用。素材パターンは不変prefix、地面は同じlayout参照・prefix・kind・座標数値が一致する場合、街路装飾は実装が使うID・向き・寸法・オフセットの既定比較で再利用。地面モデルは住所から構築される不変layoutで、biome、seed、tileの閉包、座標・kindだけに依存し、次の町ではlayout参照が変わる。既存の地面・装飾コンポーネントをそのまま呼び、SVGの図形・色・描画順・投影・culling・ルート標識は変えない。日照の外側opacity、空の色、建物の窓、自宅の所有/建築、地形・路線・人物の方向、NPC/営業時刻、ラベルの測定も引き続き毎描画で反映する。世界・保存・音・入力制御への変更はない。

## 比較結果

イベント→期待DOM変化の成立→その後の初回rAFを観測した。25歩ごとに短い約400msのフレーム観測。rAF時刻は実ディスプレイへの表示時刻ではなく、CPU制限/画面回転を含む本環境の比較指標。実iPhone/Edge/学校低スペック端末・長時間性能の保証はしない。

| 版 / CPU / 回 | DOM commit p50/p95 ms | 次rAF p50/p95 ms | 次rAF最大 ms | rAF間隔>50ms / サンプル |
|---|---:|---:|---:|---:|
| 基準1 / 1 |41.9/88.5|46.3/93.0|106.7|7/802|
| 候補1 / 1 |32.7/48.4|35.7/51.2|56.1|0/811|
| 基準1 / 2 |41.4/58.4|44.6/61.7|75.1|2/792|
| 候補1 / 2 |35.0/52.8|38.4/56.0|60.6|0/770|
| 基準2 / 1 |111.7/142.5|120.8/153.0|410.7|27/810|
| 候補2 / 1 |81.0/97.8|87.6/105.2|242.9|28/809|
| 基準2 / 2 |89.5/147.0|96.8/156.1|164.9|27/796|
| 候補2 / 2 |77.7/109.3|84.2/118.2|166.2|30/796|

両CPU・両試行のp50/p95低減を実測。CPU2の次rAF p50は27.5%/13.0%、p95は31.2%/24.3%低減。CPU1では長い間隔が今回のサンプル内で0になった一方、CPU2の>50msは28/30回と基準27/27回から解消していない。最大の一過性スパイクも残る。したがって「低スペックで全面的に滑らか」「60FPS保証」とは扱わない。

独立候補CPUサンプル21.4秒、active4079ms。beginWork1454→709ms、renderWithHooks985→524ms、CityGround187→11ms、commitHostUpdate346→59ms、updateProperties386→98ms。同期fitは1535→1625msで依然支配的。地面等のReact描画・コミットを実際に減らした証拠であり、次の性能改善ではラベルfit後の強制レイアウトを重点調査する。

## 再現方法

```sh
node scripts/frontier-webp.mjs
CHROMIUM_PATH=/path/to/chrome-headless-shell CPU_PROFILE_PATH=/tmp/city-step-profile.json node scripts/test-frontier-city-perf.mjs
```

同じチェックアウトで実行。毎試行は独立browser context/通常新規、各CPU2回、25歩。CPU_PROFILE_PATH指定時のみ別のCPU2プロファイラ回を追加し、repeat=0は性能比較集計から除外。無指定で4タイミング試行のみ。所要数分。画像404ゼロ、実操作の座標・向き・回転保存、入場と店舗ドアの各4画面HUD到達性を試行ごとに検査する。日英かな/昼夜/住宅等の旧実画面回帰は別に実施する。

## 表示・生活・保存の回帰

Chromium headless shellで、従来の実入口・店舗HUD、各13歩・日英かな・5画面（320/390/568/844/1200）の15/15を通過。その後追加したNPC実動検査を含む390幅の3言語を再実行し3/3。住宅利権の実購入→歩行→室内→帰町→reloadは390×844、844×390、568×320、1200×850の4/4。

同じmountで479枚の地面ノードについてDOM identityとouterHTMLを全件比較。実時間経過9→21の空の色、施設の営業可否、季節提示Week of sprouts→Harvest market week、天候2→0をモデルと照合した。季節・天候のみ表示fixtureを使い、変更前の実21時の保存時計・所持金・在庫を復元照合。広場へは実ボタンで経路を歩き、21時にhost・keeper・smithの3人を描画、さらに実2時間経過して23時に0人となることをモデルとDOMで検証。地面を再利用しても住人や営業、天候、時刻、住宅、保存は更新される。取得した実スクリーンには21時の3人の住人と23時の「Nobody here now」の双方を目視確認した。

追加回帰再現: `CHROMIUM_PATH=/path/to/chrome-headless-shell WIDTH=390 DYNAMIC_SHOTS=/tmp/frontier-w75 node scripts/test-frontier-city-labels.mjs`（出力先を事前作成）。全15画面はWIDTH指定を外す。住宅は `CHROMIUM_PATH=/path/to/chrome-headless-shell node scripts/test-frontier-city-property.mjs`。
