# 室内ベンチの表示素材
既存の室内ベンチ `bench` 専用の差し替え。座面2つの淡いミントの布と、既存学習机に合わせた丸い木枠。屋外セダーベンチとは別資産。

- `public/models/gakuro-island/housing/island-home-mint-bench.glb`：50,616 B、1,620 triangles、3メッシュ/3マテリアル、テクスチャなし。SHA-256 `a6201b4b536c37caf8d7ea4480777f3f76839f75514ed4f74d58962fcb7c0aa3`。
- オリジナルのBlender 4.3.2ファイル、バイト一致の生成スクリプトと素材検証：Library `libfile_0a66af7baa348191a920b167a794d335`。
- 幅1.760 × 高さ0.721 × 奥行0.501、Y=0、+Zが正面。座席/接近ソケットは表示設計の目印のみ。既存の2セル占有と回転中心（偶数 `x+.5,z` / 奇数 `x,z+.5`、角度 `-rotation * PI/2`）を保持。着座、配置、衝突、回収、セーブ、学習、エネルギー、経済は変更しない。
- 通常WebGLの室内で、置かれたベンチが初めてある時にだけ取得。取得中、404または無効なGLBでは従来のベンチ形状。軽量とWebGL不可では既存グリッドを使い、このGLBは取得しない。
- 同一文書で、同時取得は1本まで。正常取得と404は文書が変わるまで再取得しない。取得途中に最後の室内が閉じた場合は中止し、次回入室時には再試行できる。共有対象は取得バイトのみ。形状とマテリアルは各室内が所有し、クローンを取り除いた後に一度だけ解放する。

## 検証
実製品のミニゲーム選択・ルーターを経由する専用試験：`node scripts/test-gakuro-island-home-mint-bench-browser.mjs`。
Chromiumを指定する場合は `CHROMIUM_PATH`、ゲーム画面を保存する場合は `ISLAND_HOME_SCREENSHOTS` を設定。
併せて `node scripts/test-gakuro-island-home.mjs`、`test-gakuro-island-home-bed.mjs`、`test-gakuro-island-study-desk.mjs`、正規TypeScriptを実行。学校実機・公開版の確認は別工程。
