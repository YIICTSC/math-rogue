# ひろがれ学ロアイランド 3D素材 第2弾：発掘・鑑定

[制作台帳（第1弾）](gakuro-island-3d-production.md)の続き。Phase 2Dでは化石の塊・鑑定台・追加標本を使用し、シャベル立体の手持ち表示は後続。Blenderで制作したオリジナルの手続き型モデル。外部の画像・モデル・テクスチャ素材は使用していない。化石標本は観察用に特徴を強調した模式モデル。

実行時の配置: `public/models/gakuro-island/fossils/`。1タイル=1ゲーム単位、GLB 2.0 の Y-up・XZ地面、ルートのY=0が底面。モデルにはコライダー・外部依存・アニメーションなし。必要な機能を開いたときロードし、共有キャッシュで再利用する。読み込み不可ならゲーム側の簡易形状か文字ラベルを出し、操作は妨げない。

| ファイルキー | 用途／配置 |
|---|---|
| `fossil-unassessed-lump` | 鑑定前の土付きの塊。鑑定画面と発掘結果に共用。既知の標本と混同しない丸いシルエット。 |
| `tool-round-shovel` | 小さく先端を丸めた発掘用シャベル。横置きで先端は+Z、持ち手は-Z。手に持たせる場合は `socket_shovel_grip` に手を合わせ、キャラ側で回転を与える。 |
| `museum-identification-table` | 調査台。手前は+Z。中央左の試料マットに `socket_fossil_sample`、右側ラベル台に `socket_museum_label`。鑑定操作の範囲や施設内通路はゲーム側で定義。 |
| `fossil-fern-imprint` | シダの茎・左右の小葉が残る葉の印象化石。鑑定・図鑑・展示で共有。 |
| `fossil-vertebra` | 椎体・左右の突起と貫通孔が見える脊椎骨標本。鑑定・図鑑・展示で共有。 |

| ソケット名 | Three.js座標（x, y, z） |
|---|---|
| `socket_shovel_grip` | (0, 0.061, -0.235) |
| `socket_fossil_sample` | (-0.09, 0.588, 0.028) |
| `socket_museum_label` | (0.231, 0.614, 0.09) |

大きめの標本を台に載せるときは各モデルのXZバウンディングボックスを確認し、マット寸法の幅0.385×奥行0.341に収める（等比、接地位置は変更しない）。鑑定台の脚には単独の当たり判定を設けず、1タイルの家具として扱うことを推奨。

再生成・検証（リポジトリ直下、Blender 4.3+ とプロジェクトの npm 依存関係）:

```bash
blender -b -t 2 --python scripts/generate-island-fossils-wave2.py
npx playwright install chromium
node scripts/test-island-fossil-assets-wave2.mjs /tmp/island-fossil-wave2.png
```

テストは単体96 KiB・合計360 KiB・4500三角形/4メッシュ以下、床面ピボットと1タイル以内、ソケット名・座標、Three.js GLTFLoader + Chromium WebGLの実描画、ファイルのSHA-256を検証する。学校端末、ゲーム内イベント、本番配信は別途検証する。

次弾は実装待ちの鑑定・展示で不足する標本と展示動線（大型骨格、魚展示、水槽、説明札）を優先し、既存の学習モードと競合しない入口が確定した後に施設外装と展示室の素材を制作する。
