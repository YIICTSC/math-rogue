# 学ロアイランド P4・崖と高台の描画

基準 main 6dddc628dac8755d8c076458b88bc39303adde17。エンジンの学ロ高台差分（原本1edb25cc9fe33e609f62e7274d6b629b055add9d）を別コミットに揃えた後、この表示差分を適用する。差分に engine、工事UI、保存、main は含まない。

- `IslandSceneProps.highlands?: readonly IslandPoint[]`、既存worldの上に表示する整数座標のみ。高さと上限はエンジンの `islandHighlandTopology.ts` から `ISLAND_HIGHLAND_HEIGHT=.6` / `MAX_ISLAND_HIGHLANDS=12` を共用。草地面Y=.115を起点に高台上面は.715。指定なし・空は追加メッシュなし。水・海・代理池・橋の8近傍や草地以外を描画側でも除外する。設備や小道、運行、移動可否は正本のエンジン判断に任せ、土を盛るだけで登れるようにはしない。階段や坂、影ライトは追加しない。
- 3Dは頂点色の草の縁と褐色の土・岩の層。外側の角を丸くし、連結する面は壁を生成しない。最大12点をひとつの不透明メッシュ／1追加draw。既存地面と同じ材質を使い、地形、橋、池、既存カメラ、屋外設備を変えない。低い描画負荷は角を簡素化し、通常アンチエイリアスと軽量の切替は現行Sceneを使う。GLB・外部画像・通信は0追加。破棄・削除では追加ジオメトリのみ解放、失敗時は元地形。
- WebGLなしの2Dでは同じ座標を、丸い緑の上面と下側の褐色帯で表す。上面は連結部で隣に接続し、内側の段差帯は表示しない。独立の地図UIでも `highlandVisualCells(world, highlands)` / `highlandVisualEdges(cells,x,z)` と `drawHighlandMapCell(ctx,left,top,unit,dark,edges)` を共用できる（今回 GakuroIsland.tsx には未接続）。

検証: `node scripts/test-island-highland-scene-browser.mjs`（Chromium。必要ならCHROMIUM_PATH）。独立fixtureが公式 Scene に0→1→連結2→12→0→閉鎖を順に入力。通常(844×390)・軽量と強制2D(390×844)、実WebGLアンチエイリアス、連結内壁省略、追加最大1 draw、既存橋・池の継続と平面の画素水路・橋・道保持を確認。既存橋以外のGLB取得なし。52px画像は公式scene fixtureの部分縮小。実ゲームの工事・歩行・保存及び学校端末・公開は未確認。
