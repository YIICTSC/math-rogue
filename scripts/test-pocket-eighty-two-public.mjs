import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const pages='https://yiictsc.github.io/math-rogue/';
const alias='https://learning-rogue.yishigeict.chatgpt.site/';
const output='/tmp/pocket-eighty-two-live';
const game='button[data-mini-game-id="AFTER_SCHOOL_RUSH"]';
const saved='learning-rogue:licensed-pocket-wave:v1';
const oldId='gym/pocket-breakout-v';
const fixture=JSON.stringify({v:1,entries:{[oldId]:{best:7}}});
const rows=[["roof/hopper-spire-pilot","action","Hopper","OBONO"],["gym/pocket-breakout-v","action","Breakout-V","boochow"],["lab/pocket-hollow-seeker","explore","Hollow Seeker","OBONO"],["roof/pocket-flappy-ball","action","Flappy Ball","Chris Martinez / Scott Allen"],["lab/pocket-waterline","puzzle","Waternet","Willems Davy"],["yard/pocket-pawn-path","puzzle","Pawn Path","Fran J. Alvarez"],["yard/pocket-cloudgarden","care","Toyokumono","OBONO"],["roof/pocket-rooftop-rescue","action","Rooftop Rescue","Bert van’t Veer"],["yard/pocket-maze-rider","explore","Maze Rider","FreezingSnail"],["lab/pocket-joinery","puzzle","Chie Magari Ita","OBONO"],["lab/pocket-light-greenhouse","puzzle","Laser Maze","Frank van de Ven"],["roof/pocket-starcross","puzzle","PiCross","Press Play On Tape"],["yard/pocket-research-rally","race","ArduRacer","Tony Mamacos"],["lab/pocket-montana","puzzle","Montana","Frank van de Ven"],["yard/pocket-pocketchi","care","Pocketchi","Fran J. Alvarez"],["gym/pocket-ardu-skiing","sports","Ardu Skiing","Frank van de Ven"],["lab/pocket-logix","puzzle","Logix","Filmote"],["lab/pocket-knight-move","puzzle","Knight Move","OBONO"],["gym/pocket-reverse-mermaid-hockey","sports","Reverse Mermaid Hockey","TEAM a.r.g."],["lab/pocket-ring-puzzle","puzzle","Ring Puzzle","Skuratovich Sergey"],["lab/pocket-santa-packer","puzzle","Santa's Happy Little Packer","Erwin Ried"],["lab/pocket-floor-fall","puzzle","Floor Fall","Pharap"],["roof/pocket-stellar-impact","action","Stellar Impact","Athene Allen"],["yard/pocket-incher","explore","Incher","Dial (DLeinHellios)"],["lab/pocket-go-home-specimen-lab","puzzle","Go Home","Frank van de Ven"],["lab/pocket-tiles-mosaic","puzzle","Tiles","Frank van de Ven"],["lab/pocket-star-peg-solitaire","puzzle","Peg Solitaire","Frank van de Ven"],["yard/pocket-dazzle-glasswind","action","Dazzle Dash","Peter Brown"],["roof/pocket-jump-boy-2","action","Jump Boy 2","t-iwasaki"],["yard/pocket-tackle-box","care","Tackle Box","Matt Greer"],["lab/pocket-undertow-beacon","puzzle","Undertow","bitb4nger"],["yard/pocket-lagunita-lakeshore","care","Lagunita","Renato Grottesi / Guus Sliepen"],["yard/pocket-octet-night","care","Octet Night","Fran J. Alvarez"],["lab/pocket-ardudemon-starvault","explore","ArduDemon","Sublinear"],["yard/pocket-jelliboi-lantern-tide","explore","JelliBoi","FreezingSnail"],["yard/pocket-buck-clockwork","action","Buck Off","jaychugstein"],["lab/pocket-pixelportal-tidal-arches","puzzle","PixelPortal","jaguile6"],["yard/pocket-downdraft-shaft","action","DownDraft","Tony Mamacos"],["yard/pocket-trolly-fish-lantern-current","action","Trolly Fish","TEAM a.r.g."],["lab/pocket-banana-rocker","puzzle","Banana Rocker","Tommy (rockTronica)"],["yard/pocket-ardubuggy-lunar-relay","race","ArduBuggy","NonoNano"],["lab/pocket-microtd-garden-lab","puzzle","MicroTD","Miloslav Číž (drummyfish)"],["lab/pocket-fantasy-rampage","puzzle","Fantasy Rampage","TEAM a.r.g."],["lab/pocket-escaper-droid-mirror-archive","explore","Escaper Droid","TEAM a.r.g."],["yard/pocket-sirene-tide-lantern","action","Sirène","TEAM a.r.g."],["yard/pocket-fast-aurora-circuit","race","Fast","Byron Holldorf"],["lab/pocket-german-whist-lantern-library","puzzle","German Whist","Press Play On Tape"],["lab/pocket-mystic-balloon-canopy-lab","explore","Mystic Balloon","TEAM a.r.g."],["lab/pocket-rift-glowlane","explore","Rift","sub1inear"],["yard/pocket-poop-panic-puddle-park","care","Poop Panic","inajob"],["lab/pocket-catacomb-archive","explore","Catacombs of the Damned","James Howard"],["lab/pocket-farkle-classroom-dice","puzzle","Farkle","Press Play On Tape"],["lab/pocket-hashi-star-waterway","puzzle","Hashi","Sebastian Nowozin"],["lab/pocket-starlamp-beat-lab","action","Starlamp Beat","shiyouganai"],["yard/pocket-shadow-breeze-mail","action","Shadow Runner","TEAM a.r.g."],["lab/pocket-spark-chime-school","puzzle","Spark Chime","poevoid"],["lab/pocket-bangi-star-seeds","puzzle","Bangi","Ignacio Vina"],["lab/pocket-satellite-relay","puzzle","Satellite Relay Workshop","Freezing Snail"],["yard/pocket-rain-garden-relay","care","Rain Garden Relay","Press Play On Tape"],["lab/pocket-little-rook-studio","puzzle","Little Rook Chess","Oliver Kraus"],["yard/pocket-letterpress-paths","action","Turtle Bridge","Press Play On Tape"],["yard/pocket-clockwork-arc-lab","action","Devil Pendulum World 1.02","dima-78"],["lab/pocket-klondike-workshop","puzzle","Solitaire","Andy O’Neill / akkera102"],["yard/pocket-snowline-repair-cart","explore","MicroTank","Thomas Hartmann"],["lab/pocket-library-book-relay","puzzle","Forest Trader","Brian Smith"],["gym/pocket-moonlight-mini-putt","sports","2D Minigolf","David (Bennett) Ballentine"],["yard/pocket-windward-ring-flight","explore","Escape From Earth","jaychugstein"],["lab/pocket-sunbeam-sums","puzzle","Calculate","Frank van de Ven"],["yard/pocket-phase-rail-workshop","action","Poitto","inajob (@ina_ani)"],["lab/pocket-starlight-memory-post","puzzle","TnTank","Vincentius Madya"],["yard/pocket-dawn-gear-courier","race","Road Trip","Press Play On Tape"],["lab/pocket-prism-seal-bench","puzzle","Psi Colo","OBONO"],["yard/pocket-lantern-circuit-courier","explore","Star Honor","Wenceslao Villanueva Jr"],["lab/pocket-canal-colorworks","puzzle","Flood Fill","Gary Franz"],["roof/pocket-observatory-lens-match","action","Arduboy extension prototype","NoobGeek-Ilia"],["lab/pocket-tailwind-handoff-lab","puzzle","Arduventure","TEAM a.r.g."],["lab/pocket-frostglass-twin-dock","puzzle","Dark Star","Mr.Blinky"],["lab/pocket-orbit-ledger","puzzle","Cribbage","Press Play On Tape"],["yard/pocket-acorn-loop-catcher","action","Crate Confusion","phoboslab"],["gym/pocket-ribbon-duet","sports","StickFighter","Tony Mamacos"],["lab/pocket-komorebi-shadow-press","puzzle","ArduLO","Jon Thysell"],["yard/pocket-cloud-notebook","explore","The Curse of AstaroK","Press Play On Tape"]];
const groups=[{"core":"arcade/moonlight-mini-putt/core.wasm","required":true,"notices":["arcade/moonlight-mini-putt/COPYING.txt","arcade/moonlight-mini-putt/SOURCE.txt","arcade/moonlight-mini-putt/BUILD.txt"]},{"core":"arcade/farkle-classroom-dice/core.wasm","required":true,"notices":["arcade/farkle-classroom-dice/COPYING.txt","arcade/farkle-classroom-dice/SOURCE.txt","arcade/farkle-classroom-dice/BUILD.txt"]},{"core":"arcade/poop-panic-puddle-park/core.wasm","required":true,"notices":["arcade/poop-panic-puddle-park/COPYING.txt","arcade/poop-panic-puddle-park/SOURCE.txt","arcade/poop-panic-puddle-park/BUILD.txt"]},{"core":"arcade/shadow-breeze-mail/core.wasm","required":true,"notices":["arcade/shadow-breeze-mail/COPYING.txt","arcade/shadow-breeze-mail/SOURCE.txt","arcade/shadow-breeze-mail/BUILD.txt"]},{"core":"arcade/rain-garden-relay/core.wasm","required":true,"notices":["arcade/rain-garden-relay/COPYING.txt","arcade/rain-garden-relay/SOURCE.txt","arcade/rain-garden-relay/BUILD.txt"]},{"core":"arcade/satellite-relay/core.wasm","required":true,"notices":["arcade/satellite-relay/COPYING.txt","arcade/satellite-relay/SOURCE.txt","arcade/satellite-relay/BUILD.txt"]},{"core":"arcade/library-book-relay/core.wasm","required":true,"notices":["arcade/library-book-relay/COPYING.txt","arcade/library-book-relay/SOURCE.txt","arcade/library-book-relay/BUILD.txt"]},{"core":"arcade/lantern-circuit/core.wasm","required":true,"notices":["arcade/lantern-circuit/COPYING.txt","arcade/lantern-circuit/SOURCE.txt","arcade/lantern-circuit/BUILD.txt"]},{"core":"arcade/observatory-lens/core.wasm","required":true,"notices":["arcade/observatory-lens/COPYING.txt","arcade/observatory-lens/SOURCE.txt","arcade/observatory-lens/BUILD.txt","arcade/observatory-lens/NOTICE.txt"]},{"core":"arcade/frostglass-twin-dock/core.wasm","required":true,"notices":["arcade/frostglass-twin-dock/COPYING.txt","arcade/frostglass-twin-dock/SOURCE.txt","arcade/frostglass-twin-dock/BUILD.txt"]},{"core":"arcade/cloud-notebook/core.wasm","required":true,"notices":["arcade/cloud-notebook/COPYING.txt","arcade/cloud-notebook/SOURCE.txt","arcade/cloud-notebook/BUILD.txt"]},{"core":"arcade/komorebi-shadow-press/core.wasm","required":true,"notices":["arcade/komorebi-shadow-press/COPYING.txt","arcade/komorebi-shadow-press/SOURCE.txt","arcade/komorebi-shadow-press/BUILD.txt"]},{"core":"arcade/ribbon-duet/core.wasm","required":true,"notices":["arcade/ribbon-duet/COPYING.txt","arcade/ribbon-duet/SOURCE.txt","arcade/ribbon-duet/BUILD.txt"]},{"core":"arcade/acorn-loop-catcher/core.wasm","required":true,"notices":["arcade/acorn-loop-catcher/COPYING.txt","arcade/acorn-loop-catcher/SOURCE.txt","arcade/acorn-loop-catcher/BUILD.txt"]},{"core":"arcade/orbit-ledger/core.wasm","required":true,"notices":["arcade/orbit-ledger/COPYING.txt","arcade/orbit-ledger/SOURCE.txt","arcade/orbit-ledger/BUILD.txt"]},{"core":"arcade/tailwind-handoff-lab/core.wasm","required":true,"notices":["arcade/tailwind-handoff-lab/COPYING.txt","arcade/tailwind-handoff-lab/SOURCE.txt","arcade/tailwind-handoff-lab/BUILD.txt"]},{"core":"arcade/canal-colorworks/core.wasm","required":true,"notices":["arcade/canal-colorworks/COPYING.txt","arcade/canal-colorworks/SOURCE.txt","arcade/canal-colorworks/BUILD.txt"]},{"core":"arcade/prism-seal-bench/core.wasm","required":true,"notices":["arcade/prism-seal-bench/COPYING.txt","arcade/prism-seal-bench/SOURCE.txt","arcade/prism-seal-bench/BUILD.txt"]},{"core":"arcade/overnight-gear-courier/core.wasm","required":true,"notices":["arcade/overnight-gear-courier/COPYING.txt","arcade/overnight-gear-courier/SOURCE.txt","arcade/overnight-gear-courier/BUILD.txt"]},{"core":"arcade/starlight-memory-post/core.wasm","required":true,"notices":["arcade/starlight-memory-post/COPYING.txt","arcade/starlight-memory-post/SOURCE.txt","arcade/starlight-memory-post/BUILD.txt"]},{"core":"arcade/phase-rail-workshop/core.wasm","required":true,"notices":["arcade/phase-rail-workshop/COPYING.txt","arcade/phase-rail-workshop/SOURCE.txt","arcade/phase-rail-workshop/BUILD.txt"]},{"core":"arcade/sunbeam-sums/core.wasm","required":true,"notices":["arcade/sunbeam-sums/COPYING.txt","arcade/sunbeam-sums/SOURCE.txt","arcade/sunbeam-sums/BUILD.txt"]},{"core":"arcade/windward-ring-flight/core.wasm","required":true,"notices":["arcade/windward-ring-flight/COPYING.txt","arcade/windward-ring-flight/SOURCE.txt","arcade/windward-ring-flight/BUILD.txt"]},{"core":"arcade/snowline-repair-cart/core.wasm","required":true,"notices":["arcade/snowline-repair-cart/COPYING.txt","arcade/snowline-repair-cart/SOURCE.txt","arcade/snowline-repair-cart/BUILD.txt","arcade/snowline-repair-cart/NOTICE.txt"]},{"core":"arcade/pocket-klondike-workshop/core.wasm","required":true,"notices":["arcade/pocket-klondike-workshop/COPYING.txt","arcade/pocket-klondike-workshop/SOURCE.txt","arcade/pocket-klondike-workshop/BUILD.txt"]},{"core":"arcade/clockwork-arc-lab/core.wasm","required":true,"notices":["arcade/clockwork-arc-lab/COPYING.txt","arcade/clockwork-arc-lab/SOURCE.txt","arcade/clockwork-arc-lab/BUILD.txt"]},{"core":"arcade/letterpress-paths/core.wasm","required":true,"notices":["arcade/letterpress-paths/COPYING.txt","arcade/letterpress-paths/SOURCE.txt","arcade/letterpress-paths/BUILD.txt"]},{"core":"arcade/little-rook-studio/core.wasm","required":true,"notices":["arcade/little-rook-studio/COPYING.txt","arcade/little-rook-studio/SOURCE.txt","arcade/little-rook-studio/BUILD.txt"]},{"core":"arcade/bangi-star-seeds/core.wasm","required":true,"notices":["arcade/bangi-star-seeds/COPYING.txt","arcade/bangi-star-seeds/SOURCE.txt","arcade/bangi-star-seeds/BUILD.txt"]},{"core":"arcade/spark-chime-school/core.wasm","required":true,"notices":["arcade/spark-chime-school/COPYING.txt","arcade/spark-chime-school/SOURCE.txt","arcade/spark-chime-school/BUILD.txt"]},{"core":"arcade/starlamp-beat-lab/core.wasm","required":true,"notices":["arcade/starlamp-beat-lab/COPYING.txt","arcade/starlamp-beat-lab/SOURCE.txt","arcade/starlamp-beat-lab/BUILD.txt"]},{"core":"arcade/hashi-star-waterway/core.wasm","required":true,"notices":["arcade/hashi-star-waterway/COPYING.txt","arcade/hashi-star-waterway/SOURCE.txt","arcade/hashi-star-waterway/BUILD.txt"]},{"core":"arcade/catacomb-archive/core.wasm","required":true,"notices":["arcade/catacomb-archive/COPYING.txt","arcade/catacomb-archive/SOURCE.txt","arcade/catacomb-archive/BUILD.txt"]},{"core":"arcade/rift-glowlane/core.wasm","required":true,"notices":["arcade/rift-glowlane/COPYING.txt","arcade/rift-glowlane/SOURCE.txt","arcade/rift-glowlane/BUILD.txt"]},{"core":"arcade/mystic-balloon-canopy-lab/core.wasm","required":true,"notices":["arcade/mystic-balloon-canopy-lab/COPYING.txt","arcade/mystic-balloon-canopy-lab/SOURCE.txt","arcade/mystic-balloon-canopy-lab/BUILD.txt"]},{"core":"arcade/german-whist-lantern-library/core.wasm","required":true,"notices":["arcade/german-whist-lantern-library/COPYING.txt","arcade/german-whist-lantern-library/SOURCE.txt","arcade/german-whist-lantern-library/BUILD.txt"]},{"core":"arcade/hopper-pilot/core.wasm","required":true,"notices":["arcade/hopper-pilot/COPYING.txt","arcade/hopper-pilot/SOURCE.txt","arcade/hopper-pilot/BUILD.txt"]},{"core":"arcade/hollow-pilot/core.wasm","required":true,"notices":["arcade/hollow-pilot/COPYING.txt","arcade/hollow-pilot/SOURCE.txt","arcade/hollow-pilot/BUILD.txt"]},{"core":"arcade/breakout-v/core.wasm","required":true,"notices":["licenses/boochow-breakout-v-MIT.txt","arcade/breakout-v/BUILD.txt"]},{"core":"arcade/flappy-ball/core.wasm","required":true,"notices":["licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt","arcade/flappy-ball/BUILD.txt"]},{"core":"arcade/pawn-path/core.wasm","required":true,"notices":["licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt","arcade/pawn-path/BUILD.txt"]},{"core":"arcade/waterline-pilot/core.wasm","required":true,"notices":["arcade/waterline-pilot/COPYING.txt","arcade/waterline-pilot/SOURCE.txt","arcade/waterline-pilot/BUILD.txt"]},{"core":"arcade/cloudgarden-pilot/core.wasm","required":true,"notices":["arcade/cloudgarden-pilot/COPYING.txt","arcade/cloudgarden-pilot/SOURCE.txt","arcade/cloudgarden-pilot/BUILD.txt"]},{"core":"arcade/rooftop-rescue/core.wasm","required":true,"notices":["licenses/bert-veer-rooftop-rescue-MIT.txt","arcade/rooftop-rescue/SOURCE.txt"]},{"core":"arcade/maze-rider/core.wasm","required":true,"notices":["licenses/freezingsnail-maze-rider-MIT.txt","arcade/maze-rider/BUILD.txt","arcade/maze-rider/SOURCE.txt"]},{"core":"arcade/joinery-pilot/core.wasm","required":true,"notices":["arcade/joinery-pilot/COPYING.txt","arcade/joinery-pilot/SOURCE.txt","arcade/joinery-pilot/BUILD.txt"]},{"core":"arcade/laser-maze/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-laser-maze-MIT.txt","arcade/laser-maze/SOURCE.txt","arcade/laser-maze/BUILD.txt"]},{"core":"arcade/starcross-pilot/core.wasm","required":true,"notices":["arcade/starcross-pilot/COPYING.txt","arcade/starcross-pilot/SOURCE.txt","arcade/starcross-pilot/BUILD.txt"]},{"core":"arcade/ardu-racer/core.wasm","required":true,"notices":["licenses/tony-mamacos-ardu-racer-MIT.txt","arcade/ardu-racer/SOURCE.txt","arcade/ardu-racer/BUILD.txt"]},{"core":"arcade/montana/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-montana-MIT.txt","arcade/montana/SOURCE.txt","arcade/montana/BUILD.txt"]},{"core":"arcade/pocketchi-pilot/core.wasm","required":true,"notices":["arcade/pocketchi-pilot/COPYING.txt","arcade/pocketchi-pilot/SOURCE.txt","arcade/pocketchi-pilot/BUILD.txt"]},{"core":"arcade/ardu-skiing/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-ardu-skiing-MIT.txt","arcade/ardu-skiing/SOURCE.txt","arcade/ardu-skiing/BUILD.txt"]},{"core":"arcade/logix-pilot/core.wasm","required":true,"notices":["arcade/logix-pilot/COPYING.txt","arcade/logix-pilot/SOURCE.txt","arcade/logix-pilot/BUILD.txt"]},{"core":"arcade/knight-move-pilot/core.wasm","required":true,"notices":["arcade/knight-move-pilot/COPYING.txt","arcade/knight-move-pilot/SOURCE.txt","arcade/knight-move-pilot/BUILD.txt"]},{"core":"arcade/reverse-mermaid-hockey/core.wasm","required":true,"notices":["arcade/reverse-mermaid-hockey/COPYING.txt","arcade/reverse-mermaid-hockey/SOURCE.txt","arcade/reverse-mermaid-hockey/BUILD.txt"]},{"core":"arcade/ring-puzzle-pilot/core.wasm","required":true,"notices":["arcade/ring-puzzle-pilot/COPYING.txt","arcade/ring-puzzle-pilot/SOURCE.txt","arcade/ring-puzzle-pilot/BUILD.txt"]},{"core":"arcade/santas-happy-little-packer/core.wasm","required":true,"notices":["arcade/santas-happy-little-packer/COPYING.txt","arcade/santas-happy-little-packer/SOURCE.txt","arcade/santas-happy-little-packer/BUILD.txt"]},{"core":"arcade/floor-fall-pilot/core.wasm","required":true,"notices":["arcade/floor-fall-pilot/LICENSE.txt","arcade/floor-fall-pilot/SOURCE.txt","arcade/floor-fall-pilot/BUILD.txt"]},{"core":"arcade/incher/core.wasm","required":true,"notices":["arcade/incher/COPYING.txt","arcade/incher/SOURCE.txt","arcade/incher/BUILD.txt"]},{"core":"arcade/stellar-impact/core.wasm","required":true,"notices":["arcade/stellar-impact/COPYING.txt","arcade/stellar-impact/SOURCE.txt","arcade/stellar-impact/BUILD.txt"]},{"core":"arcade/buck-clockwork/core.wasm","required":true,"notices":["arcade/buck-clockwork/COPYING.txt","arcade/buck-clockwork/SOURCE.txt","arcade/buck-clockwork/BUILD.txt"]},{"core":"arcade/trolly-fish-pilot/core.wasm","required":true,"notices":["arcade/trolly-fish-pilot/COPYING.txt","arcade/trolly-fish-pilot/SOURCE.txt","arcade/trolly-fish-pilot/BUILD.txt"]},{"core":"arcade/downdraft-shaft/core.wasm","required":true,"notices":["arcade/downdraft-shaft/COPYING.txt","arcade/downdraft-shaft/SOURCE.txt","arcade/downdraft-shaft/BUILD.txt"]},{"core":"arcade/pixelportal-pilot/core.wasm","required":true,"notices":["arcade/pixelportal-pilot/COPYING.txt","arcade/pixelportal-pilot/SOURCE.txt","arcade/pixelportal-pilot/BUILD.txt"]},{"core":"arcade/jelliboi-pilot/core.wasm","required":true,"notices":["arcade/jelliboi-pilot/COPYING.txt","arcade/jelliboi-pilot/SOURCE.txt","arcade/jelliboi-pilot/BUILD.txt"]},{"core":"arcade/fast-aurora-circuit/core.wasm","required":true,"notices":["arcade/fast-aurora-circuit/COPYING.txt","arcade/fast-aurora-circuit/SOURCE.txt","arcade/fast-aurora-circuit/BUILD.txt"]},{"core":"arcade/sirene-tide-lantern/core.wasm","required":true,"notices":["arcade/sirene-tide-lantern/COPYING.txt","arcade/sirene-tide-lantern/SOURCE.txt","arcade/sirene-tide-lantern/BUILD.txt"]},{"core":"arcade/escaper-droid-mirror-archive/core.wasm","required":true,"notices":["arcade/escaper-droid-mirror-archive/COPYING.txt","arcade/escaper-droid-mirror-archive/SOURCE.txt","arcade/escaper-droid-mirror-archive/BUILD.txt"]},{"core":"arcade/fantasy-rampage-four-lights/core.wasm","required":true,"notices":["arcade/fantasy-rampage-four-lights/COPYING.txt","arcade/fantasy-rampage-four-lights/SOURCE.txt","arcade/fantasy-rampage-four-lights/BUILD.txt"]},{"core":"arcade/microtd-garden-lab/core.wasm","required":true,"notices":["arcade/microtd-garden-lab/COPYING.txt","arcade/microtd-garden-lab/SOURCE.txt","arcade/microtd-garden-lab/BUILD.txt"]},{"core":"arcade/ardubuggy-lunar-relay/core.wasm","required":true,"notices":["arcade/ardubuggy-lunar-relay/COPYING.txt","arcade/ardubuggy-lunar-relay/SOURCE.txt","arcade/ardubuggy-lunar-relay/BUILD.txt"]},{"core":"arcade/banana-rocker-balance/core.wasm","required":true,"notices":["arcade/banana-rocker-balance/COPYING.txt","arcade/banana-rocker-balance/SOURCE.txt","arcade/banana-rocker-balance/BUILD.txt"]},{"core":"arcade/ardudemon-starvault/core.wasm","required":true,"notices":["arcade/ardudemon-starvault/COPYING.txt","arcade/ardudemon-starvault/SOURCE.txt","arcade/ardudemon-starvault/BUILD.txt"]},{"core":"arcade/octet-night-pilot/core.wasm","required":true,"notices":["arcade/octet-night-pilot/COPYING.txt","arcade/octet-night-pilot/SOURCE.txt","arcade/octet-night-pilot/BUILD.txt"]},{"core":"arcade/lagunita-lakeshore/core.wasm","required":true,"notices":["arcade/lagunita-lakeshore/COPYING.txt","arcade/lagunita-lakeshore/SOURCE.txt","arcade/lagunita-lakeshore/BUILD.txt"]},{"core":"arcade/undertow-beacon/core.wasm","required":true,"notices":["arcade/undertow-beacon/COPYING.txt","arcade/undertow-beacon/SOURCE.txt","arcade/undertow-beacon/BUILD.txt"]},{"core":"arcade/tackle-box-pilot/core.wasm","required":true,"notices":["arcade/tackle-box-pilot/COPYING.txt","arcade/tackle-box-pilot/SOURCE.txt","arcade/tackle-box-pilot/BUILD.txt"]},{"core":"arcade/jump-boy-2/core.wasm","required":true,"notices":["arcade/jump-boy-2/COPYING.txt","arcade/jump-boy-2/SOURCE.txt","arcade/jump-boy-2/BUILD.txt"]},{"core":"arcade/dazzle-glasswind/core.wasm","required":true,"notices":["arcade/dazzle-glasswind/COPYING.txt","arcade/dazzle-glasswind/SOURCE.txt","arcade/dazzle-glasswind/BUILD.txt"]},{"core":"arcade/star-peg-solitaire/core.wasm","required":true,"notices":["arcade/star-peg-solitaire/COPYING.txt","arcade/star-peg-solitaire/SOURCE.txt","arcade/star-peg-solitaire/BUILD.txt"]},{"core":"arcade/tiles-mosaic/core.wasm","required":true,"notices":["arcade/tiles-mosaic/COPYING.txt","arcade/tiles-mosaic/SOURCE.txt","arcade/tiles-mosaic/BUILD.txt"]},{"core":"arcade/go-home-specimen-lab/core.wasm","required":true,"notices":["arcade/go-home-specimen-lab/COPYING.txt","arcade/go-home-specimen-lab/SOURCE.txt","arcade/go-home-specimen-lab/BUILD.txt"]}];
const manifest={"arcade/moonlight-mini-putt/core.wasm":"303bb118026115fc0153b9a538d2ca53988e3b64","arcade/moonlight-mini-putt/COPYING.txt":"ab89b0029b18f025f611b3fda87c0979792f09dc","arcade/moonlight-mini-putt/SOURCE.txt":"200fa777457b2cc1713995a435a4e3d093e50984","arcade/moonlight-mini-putt/BUILD.txt":"6f4c2880c79d4e1fa14b8a69d5a8100acc5ea85e","arcade/farkle-classroom-dice/core.wasm":"93a5e0d033d08446c5945c14f4cc1fe44367a032","arcade/farkle-classroom-dice/COPYING.txt":"261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64","arcade/farkle-classroom-dice/SOURCE.txt":"13776763e5af479a959e6940d1c9fe0fda0f1570","arcade/farkle-classroom-dice/BUILD.txt":"7aba2cdf43107f64e80fadd97ea8fa7096faecee","arcade/poop-panic-puddle-park/core.wasm":"013bfa53e4b46077378824df062c1cbc2f8df48c","arcade/poop-panic-puddle-park/COPYING.txt":"56740df33a8654ba0807ac87b39d1b5b117df75c","arcade/poop-panic-puddle-park/SOURCE.txt":"dae63faedb6e4e66efc21764e4f97bca546d5f1d","arcade/poop-panic-puddle-park/BUILD.txt":"d69fe9e7452f628a576e4310bcf27570ccde866b","arcade/shadow-breeze-mail/core.wasm":"8dbc6fdbd17bf476e737ac686e98035a1b486592","arcade/shadow-breeze-mail/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/shadow-breeze-mail/SOURCE.txt":"104eb9cb2f63eab64b9534f492ba139ce37c6a35","arcade/shadow-breeze-mail/BUILD.txt":"61cb3539789393cb8f341b693e20f53e0e2425be","arcade/rain-garden-relay/core.wasm":"032a9e9cff75f2356d008bb0161e2692095ee758","arcade/rain-garden-relay/COPYING.txt":"2f978b97cbb5b03959aa4fea4e6b5bcb545bf98b","arcade/rain-garden-relay/SOURCE.txt":"fe8ec675dbf89335e6f86375b8a4e0838c627689","arcade/rain-garden-relay/BUILD.txt":"c6b2a11198b7bdc3e8c4cad12ea4061fa2846ea7","arcade/satellite-relay/core.wasm":"6233eca8097689c3ddff7a0d8b54cf61790e6d00","arcade/satellite-relay/COPYING.txt":"31dd0d8d8025f21943fd2d3805b0de86ac8f7a0a","arcade/satellite-relay/SOURCE.txt":"c0467f8f3736ffc02c2630150a9d37556ae25e22","arcade/satellite-relay/BUILD.txt":"8dfbd43275711048273c7e900cbd6e5202086489","arcade/library-book-relay/core.wasm":"35a806853cd06a1823cae27f5b07e7ce7fbab61c","arcade/library-book-relay/COPYING.txt":"dd79d092b140888581b1df19d9dc79609a93e397","arcade/library-book-relay/SOURCE.txt":"17f4966e3003e3b7438744d49d90ccad70808be0","arcade/library-book-relay/BUILD.txt":"e78a37293ec968f12bccbf30bec2df921cca8271","arcade/lantern-circuit/core.wasm":"470d689224f309019eebbd70ec0e9cb891691b9b","arcade/lantern-circuit/COPYING.txt":"23632a60431d8bc16466922dfb2accf943997401","arcade/lantern-circuit/SOURCE.txt":"eb47a98399dafef2785ef9ad62670b39dcc7aa51","arcade/lantern-circuit/BUILD.txt":"44d6c514ca870f3a1bd7d2cbca50d9968b9f217a","arcade/observatory-lens/core.wasm":"00f7ca952da1481dd84d1bf589ab4b9917d01093","arcade/observatory-lens/COPYING.txt":"261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64","arcade/observatory-lens/SOURCE.txt":"c1da0f129341c566cafd0c2820c431b5e4626efb","arcade/observatory-lens/BUILD.txt":"a854aa3adb517981ad61ca75096377be5af4d24a","arcade/observatory-lens/NOTICE.txt":"897a848ac0c3d182c421bd47ba3cf8e07dad4f43","arcade/frostglass-twin-dock/core.wasm":"36d7a85b6ed9b19caca0b93760fafe99a575da3f","arcade/frostglass-twin-dock/COPYING.txt":"354f1e04f1247b3ddcbfc83b7519594d0f1ba261","arcade/frostglass-twin-dock/SOURCE.txt":"0d9fe7a58a0146e2aa15e20ca36d7fae3e5520f5","arcade/frostglass-twin-dock/BUILD.txt":"3bae16dd33d7d4714712d7a2fe6365266ee90f1e","arcade/cloud-notebook/core.wasm":"42f6b7013966dcfcae1ecfd9558b3aabad86a0b7","arcade/cloud-notebook/COPYING.txt":"71571dcf6371c49b06accff8f5e30c90a2d8c2c4","arcade/cloud-notebook/SOURCE.txt":"44e65daa3c869b42dc4bcb3de775ea1bb28a98aa","arcade/cloud-notebook/BUILD.txt":"bd4addd0360d57169ab5efcc33f478b6ee96de90","arcade/komorebi-shadow-press/core.wasm":"54134f11f61208ce86fb84745fb1fa1dc6084815","arcade/komorebi-shadow-press/COPYING.txt":"31f13dec44047743ff03f8448ad971c0717c5d52","arcade/komorebi-shadow-press/SOURCE.txt":"393f86149a540a4f4b9a6f770a8df574515b80c6","arcade/komorebi-shadow-press/BUILD.txt":"dc3fc02e6d119ce32f77de8b6d8a31d606904b56","arcade/ribbon-duet/core.wasm":"cf78d5bbfb5ab14769cc7430b6716d41abb4794c","arcade/ribbon-duet/COPYING.txt":"719e369e23b27b279afb13d1b3efd2e19907f05c","arcade/ribbon-duet/SOURCE.txt":"65ac69543f1c3d38a18f3b9223c1d12789a1b485","arcade/ribbon-duet/BUILD.txt":"efe0be423d61e8e9190fa75aa1527f7512139c72","arcade/acorn-loop-catcher/core.wasm":"f43e149a92a3bee7d26261a4ff81e36cb91e0d7a","arcade/acorn-loop-catcher/COPYING.txt":"b9fad08ad1b366542f0cc7366701895372a328f4","arcade/acorn-loop-catcher/SOURCE.txt":"3960d9848ae9de52ff90603ed515579473d6e0dd","arcade/acorn-loop-catcher/BUILD.txt":"722bdc141b357d958bfd6e94d924458a9ec87a86","arcade/orbit-ledger/core.wasm":"d12a55f57958012acaab86e85827a932d0705a1f","arcade/orbit-ledger/COPYING.txt":"71571dcf6371c49b06accff8f5e30c90a2d8c2c4","arcade/orbit-ledger/SOURCE.txt":"e26ccf36a2d42a27a88cb76edf3a00e769b81b36","arcade/orbit-ledger/BUILD.txt":"ae4d870cd9569aa226e576c1278f7acce01cad02","arcade/tailwind-handoff-lab/core.wasm":"bc1aa7706e70c8210a10b85393ad0491dd901ca7","arcade/tailwind-handoff-lab/COPYING.txt":"eb6bd047b4a5e273993f42a3f95faf97d4e20811","arcade/tailwind-handoff-lab/SOURCE.txt":"e12f0afcf5588240fee43f4d1c4e8a533f638c3e","arcade/tailwind-handoff-lab/BUILD.txt":"8a1c7253175f8752bf13ffaf2f3e53a26eafc2e5","arcade/canal-colorworks/core.wasm":"85f06870cc31b81206ede28fc27112ac3434a03f","arcade/canal-colorworks/COPYING.txt":"db0e373f7c503a25627a55edde82e5eb9dee19fe","arcade/canal-colorworks/SOURCE.txt":"34ad37f39ffc9cfbcc3004274a71f7a629c453af","arcade/canal-colorworks/BUILD.txt":"3af9ad40de84307dfce5ea42b85b33f88e89c244","arcade/prism-seal-bench/core.wasm":"22e0a3e7e20761d5e377ac283b38fa1ae39a3806","arcade/prism-seal-bench/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/prism-seal-bench/SOURCE.txt":"bc3de898ec2f4382d19ad7276ebef5d59b3b33c3","arcade/prism-seal-bench/BUILD.txt":"124f71d11586cbd49e5003e642e9df9680d5a3b2","arcade/overnight-gear-courier/core.wasm":"efedde6b594184944e6a25276e25eb78ee144edd","arcade/overnight-gear-courier/COPYING.txt":"c1c83152f736d571951ea1cf0419bd913f185c6d","arcade/overnight-gear-courier/SOURCE.txt":"b448e0b82746984de4b34e825330e897e0524918","arcade/overnight-gear-courier/BUILD.txt":"d5b076a5f90bb595b6d15402fe28fbd1c5b9647d","arcade/starlight-memory-post/core.wasm":"7101aac0414e09dd11afaa3b36aa1278873960d8","arcade/starlight-memory-post/COPYING.txt":"0e56f89de23da3472f81209e9ec6cd8ccba97300","arcade/starlight-memory-post/SOURCE.txt":"67f2729fe11e86f7ccbe23b50950f7d2c96b90e0","arcade/starlight-memory-post/BUILD.txt":"7a0f82c1f0190b7f7ffe4fe3c40ab5f63c129d44","arcade/phase-rail-workshop/core.wasm":"f52ce4f65fcffc89772a9c1fa5631d9119e38def","arcade/phase-rail-workshop/COPYING.txt":"ab23852cf3760058016f55f33108f54a67ab2469","arcade/phase-rail-workshop/SOURCE.txt":"ffbf8bba7185df55c8b141a33a1f484503556a7d","arcade/phase-rail-workshop/BUILD.txt":"e29ac926d8b872d0adc80baa3bc8a9ec8be93150","arcade/sunbeam-sums/core.wasm":"049fe15403cdf0cd5d2b7a47df39264483cb4483","arcade/sunbeam-sums/COPYING.txt":"9887401fa858ccb8e9ca484ad8e4f27b79cba514","arcade/sunbeam-sums/SOURCE.txt":"98e513049f70751aa5d28143e7c883c60093de4e","arcade/sunbeam-sums/BUILD.txt":"8b025b1e720ef8711605de6fdd21d34479a470b6","arcade/windward-ring-flight/core.wasm":"396f777d2ff9e729c99f5c952a949b73c381cace","arcade/windward-ring-flight/COPYING.txt":"bd1560bca414c4fea38f5817508f22d29cd35d53","arcade/windward-ring-flight/SOURCE.txt":"d68dce7500815d098b1bdef7dc05ef840f281ef3","arcade/windward-ring-flight/BUILD.txt":"7affd12de081a32537f133d1edd5d2a39b228c31","arcade/snowline-repair-cart/core.wasm":"e7ae400b3f9efffc1afdb707857dbf2a846d2355","arcade/snowline-repair-cart/COPYING.txt":"d645695673349e3947e8e5ae42332d0ac3164cd7","arcade/snowline-repair-cart/SOURCE.txt":"56f271102ce550a3b5c825039aacb5eac50018ce","arcade/snowline-repair-cart/BUILD.txt":"9cb74ff62c481bc1ed3ae2f74b3e78be46f1d8df","arcade/snowline-repair-cart/NOTICE.txt":"17f4fd556bb16bd2426eb090519ce05b527dd17a","arcade/pocket-klondike-workshop/core.wasm":"69d1ded8b8c16b27326145be592c024b4e724735","arcade/pocket-klondike-workshop/COPYING.txt":"6666d6760c1b938254975739f4baf428d7859483","arcade/pocket-klondike-workshop/SOURCE.txt":"db02059d15a2fe7636012619c99ba7f141c79fcb","arcade/pocket-klondike-workshop/BUILD.txt":"1d7faaffc6198997344dff358f369e42216b0555","arcade/clockwork-arc-lab/core.wasm":"6d5ff87885fd74756467437340a896e280004076","arcade/clockwork-arc-lab/COPYING.txt":"a4715202b3cbe87ad1a48c76e888631a0d89dec0","arcade/clockwork-arc-lab/SOURCE.txt":"6b42e82739fddb9df7db3df99dead317818f4bcd","arcade/clockwork-arc-lab/BUILD.txt":"92648b495fedeccb4a52a935989494b0acaf555d","arcade/letterpress-paths/core.wasm":"bd3a95dffce8f6b14e76037ca7ca6d2f6f4118a1","arcade/letterpress-paths/COPYING.txt":"71571dcf6371c49b06accff8f5e30c90a2d8c2c4","arcade/letterpress-paths/SOURCE.txt":"a38886d5abc0cb6659fd8f84405790826d689755","arcade/letterpress-paths/BUILD.txt":"ec023abbfe34bb313572caaa61a38c8101eaebfd","arcade/little-rook-studio/core.wasm":"9ac45b5c62b002babd8491037c51c61e1649e7e8","arcade/little-rook-studio/COPYING.txt":"0275f6cf95f995572b7c983a46d1ca1f5ec643bf","arcade/little-rook-studio/SOURCE.txt":"8c03156e680c2b202f6e5043bddacbc6c0f8b4e4","arcade/little-rook-studio/BUILD.txt":"ac4f7f8464c928313c15ed7bcc2f6f65340637be","arcade/bangi-star-seeds/core.wasm":"15c0f7c5d191dc9e24b4bfff39fd2f6fa2e12abf","arcade/bangi-star-seeds/COPYING.txt":"8dada3edaf50dbc082c9a125058f25def75e625a","arcade/bangi-star-seeds/SOURCE.txt":"b7aff3bfd20873c6793a5ecd001aa88647458e57","arcade/bangi-star-seeds/BUILD.txt":"da8203885e4bc396f5b33fc14eb6175bea23d928","arcade/spark-chime-school/core.wasm":"56394d68a6ca7ee92674050df2f49fe6575ab2d0","arcade/spark-chime-school/COPYING.txt":"747ac934fc6546ad5aa39007918db45efa047bd1","arcade/spark-chime-school/SOURCE.txt":"25b51a6064160124d37ff0955a669f0dda7ac742","arcade/spark-chime-school/BUILD.txt":"39f751add2d0bda47048172edc528b230afe9a6f","arcade/starlamp-beat-lab/core.wasm":"7a13513cc091fcfd4a9b01f0bc686361cc695419","arcade/starlamp-beat-lab/COPYING.txt":"9fbb1f6460a6a8f0677a2a6ea7faa4e87bde73cf","arcade/starlamp-beat-lab/SOURCE.txt":"e559159261543d43cf4cdae6fefe1ab215ad7fcd","arcade/starlamp-beat-lab/BUILD.txt":"4ad4a50f6250e5b1aa93b51718eb9fcb35c1c371","arcade/hashi-star-waterway/core.wasm":"a0f64119652191bdfcd5d9bc932c764268b8ddec","arcade/hashi-star-waterway/COPYING.txt":"ed02e17cfecb42704195a1e7142bc99ee8217a98","arcade/hashi-star-waterway/SOURCE.txt":"be7c96053152b18b2a2037273deffcd017ab0e58","arcade/hashi-star-waterway/BUILD.txt":"07df8f604b2281f586afa4e031d4988178f3b7de","arcade/catacomb-archive/core.wasm":"69f4db13dc15c63d74b27c59ce446b8a7cc0600d","arcade/catacomb-archive/COPYING.txt":"03bfddc26cc6b5e56f68ef5d827cf09a233cbaba","arcade/catacomb-archive/SOURCE.txt":"f77278d9f3944be45f40706c6f1841f19dec24be","arcade/catacomb-archive/BUILD.txt":"8c3a37d7e9c295987e0d43f16bfd435ded3bec1e","arcade/rift-glowlane/core.wasm":"789d7b31708832e5d171c6a32b003bf141aaa5b4","arcade/rift-glowlane/COPYING.txt":"0bc7ca622cedbe62b713acf9463c74a9b1db6854","arcade/rift-glowlane/SOURCE.txt":"42677e1d76a7ee16efdaca9e6a7004960c584a66","arcade/rift-glowlane/BUILD.txt":"ee449132f4b5420a39228368b78214fac8947490","arcade/mystic-balloon-canopy-lab/core.wasm":"361a7c08cbead97ea556fe128f936514b7138f83","arcade/mystic-balloon-canopy-lab/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/mystic-balloon-canopy-lab/SOURCE.txt":"0bc4d86f6d592df65b12f3027f6b97892772c358","arcade/mystic-balloon-canopy-lab/BUILD.txt":"f256970330edad3aa14827c8752fc6663832a929","arcade/german-whist-lantern-library/core.wasm":"e3ec930b3062d8a0e8d9544e7fe93ebf8e3b40c5","arcade/german-whist-lantern-library/COPYING.txt":"71571dcf6371c49b06accff8f5e30c90a2d8c2c4","arcade/german-whist-lantern-library/SOURCE.txt":"ad89302f575252cdd857a5350736746a4d0665e2","arcade/german-whist-lantern-library/BUILD.txt":"1513bd20a9aedeaa09dab2bf1874bc2921529157","arcade/hopper-pilot/core.wasm":"5a251e48f59e64018a3ac238acd970b6eb3c2df0","arcade/hopper-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hopper-pilot/SOURCE.txt":"58ebbd0d797ac21b4653298ee869fe6571110e37","arcade/hopper-pilot/BUILD.txt":"4df48b3a5c443e85d8781c7eb5f08dda24fca0d2","arcade/hollow-pilot/core.wasm":"48cfae1cbfb60401be75f333b4403dae7460fc20","arcade/hollow-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hollow-pilot/SOURCE.txt":"568e349b68242de7dd17d2831024f9a8dd80742c","arcade/hollow-pilot/BUILD.txt":"df18e62db9deef1a678f856baf53e7f043965b84","arcade/breakout-v/core.wasm":"452b31bf35f338796eb50be3e9bdfb8b0c1a0fd0","licenses/boochow-breakout-v-MIT.txt":"9ee3f675b13b913182c06459134b605d9d81bee2","arcade/breakout-v/BUILD.txt":"fe6857eb1adb9bc3fe71927bfa886ed6dc54f9f0","arcade/flappy-ball/core.wasm":"c210872773f9b3de0e4d2bc71d50ff83f02bd643","licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt":"be1670d311cd7a1811c4c41a9e8998d928879690","arcade/flappy-ball/BUILD.txt":"f2b4dbe2380f36358442996327c12b2a8e806004","arcade/pawn-path/core.wasm":"7a3d53a69750d5b763b2faca4c67abfaf143bdb2","licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt":"6a38b50ab4552acb5aaefeec9680edf63d074652","arcade/pawn-path/BUILD.txt":"eb5f8516b0ad9fd638ac24fb6f8d529813111611","arcade/waterline-pilot/core.wasm":"b02a4d19c3ac71227bd92164ee12697143476525","arcade/waterline-pilot/COPYING.txt":"da8ede189b5fe253e55a6262f8fc9ec92b611172","arcade/waterline-pilot/SOURCE.txt":"b4e9ea81e429e33a113981f2e2d566cdf15f3d3b","arcade/waterline-pilot/BUILD.txt":"eb71e8738f0dee4fbd89e9df2250c135c7ec68ff","arcade/cloudgarden-pilot/core.wasm":"b19a67254bfb0a546d7ebebaf17fd3f5fe2b8393","arcade/cloudgarden-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/cloudgarden-pilot/SOURCE.txt":"a9b115014b133af51682ea6671d3042b06c61a01","arcade/cloudgarden-pilot/BUILD.txt":"d7abeeed6bd82602a1d7800264d8cb9da3f90d30","arcade/rooftop-rescue/core.wasm":"7165ce257089941e90b10fb110e537e6c73b45cc","licenses/bert-veer-rooftop-rescue-MIT.txt":"132a19e04fe8a96798aa9c06ea520f633be7d072","arcade/rooftop-rescue/SOURCE.txt":"19ed67eb3df6932f3ff7baf16803d12c491dab14","arcade/maze-rider/core.wasm":"8f955fc0f7a4d045551cfa5e163b2aa77c0e4c90","licenses/freezingsnail-maze-rider-MIT.txt":"7af9c95f2fcaec9a5470bf01774a29c5736dae66","arcade/maze-rider/BUILD.txt":"ecf2f8ef88a31d05c1444b90ab5cf4c1f118031d","arcade/maze-rider/SOURCE.txt":"9c33d32c86d11ff3bff09721997048f375996867","arcade/joinery-pilot/core.wasm":"29b115e506ea717f95e09bd54da8f76970abac25","arcade/joinery-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/joinery-pilot/SOURCE.txt":"b340e2ae620ea416340db34f00fdfccbaca90f5d","arcade/joinery-pilot/BUILD.txt":"56ee480d74c94c013abd9c60fa5ddb0e8b6b29fe","arcade/laser-maze/core.wasm":"51d40033426718726e30f9febf6f6c80ce0e22ee","licenses/frank-van-de-ven-laser-maze-MIT.txt":"9887401fa858ccb8e9ca484ad8e4f27b79cba514","arcade/laser-maze/SOURCE.txt":"58be6a00d67c1c7174fa919a1f7ca95faefa6767","arcade/laser-maze/BUILD.txt":"34fc9ca7e7f6e71ff34de2f69894c357edde1a51","arcade/starcross-pilot/core.wasm":"0a1278923eeae4faa3fe3ec2b38d000365a11535","arcade/starcross-pilot/COPYING.txt":"71571dcf6371c49b06accff8f5e30c90a2d8c2c4","arcade/starcross-pilot/SOURCE.txt":"4ae0633a72ec89937b50cb61e6ac4b9d105bedb6","arcade/starcross-pilot/BUILD.txt":"b35d55f5eb72283873f4c47c9a6e360b71076362","arcade/ardu-racer/core.wasm":"c726ecce43382a9f9b379c01bb56488bdeb29f73","licenses/tony-mamacos-ardu-racer-MIT.txt":"1c18c132ce693514a17f3231e6c341beb52cee55","arcade/ardu-racer/SOURCE.txt":"940f6639114edc01f8e1728709c8f366c43f0ec3","arcade/ardu-racer/BUILD.txt":"15cef926ba74fbbfe62cdf3a7371e06d455df09e","arcade/montana/core.wasm":"d9a8d6ed9984d840f34210f4b172ef29eb9a7bae","licenses/frank-van-de-ven-montana-MIT.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/montana/SOURCE.txt":"e2527899d583a4aa94a32341edb0b8099b7bce18","arcade/montana/BUILD.txt":"1b02c2f75273b342e22be8302fd927726f547918","arcade/pocketchi-pilot/core.wasm":"9a4d9635070c01abb466abb81924c494a7ad8f2d","arcade/pocketchi-pilot/COPYING.txt":"5886fdb7d5303e18dd1da2fc6c64249dabf034b8","arcade/pocketchi-pilot/SOURCE.txt":"3233dc14999ba20831fe5a22641f892b75b1ff2c","arcade/pocketchi-pilot/BUILD.txt":"80b9da5b69dadadb5720cb719697b3e170ae31e7","arcade/ardu-skiing/core.wasm":"b5bcb9877211231742cc0c21cbafa0d674469f2b","licenses/frank-van-de-ven-ardu-skiing-MIT.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/ardu-skiing/SOURCE.txt":"94a43ea799231a96c385485272e36627523172e7","arcade/ardu-skiing/BUILD.txt":"c85387c6c54143dd359d49733dcd9851d14620f8","arcade/logix-pilot/core.wasm":"f2f8c7c6f0835b18f9d3ed77936d1d9c64c57ba7","arcade/logix-pilot/COPYING.txt":"e1977321f267b3b651e3f56a61c38ba3bb90f609","arcade/logix-pilot/SOURCE.txt":"e2101caf7234c499f3dc1f2924243855cea83715","arcade/logix-pilot/BUILD.txt":"462012b980a52952bd249778ad3be6e74639616a","arcade/knight-move-pilot/core.wasm":"52762cee90e044b45960894a584ce49d53d8727c","arcade/knight-move-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/knight-move-pilot/SOURCE.txt":"896c6fbeb593cf01aa8212db0c23d687fd15e242","arcade/knight-move-pilot/BUILD.txt":"ec8c070cab8029a7ee91682058eb4e3622837670","arcade/reverse-mermaid-hockey/core.wasm":"6e9591218891cdf5f51c55c3f6e3389d74d6dfed","arcade/reverse-mermaid-hockey/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/reverse-mermaid-hockey/SOURCE.txt":"a6b39429b436ea472da48f25b485568bba5b408c","arcade/reverse-mermaid-hockey/BUILD.txt":"2418f68419f3867dce85af9351981446dd10f34c","arcade/ring-puzzle-pilot/core.wasm":"9f9f829e0b892d95cc30e4d1a978e6a9e5ad3444","arcade/ring-puzzle-pilot/COPYING.txt":"6d7836a7bae1eb5e33311ec98cca9eceba3b3d61","arcade/ring-puzzle-pilot/SOURCE.txt":"e3808cf64fb43dadcc44dc3ab2c7889c7232c3da","arcade/ring-puzzle-pilot/BUILD.txt":"2aef7221795b0fd4b84c7c8b600639952c4ba5bb","arcade/santas-happy-little-packer/core.wasm":"a99d9b01370903e5376707a39f4cbbe17224bd69","arcade/santas-happy-little-packer/COPYING.txt":"a4948a71c62205e0c71c04df90a956c19b4cbe72","arcade/santas-happy-little-packer/SOURCE.txt":"a12593f546b50dd3adfa170e21e08ee1aea3791c","arcade/santas-happy-little-packer/BUILD.txt":"d2d32fa7b82fe46d7ba64ccd66edc54e9e6d2701","arcade/floor-fall-pilot/core.wasm":"eb0117f84158a70a18b3254d1b33de2dbfa2db34","arcade/floor-fall-pilot/LICENSE.txt":"261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64","arcade/floor-fall-pilot/SOURCE.txt":"1cb3b0ee6cd728936733a087cc3bb222eb70f077","arcade/floor-fall-pilot/BUILD.txt":"d10c302f6f0f4b9a2b1b774570e87df1eda29a35","arcade/incher/core.wasm":"cc12babfc7f406f8ddd38d2ae789dbc23e38e555","arcade/incher/COPYING.txt":"a99d5828623483af71291f8169c71b3e5f4f0ec5","arcade/incher/SOURCE.txt":"f0e6bb7867cb37aabe6c7f97d6f5ab0bd8612a0b","arcade/incher/BUILD.txt":"81465a53c5fc91ac8c6bf32d7c87bbd446ec28a6","arcade/stellar-impact/core.wasm":"85c17d4d27f8d68c9bb8dea9c261f89f1ca6bbca","arcade/stellar-impact/COPYING.txt":"cd5d45d14572a6d97ff74b580384ddb860a91f2b","arcade/stellar-impact/SOURCE.txt":"2682b58fe099c2115948f06d3bf55e04992f21bf","arcade/stellar-impact/BUILD.txt":"7dd79a2dcfad9585c37e6641db82456cbc3a2dc9","arcade/buck-clockwork/core.wasm":"84c3b2461ecc30b394b49380347b6938b4b7568e","arcade/buck-clockwork/COPYING.txt":"bd1560bca414c4fea38f5817508f22d29cd35d53","arcade/buck-clockwork/SOURCE.txt":"65a4fb73cab7ae595c456945f6a548aa04d53663","arcade/buck-clockwork/BUILD.txt":"2fe05bf50ba7d8173a8cf2fb00baccfe83836e23","arcade/trolly-fish-pilot/core.wasm":"c33d0587348ea33aad6aba31172998fe07d6555f","arcade/trolly-fish-pilot/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/trolly-fish-pilot/SOURCE.txt":"ede2f6d7ccbd3cda26168af76d4420608bf9cee3","arcade/trolly-fish-pilot/BUILD.txt":"560753c63a5787ab7d8fc07469e3bfc4d6d9a949","arcade/downdraft-shaft/core.wasm":"9d21558319da6d1ccc74974403735fd921ee3152","arcade/downdraft-shaft/COPYING.txt":"1d817a5a6c0430efb8e0ecc5280511ce0fadbd03","arcade/downdraft-shaft/SOURCE.txt":"93a66f69a0c43f8498226e3915dd106cb7b8a651","arcade/downdraft-shaft/BUILD.txt":"1f653621c49736659171048e8ba04bb99538d52f","arcade/pixelportal-pilot/core.wasm":"b2b687e59db81e020729ed0d2870d0e83eb7a3ad","arcade/pixelportal-pilot/COPYING.txt":"9765c034895c995a210b1597e021e8f2e73fdc3a","arcade/pixelportal-pilot/SOURCE.txt":"c3b11370da6ffe1f8c9d9139fe46b0cba91782a8","arcade/pixelportal-pilot/BUILD.txt":"4100f0293084c4f1f6cfc04250bd72bf750e2bed","arcade/jelliboi-pilot/core.wasm":"dc8a3a718d512467f4eb3d18422c97f11b1abb27","arcade/jelliboi-pilot/COPYING.txt":"7af9c95f2fcaec9a5470bf01774a29c5736dae66","arcade/jelliboi-pilot/SOURCE.txt":"d9d66dbdd3b962aeacf13cc85cf916130ff959d2","arcade/jelliboi-pilot/BUILD.txt":"b4a2b907b9d72fb4b7ce72560d8bcc12c5c8c8f6","arcade/fast-aurora-circuit/core.wasm":"3145d0cb2d131657edfb318509048b34af2e864c","arcade/fast-aurora-circuit/COPYING.txt":"d25377deb594ed9f88f4d4b3956d1ff89f294b33","arcade/fast-aurora-circuit/SOURCE.txt":"2c8d1bb4192102a41e559e4694ece3a3e3db83ac","arcade/fast-aurora-circuit/BUILD.txt":"66b8f923109b78580ad8a1f5ab7938af37049789","arcade/sirene-tide-lantern/core.wasm":"3cdf49c6b790fb2dfa3fc98fbbe95c59c3431303","arcade/sirene-tide-lantern/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/sirene-tide-lantern/SOURCE.txt":"5beb192b67459358e535be922c4f49199990b688","arcade/sirene-tide-lantern/BUILD.txt":"0a9c59a77eccf15b950b31bd26f06017df4d49bf","arcade/escaper-droid-mirror-archive/core.wasm":"2a4f57fcdf21bcfd80a5774f8dffdbbb83194746","arcade/escaper-droid-mirror-archive/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/escaper-droid-mirror-archive/SOURCE.txt":"a253d06cf41e33fd7cdd40c98c2241fb0b4ceb96","arcade/escaper-droid-mirror-archive/BUILD.txt":"ab181ddd6c53e839bdc902c4e4d946683241b313","arcade/fantasy-rampage-four-lights/core.wasm":"eea2c54213ca807f68f34e0966f7deb56576fce2","arcade/fantasy-rampage-four-lights/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/fantasy-rampage-four-lights/SOURCE.txt":"f00c258d71112e0e113c90514a947cec24cd250f","arcade/fantasy-rampage-four-lights/BUILD.txt":"7d420aebe99bb8980e9f5fe19929e22a465f1c73","arcade/microtd-garden-lab/core.wasm":"3b1317a29aebe8a82877bdf427d2bf468a7fe147","arcade/microtd-garden-lab/COPYING.txt":"1625c1793607996fcfc46420e8aa2f3d2b7efd1e","arcade/microtd-garden-lab/SOURCE.txt":"3fa34af1cc96d7fee469f13677021e160d82b3ee","arcade/microtd-garden-lab/BUILD.txt":"7c268e26f99b5d8d411ac6227b32e59613f03ec4","arcade/ardubuggy-lunar-relay/core.wasm":"7e127a73ef07bb035c77b048babdeb1ebd8364f8","arcade/ardubuggy-lunar-relay/COPYING.txt":"68a49daad8ff7e35068f2b7a97d643aab440eaec","arcade/ardubuggy-lunar-relay/SOURCE.txt":"60e1bf95e807c991a3709c87fa05749d7e402323","arcade/ardubuggy-lunar-relay/BUILD.txt":"893dcb80372a5e0eb0d372ce170ce157732f5d9c","arcade/banana-rocker-balance/core.wasm":"cffc158c78ecb46362ecd508fb31d665e2c2f432","arcade/banana-rocker-balance/COPYING.txt":"5c1c0c0c011e083042cd72ac6dd0752d0292af9e","arcade/banana-rocker-balance/SOURCE.txt":"816e90b0704eba751888bd74a474f185bb2acb06","arcade/banana-rocker-balance/BUILD.txt":"1772689dfdbd5aa83080da56cf019e82dd1e1d6d","arcade/ardudemon-starvault/core.wasm":"1265140ad991efcc09b18d997023bbd8b4a93308","arcade/ardudemon-starvault/COPYING.txt":"d9ded25aee5ad2cef1bb5425ccf72e899ca457cb","arcade/ardudemon-starvault/SOURCE.txt":"0e117e5a44981a4f5413f8f03ca19e474748403d","arcade/ardudemon-starvault/BUILD.txt":"ed8314de86b2ba3f3dcbbdecb1dcee0c089d8e5a","arcade/octet-night-pilot/core.wasm":"eba3c006672bb44fc21b4057064a88add3e6ae95","arcade/octet-night-pilot/COPYING.txt":"6a38b50ab4552acb5aaefeec9680edf63d074652","arcade/octet-night-pilot/SOURCE.txt":"5077fe05ed198cfab4a77258a7e8c627f3728ae7","arcade/octet-night-pilot/BUILD.txt":"5093ae5216926d3db8394884a503d22e0d08a893","arcade/lagunita-lakeshore/core.wasm":"3a97d97bc2b5233351ee120969bc9bc568592bba","arcade/lagunita-lakeshore/COPYING.txt":"c16405b237b7e698e78302764f9bd5f4e6016b7b","arcade/lagunita-lakeshore/SOURCE.txt":"c4a9836798b11dbf10232410cec0f58690f3803b","arcade/lagunita-lakeshore/BUILD.txt":"15fed865a32a1db8238d4d180ff3383416b30dcb","arcade/undertow-beacon/core.wasm":"5f849f7137d58f88119a9ca83c168acb505797aa","arcade/undertow-beacon/COPYING.txt":"9d3331ac5f60ceb7155043ede5da27cd9099bd22","arcade/undertow-beacon/SOURCE.txt":"74580dea092741d7f1fcfd83749704e0bd494924","arcade/undertow-beacon/BUILD.txt":"8680437426b8e7c802a2b64b5eb121c1295db462","arcade/tackle-box-pilot/core.wasm":"89fe8e06281f2e8e2182d952bdc11c4e17ab0d11","arcade/tackle-box-pilot/COPYING.txt":"b5d6ac92dd7e809f8b61e6204485568e5e195923","arcade/tackle-box-pilot/SOURCE.txt":"2de739581f7216877c747a40607fb7e742decefa","arcade/tackle-box-pilot/BUILD.txt":"addaef0a4959a036a8231b9b260a91c43991a56d","arcade/jump-boy-2/core.wasm":"ba4df4b5076e594fb36714c3714bf624210b6cab","arcade/jump-boy-2/COPYING.txt":"48fc72b1ba66c00690ad5c53a6f59c8c9460e00a","arcade/jump-boy-2/SOURCE.txt":"a5d2a3c275e264cbf0069bb4975243e94368259e","arcade/jump-boy-2/BUILD.txt":"a280288744701dd3595c4e2417f6c78f5b414e5d","arcade/dazzle-glasswind/core.wasm":"5cb26f712da93818329c493ec61952bc44c01e8a","arcade/dazzle-glasswind/COPYING.txt":"c640fe0f30827d40a13a31f1b4e8e5a1828b91eb","arcade/dazzle-glasswind/SOURCE.txt":"0c0f1d1174bc9ad5683e7707f57cc03cdd871efd","arcade/dazzle-glasswind/BUILD.txt":"067f66a82c92a70709bf4344873bdfb073235872","arcade/star-peg-solitaire/core.wasm":"5fd49fd553b1f3086743bc3f58f4f02e739d4b2d","arcade/star-peg-solitaire/COPYING.txt":"d411c1e28af4f33193a82d4ae3a325a55540c405","arcade/star-peg-solitaire/SOURCE.txt":"4b6d4ea129e15b629167861a2c3a8682a3a0734b","arcade/star-peg-solitaire/BUILD.txt":"ed80dc07423d983412d585d43973b54cd1d816ca","arcade/tiles-mosaic/core.wasm":"7ffab7013bb015b5c26f2d7a84f17627f015f564","arcade/tiles-mosaic/COPYING.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/tiles-mosaic/SOURCE.txt":"021432d9e44de3681d98abdd36d8b223720b37d5","arcade/tiles-mosaic/BUILD.txt":"216b845f9d7241bed8af493529f69caf283eabd9","arcade/go-home-specimen-lab/core.wasm":"29da63952e741b896c10ca90f6b60a799e0713f7","arcade/go-home-specimen-lab/COPYING.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/go-home-specimen-lab/SOURCE.txt":"2dea4b1d3708b050206257027a1c89edcc9c52e3","arcade/go-home-specimen-lab/BUILD.txt":"c9e9d60f89af9b9be012f313f3e180a5c44f62dd"};
const modes=[
 {id:'lab/pocket-komorebi-shadow-press',kind:'shadow',genre:'puzzle',shell:'.komorebi-shadow-press',attr:'data-shadow-',control:'data-shadow-control',core:'arcade/komorebi-shadow-press/core.wasm',sourcePin:'34d3b87a235dcedb682dcad9b9f95ed575650963',name:'こもれび かげえ工房'},
 {id:'yard/pocket-cloud-notebook',kind:'skybook',genre:'explore',shell:'.cloud-notebook',attr:'data-cloud-',control:'data-cloud-control',core:'arcade/cloud-notebook/core.wasm',sourcePin:'0403de7b8948b16512d55252110cc8e3ccf05d81',name:'雲の観測ノート'}
];
const player='[data-asr-full-player]',ret='[data-asr-library-back]',cardSel='[data-asr-library-entry]';
const legacyBack=/^(?:←\s*)?(?:戻る|もどる|Back|図鑑へ|図鑑に戻る|ずかんへ|Return to the game library)$/i;
const bodySel='.asr-library-player-body';
const careTackle='yard/pocket-tackle-box';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const start=Date.now();
const headers={'cache-control':'no-cache'};
const shaBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
async function fetchPath(base,path){
 const u=new URL(path,base);
 for(let attempt=0;attempt<4;attempt++){
  try{
   const r=await fetch(u,{headers,signal:AbortSignal.timeout(25000)});
   if((r.status<500&&r.status!==429)||attempt===3){
    const bytes=Buffer.from(await r.arrayBuffer());
    return {path,url:r.url,status:r.status,type:r.headers.get('content-type')||'',sha:shaBlob(bytes),length:bytes.length};
   }
   await r.body?.cancel();
   console.log('LIVE ASSET EDGE RETRY',r.status,path,attempt);
  }catch(error){if(attempt===3)throw error;}
  await delay(650*(attempt+1));
 }
}
async function assetGate(base,tag){
 // Allow the public cache to catch up independent of the deployment status.
 let ready=false;
 for(let i=0;i<14;i++){
  const q=await Promise.all(modes.map(x=>fetchPath(base,x.core).catch(e=>({problem:e.message}))));
  if(q.every((file,index)=>file.status===200&&file.sha===manifest[modes[index].core])){ready=true;break;}
  console.log('LIVE AWAIT EDGE',i,JSON.stringify(q));
  await delay(12000);
 }
 assert(ready,'new exact WASM did not reach the public Pages edge');
 let size=0;
 const items=Object.keys(manifest);
 for(let i=0;i<items.length;i+=8){
  await Promise.all(items.slice(i,i+8).map(async path=>{
   const info=await fetchPath(base,path);
   assert.equal(info.status,200,path+' HTTP');
   assert.equal(info.sha,manifest[path],path+' bytes must equal exact committed Git blob');
   assert(info.type.includes(path.endsWith('.wasm')?'application/wasm':'text/plain'),path+' MIME '+info.type);
   size+=info.length;
  }));
 }
 console.log('LIVE EXACT',tag,items.filter(x=>x.endsWith('.wasm')).length,'WASM',items.filter(x=>x.endsWith('.txt')).length,'notices',size,'bytes');
}
function audioObserver(){
 const media=new Set(), nodes=new Set(), edges=new WeakMap(), routing=new WeakMap(), ids=new WeakMap(), ends=new WeakMap();
 let nextId=0,seq=0;const events=[];
 const contextId=c=>{if(!c)return 0;if(!ids.has(c))ids.set(c,++nextId);return ids.get(c);};
 const register=n=>{if(n&&n.context){nodes.add(n);contextId(n.context);}return n;};
 const emit=(kind,node,extra={})=>{
  const rec={seq:++seq,kind,ctx:contextId(node?.context),type:node?.constructor?.name??'',time:performance.now(),...extra};
  events.push(rec);if(events.length>2400)events.splice(0,400);return rec;
 };
 function instrument(obj,method,fn){
  if(!obj)return;
  const own=Object.getOwnPropertyDescriptor(obj,method),orig=own?.value;
  if(typeof orig!=='function'||!own.configurable)return;
  Object.defineProperty(obj,method,{...own,value:function(...a){return fn.call(this,orig,a);}});
 }
 const automation=new WeakMap();
 for(const method of ['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime']){
  instrument(globalThis.AudioParam?.prototype,method,function(fn,args){
   const r=fn.apply(this,args),list=automation.get(this)??[];
   list.push([method,Number(args[0]),Number(args[1])]);if(list.length>28)list.splice(0,10);automation.set(this,list);return r;
  });
 }
 const proto=globalThis.BaseAudioContext?.prototype,ap=globalThis.AudioContext?.prototype;
 for(const name of ['createOscillator','createBufferSource','createGain','createBiquadFilter','createDelay','createDynamicsCompressor']){
  instrument(proto,name,function(fn,args){return register(fn.apply(this,args));});
 }
 instrument(ap,'createMediaElementSource',function(fn,args){const n=register(fn.apply(this,args));media.add(args[0]);routing.set(args[0],n);return n;});
 instrument(HTMLMediaElement.prototype,'play',function(fn,args){media.add(this);const routed=routing.get(this);emit('media-play',null,{src:this.currentSrc||this.src,loop:this.loop,output:!this.muted&&this.volume>.00001&&(!routed||audible(routed))});return fn.apply(this,args);});
 instrument(HTMLMediaElement.prototype,'pause',function(fn,args){emit('media-pause',null,{src:this.currentSrc||this.src,loop:this.loop});return fn.apply(this,args);});
 instrument(AudioNode.prototype,'connect',function(fn,args){
  const r=fn.apply(this,args),n=args[0];
  if(n instanceof AudioNode){
   register(this);if(!edges.has(this))edges.set(this,new Set());edges.get(this).add(n);
  }
  return r;
 });
 instrument(AudioNode.prototype,'disconnect',function(fn,args){
  const r=fn.apply(this,args);
  if(!args.length)edges.delete(this);else if(args[0] instanceof AudioNode)edges.get(this)?.delete(args[0]);
  return r;
 });
 for(const Type of [globalThis.AudioScheduledSourceNode,globalThis.AudioBufferSourceNode,globalThis.OscillatorNode,globalThis.ConstantSourceNode])if(Type){
  instrument(Type.prototype,'start',function(fn,args){
   const r=fn.apply(this,args);
   register(this);
   const s={when:Number(args[0])||0,stop:Infinity,ended:false};ends.set(this,s);
   this.addEventListener('ended',()=>{s.ended=true;nodes.delete(this);},{once:true});
   const now=this.context.currentTime;
   emit('start',this,{loop:!!this.loop,frequency:this.frequency?.value??null,bufferSeconds:this.buffer?.duration??null,
    state:this.context.state,routedGain:finalGain(this),paths:gainPaths(this,now),sourceWhen:s.when,
    silentPrimer:this.buffer?.length===1&&this.buffer.numberOfChannels>0&&Array.from({length:this.buffer.numberOfChannels},(_,ch)=>this.buffer.getChannelData(ch)[0]).every(v=>v===0),
    stack:new Error().stack?.split('\n').slice(2,6).map(x=>x.trim())});
   return r;
  });
  instrument(Type.prototype,'stop',function(fn,args){
   const out=fn.apply(this,args),s=ends.get(this);
   if(s)s.stop=Number(args[0])||this.context.currentTime;
   return out;
  });
 }
 function gainPaths(n,time,seen=new Set(),trail=[]){
  if(!n||seen.has(n))return [];
  if(n instanceof AudioDestinationNode)return [trail];
  seen.add(n);
  const details=n instanceof GainNode?[...trail,{at:n.gain.value,planned:(automation.get(n.gain)??[]).filter(x=>x[2]>=time-.025&&x[2]<=time+2).slice(-7)}]:trail;
  return [...(edges.get(n)??[])].flatMap(m=>gainPaths(m,time,new Set(seen),details)).slice(0,6);
 }
 function finalGain(n,seen=new Set()){
  if(!n||seen.has(n))return null;
  seen.add(n);
  for(const other of edges.get(n)??[]){
   if(other instanceof AudioDestinationNode)return n instanceof GainNode?n.gain.value:1;
   const next=finalGain(other,new Set(seen));if(next!==null)return next;
  }
  return null;
 }
 function audible(n,seen=new Set()){
  if(!n||seen.has(n))return false;
  if(n instanceof AudioDestinationNode)return true;
  if(n instanceof GainNode&&n.gain.value<=.00001)return false;
  const next=edges.get(n);if(!next?.size)return false;
  seen.add(n);
  for(const other of next)if(audible(other,new Set(seen)))return true;
  return false;
 }
 window.__rushProofAudio={
  snapshot(since=0){
   const playing=[...media].filter(m=>m instanceof HTMLAudioElement&&!!(m.currentSrc||m.getAttribute('src'))).map(m=>{
    const b=routing.get(m);
    return {src:m.currentSrc||m.src,loop:m.loop,paused:m.paused,muted:m.muted,vol:m.volume,ready:m.readyState,
     ctx:contextId(b?.context),audible:!m.paused&&!m.ended&&!m.muted&&m.volume>.00001&&m.readyState>=2&&(!b||(b.context.state==='running'&&audible(b)))};
   });
   const live=[...nodes].filter(n=>{
    const s=ends.get(n),t=n.context.currentTime;
    return s&&!s.ended&&t>=s.when&&t<s.stop&&n.context.state==='running'&&audible(n);
   }).map(n=>({ctx:contextId(n.context),type:n.constructor.name,loop:!!n.loop}));
   return {seq,contextCount:nextId,playing,live,events:events.filter(e=>e.seq>since)};
  }
 };
}


async function newPage(browser,size,touch=false,monitor=true){
 const ctx=await browser.newContext({viewport:size,locale:'ja-JP',hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
 await ctx.route(/^https?:\/\//,route=>{
   const origin=new URL(route.request().url()).origin;
   return [new URL(pages).origin,new URL(alias).origin].includes(origin)?route.continue():route.abort();
 });
 await ctx.addInitScript(({fixture,saved})=>{
   if(window!==top)return;
   if(!localStorage.getItem(saved))localStorage.setItem(saved,fixture);
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   localStorage.setItem('pixel_spire_clear_count_v1','7');
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
 },{fixture,saved});
 if(monitor)await ctx.addInitScript(audioObserver);
 const p=await ctx.newPage();p.setDefaultTimeout(28000);
 return {p,ctx,touch,size,interact:button=>touch?button.tap():button.click()};
}
const entry=(p,id)=>p.locator('[data-asr-library-entry="'+id+'"]');
const library=p=>p.getByRole('button',{name:'図鑑',exact:true});

async function closeTimeNotice(page,activate){
 const limit=page.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
 if(await limit.isVisible())await activate(limit.getByRole('button',{name:'わかった！',exact:true}));
}
async function openShelf(q,base,tag){
 const {p,interact,touch,size}=q,u=new URL(base);
 u.searchParams.set('releaseQa',String(start));
 const response=await p.goto(u.href,{waitUntil:'domcontentloaded',timeout:95_000});
 assert(response?.ok(),p.url()+' returned '+response?.status());
 assert(!new URL(p.url()).searchParams.has('adminDebug'));
 const menu=p.getByRole('button',{name:'ミニゲーム',exact:true});
 await menu.waitFor({timeout:90_000});await closeTimeNotice(p,interact);
 // Handle the late-arriving, real launcher notice without bypassing it.
 for(let i=0;i<8;i++){
   const ok=await (touch?menu.tap({timeout:1400}):menu.click({timeout:1400})).then(()=>true,()=>false);
   if(ok)break;
   await closeTimeNotice(p,interact);
   assert(i<7,'public menu could not open');
 }
 const grid=p.locator('.mini-launch-grid');
 await grid.waitFor();
 const ids=await grid.locator('button[data-mini-game-id]').evaluateAll(els=>els.map(e=>e.dataset.miniGameId));
 assert.equal(ids.filter(id=>id==='AFTER_SCHOOL_RUSH').length,1,'single public Rush tile');
 assert(ids.indexOf('GAKURO_ISLAND')>=0);
 assert.equal(ids[ids.indexOf('GAKURO_ISLAND')+1],'AFTER_SCHOOL_RUSH');
 const tile=grid.locator(game),icon=await tile.locator('img').evaluate(async image=>{
   await image.decode();return [new URL(image.src).pathname.split('/').at(-1),image.naturalWidth,image.naturalHeight];
 });
 assert.deepEqual(icon,['menu-icon-arduboy.webp',256,256]);
 if(tag)await p.screenshot({path:output+'/'+tag+'-ordinary-launcher.png'});
 await interact(tile);
 const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();
 await picker.waitFor();
 const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
 if(await math.isVisible())await interact(math);
 await interact(picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first());
 await interact(picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first());
 const title=p.locator('.asr-rush-home');
 await title.locator('.asr-rush-wordmark').waitFor();
 assert.equal(await title.locator('.asr-title-strip').count(),2);
 const artwork=await title.locator('.asr-rush-illustration img').evaluate(async image=>{
   await image.decode();return [new URL(image.currentSrc).pathname.split('/').at(-1),image.naturalWidth,image.naturalHeight];
 });
 assert.equal(artwork[0],size.height>size.width?'arduboy-title-portrait.webp':'arduboy-title-landscape.webp');
 assert(artwork[1]>0&&artwork[2]>0,'published title art decoded');
 if(tag){
   await p.screenshot({path:output+'/'+tag+'-codex-title.png'});
   await interact(title.getByRole('button',{name:'Arduboyとは',exact:true}));
   const about=title.getByRole('dialog',{name:'Arduboyとは'});
   await about.waitFor();
   assert.equal(await about.getByRole('link',{name:'作品別の出典・ライセンス'}).count(),1);
   const close=about.getByRole('button').last();
   await interact(close);await about.waitFor({state:'hidden'});
 }
 await interact(library(p));
 await entry(p,oldId).waitFor();
 assert.equal(await entry(p,oldId).isDisabled(),false,'previously discovered title remains playable');
 const before=await p.evaluate(({saved,oldId})=>JSON.parse(localStorage.getItem(saved))?.entries?.[oldId],{saved,oldId});
 assert.deepEqual(before,{best:7},'prior discovery score remains untouched');
 if(tag) console.log('LIVE OPEN ORDINARY LAUNCHER AND TITLE',tag,artwork,ids.indexOf('AFTER_SCHOOL_RUSH'));
}
async function beginMock(q){
 if(!q.hasClock){await q.p.clock.install({time:new Date()});q.hasClock=true;}
 await q.p.clock.pauseAt((await q.p.evaluate(()=>Date.now()))+450);q.mockTime=true;
}
async function resume(q){await q.p.clock.resume();q.mockTime=false;}
async function geometry(p){
 return p.evaluate(({player,ret,bodySel})=>{
  const root=document.querySelector(player),body=root?.querySelector(bodySel),back=root?.querySelector(ret);
  const lcd=body?.querySelector('.arduboy-display'),shell=body?.querySelector('.arduboy-console'),mount=body?.querySelector('[data-pocket-native]');
  if(!back||!lcd||!shell||!mount)return null;
  const bbox=e=>e.getBoundingClientRect();
  const rect=e=>{const r=bbox(e);return [r.x,r.y,r.width,r.height];};
  const encloses=(a,b)=>{const x=bbox(a),y=bbox(b);return x.left<=y.left+.5&&x.top<=y.top+.5&&x.right>=y.right-.5&&x.bottom>=y.bottom-.5;};
  const hit=e=>{const r=bbox(e);return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));};
  const style=getComputedStyle(lcd),l=bbox(lcd);
  const aperture=[l.width-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth),l.height-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth)];
  const surface=body.querySelector('.arduboy-display > :is(canvas,svg),.arduboy-display > div > :is(canvas,svg)');
  const controls=[...body.querySelectorAll('.arduboy-ab button,.arduboy-dpad button')].filter(el=>el.getClientRects().length);
  const ab=controls.filter(el=>el.closest('.arduboy-ab'));
  const rows=controls.map(el=>({rect:rect(el),hit:hit(el),fits:encloses(body,el),disabled:el.disabled,label:el.getAttribute('aria-label')??el.innerText}));
  const menu=body.querySelector('.arduboy-case-reset');
  return {back:rect(back),backHit:hit(back),body:rect(body),shell:rect(shell),shellFits:encloses(body,shell),lcd:rect(lcd),lcdHit:hit(lcd),
   aperture,surface:surface?{rect:rect(surface),name:surface.localName,width:surface.getAttribute('width'),height:surface.getAttribute('height'),viewbox:surface.getAttribute('viewBox')}:null,
   keys:rows,actionCount:ab.length,menuOK:!menu||(hit(menu)&&encloses(body,menu))};
 },{player,ret,bodySel});
}
// Original drawing silhouettes and independent genuine solutions.
const shadowLayouts=[{"ja":"はね","en":"Wing","rows":[".....",".##.#","####.","..#.."],"route":[[1,1,0],[3,2,1],[4,0,0]],"cap":6,"art":147136,"start":530106},{"ja":"めぶき","en":"Sprout","rows":["...#.",".#.#.",".####","..#.."],"route":[[2,2,1],[0,0,0],[3,1,1]],"cap":6,"art":162120,"start":473407},{"ja":"ほし","en":"Star","rows":["..#..","#####",".###.",".#.#."],"route":[[4,3,1],[0,1,0],[1,2,1],[3,0,0]],"cap":7,"art":343012,"start":1021497},{"ja":"かさ","en":"Umbrella","rows":[".###.","#####","..#..","..##."],"route":[[4,0,0],[1,1,1],[2,2,0],[4,3,1]],"cap":7,"art":398318,"start":793907},{"ja":"かざぐるま","en":"Pinwheel","rows":["..##.",".##..","..##.",".##.."],"route":[[0,3,0],[1,2,1],[2,0,0],[4,1,1],[3,3,0]],"cap":8,"art":209100,"start":933610},{"ja":"ともしび","en":"Lantern","rows":[".##..",".###.",".###.","..#.."],"route":[[1,0,1],[0,2,0],[2,3,1],[4,2,0],[3,1,1]],"cap":8,"art":145862,"start":568912},{"ja":"こみち","en":"Garden Path","rows":["#....","##.##",".###.","...#."],"route":[[0,0,1],[0,3,0],[3,1,1],[1,2,0],[2,0,0],[4,3,1]],"cap":9,"art":277345,"start":840442},{"ja":"もみじ","en":"Maple","rows":["..#..","#.#.#",".###.","..#.."],"route":[[2,1,0],[4,3,1],[4,0,0],[1,3,1],[0,0,1],[1,1,0]],"cap":9,"art":146084,"start":726491},{"ja":"こもれび","en":"Canopy","rows":["#..#.","###.#",".###.","..#.."],"route":[[1,0,0],[3,2,1],[0,3,0]],"cap":4,"art":146153,"start":629806}];

const maps=[{"rows":"..>...#~...g...","cap":16,"clouds":[1,9,13]},{"rows":"..>~..#...~g...","cap":16,"clouds":[2,9,13]},{"rows":".<~...#....g.>.","cap":18,"clouds":[3,8,12]},{"rows":"..~~<..#..g....","cap":17,"clouds":[4,9,11]},{"rows":"..<...##.>.g~..","cap":17,"clouds":[2,8,14]},{"rows":"..~...#>...g~..","cap":18,"clouds":[1,7,14]},{"rows":".>.~..#...~g...","cap":17,"clouds":[3,7,14]},{"rows":"..~<...#>..g...","cap":18,"clouds":[4,8,12]},{"rows":".<~>..#...g...<","cap":19,"clouds":[4,8,14]}];
const proofRoutes=[[{"go":[4,2],"back":[1,8]},{"go":[4,2,2,2,2,8],"back":[1,8,1,1,1,4]},{"go":[8,2,2,2],"back":[1,1,1,4]}],[{"go":[4,2,2],"back":[1,1,8]},{"go":[4,2,2,8,2,2],"back":[1,1,4,1,1,8]},{"go":[4,2,2,8,2,8],"back":[1,1,1,4]}],[{"go":[8,2,2,2,4,4],"back":[1,1,1,8]},{"go":[8,2,2,2,4],"back":[1,8,1,1,4]},{"go":[8,2,2],"back":[1,1,4]}],[{"go":[2,8,2,2,2,4,4],"back":[8,1,8,1,1,4,1]},{"go":[2,8,2,2,2,4],"back":[1,8,1,1,4,1]},{"go":[2,8],"back":[4,1]}],[{"go":[4,2,2],"back":[1,1,8]},{"go":[4,2,2,2,8],"back":[4,1,1,1,8]},{"go":[8,2,2,2,2],"back":[1,4,4,1,1,1,8]}],[{"go":[4,2],"back":[1,8]},{"go":[4,2,2,8],"back":[4,1,1,8]},{"go":[8,2,2,2,2],"back":[1,1,1,1,4]}],[{"go":[4,2,2,2],"back":[1,1,1,8]},{"go":[4,2,2,8],"back":[4,1,1,8]},{"go":[4,2,2,8,2,2,8],"back":[1,1,1,1,4]}],[{"go":[2,8,2,2,2,4,4],"back":[1,1,1,1,8]},{"go":[2,8,2,2,4],"back":[8,1,1,1,4]},{"go":[2,8,2],"back":[1,1,4]}],[{"go":[8,2,2,2,4,2,4],"back":[8,1,1,8,1,1,4]},{"go":[8,2,2,2,4],"back":[1,8,1,1,4]},{"go":[8,2,2,2,2],"back":[1,1,1,1,4]}]];

const shadowKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const shadowSave='learning-rogue:komorebi-shadow-press:v1';
function shadowDriver({host,hold,reach,advance}){
 const attribute=k=>host.getAttribute('data-shadow-'+k),n=async k=>{const v=await attribute(k);assert.notEqual(v,null,'real attr '+k);return Number(v);};
 const want=(k,value)=>reach(async()=>await attribute(k)===String(value),'Shadow Press '+k+'='+value);
 async function press(key,duration=68){const lift=await hold(key);try{await advance(duration);}finally{await lift();}await advance(72);}
 async function aim(x,y,b){
  for(let i=0;i<5;i++){const at=await n('x');if(at===x)break;await press(at<x?2:1);await want('x',at+(at<x?1:-1));}
  for(let i=0;i<4;i++){const at=await n('y');if(at===y)break;await press(at<y?8:4);await want('y',at+(at<y?1:-1));}
  await want('x',x);await want('y',y);if(await n('brush')!==b)await press(32);await want('brush',b);
 }
 async function place([x,y,b],before){
  await aim(x,y,b);const mask=await n('preview'),paper=await n('ink'),moves=await n('moves');
  assert(mask>0);await before?.();assert.equal(await n('ink'),paper,'preview does not print');
  await press(16);await want('moves',moves+1);await want('ink',paper^mask);
 }
 return {n,want,press,aim,place};
}

const skyKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const skySave='learning-rogue:cloud-notebook:v1';
function skyDriver({host,hold,reach,advance}){
 const attr=k=>host.getAttribute('data-cloud-'+k);
 const n=async k=>{const x=await attr(k);assert.match(x??'',/^-?\d+$/,'Cloud live data '+k);return +x;};
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Cloud '+k+'='+v);
 async function press(key,ms=57){const lift=await hold(key);try{await advance(ms);}finally{await lift();}await advance(50);}
 async function travel(steps){for(const k of steps){const pos=await n('pos');await press(k);await want('pos',pos+({1:-1,2:1,4:-5,8:5})[k]);}}
 async function sketch(area,mark){await travel(proofRoutes[area][mark].go);await want('pos',maps[area].clouds[mark]);await press(16);await want('carry',1);}
 async function comeBack(area,mark){await travel(proofRoutes[area][mark].back);await want('pos',5);await want('carry',1);}
 async function file(area,mark,before){
  const former=await n('logged');await sketch(area,mark);await want('logged',former);
  await comeBack(area,mark);await want('logged',former);await before?.();
  await press(16);await want('logged',former+1);await want('carry',0);
 }
 return {n,want,press,travel,sketch,comeBack,file};
}

const reportAudio=(p,seq=0)=>p.evaluate(s=>window.__rushProofAudio.snapshot(s),seq);
function appMusic(snapshot){
 return [...snapshot.playing.filter(a=>a.audible&&(a.loop||/\/bgm(?:-new)?\//.test(a.src))),...snapshot.live.filter(n=>n.loop)];
}
async function realUntil(fn,label,limit=90,ms=90){
 for(let i=0;i<limit;i++){const found=await fn();if(found)return found;await delay(ms);}
 throw Error('Live browser never reached '+label);
}
function playableBgmOff(s){
 return appMusic(s).length===0;
}
async function audioBefore(p){
 return realUntil(async()=>{const s=await reportAudio(p);return appMusic(s).length?s:false;},'observable app BGM outside native gameplay',135,100);
}
async function audioQuiet(p){
 return realUntil(async()=>{const s=await reportAudio(p);return playableBgmOff(s)?s:false;},'app BGM gain/mute becomes effectively silent in real cabinet');
}
function mainStarts(events,ctxMax){
 return events.filter(e=>e.kind==='start'&&e.ctx>0&&e.ctx<=ctxMax||e.kind==='media-play');
}
function emittingShared(events,ctxMax){
 return mainStarts(events,ctxMax).filter(e=>{
  if(e.kind==='media-play')return e.output;
  if(e.silentPrimer)return false; // verify the literal zero sample, never infer silence from a name or duration
  const epsilon=.00001;
  return e.state==='running'&&e.paths.some(path=>path.every(g=>g.at>epsilon||g.planned.some(x=>x[1]>epsilon)));
 });
}
function proveQuietAppSources(s,ctxMax,name){
 const raw=mainStarts(s.events,ctxMax);
 if(raw.length)console.log('LIVE SHARED SOURCE TRACE',name,JSON.stringify(raw.slice(0,48)));
 assert.equal(emittingShared(s.events,ctxMax).length,0,name+' nonzero shared audio signal');
}

function nativeOsc(events,ctxMax){
 return events.filter(e=>e.kind==='start'&&e.ctx>ctxMax&&e.type==='OscillatorNode'&&e.state==='running'&&e.routedGain>.00001);
}
async function beginInput(q,host,selector,mask){
 const {p,ctx,touch}=q;
 const ks={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 const bits=Object.keys(ks).map(Number).filter(k=>mask&k);assert(bits.length);
 if(!touch){
  for(const b of bits)await p.keyboard.down(ks[b]);
  return async()=>{for(const b of bits.toReversed())await p.keyboard.up(ks[b]);};
 }
 if(!q.audioSession)q.audioSession=await ctx.newCDPSession(p);
 const points=[];
 for(const bit of bits){
  const ctl=host.locator('['+selector+'="'+bit+'"]'),b=await ctl.boundingBox();assert(b&&b.width>=43.5&&b.height>=43.5);
  assert(await ctl.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),'native touch point is uncovered');
  points.push({id:Math.log2(bit)+1,x:b.x+b.width/2,y:b.y+b.height/2});
 }
 await q.audioSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
 q.proofTouchActive=true;
 // CDP touchEnd clears the entire contact set, so a chord's nested cleanup
 // must not send a second end without another start.
 return async()=>{
  if(!q.proofTouchActive)return;
  q.proofTouchActive=false;
  await q.audioSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
}
async function cabinetInput(q,host,selector,mask,time=45,rest=35){
 const pulse=async ms=>{if(ms&&q.mockTime)await q.p.clock.runFor(ms);else if(ms)await delay(ms);};
 if(!mask){await pulse(time+rest);return;}
 const release=await beginInput(q,host,selector,mask);await pulse(time);await release();await pulse(rest);
}
function openingSeed(genre,id){
 const list=rows.filter(row=>row[1]===genre),want=list.findIndex(row=>row[0]===id);
 function order(seed){
  let n=(seed^Math.imul(1,0x9e3779b9))>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0;n=Math.imul(n^(n>>>15),0x846ca68b)>>>0;n=(n^(n>>>16))>>>0;
  let x=n||1;const res=list.map((_,i)=>i);
  for(let i=res.length-1;i>0;i--){x^=x<<13;x^=x>>>17;x^=x<<5;const j=(x>>>0)%(i+1);[res[i],res[j]]=[res[j],res[i]];}
  return res[0];
 }
 const seed=Array.from({length:1024},(_,i)=>i).find(i=>order(i)===want);assert(seed!==undefined);return seed;
}
async function chooseShort(q,genre,id){
 const {p,interact}=q;
 await interact(p.locator('[data-asr-open-start]'));
 const seed=openingSeed(genre,id);
 await p.evaluate(seed=>{const real=Math.random;window.restorePocketProofSeed=()=>{Math.random=real;delete window.restorePocketProofSeed;};Math.random=()=>seed/2**32;},seed);
 try{await interact(p.locator('[data-pocket-stage="'+genre+'"]'));}
 finally{await p.evaluate(()=>window.restorePocketProofSeed?.());}
 const sec=p.locator('.asr-native-cabinet[data-asr-entry="'+id+'"]');
 await sec.waitFor();
 assert.equal(await sec.getAttribute('data-asr-phase'),'ready');
 assert.equal(await p.locator(ret).count(),0);
 return sec;
}
async function pulseUntil(p,fn,label,max=240,step=14){
 for(let i=0;i<max;i++){
  if(await fn())return;await p.clock.runFor(step);if(i%35===0)await delay(10);
 }
 throw Error('Browser game did not reach '+label);
}
async function checkNoCountdown(browser,base,tag){
 const q=await newPage(browser,{width:1280,height:800},false,true);
 const {p,ctx,interact}=q;
 try{
  await openShelf(q,base);
  const before=await audioBefore(p),globalMax=before.contextCount;
  await interact(p.getByRole('button',{name:/タイトルへ$/}));
  await p.clock.install({time:new Date()});await p.clock.pauseAt(await p.evaluate(()=>Date.now())+450);
  q.mockTime=true;
  const sec=await chooseShort(q,'care',careTackle);
  await pulseUntil(p,async()=>await sec.getAttribute('data-asr-phase')==='play','Tackle game playable');
  await pulseUntil(p,async()=>await sec.locator('.tackle-box-pilot[data-tk-phase="1"]').count()===1,'untouched short Tackle is idle at dock');
  const meter=sec.locator('meter');
  const left=()=>meter.evaluate(e=>e.value);
  for(let i=0;i<40&&await left()>3500;i++)await p.clock.runFor(Math.min(1150,(await left())-3250));
  const initial=await audioQuiet(p),initialRemaining=Math.round(await left());assert(initialRemaining<=3550&&initialRemaining>1500,'near the real host countdown threshold');
  await p.clock.runFor((await left())-550);
  assert.equal(await sec.getAttribute('data-asr-phase'),'play');
  const endRemaining=await left();const after=await reportAudio(p,initial.seq);
  assert(playableBgmOff(after));proveQuietAppSources(after,globalMax,'last-three-seconds Tackle');
  await p.screenshot({path:output+'/'+tag+'-silent-host-countdown.png'});
  await pulseUntil(p,async()=>await sec.getAttribute('data-asr-phase')==='feedback','natural timeout!');
  assert(playableBgmOff(await audioQuiet(p)),'in-place timer result is still part of raw cabinet audio ownership');
  await pulseUntil(p,async()=>await p.locator('.asr-native-cabinet[data-asr-phase="ready"]').count()===1,'next shell prelude restores sound');
  assert(appMusic(await audioBefore(p)).length>0);
  console.log('LIVE HOST COUNTDOWN SILENT UNDER REAL NATIVE CABINET',tag,JSON.stringify({remainingSampleStart:initialRemaining,remainingSampleEnd:Math.round(endRemaining),shellEmitting:emittingShared(after.events,globalMax).length,shellStarts:mainStarts(after.events,globalMax).length,nextReadyRestored:true}));
 }finally{await q.audioSession?.detach();await ctx.close();}
}



function wire(q,host,g){
 const {p}=q;
 return {
  attr:k=>host.getAttribute(g.attr+k),
  tap:(bits,ms=45)=>cabinetInput(q,host,g.control,bits,ms,38),
  hold:bits=>beginInput(q,host,g.control,bits),
  reach:(fn,label,max=480)=>pulseUntil(p,fn,label,max),
  advance:ms=>p.clock.runFor(ms),
 };
}
async function realRushFinish(q,sec,scenario){
 const {p}=q;
 if(scenario==='timeout'){
  const meter=sec.locator('meter'),left=async()=>await meter.evaluate(el=>el.value);
  for(let i=0;i<55;i++){
   if(await meter.count()===0)break;
   const remaining=await left();assert(Number.isFinite(remaining)&&remaining>=0,'actual host meter');
   if(remaining<=1850)break;
   await p.clock.runFor(Math.min(1100,remaining-1700));
  }
 }
 await pulseUntil(p,async()=>await sec.count()===1&&await sec.getAttribute('data-asr-phase')==='feedback','actual Rush '+scenario+' feedback',480);
 assert.equal(await p.locator('.asr-verdict[data-outcome]').getAttribute('data-outcome'),scenario==='timeout'?'time':scenario==='clear'?'clear':'mistake');
}
function honest(caption,pattern){
 assert(pattern.test(caption),caption);
 assert(!/(?:[AB](?:で|\s)|次へ|もう一度|選び直|つぎへ|もういちど|えらびなお|retry|select|continues?)/iu.test(caption),'embedded trial points to a non-working full action: '+caption);
}


function checkGeometry(g){
 assert(g&&g.surface?.name==='canvas'&&g.surface.width==='128'&&g.surface.height==='64','real native 128×64 resolution');
 assert(Math.abs(g.aperture[0]-2*g.aperture[1])<=1&&g.shellFits&&g.lcdHit&&g.menuOK);
 assert(g.surface.rect.slice(2).every((x,i)=>Math.abs(x-g.aperture[i])<=1));
 assert(g.back[0]<18&&g.back[1]<14&&g.backHit&&g.back[2]>=44&&g.back[3]>=44);
 assert(g.actionCount===2&&g.keys.every(k=>k.fits&&k.hit&&k.rect[2]>=43.5&&k.rect[3]>=43.5));
}

const stageKey=g=>g.kind==='shadow'?shadowSave:skySave;
const fullRecord=(p,g)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),stageKey(g));
const discovery=(p,id)=>p.evaluate(({saved,id})=>JSON.parse(localStorage.getItem(saved)||'null')?.entries?.[id]??null,{saved,id});
const readDriver=(q,host,g)=>g.kind==='shadow'?shadowDriver({host,...wire(q,host,g)}):skyDriver({host,...wire(q,host,g)});

async function selectCard(q,g){
 const {p,interact}=q,filter=p.locator('[data-pocket-genre="'+g.genre+'"]'),card=entry(p,g.id);
 await interact(filter);
 assert.equal(await filter.getAttribute('aria-pressed'),'true');
 const [, , title,author]=rows.find(row=>row[0]===g.id),label=await card.innerText();
 assert(label.includes(title)&&label.includes(author)&&label.includes(g.name),label);
 return {card,filter};
}
async function exactRoster(q,tag){
 const list=q.p.locator(cardSel),keys=()=>list.evaluateAll(els=>els.map(e=>e.getAttribute('data-asr-library-entry')).sort());
 assert.deepEqual(await keys(),rows.map(r=>r[0]).sort());
 for(const genre of ['action','puzzle','explore','care','race','sports']){
  await q.interact(q.p.locator('[data-pocket-genre="'+genre+'"]'));
  assert.deepEqual(await keys(),rows.filter(r=>r[1]===genre).map(r=>r[0]).sort(),genre+' exact routed keys');
 }
 await q.interact(q.p.getByRole('navigation',{name:'図鑑のジャンル'}).getByRole('button',{name:'すべて',exact:true}));
 assert.deepEqual(await keys(),rows.map(r=>r[0]).sort(),'returning to All restores the exact 82 roster');
 console.log('LIVE EXACT 82 ROSTER AND GENRE PARTITION',tag);
}

async function playShort(q,base,tag,g,scenario){
 const {p,interact,touch}=q,win=scenario==='clear';
 assert.equal(await entry(p,g.id).isDisabled(),true,'new cabinet is locked before any play');
 assert.equal(await discovery(p,g.id),null);assert.equal(await fullRecord(p,g),null);
 await interact(p.getByRole('button',{name:/タイトルへ$/}));await beginMock(q);
 const sec=await chooseShort(q,g.genre,g.id),host=sec.locator(g.shell);
 await pulseUntil(p,async()=>await sec.getAttribute('data-asr-phase')==='play','actual Rush round playing '+g.kind,480);
 await host.waitFor();if(!touch)await host.focus();
 const d=readDriver(q,host,g),w=wire(q,host,g),shot=name=>p.screenshot({path:output+'/'+tag+'-'+g.kind+'-'+scenario+'-'+name+'.png'});
 const playAt=await p.evaluate(()=>performance.now());
 let outcome,expected;
 if(g.kind==='shadow'){
  await d.want('scene','field');await d.want('phase',0);
  const {route,start,art}=shadowLayouts[8];await d.want('ink',start);await d.want('goal',art);
  if(win){
   for(let i=0;i<3;i++)await d.place(route[i],async()=>{
    assert.equal(await discovery(p,g.id),null,'preview or nearly matching paper never qualifies');
    if(i===2){
     assert.equal((await d.n('ink'))^(await d.n('preview')),art,'this preview would be exact only once actually applied');
     await d.want('moves',2);await shot('real-preview-before-final-print');
    }
   });
   await d.want('phase',1);await d.want('ink',art);await d.want('matched',20);await d.want('used',3);await d.want('moves',3);
   await w.reach(async()=>!!await discovery(p,g.id),'only a physically printed exact silhouette qualifies');
   await shot('genuinely-matched-twenty-cells');
   outcome='clear';expected=/^(見本と同じ影絵ができた！|おてほんと おなじ かげえ！)$/;
  }else{
   const spent=scenario==='wrong-budget'||scenario==='one-stencil';
   if(scenario==='one-stencil'){
    for(const [x,y] of [...route,[2,1,0]])await d.place([x,y,0]);
    await d.want('used',1);
   }else if(spent){
    for(let i=0;i<4;i++)await d.place([0,0,0]);
    await d.want('ink',start);
   }else if(scenario==='held-one-press'){
    await d.aim(...route[0]);await d.press(16,630);await d.want('moves',1);
   }else{
    await d.aim(2,2,1);await d.want('ink',start);await d.want('moves',0);
    await shot('actual-preview-unprinted');
   }
   assert((await d.n('matched'))<20);assert.equal(await discovery(p,g.id),null);
   if(spent){
    await d.want('phase',2);await d.want('moves',4);
    outcome='mistake';expected=/^(刷れる回数を使い切った|すれる かずを つかいきった)$/;
   }else{outcome='timeout';expected=/^(時間切れ|じかんぎれ)$/;}
  }
 }else{
  await d.want('scene','board');await d.want('phase',0);await d.want('goal',2);
  if(win){
   await d.file(0,0,async()=>{
    await d.want('pos',5);await d.want('carry',1);await d.want('logged',0);
    assert.equal(await discovery(p,g.id),null,'the actual trip back with the notebook has not filed it yet');
    await shot('back-at-base-before-filing');
   });
   await w.reach(async()=>!!await discovery(p,g.id),'first actually filed sketch qualifies as discovery');
   await shot('genuine-base-filing');
   await d.file(0,2);await d.want('phase',1);await d.want('logged',2);
   outcome='clear';expected=/^(観測完了！|かんそく かんりょう！)$/;
  }else{
   if(scenario==='whiteout'){
    await d.sketch(0,0);
    for(let k=0;k<20&&await d.n('retreats')===0;k++)await d.press(k%2?1:2);
    await d.want('retreats',1);await d.want('action',6);await d.want('carry',0);
    await shot('actual-whiteout-discards-sketch');
    for(let k=0;k<2;k++){await d.travel([4]);await d.press(32);}
    await d.want('phase',3);await d.want('retreats',3);
    outcome='mistake';expected=/^(観測はここまで。|かんそくは ここまで。)$/;
   }else if(scenario==='three-retreats'){
    await d.press(2);await d.want('action',3);await d.want('pos',5);
    for(let k=0;k<3;k++){await d.sketch(0,0);await d.press(32);await d.want('retreats',k+1);await d.want('carry',0);}
    await d.want('phase',3);
    outcome='mistake';expected=/^(観測はここまで。|かんそくは ここまで。)$/;
   }else{
    await d.sketch(0,0);await d.comeBack(0,0);await d.want('carry',1);
    await shot('base-arrival-no-filing');
    outcome='timeout';expected=/^(時間切れ。|じかんぎれ。)$/;
   }
   await d.want('logged',0);assert.equal(await discovery(p,g.id),null,'actual base arrival without A, voluntary retreat and whiteout are not filings');
  }
 }
 await realRushFinish(q,sec,outcome);
 const dt=await p.evaluate(()=>performance.now())-playAt;
 if(outcome==='timeout'){
  const expectedMs=g.kind==='shadow'?26000:21000;
  assert(dt>=expectedMs-625&&dt<=expectedMs+1000,'actual shared host deadline '+g.kind+': '+dt);
  if(g.kind==='shadow'){await d.want('phase',3);await d.want('host-cut',1);}
  else{await d.want('phase',2);await d.want('time',0);}
 }
 console.log('LIVE SHORT REAL CLOCK',tag,g.kind,scenario,Math.round(dt));
 const cap=host.locator('figcaption');
 await w.reach(async()=>expected.test((await cap.innerText()).trim()),'truthful short result',20);
 const caption=(await cap.innerText()).trim();honest(caption,expected);
 assert.equal(await p.locator(ret).count(),0);
 assert.equal(Boolean(await discovery(p,g.id)),win);
 assert.equal(await fullRecord(p,g),null,'short trial cannot write its full-route save');
 assert.deepEqual(await discovery(p,oldId),{best:7});
 await shot('terminal-caption');
 console.log('LIVE SHORT OUTCOME',tag,g.kind,scenario,caption);
 await resume(q);await openShelf(q,base);
 assert.equal(await entry(p,g.id).isDisabled(),!win,'observed natural short outcome persists through reload');
}

async function enterFull(q,g){
 const {p,interact,touch}=q,{card,filter}=await selectCard(q,g);
 assert.equal(await card.isDisabled(),false,'only actually discovered cabinet can open');
 await interact(card);
 const ui=p.locator(player),nav=ui.locator(ret),host=ui.locator(g.shell);
 await nav.waitFor();await host.locator('.arduboy-ab button:not(:disabled)').first().waitFor();
 assert.equal(await ui.getByRole('button',{name:'図鑑にもどる',exact:true}).count(),1);
 assert.equal(await ui.getByRole('button',{name:legacyBack}).count(),0);
 const geo=await geometry(p);checkGeometry(geo);
 if(!touch)await host.focus();
 return {ui,nav,host,card,filter,geo};
}
async function leaveFull(q,g,{ui,nav,card,filter}){
 const {p,interact,touch}=q;
 if(touch)await interact(nav);else{await nav.focus();await p.keyboard.press('Enter');}
 await card.waitFor();assert.equal(await ui.count(),0);assert.equal(await filter.getAttribute('aria-pressed'),'true');
 await p.waitForFunction(id=>document.activeElement?.getAttribute('data-asr-library-entry')===id,g.id);
 assert(appMusic(await audioBefore(p)).length>0,'Rush BGM restores on Return');
}
async function playFull(q,base,tag,g){
 const {p}=q,pre=await audioBefore(p),globalMax=pre.contextCount;
 const ui=await enterFull(q,g),{host}=ui,initial=await audioQuiet(p);
 const paths=groups.find(z=>z.core===g.core).notices;
 const links=await ui.ui.locator('a[href]').evaluateAll(es=>es.map(e=>e.href));
 const forLink=path=>links.find(n=>[new URL(path,base).href,new URL(path,pages).href].includes(n));
 for(const path of paths)assert(forLink(path),'clickable full credit: '+path);
 const srcPath=paths.find(n=>n.endsWith('SOURCE.txt'));
 const response=await p.request.get(forLink(srcPath));
 assert(response.ok()&&(await response.text()).includes(g.sourcePin));
 assert.equal(await fullRecord(p,g),null);
 await beginMock(q);
 const w=wire(q,host,g), d=readDriver(q,host,g);
 const holdConfirm=async (scene,value,tick)=>{
   const end=await w.hold(16);
   try{await w.advance(500);await d.want('scene',scene);await value();}finally{await end();}
   await w.advance(tick);
 };
 const shot=name=>p.screenshot({path:output+'/'+tag+'-'+g.kind+'-'+name+'.png'});

 let expected,score;
 if(g.kind==='shadow'){
   await d.want('scene','title');await d.press(16);await d.want('scene','select');
   await holdConfirm('field',async()=>{await d.want('moves',0);await d.want('ink',shadowLayouts[0].start);},90);
   await d.want('moves',0);
   for(const route of shadowLayouts[0].route)await d.place(route);
   await d.want('phase',1);await d.want('matched',20);await d.want('ink',shadowLayouts[0].art);
   score=await d.n('score');assert(score>315);expected={unlocked:2,best:score};
   await w.reach(async()=>JSON.stringify(await fullRecord(p,g))===JSON.stringify(expected),'genuine full print saves next shadow stencil');
 }else{
   await d.want('scene','title');await d.press(16);await d.want('scene','choose');
   await holdConfirm('board',async()=>{await d.want('pos',5);await d.want('action',0);},90);
   await d.want('pos',5);await d.want('action',0);
   for(let mark=0;mark<3;mark++)await d.file(1,mark);
   await d.want('phase',1);await d.want('logged',3);
   score=340;expected={unlocked:2,best:score};
   await w.reach(async()=>JSON.stringify(await fullRecord(p,g))===JSON.stringify(expected),'three authentic full filings save next study area');
   await w.reach(async()=>/Aで つぎ|Aで次/.test(await host.locator('figcaption').innerText()),'full Cloud offers an actual next study area');
 }

 assert(score>0);
 await w.reach(async()=>(await discovery(p,g.id))?.best===score,'full score records in public library');
 const observed=await realUntil(async()=>{const s=await reportAudio(p,initial.seq);return nativeOsc(s.events,globalMax).length?s:false;},'actual audible native adaptation SFX while playing '+g.kind);
 assert(playableBgmOff(observed));proveQuietAppSources(observed,globalMax,g.kind);
 await shot('full-progress-and-saved');
 await resume(q);await leaveFull(q,g,ui);
 await openShelf(q,base);
 const again=await enterFull(q,g);
 await beginMock(q);

 const next=readDriver(q,again.host,g);
 if(g.kind==='shadow'){
   await next.want('scene','title');await next.want('unlocked',2);await p.clock.runFor(300);await next.want('scene','title');
   await next.press(16);await next.want('scene','select');await next.press(2);await next.want('selection',1);
   await next.press(16);await next.want('scene','field');await next.want('stage',1);await next.want('ink',shadowLayouts[1].start);
 }else{
   await next.want('scene','title');await next.want('open',2);await next.press(16);await next.want('scene','choose');
   await next.press(2);await next.want('stage',1);await next.press(16);await next.want('scene','board');await next.want('cap',18);
 }

 assert.deepEqual(await fullRecord(p,g),expected);
 assert.deepEqual(await discovery(p,oldId),{best:7});
 await shot('next-full-route-after-reload');
 await resume(q);await leaveFull(q,g,again);
 console.log('LIVE FULL PROGRESS + EXCLUSIVE SFX + BGM RESUMPTION',tag,g.kind,JSON.stringify({score,next:true,localSfx:nativeOsc(observed.events,globalMax).length,retained:true,touch:q.touch}));
 return ui.geo;
}
async function currentOnOrigin(browser,base,tag){
 const touch=tag==='alias',size=touch?{width:568,height:320}:{width:1280,height:800};
 let mainScripts,canonical;
 for(const g of modes)for(const scenario of g.kind==='shadow'?['preview','wrong-budget','one-stencil','held-one-press','clear']:['unfiled-at-base','whiteout','three-retreats','clear']){
   const win=scenario==='clear';
   const q=await newPage(browser,size,touch,true),errors=[];
   q.p.on('pageerror',e=>errors.push(e.message));
   try{
    const describe=win&&g.kind==='shadow'?tag:null;
    await openShelf(q,base,describe);
    if(describe){await exactRoster(q,tag);mainScripts=await q.p.evaluate(()=>[...document.querySelectorAll('script[type=module][src]')].map(x=>new URL(x.src).pathname.split('/').at(-1)));}
    await playShort(q,base,tag,g,scenario);
    if(win){
     const geo=await playFull(q,base,tag,g);
     const size=[...geo.back,geo.shell[0],geo.shell[2],geo.shell[3],...geo.aperture];
     if(canonical)assert(size.every((n,i)=>Math.abs(n-canonical[i])<=1),'same sized/centered shared shell and playable controls; each own vertical heading allowed');
     else canonical=size;
    }
    assert.deepEqual(errors,[]);
   }catch(error){await q.p.screenshot({path:output+'/'+tag+'-'+g.kind+'-'+scenario+'-failure.png',timeout:6000}).catch(()=>{});throw error;}
   finally{await q.audioSession?.detach();await q.ctx.close();}
 }
 // The new title selects real portrait art independently of a narrow landscape cabinet.
 const portrait=await newPage(browser,{width:390,height:844},true,false);
 try{await openShelf(portrait,base,tag+'-portrait');}finally{await portrait.ctx.close();}
 await checkNoCountdown(browser,base,tag);
 return mainScripts;
}

assert.equal(rows.length,82);assert.equal(groups.length,82);
assert.equal(Object.keys(manifest).filter(k=>k.endsWith('.wasm')).length,82);
assert.equal(Object.keys(manifest).filter(k=>k.endsWith('.txt')).length,244);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
try{
 const failures=[],scripts=[];
 for(const [base,tag] of [[pages,'pages'],[alias,'alias']]){
  try{await assetGate(base,tag);}catch(error){failures.push(tag+'/assets: '+(error.stack??String(error)));console.log('LIVE ASSET FAILURE',tag,error.stack??String(error));}
  try{scripts.push(await currentOnOrigin(browser,base,tag));}catch(error){failures.push(tag+'/games: '+(error.stack??String(error)));console.log('LIVE GAME FAILURE',tag,error.stack??String(error));}
 }
 assert.deepEqual(failures,[]);assert.equal(scripts.length,2);assert.deepEqual(scripts[0],scripts[1]);
}finally{await browser.close();}
