# 学ロアイランド：屋外のベンチと灯り（第8弾の再利用）

元の第8弾は Blender 製のオリジナル素材。元の再生成スクリプト、台帳および単体検証は `gakuro-island-outdoor-wave8-verified.tgz` に保全済み。第8弾から同一データを再利用し、新規モデル生成・再圧縮なし。依存テクスチャ、動的光源なし。

| 屋外表示ID | GLB | バイト | 幅×高さ×奥行 | 三角形数 |
|---|---|---:|---|---:|
| outdoor-bench | island-outdoor-cedar-bench.glb | 69,852 | .894×.566×.465 | 1,348 |
| outdoor-lantern | island-outdoor-round-lantern.glb | 51,572 | .332×.631×.332 | 1,768 |

いずれも1マス、接地Y=0、正面+Z。ベンチ: `socket_bench_seat(0,.296,.034)`、`socket_bench_approach(0,0,.312)`。屋外灯: `socket_lantern_light(0,.408,0)`、`socket_lantern_service(0,.18,.057)`。SHA-256は検査スクリプトで照合。室内のベンチやランタンの識別子・機能とは別。屋外パスとマスの検証や影の有無は上位Sceneの判断で、このモジュールは設置処理・動線を書き換えない。座る処理・点灯ロジック・影・更新周期なし。

- 別シーンで `createOutdoorFurnitureVisual3d(parent,{lowQuality,surfaceY:(x,z)=>number|undefined})` を作り、`update(readonly {x,z,fixture,rotation,lit?}[])` と終了時 `dispose()`。既存屋外設備と合わせて同じSceneで最大12の配置予算を共有する。座標は既存と同様で整数、向きは0が+Z、1が+X。不可マスは `surfaceY` が undefined を返す。夜や点灯設定がなければ `lit` はfalse。
- モデルは必要な種だけ各1GETで取得・解析。読み込み完了したモデルは再表示に再取得なし。表示のない保留中リクエストは中断、404中は簡易形状を維持。通常は同モデル・同部位を instancing。点灯/消灯を混在させる場合は光面だけを2バッチに分け、他部位は同一バッチ。最大追加9 draw（混在なし8）、キャストシャドウ・動的ライト・個別物理はなし。fallbackは簡易形（混在時4 draw）、軽量や2DはGLB取得0。2Dは `drawOutdoorFurniture2d(ctx,item,left,top,unit)`。
- プロジェクトの既存3点（柵・花壇・案内板）の表示を維持し、追加2点を OutdoorScene と Canvas 2D へ接続。屋外設備のUI/エンジンはこの差分の対象外。12設備（各6）で18,696 tris、既存世界と合わせた学校実端末FPSまでは未確認。Chromiumの独立fixtureでは1マス52 CSS pxと既存に近いカメラ角で反復、通常/軽量/404/中断/2Dを検証。素材の姿・バッチ・解放のみであり、ゲーム内操作、保存、公開の確認ではない。

`OUTDOOR_SCENE_FURNITURE=1 node scripts/test-island-outdoor-scene-browser.mjs` で新旧5種類の混在・消灯・回転・撤去・読み込み中断を実IslandSceneで検証。既存3点だけの回帰は環境変数を付けずに実行する。
