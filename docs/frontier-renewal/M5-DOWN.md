# 第77弾: m5 戦闘不能原画の受入検査
指定Workのmain `77a4b373957139bb80f9965d5192a40af1c6e1f8` / dev `a2c0102f8eaa396f2cefd318219da0afa67d9ecd` の同一blob `893af7f9f48d2c6ec77c03d29b15f9cd4d9c5407` をW73候補 `62cd3db3d9e14e03e477d19a5a79f7f77286f7b2` に追加。新生成・加工なし。実原画639,328bytes、RIFF長一致、1024² RGBA WebP、256px各16セル、SHA256 `15f5f21776e398a2956d7b648fcef8f1af3c83dd8adbfabd9d4a8a7d7f44b806`。

既存立ち絵NE/SE/SW/NW。原画物理0=SE（右向き前面から右へ倒れ）、1=混合（前2コマSE、後2コマ左へ倒れる）、2=NW（背面左から左へ倒れ）、3=NE（背面右から右へ倒れ）。SWが連続した方向の4コマになっていないため `rows:[3,0,1,2], directions:[0,1,3]`、SWのみ既存SW立ち絵（本来の戦闘不能効果は引き続き）にfallback。NW被弾4保留とは別にSW戦闘不能4を保留。指定Work再制作待ち。原画と既存の他全45−1 atlasを保持。
- 16セル全てalpha辺0、bboxはx19–237/y20–238の内部、最下端4pxの支持点中央値を求め、既存足元に揃えてもセル外クリップしないよう必要箇所のみclamp。横倒れ長いポーズを切断しない。実座標と全alphaセルは監査済み。
- カタログ物理45 atlas / 720セル / 有効712（従来700＋12） / 保留8（NW hurt4＋SW down4） / 有効178方向。戦闘不能8 atlas・31方向、既存素材とfallbackを有効数に混同しない。
- Android original manifest 28,368行→28,369行。追加は m5/down.webp 1行、旧行一致、visual-elementary のみ版更新。生成TS同期。親最新manifestへscope再生成する。
- 実正規ダンジョン入口から移動→Confront→戦術移動1/4/5/1歩を実操作、合法1HP・return-town設定とseed0を事前モデルで確認し、本物Strikeの敵反撃で敗北。NE/SE/NWの各4コマ0–3、SWは既存方向立ち絵、crop/接地、救助HP18/費用10G、敗北+1、帰還・同状態/保存/SE一回・再読込を検証。実CPU2。モデルはゲーム状態を複製して実ルールに委ね、cueや戦闘結果を生成していない。
- 実4サイズfixture、m5既存W69/W73全実戦・OFF/OS reduced cold0・404正規fallbackを回帰。再現 `DOWN_ONLY=1 PORTRAITS=m5 CPU_THROTTLE=2 node scripts/test-frontier-hero-native-combat.mjs`（既存完全テストには新規4方向実敗北を追加）、`HERO_ACTION_CPU_THROTTLE=2 node scripts/test-frontier-hero-action-art.mjs`、`node scripts/audit-frontier-hero-action-art.mjs`、`node scripts/audit-frontier-catalog.mjs`、`node scripts/test-android-asset-manifest-scope.mjs`。
