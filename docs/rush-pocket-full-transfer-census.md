# Pocketから移植可能な作品の全体台帳

[対象カタログ](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/arduboy/arduboyCatalog.ts) のケースを保持した配布ID525行（20カテゴリ）をCSVに転記した。重複ID0。旧[作品内容監査](https://github.com/YIICTSC/math-rogue/blob/3b136033f188bc583ffca607b2d70bbb207ce073/docs/rush-arduboy-mechanics-ledger.json)の順序・ID集合と照合し差分0。参照は作者一次サイトの紐づけであり、候補ROMの全件実プレイでも権利の証明でもない。

- 開始点の作品分類：作者の説明でゲーム69（2件はゲーム種別のみ確認）、ゲーム版違い1、内容不明377、非ゲーム仮分類51、非ゲーム確認13、派生作品として要確認8、合集の内容を作者が明示5／未確定1。非ゲーム仮分類を確定除外しない。実ゲームの件数・移植できる最終分母は未確定。
- 配布：FXデータ47、別save31。HEX別ID、ゲームの生データFX、セーブデータ、移植上の作品の単位は別。正確な配布版を判別しても、ソースコードとROMの同一性は未証明。
- 版を束ねた明示的根拠は[作者が元の通常版の改良移植と説明するArduRacer FX](https://github.com/tonym128/ArduRacerFx)の `Racing/ArduRacer.hex`・`Racing/ArduRacerFx.hex` のみ。両IDは残し、確認済み一作品系統として扱う。Pokedex2／Manhole2／Sudoku2は名前だけでは統合しない。合集と個別収録も作者の列挙から対応可能性を記録し、同一プレイの根拠なしに二重計上を解消した扱いにしない。
- 現在のCSV許諾列：mainで採用されたルール10、狭い範囲の許諾候補25、保留30、未監査460。それぞれ**配布ID**であり、ライセンス列は作品種別列と独立した監査。有効な商用配布をすべて保証する件数ではない。
- 実ゲームの移植可能分母を出すには、各ジャンルで(1)ゲーム／ツール／合集を作者一次で確認、(2)固有作品と同系統版の境界を作者表記等で決める、(3)再配布・改変の対象ファイルと素材・依存の例外を固定、(4)保留の理由を記録する。作者連絡なしで断定できない例は分母未確定として分けて報告。移植の進捗実数は実装と出荷に別立て。

## 第1ジャンル：スポーツ10件の一次監査

許諾をファイル単位で限定して次に進める候補4本、保留6本。Ardleticsは作者ページの取得不可、Tiny Trick Hockeyでは個別ソース許諾の証拠不足。4本に作品素材・地図・音・フォント・評価名を取り込む許可は出していない。

| 配布ID | 固定ソースまたは一次資料 | 今回の判断 |
| --- | --- | --- |
| `Sports/ArduSkiing.hex` | [固定木](https://github.com/FrankVanDeVen/ArduSkiing/tree/1ee223911be2bb70070179c70ffbcc833e19dc9a)・[確認対象](https://github.com/FrankVanDeVen/ArduSkiing/blob/1ee223911be2bb70070179c70ffbcc833e19dc9a/ArduSkiing.ino) | 候補。MIT ©2026 FrankVanDeVen、個別ヘッダーもMIT。スキーの横移動と通過判定に限定。ArduSkiing.h（絵と面）、Arduboy2、保存・音を除外。 |
| `Sports/Stick_Fighter.hex` | [固定木](https://github.com/tonym128/stickfighter/tree/deb2492720c4dc15427a72f9516116ada189438e)・[確認対象](https://github.com/tonym128/stickfighter/blob/deb2492720c4dc15427a72f9516116ada189438e/Engine.cpp) | 候補。MIT ©2026 Tony Mamacos。行動切替・対戦判定のみ。キャラ、アニメーション、元の技データ、SDL2・Arduboy依存を除外。 |
| `Sports/ReverseMermaidHockey.hex` | [固定木](https://github.com/T-arg/ID-31-RMH/tree/300c97fcbd1a7b34eff0977fb3ebb39f4a6bcd44)・[確認対象](https://github.com/T-arg/ID-31-RMH/blob/300c97fcbd1a7b34eff0977fb3ebb39f4a6bcd44/RMH_AB/RMH_AB.ino) | 候補。MIT ©2016 TEAM a.r.g.、スケッチにもMIT表記。試合内のパック・ゴール判定に限定し、人魚の絵、音、プレイフィールドの元データは不採用。 |
| `Sports/2d-minigolf.hex` | [固定木](https://github.com/BennettB123/Arduboy-2DMiniGolf/tree/2c0a731f29ec775e307a09d599e5a194199c7d03)・[確認対象](https://github.com/BennettB123/Arduboy-2DMiniGolf/blob/2c0a731f29ec775e307a09d599e5a194199c7d03/src/Ball.h) | 候補。MIT ©2025 David (Bennett) Ballentine。ボール運動だけ。ArduboyFX、元コース、別条件のFont4x6は除外。 |
| `Sports/ardugolf_fx.hex` | [固定木](https://github.com/tiberiusbrown/arduboy_minigolf/tree/fc551f58a8d4e398fa283eb85d2aa92a4c4e4666)・[確認対象](https://github.com/tiberiusbrown/arduboy_minigolf/blob/fc551f58a8d4e398fa283eb85d2aa92a4c4e4666/LICENSE.txt) | 保留。作者側MPL-2.0。商用禁止ではないがファイル単位コピーレフト、改変ソースの提供と束・依存の審査が必要。FX素材は別。 |
| `Sports/SkateArdDie.hex` | [固定木](https://github.com/gdmcvittie/SkateArdDie/tree/a88ef66e3667ab80ffe9a67b4551d1083b36cbc0)・[確認対象](https://github.com/gdmcvittie/SkateArdDie/blob/a88ef66e3667ab80ffe9a67b4551d1083b36cbc0/SkateArdDie/SkateArdDie.ino) | 保留。固定木・対象ヘッダーで許諾を確認できず。Arduboy2、Tones、bitmapsを許諾と取り違えない。 |
| `Sports/arduturfmasters.hex` | [固定木](https://github.com/ferjerez/Ardu-Turf-Masters/tree/b538abb86aeed3c1a0ba19c146d32954442e4dcb)・[確認対象](https://github.com/ferjerez/Ardu-Turf-Masters/blob/b538abb86aeed3c1a0ba19c146d32954442e4dcb/arduturf/bola.ino) | 保留。作者READMEはゲームと確認。固定木と対象ヘッダーに許諾確認なし。 |
| `Sports/ArduSoccer.hex` | [固定木](https://github.com/jhhoward/ArduSoccer/tree/6a77a92d432317f75a134a05722e377ef268af50)・[確認対象](https://github.com/jhhoward/ArduSoccer/blob/6a77a92d432317f75a134a05722e377ef268af50/Soccer/Ball.cpp) | 保留。作者READMEに5人制ゲームと明記、対象ソースへの利用許諾は確認できず。同梱SDL2の告知をゲームコードの許諾として転用しない。 |
| `Sports/Ardletics.hex` | [作者の配布スレッド](https://community.arduboy.com/t/ardletics-athletics-for-arduboy/2377) | 保留。作者スレッドはこのブラウザで取得不可。二次カタログはproprietary表記だが一次許諾と扱わない。 |
| `Sports/tinytrick.hex` | [作者作品一覧](https://sites.google.com/view/arduino-collection/arduboy) | 保留。ゲームと合集名の対応候補はあるが、作品単位のコード許諾と同一版は確認できず。機器ライブラリ用通知は別。 |

次回はジャンルから10件単位で固定ソース確認、同じCSV行の判定と証拠を差分保存する。mainやゲーム実装は変更しない。

## 第2回：アクション・探索・パズル19件

未監査から19配布IDを確認。狭い許諾候補9／保留10。下記リンクは元コードの固定点で、配布HEXとのビルド一致を保証しない。過去の作者説明を起点にした作品種別の集計はそのまま（今回は独立した許諾列のみ変更）。収録候補・審査保留のいずれも法律判断ではない。

OBONOの9タイトルは[ルートMIT ©2016–2026 OBONO](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/LICENSE)と個別対象ファイルを確認。ライブラリラッパー、assets、ROM・FX data、キャラ・タイトル素材には各候補判断を適用しない。旧Arduboy／Arduboy2／ArduboyPlaytuneは利用しない。Press Play On Tape傘下はプロジェクト個別のLICENSEと対象ヘッダーを照合し、一律同じ許諾としない。

| カタログID | 固定一次資料 | 作品・ライセンスと範囲 |
| --- | --- | --- |
| `Puzzle/bananonsense_v0.02.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/bananonsense/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/bananonsense/game.cpp) | Bananonsense：文字目標判定 isTarget だけ。作者分類はJokeだが制限時間つきの文字探しで作品。元の文字列・メッセージ・絵・音なし。 |
| `Puzzle/knightmove.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/knightmove/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/knightmove/game.cpp) | Knight Move：ナイトの移動・着地 steerKnight/evaluate のみ。素材data.h・盤面・効果音・表示なし。 |
| `Arcade/Samegame.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/samegame/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/samegame/game.cpp) | SameGame：接続塊の走査・削除後の詰め。原作系の絵、盤面、エディタ、効果音なし。 |
| `Puzzle/stairssweep.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/stairssweep/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/stairssweep/game.cpp) | Stairs Sweep：行完成・落下・敵と球の異なる判定。data.h、ハードウェア、固定盤面や絵なし。 |
| `Puzzle/psicolo.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/psicolo/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/psicolo/game.cpp) | Psi Colo：サイコロの回転とつながり判定。image.h、サイコロの絵、元問題、音なし。 |
| `Puzzle/reversi.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/reversi/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/reversi/game.cpp) | Reversi：合法手と反転判定のみ。別作者実装のPocket Othelloとはコード・配布を別管理。旧盤面、画像、音、CPU設定は不採用。 |
| `Puzzle/quarto.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/quarto/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/quarto/game.cpp) | Quarto!：既存商品名と盤面・固有意匠の範囲を本判定から分離。原コードMITでも確定候補に上げず保留。 |
| `Shooter/ardubullets.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/ardubullets/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/ardubullets/game.cpp) | ARDUBULLETs：弾の幾何配置・画面外消滅のみ。元の波・絵・音・data.h不採用。 |
| `Arcade/Lasers.hex` | [作者元データ](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/lasers/info.json)・[対象game.cpp](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/lasers/game.cpp) | Lasers：作者がIkaruga型と明記。色一致判定の着想以外は第三者表現との境界を未確認のため直接移植保留。 |
| `Action/ChakanaChallenge.hex` | [固定木](https://github.com/Press-Play-On-Tape/ChakanaChallenge/tree/b283521dd55b2e235ec3ab6209642d96b26786bd)・[対象](https://github.com/Press-Play-On-Tape/ChakanaChallenge/blob/b283521dd55b2e235ec3ab6209642d96b26786bd/ChakanaChallenge_Play_Movements.ino) | 固定木の許諾はFXビルド用ユーティリティのみ。はしご・操作の対象スケッチに許諾表示なし。保留。 |
| `Action/BananaDash.hex` | [固定木](https://github.com/Press-Play-On-Tape/BananaDash/tree/576101132569b542eb1b852fe89b83ca4449736a)・[対象](https://github.com/Press-Play-On-Tape/BananaDash/blob/576101132569b542eb1b852fe89b83ca4449736a/Bananas/Bananas_PlayGame.ino) | 固定木の見つかった許諾はFXユーティリティとPillowのみ。ゲームスケッチの許諾不明。Bananonsenseとは名前に共通語があるだけで別作。 |
| `Puzzle/Logix.hex` | [固定木](https://github.com/Press-Play-On-Tape/Logix/tree/e1186dd2dc99e9c7699024312d62f0338cc88e74)・[対象](https://github.com/Press-Play-On-Tape/Logix/blob/e1186dd2dc99e9c7699024312d62f0338cc88e74/Logix_GamePlay.ino) | 確認済BSD-3 ©2018 Filmote。論理ゲートの評価・盤の判定だけ。元の問題、Puzzles.h、フォント・絵・機器なし。 |
| `Puzzle/ButtonsTrail_V1.1.hex` | [固定木](https://github.com/Press-Play-On-Tape/ButtonsTrail/tree/6faab32a56cb97be95dff18f4a2695b4c4c3942f)・[対象](https://github.com/Press-Play-On-Tape/ButtonsTrail/blob/6faab32a56cb97be95dff18f4a2695b4c4c3942f/ButtonsTrail_GamePlay.ino) | BSD-3の名義欄が空白。対象コードに著作権者の補記が見当たらない。保留。 |
| `Puzzle/LeWord.hex` | [固定木](https://github.com/Press-Play-On-Tape/LeWord/tree/680f92c16937eb3c68a9c43178b6bbd4825520c1)・[対象](https://github.com/Press-Play-On-Tape/LeWord/blob/680f92c16937eb3c68a9c43178b6bbd4825520c1/LeWord_Game.ino) | BSD-3の名義欄が空白。辞書／単語リストの帰属も未確認。保留。 |
| `Puzzle/Flip.hex` | [固定木](https://github.com/Press-Play-On-Tape/Flipper/tree/6a4c0128b15f46fe4f398220c13a4e6b4de3ff42)・[対象](https://github.com/Press-Play-On-Tape/Flipper/blob/6a4c0128b15f46fe4f398220c13a4e6b4de3ff42/Flip_PlayGame.ino) | 固定木・対象ヘッダーでコードの利用許諾なし。保留。 |
| `Puzzle/MagnetsFX.hex` | [固定木](https://github.com/Press-Play-On-Tape/MagnetsFX/tree/76bae557e8264dd3503ea471392a3f784450bf99)・[対象](https://github.com/Press-Play-On-Tape/MagnetsFX/blob/76bae557e8264dd3503ea471392a3f784450bf99/Magnets_Play.ino) | 見つかった許諾は同梱FXユーティリティだけ。本体の許諾は別、保留。 |
| `Puzzle/Astarok.hex` | [固定木](https://github.com/Press-Play-On-Tape/TrialsOfAstarok/tree/695d97fc3d1daa5bfe5b6717ef672aa5121e283b)・[対象](https://github.com/Press-Play-On-Tape/TrialsOfAstarok/blob/695d97fc3d1daa5bfe5b6717ef672aa5121e283b/AstarokGame_Logic.cpp) | BSD-3本文の名義欄が空白。READMEはPress Play on Tape（Vampirics、Filmote）と説明するが、個別範囲を確定するまで採用しない。Curseとは一緒に数えない。 |
| `Puzzle/curse.hex` | [固定木](https://github.com/Press-Play-On-Tape/The-Curse-Of-AstaroK/tree/0403de7b8948b16512d55252110cc8e3ccf05d81)・[対象](https://github.com/Press-Play-On-Tape/The-Curse-Of-AstaroK/blob/0403de7b8948b16512d55252110cc8e3ccf05d81/Curse/Curse_PlayGameState_Update.ino) | 確認済BSD-3 ©2019 Press Play On Tape。探索の手番・進む/引くの判定のみ。物語、呪いと人物の名前、絵、音、機器依存は不使用。Trialsとの作品統合根拠は未確認。 |
| `Puzzle/Kwirk.hex` | [固定木](https://github.com/Press-Play-On-Tape/Kwirk/tree/730456d92254681e8683167716bd47b16019105c)・[対象](https://github.com/Press-Play-On-Tape/Kwirk/blob/730456d92254681e8683167716bd47b16019105c/Kwirk-Play.ino) | BSD-3 ©2019 Press Play On Tapeは移植側。第三者の元の作品・キャラクター・面と権利を切り分けるまで保留。 |

次の実装候補は [Logixの固定BSD-3原文](https://github.com/Press-Play-On-Tape/Logix/blob/e1186dd2dc99e9c7699024312d62f0338cc88e74/LICENSE)（論理ゲートを学ぶ）、Knight Move（経路・駒移動）、探索枠の [Curseの固定BSD-3原文](https://github.com/Press-Play-On-Tape/The-Curse-Of-AstaroK/blob/0403de7b8948b16512d55252110cc8e3ccf05d81/LICENSE)。実配布前に権利者の表示・ライセンス全文・素材の不採用を再確認。保留行は許諾確認まで直接使わない。
