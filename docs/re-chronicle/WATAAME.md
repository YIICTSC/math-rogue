# わたあめさんの開発手帳｜GAKURO RE:CHRONICLE

**再開地点は [main の c3d36387](https://github.com/YIICTSC/math-rogue/commit/c3d363879bc288c57061b506d91886d11eee3b8e)。次の一手は音声4本の確認と統合。** デバッグ限定を維持。新しい main があれば、以下の件数と差分を取り直す。

## まず遊んで確認する場所

デバッグモード → ミニゲーム一覧 → RE:CHRONICLE → 教科・学年・単元選択 → 専用タイトル。通常の一覧には出さない。

| 確認地点 | 期待する動き | 変更の目印 |
|---|---|---|
| 学園の灯火 | 体力・魔力の回復とセーブ。灯火での出題と F／RB による起動は廃止 | [開発記録](PROGRESS.md) |
| 部屋移動後の学習 | 2部屋移動ごとに出題。全問正解で次の被ダメージを1軽減（重ね持ち不可） | [開発記録](PROGRESS.md#部屋移動後の学習2026-12-19-jst) |
| 鐘楼・蓮の回廊 | ダンジョンズ2の9人は一斉加入。蓮は別の会話。仲間によって武器と攻撃のタイミングが変わる | ae63b7ac・[12人の作画比較](party-actions.webp) |
| 地域別の生き物と工芸装備 | 4亜種の観察記録、属性、盾、楽譜、移動装備を確認。楽譜の固定威力に属性倍率を重ねない | dfa7029d・[100室の構成](FLOORS-100.md) |
| 「朝のチャイム」後 | 高低両経路を巡り「朝鐘の着地」の鏡へ。5つの足場を登り、紙鳥を窓まで運ぶ。救出前後で結末が違う | c3d36387・[紙鳥](FINAL-ECHO.md) |
| 主人公と練習 | 条件達成後に紙鳥を再挑戦できる。元の冒険記録はそのまま。左手配置、短押しジャンプ、視認性、音声と効果音、工芸4操作を含む17キーを確認 | [操作補助](CONTROLS-REHEARSAL.md) |

100室・156通路。鏡の中は同じ部屋の別状態。12人×20ポーズ。セーブはv24、A/B/Cの3枠。設定は端末内で共有。旧記録にある21室、v16は当時の値。

## 次の作業｜音声4本

GitHubの関連71ブランチを確認。候補は `codex/re-chronicle-voice-verified-scenes-1218` の `b70a6610`。main の専用音声は8本。以下は別ブランチでファイルの存在を確認済み。**声の本人確認と実際の再生検証は未実施。**

| public/sfx/rechronicle/ 以下 | 再生する場面 |
|---|---|
| akari/attack.ogg | あかりの通常攻撃 |
| akari/paperMoon.ogg | あかりの術 |
| akari/meridianBloom.ogg | あかりの必殺技 |
| ronin/swap.ogg | 反逆の高校生への交代 |

リポジトリ直下で実行。未コミット差分を残し、最新mainから独立した作業場所を用意する。過去の /tmp や /workspace/rc に依存しない。

```sh
git status -sb
git fetch origin main
git rev-parse origin/main
git show origin/main:AGENTS.md
git fetch origin refs/heads/codex/re-chronicle-voice-verified-scenes-1218
voice=$(git rev-parse FETCH_HEAD)
git diff --name-status origin/main "$voice" -- public/sfx/rechronicle
```

差分が上の4本の追加だけなら、最新mainベースの作業場所で次を実行。変更・削除があれば先に内容を確認。別のシェルへ移った場合は voice を再設定する。

```sh
git restore --source="$voice" -- public/sfx/rechronicle/akari/{attack,paperMoon,meridianBloom}.ogg public/sfx/rechronicle/ronin/swap.ogg
node scripts/test-rechronicle-voice.mjs
node scripts/test-rechronicle-voice-browser.mjs
```

- Vite起動前に4本を置く。chronicleVoices.ts が実在ファイルを列挙する。既存8本と合わせ12本を確認。全28本を要求する RECHRONICLE_REQUIRE_ALL_VOICES=1 は全収録時の検査。
- Chromiumのパスを指定する場合、音声テストは PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH、操作テストは CHROMIUM_PATH。連打、交代、音声のみ消音、バックグラウンド復帰で別人の声や遅延再生がないか試す。新録は最新AGENTS.mdの音声方針に従う。
- 他にmainにない旧資料は FINAL-WALKWAY.md、tide-annex.md、survey-kit-integration.patch。パス比較だけでは既存ファイル内の未統合差分は分からない。移植済みの変更もあるため、古いパッチの一括適用を避け、機能単位で比較する。

## 変更箇所と回帰確認

実装は src/mini-games/re-chronicle/。入口と会話は ReChronicle.tsx、物理は simulation.ts、復元は save.ts、枠管理は chronicleSaveSlots.ts。描画は renderSchool.js と renderHeroes.js、紙鳥は finalEcho.ts、入力は chronicleInputs.ts。主人公の透過シートは1152×960、4列5行、各288×192、足元(128,184)。

```sh
for t in hundred hundred-party field-ecology score-pack mobility save-slots final-echo final-echo-render input-profile; do
  node "scripts/test-re-chronicle-$t.mjs" || break
done
node scripts/test-re-chronicle-echo-controls-browser.mjs
# 主人公描画は別途ローカルViteを起動し、そのURLを指定
RC_APP_URL=http://127.0.0.1:5193/ node scripts/test-re-chronicle-heroes.mjs
pnpm run audit:english:gate
pnpm run build
pnpm run server:build
```

前回は9本の回帰、Chromiumでのキー入替・左手配置・練習開始・セーブ分離、型検査、英語監査、Webとサーバーのビルドを通過。容量のため静的素材再生成は省略。通常環境で全素材込みのビルドを再確認する。main反映前に最新差分とステージ内容を確認し、反映後にリモートSHAを照合。

## その次の優先順

1. 新規セーブで加入、100室の再訪、エンディング、紙鳥救出までを通す。自動到達検査と全室の実プレイを区別する。学習の中断・再開で履歴やポイントが重複しないかも確認。
2. スマホと学校用Windowsタブレットで縦横切替、同時押し、初回読込、フレーム時間、メモリを計測。加入絵は会話状態を直接指定したChromium検査まで。
3. [正式仕様](production-prompt.md) と敵・ボス・主人公の実装数を再集計し、未達項目を選ぶ。ボスラッシュや強くてニューゲームは提案段階。公開判断は別途行う。

### 次回の記入欄

- 基準SHA／反映SHA／対象ブランチ
- プレイヤーが確認できる変更と到達手順
- 合格したテスト／実機・ブラウザの条件／未確認事項
- 次に触るファイルと最初の確認項目
