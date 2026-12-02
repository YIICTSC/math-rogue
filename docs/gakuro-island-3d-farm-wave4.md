# ひろがれ学ロアイランド 3D素材 第4弾：畑と野菜

[第3弾](gakuro-island-3d-museum-wave3.md)の続き。Blenderで起こしたオリジナルの低ポリゴンモデル8点。外部素材・画像テクスチャ・アニメーションなし。ゲームの畑・料理機能（#221）の仕様に対応する素材で、素材を追加しただけでは表示やゲーム内の機能は変わらない。

## ゲーム側と合わせる識別子

作物モデルは土や畝を含まない。既存の畑で土・乾湿・当たり判定を管理し、作物だけを次のGLBで表示する。1タイル＝1ゲーム単位、GLB 2.0・Y-up・XZ接地、ルートのY=0が底面。種・芽・熟した作物は、畑ルートのYに畝の上端（目安0.1485）を加えた高さに置く。中心はタイル中央。タイル内で作物が大き過ぎる場合は一律に縮める。

| `crop` | `empty` | `planted` | `sprout` | `ripe` |
|---|---|---|---|---|
| `carrot` | 土のみ | `farm-crop-planted` | `farm-carrot-sprout` | `farm-carrot-ripe` |
| `tomato` | 土のみ | 同じ種 | `farm-tomato-sprout` | `farm-tomato-ripe` |
| `tomisatoWatermelon` | 土のみ | 同じ種 | `farm-tomisato-watermelon-sprout` | `farm-tomisato-watermelon-ripe` |

共通種→種類別の若芽→目立つ実の3段階。ニンジンは細かく分かれた葉とオレンジの根、トマトは上に伸びる茎と赤い実、富里のスイカは横に伸びるつる・切れ込みのある葉と丸い緑縞の実。スイカの縞は表面と一体のマテリアル分けなので、上から見ても横から見ても画像デカールは不要。玩具風の模式造形で、個別の品種を正確に再現したものではない。

`tool-round-watering-can.glb` は独立した道具で、作物・畑の選択表示には使わない。道具UI・じょうろを持つしぐさ等で再利用できる。GLBのノード名を利用し、手の向き／注水のアニメーションはゲーム側で設定する。じょうろ本体の注ぎ口はローカル+X。

| 名前 | Three.js 座標（x, y, z） |
|---|---|
| `socket_can_grip` | (-0.248, 0.249, -0.008) |
| `socket_can_pour` | (0.388, 0.263, -0.033) |

## 容量・読み込み

`public/models/gakuro-island/farm/`。各64 KiB以下、合計205 KiB以下、各2,500三角形・5メッシュ以下。実装では島に表示が必要なモデルだけ遅延取得し、同じ作物・段階のメッシュとマテリアルを共有する。1枚絵や表示エフェクトの追加は不要。GLBのロード失敗、低画質、Canvasの場合は既存の手続き型の畑描画に戻す。畑の当たり判定・水やり・待ち時間・料理の内容は素材では増減させない。

生成と検証（リポジトリ直下、Blender 4.3+・プロジェクトの npm 依存関係）:

```bash
blender -b -t 2 --python scripts/generate-island-farm-wave4.py
npx playwright install chromium
node scripts/test-island-farm-assets-wave4.mjs /tmp/island-farm-wave4.png
```

検証内容: GLBヘッダー・自己完結・ファイル容量・SHA-256、Three.js GLTFLoader + Chromium WebGL 実描画、接地・寸法・ポリゴン・メッシュ数、各段階の成長と色、2つのソケット座標。学校端末、実ゲームへの組み込み、ステージの遷移と同時表示性能は別途検証する。調理台・三つの料理モデルは次の素材枠とする。
