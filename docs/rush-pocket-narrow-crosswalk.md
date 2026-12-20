# ミニゲームラッシュ：配布IDと制作キューの照合

これは一次台帳の137限定行と、**62収録版**以降の作業を同じ足し算にしないための照合メモ。一次台帳・既存配布・ゲーム実装は変更していない。開始点は[一次監査の固定点](https://github.com/YIICTSC/math-rogue/blob/5ba74a83d2fd70098add4431688df98f069a4f24/docs/rush-pocket-full-transfer-census.md)（525配布ID、137限定／378保留／旧採用ラベル10／未監査0）。主軸は[62登録の固定点](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/src/mini-games/after-school-rush/pocket/licensedEntries.ts)（配列61＋別登録Hopper）および[62配布物リスト](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/scripts/pocket-dist-notices.mjs)。その固定点の公開 [Pages](https://github.com/YIICTSC/math-rogue/actions/runs/50630661827) と[両URLの実ブラウザー証明](https://github.com/YIICTSC/math-rogue/actions/runs/50632570587)を起点にした**スナップショット**で、随時更新される最新の収録数ではない。

## 結論

| 137限定配布IDの関係 | ID数 | 意味 |
| --- | ---: | --- |
| 62登録版の出典作品と対応 | 51 | 同じ作品系統のルールが既にある。元ROMや同一HEXの移植を意味しない。 |
| 追加候補に予約済み | 5 | #63–66の4件と別途作業割当#67の1件。ここでは出荷済みとして加算しない。 |
| 別体験になりやすい次の試作候補 | 31 | 固定ソースと狭い範囲を取れ、入口として1作品ずつ比較可能。工数・再現性・公開の確約なし。 |
| 同型や近い続編を比較してから | 11 | 配布や作者を同一と断定しないが、同じ遊びなら1本だけ。 |
| 対象行・独自性・権利範囲を先に再確認 | 39 | 元台帳の限定ラベルは保持。今回の優先キューには含めない。 |
| 合計 | 137 | 非加算。51＋5＋31＋11＋39で重複なし。 |

62登録版は、上の51に加えて**旧採用ラベルの10**と**Clockwork Arc Labの1**（62=51+10+1）。後者の出典は[Devil Pendulum Worldの作者1.02](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/clockwork-arc-lab/SOURCE.txt)であり、保留の `Action/ChaosPendulumsWorld_1051.hex` と同じ配布版とは確認できない。未発売候補・初期ROMの再配布・AR/FX/他機種版を混ぜない。137行すべての状態と根拠は[CSV](rush-pocket-narrow-crosswalk.csv)を参照。

## 62登録版に対応する51行

「公開通知に配布IDがある」または「台帳で固定した作者・作品・対象ソースを、公開通知の exact pin／同一の作者系統と比較できる」ものだけ。バージョンや配布HEXのバイト一致の主張ではない。以下にない、同名だけの配布は関係未確定。

| 一次台帳の配布ID | カタログ表示 | 学ロ版の配布キー | 根拠 |
| --- | --- | --- | --- |
| `Action/DazzleDash.hex` | Dazzle Dash | `dazzle-glasswind` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/dazzle-glasswind/SOURCE.txt) |
| `RPG/Undertow-FX.hex` | Undertow | `undertow-beacon` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/undertow-beacon/SOURCE.txt) |
| `Action/BuckOff.hex` | Buck Off | `buck-clockwork` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/buck-clockwork/SOURCE.txt) |
| `Action/Bangi.hex` | Bangi | `bangi-star-seeds` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/bangi-star-seeds/SOURCE.txt) |
| `Action/PixelPortal.hex` | PixelPortal | `pixelportal-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/pixelportal-pilot/SOURCE.txt) |
| `Action/Jelliboi.hex` | Jelliboi | `jelliboi-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/jelliboi-pilot/SOURCE.txt) |
| `Action/Rift_FX.hex` | Rift | `rift-glowlane` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/rift-glowlane/SOURCE.txt) |
| `Action/DownDraft.hex` | DownDraft | `downdraft-shaft` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/downdraft-shaft/SOURCE.txt) |
| `Action/AllYourArdu.hex` | AllYourArdu | `satellite-relay` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/satellite-relay/SOURCE.txt) |
| `Action/Cotd.hex` | Catacombs Of The Damned | `catacomb-archive` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/catacomb-archive/SOURCE.txt) |
| `Arcade/biribiribeat.hex` | BiriBiriBeat | `starlamp-beat-lab` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/starlamp-beat-lab/SOURCE.txt) |
| `Arcade/JumpBoy2.hex` | Jump Boy 2 | `jump-boy-2` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/jump-boy-2/SOURCE.txt) |
| `Arcade/pooppanic.hex` | Poop Panic | `poop-panic-puddle-park` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/poop-panic-puddle-park/SOURCE.txt) |
| `arg/ShadowRunner.hex` | Shadow Runner | `shadow-breeze-mail` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/shadow-breeze-mail/SOURCE.txt) |
| `Arcade/ArduBuggy.hex` | ArduBuggy | `ardubuggy-lunar-relay` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/ardubuggy-lunar-relay/SOURCE.txt) |
| `Arcade/OilPanic.hex` | Oil Panic | `rain-garden-relay` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/rain-garden-relay/SOURCE.txt) |
| `Arcade/Turtlebridge.hex` | Turtle Bridge | `letterpress-paths` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/letterpress-paths/SOURCE.txt) |
| `arg/MysticBalloon.hex` | Mystic Balloon | `mystic-balloon-canopy-lab` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/mystic-balloon-canopy-lab/SOURCE.txt) |
| `Puzzle/microtd.hex` | MicroTD | `microtd-garden-lab` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/microtd-garden-lab/SOURCE.txt) |
| `Misc/lagunita.hex` | Lagunita | `lagunita-lakeshore` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/lagunita-lakeshore/SOURCE.txt) |
| `Puzzle/OctetNight.hex` | Octet Night | `octet-night-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/octet-night-pilot/SOURCE.txt) |
| `Puzzle/hashi.v1.2.hex` | Hashi | `hashi-star-waterway` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/hashi-star-waterway/SOURCE.txt) |
| `Puzzle/Logix.hex` | Logix | `logix-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/logix-pilot/SOURCE.txt) |
| `Puzzle/ringpuzzle.hex` | Ring Puzzle | `ring-puzzle-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/ring-puzzle-pilot/SOURCE.txt) |
| `Puzzle/SantasHappyLittlePacker.hex` | Santa's Happy Little Packer | `santas-happy-little-packer` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/santas-happy-little-packer/SOURCE.txt) |
| `Puzzle/FloorFall.hex` | Floor Fall | `floor-fall-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/floor-fall-pilot/SOURCE.txt) |
| `Puzzle/FrankenMacCharDeeDen.hex` | FrankenMacCharDeeDen | `spark-chime-school` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/spark-chime-school/SOURCE.txt) |
| `Puzzle/PegSolitaire.hex` | Peg Solitaire | `star-peg-solitaire` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/star-peg-solitaire/SOURCE.txt) |
| `Puzzle/EscaperDroid.hex` | Escaper Droid | `escaper-droid-mirror-archive` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/escaper-droid-mirror-archive/SOURCE.txt) |
| `Puzzle/banana_rocker.hex` | Banana Rocker | `banana-rocker-balance` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/banana-rocker-balance/SOURCE.txt) |
| `Puzzle/Tiles.hex` | Tiles | `tiles-mosaic` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/tiles-mosaic/SOURCE.txt) |
| `Action/LaserMaze.hex` | Laser Maze | `laser-maze` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/laser-maze/SOURCE.txt) |
| `Puzzle/GoHome.hex` | Go Home | `go-home-specimen-lab` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/go-home-specimen-lab/SOURCE.txt) |
| `Puzzle/knightmove.hex` | Knight Move | `knight-move-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/knight-move-pilot/SOURCE.txt) |
| `Puzzle/Picross.hex` | PiCross | `starcross-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/starcross-pilot/SOURCE.txt) |
| `Demos/littlerookchess.hex` | Little Rook Chess | `little-rook-studio` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/little-rook-studio/SOURCE.txt) |
| `Puzzle/Farkle.hex` | Farkle | `farkle-classroom-dice` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/farkle-classroom-dice/SOURCE.txt) |
| `Puzzle/Whist.hex` | German Whist | `german-whist-lantern-library` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/german-whist-lantern-library/SOURCE.txt) |
| `Puzzle/Montana.hex` | Montana | `montana` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/montana/SOURCE.txt) |
| `Racing/ArduRacer.hex` | ArduRacer | `ardu-racer` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/ardu-racer/SOURCE.txt) |
| `Action/fast-0.2.0.hex` | Fast | `fast-aurora-circuit` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/fast-aurora-circuit/SOURCE.txt) |
| `arg/Fantasy.hex` | Fantasy Rampage | `fantasy-rampage-four-lights` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/fantasy-rampage-four-lights/SOURCE.txt) |
| `Arcade/tacklebox.hex` | Tackle Box | `tackle-box-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/tackle-box-pilot/SOURCE.txt) |
| `RPG/Incher.hex` | Incher | `incher` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/incher/SOURCE.txt) |
| `RPG/ArduDemon.hex` | ArduDemon | `ardudemon-starvault` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/ardudemon-starvault/SOURCE.txt) |
| `arg/Sirene.hex` | Sirene | `sirene-tide-lantern` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/sirene-tide-lantern/SOURCE.txt) |
| `Shooter/StellarImpact.hex` | Stellar Impact | `stellar-impact` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/stellar-impact/SOURCE.txt) |
| `arg/trollyfish.hex` | Trolly Fish | `trolly-fish-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/trolly-fish-pilot/SOURCE.txt) |
| `Sports/ArduSkiing.hex` | Ardu Skiing | `ardu-skiing` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/ardu-skiing/SOURCE.txt) |
| `Sports/ReverseMermaidHockey.hex` | Reverse Mermaid Hockey | `reverse-mermaid-hockey` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/reverse-mermaid-hockey/SOURCE.txt) |
| `Application/Pocketchi.hex` | Pocketchi | `pocketchi-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/pocketchi-pilot/SOURCE.txt) |

※Riftの旧カード資料はI2C_Raycasterだが公開通知に正確なカタログIDとRift固定木を併記。Knight Moveは台帳表示のCédric Martinを上書きせず、台帳のOBONO個別出典と公開通知のOBONO `knightmove/game.cpp` で対応。Little Rook Chessはdemo分類でも作者の実機版ルール、FrankenMacCharDeeDenはpoevoidのarduboyTriviaルール、Tackle BoxはMatt Greer（city41）の通知を保持した固定木。German Whistの旧Whistリポジトリ名と、AllYourArdu／CreatureGathererFXなど作者側の別呼称は別本数でない。

### 137の外にある62登録版の11

| 一次台帳の旧採用ラベル | 学ロ版の配布キー | 根拠 |
| --- | --- | --- |
| `Action/hopper.hex` | `hopper-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/hopper-pilot/SOURCE.txt) |
| `Action/Breakout-v.hex` | `breakout-v` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/breakout-v/BUILD.txt) |
| `Action/MazeRunner.hex` | `maze-rider` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/maze-rider/SOURCE.txt) |
| `Action/toyokumono_v0.10.hex` | `cloudgarden-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/cloudgarden-pilot/SOURCE.txt) |
| `Action/rooftop.hex` | `rooftop-rescue` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/rooftop-rescue/SOURCE.txt) |
| `Arcade/hollowseeker.hex` | `hollow-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/hollow-pilot/SOURCE.txt) |
| `Arcade/Flappyball.hex` | `flappy-ball` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/flappy-ball/BUILD.txt) |
| `Puzzle/waternet.hex` | `waterline-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/waterline-pilot/SOURCE.txt) |
| `Puzzle/chiemagari.hex` | `joinery-pilot` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/joinery-pilot/SOURCE.txt) |
| `Puzzle/PawnPath.hex` | `pawn-path` | [公開通知](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/pawn-path/BUILD.txt) |
| *Clockworkの親作品を参照する1051配布は保留* | `clockwork-arc-lab` | [明記された作者1.02のみ](https://github.com/YIICTSC/math-rogue/blob/a1a7178091ea4f90a7c391f14442844c2c18f6a8/public/arcade/clockwork-arc-lab/SOURCE.txt) |

## 予約済み：追加候補5件

63–66は候補に到達したexact各資料を照合、#67は別途作業割当。現行mainや公開確認への繰り上げは意図しない。

| 一次台帳の配布ID | カタログ表示 | 候補／割当 | 根拠 | 境界 |
| --- | --- | --- | --- | --- |
|  `Misc/Solitaire.hex` | Solitaire | #63 pocket-klondike-workshop | [固定資料](https://github.com/YIICTSC/math-rogue/blob/c42a13d15f0e6c916c8ad0eb6a6fcb4d376077e1/public/arcade/pocket-klondike-workshop/SOURCE.txt) | 本編登録候補。原作者Andy O’NeillとArduboy移植者akkera102を区別、MIT由来の行が同一。配布HEX一致なし。 |
|  `Arcade/microtank.hex` | MicroTank | #64 snowline-repair-cart | [固定資料](https://github.com/YIICTSC/math-rogue/blob/b8fe76dd7e0694b33bcafd1f6cef2c2ee3cdcf54/public/arcade/snowline-repair-cart/SOURCE.txt) | 本編登録候補。Apache-2.0の作者スケッチ2箇所のみ。戦闘や媒体は含めない。 |
|  `Action/ForestTrader.hex` | Forest Trader | #65 library-book-relay | [固定資料](https://github.com/YIICTSC/math-rogue/blob/c94912dbaabd91eb3abee1e669b39543594becb6/public/arcade/library-book-relay/SOURCE.txt) | 独立候補。作者自身の同系統ATTiny版を別カウントしない。Arduboy固定木のMITの所持・納品のみ。 |
|  `Sports/2d-minigolf.hex` | 2D Minigolf | #66 moonlight-mini-putt | [固定資料](https://github.com/YIICTSC/math-rogue/blob/9ab70cd207f46fe701815330c01c3b08c5e68076/public/arcade/moonlight-mini-putt/SOURCE.txt) | 独立候補。2D Minigolf（MIT）とArduGolf FX（別作者・MPL）を混同しない。 |
|  `Action/EscapeFromEarth.hex` | Escape From Earth | #67 Escape From Earth | [固定資料](https://github.com/jaychugstein/Escape-From-Earth/blob/f9ef1ff465702cd3f73607b8a1fac4ec128669b2/EscapeFromEarth/EscapeFromEarth.ino#L372-L407) | 作業割当済み。今回確認した一次資料は作者MITの姿勢・推力・速度更新のみ。登録・出荷・候補結果はこの資料に含めない。 |

## 先に比べる31候補（順は提案）

いずれも作品別の作者固定点を再度引けたもの。許諾対象の局所ルールから、短編1枠と完全版の独自ループを両方新規に作れるかの**候補**。ビルド・配信・楽しい操作が確認済みという意味ではない。画像、音、フォント、元ステージ・座標やROM、機器依存は原文で明示的に許諾した対象でない限り一切取り込まず、この表ではいずれも使わない前提。優先1–8は学習との相性やジャンルの広がりが明瞭なものから。候補内でも同じプレイになった場合は一作品にまとめ、画面や面だけ違う作を加算しない。

| 優先 | 一次台帳の配布ID | 表示名 | 作者固定資料 | 残せるルールと差 |
| ---: | --- | --- | --- | --- |
| 1 |  `Application/Calculate.hex` | Calculate | [固定資料](https://github.com/FrankVanDeVen/Calculate/blob/cda5dc7ef64773c9949fe102e9e03b6209dfb84e/README.md) | 5択・正答で上限つき時間補充。ABA Gamesの素材・元の円時計・数値と問題生成は不使用。 |
| 2 |  `Action/poitto.hex` | Poitto | [固定資料](https://github.com/inajob/poitto/tree/0e5830989a215964281ef7809ffbe8ee19d17ff3) | リアルタイムに切り替えるグループ足場。ターン移動のPawn Pathや転送型PixelPortalと別。 |
| 3 |  `Action/BladeRunner.hex` | Blade Runner | [固定資料](https://github.com/NoobGeek-Ilia/BladeRunner/tree/cf6db4e496175cd11237787294fd6523271fa83a) | 長押しで伸びる橋を離して着地判定。元題名・描画・配置を再現せず、新規の教材テーマ。 |
| 4 |  `Puzzle/tntank.hex` | TnTank | [固定資料](https://github.com/madya121/TNTANK/blob/3a9bcdbd53c67adbb0bb00e55919442a0bc3807e/TNTANK/Scenes/Game.cpp#L53-L68) | 短い経路記憶と直交一区画接続。記憶を要求する新規配達パズル、戦闘・爆破・元画面を除外。 |
| 5 |  `Racing/RoadTrip.hex` | Road Trip | [固定資料](https://github.com/Press-Play-On-Tape/RoadTrip/tree/3247b166dba51ef66141c38f0b0f5fa3974f4b2b) | 手動／自動のギアと加速段階。既存のアーケード周回版にギアを足すだけでなく、段階を活かす新コース。 |
| 6 |  `Puzzle/psicolo.hex` | Psi Colo | [固定資料](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/psicolo/info.json) | サイコロの回転と連結。既存のマス色・回路と違い面の方向を読ませる。 |
| 7 |  `Puzzle/Floodfill.hex` | Flood Fill | [固定資料](https://github.com/garyfranz/arduboy_floodfill/tree/4680ed8decf8ecbc644218598e03d8713d58cf4a) | 連結領域展開の走査。既存の同色3連や橋の状態ではなく、領域を一括で変える盤面。 |
| 8 |  `RPG/starhonor.hex` | Star Honor | [固定資料](https://github.com/wvillanueva/StarHonor/tree/0d1dfbe6cf6c30c1acda67cf7e405dc0d93845d5) | 資源と残時間で次の区域へ航行。操作技術中心の#67飛行と別の計画要素。 |
| 9 |  `Puzzle/reversi.hex` | Reversi | [固定資料](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/reversi/info.json) | 合法手で挟んだ駒を反転。Pocket Othelloを同時に追加せず、作者木は別資料として残す。 |
| 10 |  `Puzzle/RowFarm.hex` | Row Farm | [固定資料](https://github.com/Glitsch3n/arduboy-game-collection/tree/b1ffab7e4f2591c93b18380d4ff6eb3011a71bac) | 落下列の一致・消去と連鎖待ち。決め手は列操作、同梱PipeBoyを加えない。 |
| 11 |  `Misc/Darkstar.hex` | Darkstar | [固定資料](https://github.com/MrBlinky/DarkStar/tree/29e6273b90d54659b731ceae06b54e0c1dae33d5) | 一直線に進み停止する駒と操作対象切替。作者が別権利と記すDstar由来の旧問題は不使用。 |
| 12 |  `Misc/Hangman.hex` | Hangman | [固定資料](https://github.com/serisman/arduboy-hangman/tree/da1825fb509b5b44d1fea67d931d4f535a240608) | 選んだ文字の重複・当否・残り回数。語彙は独自のかな単語とし、旧辞書と絵を一切使わない。 |
| 13 |  `Puzzle/curse.hex` | Curse of Astarok | [固定資料](https://github.com/Press-Play-On-Tape/The-Curse-Of-AstaroK/tree/0403de7b8948b16512d55252110cc8e3ccf05d81) | 探索の手番・進退。Trialsと統合せず、新規の探索理由・部屋・非物語的なカード配置を設計。 |
| 14 |  `Puzzle/stairssweep.hex` | Stairs Sweep | [固定資料](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/stairssweep/info.json) | 横一列完成と落下、球と敵の異なる処理。既存のTilesと同じ盤面にならないよう球・障害を活用。 |
| 15 |  `arg/begemmed.hex` | Begemmed | [固定資料](https://github.com/T-arg/ID-30-BEGEMMED/tree/74c042634a1e79a80913d079ef59c03d938f20f0) | 交換する宝石の縦横判定。落下式Blob Attackや列操作Row Farmとルール差を検証。 |
| 16 |  `arg/Blobattack.hex` | Blob Attack | [固定資料](https://github.com/T-arg/ID-28-Blob-Attack/tree/5c18e6886db837bfb6d12d95c8a905dcef09553e) | 列入力で落下し、消去・連鎖。交換式Begemmedとは別。Row Farmとは局面の選択が実際に異なる場合のみ登録。 |
| 17 |  `Action/To.hex` | To | [固定資料](https://github.com/waday/to/blob/7963735f536276affbcf964f80ca3f14d41b392f/README_ja.md) | この作者が追加した一時退避の消費と倍率。元ソースと新規追加箇所を分離し、元通知も確認。 |
| 18 |  `Action/thesocialdistancegame.hex` | The Social Distance Gamer | [固定資料](https://github.com/msanatan/TheSocialDistanceGame/tree/025e8662092a5b553461d9688a053f33d9774d62) | 長押し横移動と1押下レーン操作。感染題材や素材を再現せず竪横移動を活かす障害競技。 |
| 19 |  `Arcade/Backtothejungle.hex` | Back To The Jungle | [固定資料](https://github.com/eried/ArduboyBackToTheJungle/tree/c3af5436e9f565091dd5f0b82f7597fa46a1cabf) | 反対端へ渡る進入条件、新規の交差ルート。先行Froggerの画面・素材は不使用。 |
| 20 |  `Arcade/Crateconfusion.hex` | Crate Confusion | [固定資料](https://github.com/phoboslab/arduboy-games/tree/de5e8589f20aeb48179b459172e0971f136dbc57) | 燃料で変化する補充・補充を逃した障害、横端ループ。単なる同名Cratesではない。 |
| 21 |  `Arcade/YouWontSurvive.hex` | You Wont Survive | [固定資料](https://github.com/AstroAndre/YouWontSurvive/tree/c6f489e1ce527c76b4ee298ffbec95dadc490b90) | 上下回避と通過得点。点滅・反転をそのまま採用せず、回避の種類に差をつける。 |
| 22 |  `Puzzle/bananonsense_v0.02.hex` | Banononsense | [固定資料](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/bananonsense/info.json) | 文字目標判定。単語を推理するHangmanと違い、短時間の文字探しを別の入力で実装。 |
| 23 |  `Puzzle/puzzlebanana.hex` | Puzzle Banana | [固定資料](https://github.com/MrBlinky/puzzle-banana/tree/625f13e67b9ab07040060fa74d56eb1f96a4a86c) | 矢印床の移動経過と復帰。既存盤やPuzzle Makai Muraの表現を使わない。 |
| 24 |  `Arcade/Samegame.hex` | SameGame | [固定資料](https://github.com/obono/ArduboyWorks/blob/d4b1f041789dcd1d71907654e4025d613b4ab420/samegame/info.json) | 接続塊を選んで消去し詰める。隣接色を交換・列を落とすゲームとは入力・消去単位が異なる。 |
| 25 |  `Puzzle/Cribbage.hex` | Cribbage | [固定資料](https://github.com/Press-Play-On-Tape/Cribbage/tree/c8f5f5b15ccc53405c971d113cc6e74546b4c8d5) | 15／31の組合せ計算。配点だけで賭け・換金・景品は含めず、元の絵札・テーブルは新規。 |
| 26 |  `Shooter/cooties.hex` | Cooties Attack | [固定資料](https://github.com/graziel666/Cooties-Attack/tree/ddab578a2923efba7322ee8081e9d5a7d25dbcac) | 意図的な照準のずれを読んで発射を選ぶ。画像・フォント・音を使わない。 |
| 27 |  `Shooter/Phos.hex` | Phos | [固定資料](https://github.com/DLeinHellios/arduboy-phos/tree/db52dd0c48a9c058ebb5c55d4e211546845ac5a9) | 難易度推移と出現更新だけ。ZNのアートや原装備・音を除外し、数値推移を明確な仕組みにする。 |
| 28 |  `Sports/Stick_Fighter.hex` | Stick Fighter | [固定資料](https://github.com/tonym128/stickfighter/tree/deb2492720c4dc15427a72f9516116ada189438e) | 行動切替と対戦の優先判定のみ。技表・キャラ・アニメーションを新規。非暴力のルール表現でも成立する。 |
| 29 |  `Puzzle/ArduLO.hex` | ArduLO | [固定資料](https://github.com/jonthysell/ArduLO/tree/34d3b87a235dcedb682dcad9b9f95ed575650963) | 十字反転系の代表試作。Lite Out／5x5と同じ教材なら一本にまとめ、元の盤と絵は使わない。 |
| 30 |  `Puzzle/Slide-XL.hex` | Slide-XL | [固定資料](https://github.com/FrankVanDeVen/Slide-XL/tree/0b0b1606bdc1be45070ea8cd1b8d24c3089c8d7e) | 空欄スライド系の代表試作。完成から合法手で混ぜる。別作者Arduslideを同じ盤・操作で追加しない。 |
| 31 |  `Puzzle/sudoku.hex` | Sudoku | [固定資料](https://github.com/neilsunw/sudoku_AB_v11/tree/53cb4ae1d310fd46892b09e19e7f7f1649220e91) | 数独系の代表試作。行・列・区画の局所候補判定、盤は別途新作。Sodokuを同じ数学ルールで二重計上しない。 |

## 比較と保留

- **同型・近い続編11**は、別作者の独立コードを同一実装と発表する趣旨ではない。具体例：Light Out系はArduLOを代表、空欄スライド系はSlide-XL、数独系はneilsunw版を代表とし、同じ教材体験の追加は1本まで。通常ArduRacerと[作者自ら同じゲームのFX向け移植と説明する版](https://github.com/tonym128/ArduRacerFx/blob/bcaca22117a8a9984307a073d8b7546f586ca0f5/README.md#L7-L15)は、別枠の保留IDを含めて**同じ系統**。Jump Boy初代と2、Evade初代と2、Lunar LanderとPocket Rocketは別作品または別作者実装として記録し、同じ試遊を作るときだけ重複扱いにする。Karateka両版・合集の単品は本表の外にあるため、一次資料の範囲でのみ保留。
- **精査待ち39**は、局所ルールが薄い、元題材依存、元バイナリと固定ソースの版が別、許諾対象行を今回再確認できない、のいずれか。表の数を埋めるために別作品や原作素材を持ち込まない。理由はCSV行別。
- 記録とリリースは別。着手時には「適切な版＋作者通知＋実用に足る固有ルール」を再確認し、本物の短編条件、完全版の進行、実際の図鑑解放、かな・縦横・ゲーム固有音のみを検証してから登録・公開状況を報告する。
