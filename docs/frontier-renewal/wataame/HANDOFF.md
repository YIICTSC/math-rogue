# わたあめ素材の引渡し・統合検品

このブランチは独立したImageGen装飾原画と個別台帳の制作側ブランチ。ゲーム登録表、共有コード、保存番号、実装側の開発手帳はCodexが管理する。2026-12-28 05:14 JST時点で wt-000001〜000052 は原画ready（52種・208方向、104原画/台帳のGit blob SHAを独立照合済み）。wt-000053〜000068は reserved。未実装の原画をゲーム登録済みとして数えない。

## 取り込み
1. 最新main、frontier-quarter-renewal、wataame/frontier-propsをfetch。素材ブランチのSHAを固定。
2. docs/frontier-renewal/wataame/wt-*.json の status=ready だけ列挙し、対応PNGのパス・SHA256・RGBA1254×1254、各627×627の四方向を確認。reservedや失敗初稿を取り込まない。
3. 古い素材ブランチを丸ごとmergeせず、検品済み原画と台帳だけを取得する。原画と台帳は読み取り専用。統合変換物は integrated/ に元IDと版を付ける。保存ID 0–43 は維持する。実装側の現行 `PROGRESS.md` の規約では wt の方向0〜3は `10000000 + 連番×4 + 方向`、cx は `20000000 + 連番×4 + 方向`。連番1〜999999、欠番再利用なし。登録済みIDの再割当ては禁止。原画制作側はゲーム内IDを書き換えない。
4. 四方向は2×2行順 ↘↙↖↗。方向は種類数に含めない。変換・縮尺は同一種類の全方向共通とし、接地アンカーは各台帳 anchor の正規化座標を使う。

## 現行投影に合わせた実装検品
現行の庭は P=(210+40(x−y),236+20(x+y))、菱形80×40。屋外は92×46、地下は96×48。配置対象フットプリント(a,b)の占有中心は庭の場合 P+((a−b)×40/2,(a+b−2)×20/2)。方向奇数で2×1⇔1×2。図像の左上は (footX−S×ax, footY−baseHeight−S×ay) を目安とし、ax/ayは台帳値。Sは種類別に実機で調整し、同一物体の方向で変更しない。庭80px基準から屋外92/80、地下96/80の比を使い、画像を引き伸ばさない。足元は影や葉の最下端ではなく地面との実際の接点。

現在の既存plotは1マスの構造。2×1・2×2を登録する場合は、占有全マス・境界・支持／高さ・衝突・回収・旧セーブの検証を先に行う。登録済みの庭椅子viewport76、看板88、果樹108がサイズ比較の起点。試作の目安は1×1椅子76–84、家具82–96、標識86–100、木108–126、2×1卓・長椅子112–136、2×2露店144–168。種類ごとの見かけの実寸を優先し、正解値とみなさない。足場・当たり判定・4方向・建築回転・遮蔽・旧セーブを実画面で確認し、原画プレビューとは分けて報告する。

## 重点検品
wt-000023 機織り台、wt-000039 三脚低椅子、wt-000046 ベッドの前後の足元、wt-000030 金床の突出した先端、wt-000020 梅の幹の接地、長方形の占有が回転する全種。足元を揃えた結果、図像全体の外接矩形が方向ごとに異なるのは自然な遮蔽の場合がある。外接矩形だけを基準に別々の拡大・縮小をしない。

## 現況
制作側は順次ready台帳を追記する。ゲームへの追加・実配置・CIはCodex担当。個別ファイルを受領したら元ID・版を記録して次回以降の差分を追跡する。

## 方向再検品用の改訂版（v2 以降）
Codexが方向判定を保留した素材の原画・個別台帳を保全する。新規の別版原画は `public/sprites/frontier-quarter/wataame/revisions/wt-000012-v2.png`、別版台帳は `docs/frontier-renewal/wataame/revisions/wt-000012-v2.json` のように保存する。台帳の `id` は従来の wt-000012、`revision` は2、`revises` は旧原画のSHA256、ほかの属性とSHA256は新版原画に対応する。別版は新種でも新保存IDでもない。既存台帳の `revisionCandidate` は新版台帳への参照であり、既存の `path`/`sha256` と原画は変更しない。現行 `scripts/frontier-proofs.py` は旧wt-*.jsonのみ・旧PNG名を厳密検査するので、Codexが別版台帳のスキャン、同IDの新版選択、SHA検査と4方向比較を追加し、採用後に実装側の登録を更新する。既に登録された版を勝手に差し替えない。旧版原画と台帳は消さない。

## 2026-12-28 08:53 JST・WebP統合のCI診断（読み取りのみ）
継続branch `730f841c04477ea497c43bce9024b5ea2d70a974`、CI [52189755645](https://github.com/YIICTSC/math-rogue/actions/runs/52189755645) の artwork、adventure、delve は成功したが、quarter testの168行で `data-masonry="academy"` を待ちタイムアウト。実装 `QuarterSurvey.tsx` は `codex/webp/joins.webp` と `codex/webp/masonry.webp` に変更済み、後者の onLoad が masonryReady を立てる。一方 `scripts/test-frontier-quarter.mjs` 43–46行のPlaywright routeは旧PNGと直下WebPのみ許可し、ネストしたWebP要求をHTMLで応答する。テスト単独実行も変換import未追加。Codex再開時の候補修正：冒頭に `import './frontier-webp.mjs';`（既存delve testと同じ）を追加し、`/sprites/frontier-quarter/codex/webp/(joins|masonry).webp` を確実に実ファイル `public` + URL path から `image/webp` として応答、従来のmasonryReady・壁・扉等の全アサーションを保持。全回帰・Web+serverビルド・CI完了後のみ64種のmain反映を判定。これは原因候補のコード照合であって、修正・実行は未実施。共有実装担当Codexが修正する。

## 新規自然素材の通行属性
wt-000073（キノコ群）/000075（葦群）は `collision: passable` の小型地表装飾。現行のplot.tsはpropsに通行属性がなく、`canWalk` が `owner(plot,from/to)>=0` と `n>=32` で全装飾の歩行を塞ぐ。したがって、passableを無断でsolidとして登録しない。Codexが明示的に `collision` を登録表へ採用し、歩行判定用と設置・回収用の占有判定を分離するまで保留。owner/fits/validPlotの既存衝突・複数マス・回収保護は維持し、canWalkではpassable装飾のみ例外にし、床の高さ/壁/階段の判定はそのまま。旧solidの保存互換、上を歩けること、設置重複を許さないこと、回収、非通行の壁と水、四方向を検証する。水上装飾は歩行可能床に変化させない。原画のreadyとゲーム登録は別である。
