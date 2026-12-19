# Pocketから移植可能な作品の全体台帳

[対象カタログ](https://github.com/YIICTSC/math-rogue/blob/b86460732ca09ddeb4a44bdf98335599c1a20b50/src/mini-games/arduboy/arduboyCatalog.ts) のケースを保持した配布ID525行（20カテゴリ）をCSVに転記した。重複ID0。旧[作品内容監査](https://github.com/YIICTSC/math-rogue/blob/3b136033f188bc583ffca607b2d70bbb207ce073/docs/rush-arduboy-mechanics-ledger.json)の順序・ID集合と照合し差分0。参照は作者一次サイトの紐づけであり、候補ROMの全件実プレイでも権利の証明でもない。

- 開始点の作品分類：作者の説明でゲーム69（2件はゲーム種別のみ確認）、ゲーム版違い1、内容不明377、非ゲーム仮分類51、非ゲーム確認13、派生作品として要確認8、合集の内容を作者が明示5／未確定1。非ゲーム仮分類を確定除外しない。実ゲームの件数・移植できる最終分母は未確定。
- 配布：FXデータ47、別save31。HEX別ID、ゲームの生データFX、セーブデータ、移植上の作品の単位は別。正確な配布版を判別しても、ソースコードとROMの同一性は未証明。
- 版を束ねた明示的根拠は[作者が元の通常版の改良移植と説明するArduRacer FX](https://github.com/tonym128/ArduRacerFx)の `Racing/ArduRacer.hex`・`Racing/ArduRacerFx.hex` のみ。両IDは残し、確認済み一作品系統として扱う。Pokedex2／Manhole2／Sudoku2は名前だけでは統合しない。合集と個別収録も作者の列挙から対応可能性を記録し、同一プレイの根拠なしに二重計上を解消した扱いにしない。
- 現在のCSV許諾列：mainで採用されたルール10、狭い範囲の許諾候補16、保留20、未監査479。それぞれ**配布ID**であり、ライセンス列は作品種別列と独立した監査。有効な商用配布をすべて保証する件数ではない。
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
