# ひろがれ学ロアイランド 3D素材 第3弾：博物館の展示

[第1弾](gakuro-island-3d-production.md)・[第2弾](gakuro-island-3d-fossil-wave2.md)の続き。既存の小型展示台・化石標本とは別の4点。Blenderで制作したオリジナルの形状で、素材外部依存・テクスチャ・アニメーションはない。ゲーム組み込み前のパック。

GLB 2.0、1タイル＝1ゲーム単位、Y-up、XZ面の底にY=0ピボット。正面は+Z。大型の骨格と水槽は幅方向に2タイルの配置枠を取り、ラベル台・虫ケースは単タイル。足元の衝突判定や、展示動線・貸出と寄贈の記録はゲーム側が定義する。

| キー | 置き場所・用途 |
|---|---|
| `museum-skeleton-display` | 展示室の中心・大型展示区画。架空の動物の教育用シルエットで、同定可能な実在種・厳密な復元模型とは扱わない。 |
| `museum-label-lectern` | 既存の展示台にも置ける低い説明札。焼き付け文字なし。幅0.343×高さ0.176のラベル面にUIを取り付け、同内容は画面UIで独立して読めるようにする。 |
| `museum-aquarium-module` | 角の丸い低い水槽。水面やガラスは独立した描画層。魚を追加する場合は中心から幅±0.54、奥行±0.20、高さ0.34〜0.77の範囲を初期値として仕切り・遊泳を調整する。 |
| `museum-insect-vitrine` | 標本が見える虫の小型展示ケース。標本用マットは幅0.658×奥行0.441。虫の表示を制御する場合は中の高さ0.387〜0.675を目安にする。 |

| 取得する名前 | Three.js位置 (x, y, z)／用途 |
|---|---|
| `socket_skeleton_label` | (0.56, 0.174, 0.258) 台座の説明 |
| `socket_skeleton_focus` | (0.07, 0.734, 0) カメラの見どころ |
| `socket_label_content` | (0, 0.348, 0.033) ラベルの中心、ローカルX +0.44 rad |
| `socket_aquarium_swim_center` | (0, 0.555, 0) 水槽の遊泳中心 |
| `socket_aquarium_label` | (0, 0.245, 0.355) 水槽の説明 |
| `socket_vitrine_specimen` | (0, 0.387, -0.027) マット上の標本 |
| `socket_vitrine_label` | (0.236, 0.355, 0.25) ケース手前の説明 |

ガラスの `layer_aquarium_glass`（不透明度0.18）・`layer_vitrine_glass`（0.17）と水の `layer_aquarium_water`（0.30）は独立したglTF BLENDメッシュ。低画質ではガラスを隠し、必要なら水レイヤーも隠すと、台・枠・標本を描いたまま半透明の重ね合わせを減らせる。実装時は水のレイヤーを標本より手前に誤って重ねないことを、展示室のカメラで確認する。遠距離は非表示または共通の簡易形状へ切り替え、標準GLBは展示室を開いた時のみ読み込む。キャッシュ共有し、未取得・WebGLなしの場合はアイコンとテキストに切り替える。

格納先: `public/models/gakuro-island/museum/`。生成・検証:

```bash
blender -b -t 2 --python scripts/generate-island-museum-wave3.py
npx playwright install chromium
node scripts/test-island-museum-assets-wave3.mjs /tmp/island-museum-wave3.png
```

単品144 KiB・合計380 KiB、5メッシュ・5,700三角形以下。検証はGLTFLoaderの読み込み、実WebGL描画、すべての操作ソケットと半透明メッシュを個別に取得・非表示にできること、底面・尺度・SHA-256。学校端末でのFPS、展示室での重ね順、実ゲームの操作は別途確認する。

水族館・昆虫の展示拡張で水槽と展示ケースを初めて組み込み、GLTFロード失敗時は簡易展示台と名前を残す。大型骨格と説明札の本利用は次工程。
