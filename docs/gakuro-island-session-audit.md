# 学ロアイランド 長時間セッション計測（Phase 8）

ローカル Vite の実装と既存のミニゲーム起動用 fixture で、架空のセーブだけを使う。ミニゲーム選択から島を開き、通常画質（PC幅・マウス）と軽量画質（スマホ縦幅・タップ）で、屋外 → 案内所 → 果樹園 → 案内所 → 屋外を反復する。最後は画面内ボタンで島タイトルへ戻り、再開で保存状態が維持されていることを確かめる。施設の古い WebGL コンテキストを明示的に失効させていること、遷移中に屋外コンテキストを誤って失わないこと、終了時に屋外コンテキストを失効させることを検査する。試験による強参照はその検査が終わり次第解放し、強制 GC は行わない。

## 実行

プロジェクトの依存と Playwright Chromium をインストールした開発環境で実行する。外部ホスト、非 GET、サービスワーカーは遮断する。学校環境・本番・個人セーブに接続しない。

```sh
# 最短でも各画質を2周。設定した秒数は目標の下限で、完走した周で終了する。
QA_OUTPUT=/tmp/island-soak-smoke node scripts/audit-gakuro-island-session.mjs

# 各画質で30分（合計約60分）
QA_OUTPUT=/tmp/island-soak-long ISLAND_SOAK_SECONDS=1800 ISLAND_SOAK_WINDOW_MS=2000 \
  node scripts/audit-gakuro-island-session.mjs
```

- `ISLAND_SOAK_ENTRY=direct` で島コンポーネントから開始する（既定 `selector` はミニゲーム選択画面から）。どちらも実際の問題選択・案内所・果樹園を使う。ソースのみの疎チェックアウトでも React の自動 JSX 変換を使う。
- `ISLAND_SOAK_PROFILES=normal` または `low` で一方だけ。既定は `normal,low`。
- `ISLAND_SOAK_SOFTWARE_GPU=0` で SwiftShader の強制を外す。実際に使われたGPU／端末は別途記録する。
- `CHROMIUM_PATH` に既存の Chromium を指定可。 `ISLAND_SOAK_SCREENSHOT=1` は各画質の初回果樹園を撮影する（撮影コストにより、純粋計測には付けない）。
- `ISLAND_SOAK_TIMEOUT_MS` に個別操作の待機上限を設定できる（既定45,000ms）。

## 結果の読み方

出力 `island-session-audit.json` は、各場面の foreground `requestAnimationFrame` 間隔（各サンプル窓および全窓の p50/p95/p99、33.3ms 超過数、最大値）、周回数、入口操作の時間と同一オリジンのリソース転送サイズ、CDP の JavaScript ヒープ・ DOM ノード・リスナーを記録する。各周同じ屋外での測定値を比較し、増え続ける傾向がないかを見る。GC のタイミングで値は下がり得る。GPU メモリや OS のピーク RAM、描画の VSync・フレーム提示時間、ユーザー操作の応答時間を直接測ってはいない。入口の値は、ローカルViteとテスト準備後に行うクリック開始からの値であり、本番バンドルのコールド起動量・速度とは異なる。

FAIL 時は最初に失敗した行程、可視テキスト、ページ例外と通信・コンソールのエラーを JSON に追加し、可能なら `failure-<画質>.png` も保存する。FAIL は実導線、WebGL の片付け、保存／再開、ページ例外、実測値の欠損で判定する。性能値は記録のみ。CI の共有負荷やソフトウェア WebGL の値に、学校タブレット 30 FPS・PC 60 FPS の合否を設定しない。PWA・オフライン、博物館／自宅の長時間反復、実機／タッチの体感はこの検査では未確認。
