# 学ロアイランド・季節収集物の再利用（P2-NATURE / P5-EVENT）
冬の降雪時と、島ごとに決まる晴れた夜に、実ゲームの歩ける草地へ描画する季節採取。表示する位置はエンジンの判定のみで決まり、地図や案内に座標は出さない。

| 表示 kind | 原本GLB | バイト | 面数 | SHA-256 |
|---|---|---:|---:|---|
| snowflake | island-nature-snowflake-crystal.glb | 66,960 | 1,104 | de04a29b7588e46495c10a2620f13df114a1545f4c278a0f0d8506ce12117e6b |
| star-fragment | island-nature-star-fragment.glb | 10,008 | 144 | ea87e717c648aeb9583b7f0a7f7da2f79b18c5567e3bce9f78a61c239ed51680 |

既存の第10弾オリジナル素材 `41bc2455`（丸い雪結晶と星のかけら）を改変・再生成せず同一バイトで収録。外部テクスチャや出典素材なし。接地Y=0、正面+Z、各モデル幅約.455タイル、拾得ソケット (0,.12,0)。元の再現スクリプトと元台帳は第10弾の保全ZIP `gakuro-island-winter-night-wave10-verified.zip` にあり、ここでは製品用GLB2点のみを再利用。合計76,968 B。

- `createIslandSeasonalPickupView(parent,{lowQuality,groundY})` を表示期間に1回。 `view.update(items)` は整数x,z・kindの配列（最大6、同じタイル1点）。`groundY(x,z)` は地表の描画座標、不正/不可のタイルは `undefined`。拾得時は上位側で配列から除外し、ルート離脱時は `dispose()`。
- 通常画質で必要な種類だけ遅延取得。1表示インスタンス内で種別×3部位を同一メッシュ/材質でインスタンス化し、2種同時でも追加6 draw。読込済み再表示に追加通信なし。必要な対象が消えればダウンロード中断、同じ種類の読み込み完了後は表示終了まで保持。404を同じ状態のまま再試行しない。初期・読込中・404・低画質は星と結晶の形で判別する軽量代替、同時2 draw。軽量・2DからはGLBを取得しない。
- Canvas 2Dは `drawIslandSeasonalPickup2d(ctx,left,top,unit,kind)`、上位側で実地図へ合成。独立検証では実Sceneのカメラ角・描画縮尺、3D昼/夜・低3D・404・通信中断・2D（52pxタイル）を使用。実ゲームではミニゲーム一覧→共通問題選択→島の再開からテストする。実機、学校端末、本番は対象外。


- 同じ草地か安全な直交隣接で「しらべる」（E／ゲームパッドA）または近くに出るボタンを使用。保存できた時だけエネルギー1と在庫1を反映。
- 保存済み台帳が未来日または同日の異なる採取内容なら上書きしない。同時採取は Web Locks が使える場合にスロット単位で直列化する。古いブラウザでは保存前の台帳比較まで。別機能を含むすべてのタブ間更新を直列化する仕組みではない。
- 検証: `node scripts/test-gakuro-island-seasonal-pickups.mjs`、`ISLAND_SEASONAL_MODE=normal|normal-night|low|2d node scripts/test-gakuro-island-seasonal-browser.mjs`（環境変数は1種ずつ）。
