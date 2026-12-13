# 素材・出典台帳｜学ロモンスターズ

[開発手帳](gakuro-monsters-roadmap.md) ・ [アートガイド](gakuro-monsters-art-direction.md) ・ [3D台帳](gakuro-monsters-3d-asset-catalog.md)

## 初回デバッグ版の対応

以下の画像とGLBは `public/` 起点。[高校編の設定](../src/data/visualThemes.ts) は生物部の先輩＝CARETAKER・画像1、黒板鳥＝敵画像15。既存素材は参照のみで、他のゲームのファイルを差し替えない。

| 用途 | パス | 来歴・範囲 |
| --- | --- | --- |
| 主人公の基準画 | `sprites/high-school/characters/1.webp` | 既存、418×418。導入のモデル読込失敗時にも使う。 |
| 2D歩行 | `sprites/dungeons1/actions/high-school-caretaker.webp` | ダンジョンズ既存、768×768、96px角の8方向・先頭2段。 |
| 2D待機 | `sprites/wandering-student/high-school-caretaker.webp` | 既存、512×256、4列×2段。 |
| 生物室の主人公 | `models/protagonists/high-school-caretaker.glb` | 共通モデル。専用の高精細モデルとは区別。 |
| タイトル | `sprites/mini-game-titles/gakuro-monsters.webp` | ImageGen新規画。上記主人公と `sprites/high-school/enemies/15.webp` を参照。遠景の生物は収録数に含めない。 |
| 選択アイコン | `sprites/mini-game-launcher/gakuro-monsters.webp` | ImageGen新規画。主人公とヒバナリの正方形構図。 |

[フィールド](../src/mini-games/gakuro-monsters/Meadow.tsx) の学校・購買部・林・川と橋は専用SVG。生き物は専用メッシュと軽量な輪郭画。初回の地形や人物マークは完成版のドット絵一式ではない。既存の敵と能力の照合には [敵台帳](../src/data/enemyCatalogs.ts) を使い、実際の登場・図鑑・カード・モデルがそろうまで件数に算入しない。

## 未完了の制作と権利確認

- 地域別のタイルと戦闘背景、NPCの歩行・立ち絵・部長戦、仲間の生態動作、捕獲網の種類、認定証、カード・アイテム、図鑑、結末の絵を順に確認する。
- 地域別・対戦別の楽曲、捕獲・進化・ドロー・登録音、役の声は個別に出典を管理する。BGMや音声を切った設定を尊重する。
- 新規素材は用途・作者／生成手段・参照元・加工内容・利用範囲・必要な表記を記録する。外部の素材は配布や商用利用の条件が確認できるまで取り込まない。出典記録だけで権利処理完了とはしない。
