import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { build } from 'vite';
import { pocketDistributions } from './pocket-dist-notices.mjs';

const production = process.argv[2] || 'dist';
const scratch = await mkdtemp(join(tmpdir(), 'pocket-subpath-'));
const name = '.pocket-production-' + randomUUID();
const html = name + '.html';
const entry = name + '.tsx';
let server, browser;
const prefix = '/math-rogue/';
const dataFiles = new Set(pocketDistributions.flatMap(({core,notices}) => [core,...notices]));
const cases = [
  ['trolly','arcade/trolly-fish-pilot/core.wasm','[data-tf-phase="0"]',['arcade/trolly-fish-pilot/COPYING.txt','arcade/trolly-fish-pilot/SOURCE.txt','arcade/trolly-fish-pilot/BUILD.txt']],
  ['downdraft','arcade/downdraft-shaft/core.wasm','[data-down-phase="0"]',['arcade/downdraft-shaft/COPYING.txt','arcade/downdraft-shaft/SOURCE.txt','arcade/downdraft-shaft/BUILD.txt']],
  ['pixelportal','arcade/pixelportal-pilot/core.wasm','[data-pa-phase="0"]',['arcade/pixelportal-pilot/COPYING.txt','arcade/pixelportal-pilot/SOURCE.txt','arcade/pixelportal-pilot/BUILD.txt']],
  ['buck','arcade/buck-clockwork/core.wasm','[data-buck-phase="0"]',['arcade/buck-clockwork/COPYING.txt','arcade/buck-clockwork/SOURCE.txt','arcade/buck-clockwork/BUILD.txt']],
  ['jelliboi','arcade/jelliboi-pilot/core.wasm','[data-jl-phase="0"]',['arcade/jelliboi-pilot/COPYING.txt','arcade/jelliboi-pilot/SOURCE.txt','arcade/jelliboi-pilot/BUILD.txt']],
  ['fast','arcade/fast-aurora-circuit/core.wasm','[data-fc-phase="0"]',['arcade/fast-aurora-circuit/COPYING.txt','arcade/fast-aurora-circuit/SOURCE.txt','arcade/fast-aurora-circuit/BUILD.txt']],
  ['farkle','arcade/farkle-classroom-dice/core.wasm','[data-dice-ready="true"]',['arcade/farkle-classroom-dice/COPYING.txt','arcade/farkle-classroom-dice/SOURCE.txt','arcade/farkle-classroom-dice/BUILD.txt']],
  ['park','arcade/poop-panic-puddle-park/core.wasm','[data-park-ready="true"]',['arcade/poop-panic-puddle-park/COPYING.txt','arcade/poop-panic-puddle-park/SOURCE.txt','arcade/poop-panic-puddle-park/BUILD.txt']],
  ['breeze','arcade/shadow-breeze-mail/core.wasm','[data-breeze-scene="cover"]',['arcade/shadow-breeze-mail/COPYING.txt','arcade/shadow-breeze-mail/SOURCE.txt','arcade/shadow-breeze-mail/BUILD.txt']],
  ['rain','arcade/rain-garden-relay/core.wasm','[data-rain-scene="cover"]',['arcade/rain-garden-relay/COPYING.txt','arcade/rain-garden-relay/SOURCE.txt','arcade/rain-garden-relay/BUILD.txt']],
  ['relay','arcade/satellite-relay/core.wasm','[data-relay-scene="cover"]',['arcade/satellite-relay/COPYING.txt','arcade/satellite-relay/SOURCE.txt','arcade/satellite-relay/BUILD.txt']],
  ['book-relay','arcade/library-book-relay/core.wasm','[data-ll-scene="cover"]',['arcade/library-book-relay/COPYING.txt','arcade/library-book-relay/SOURCE.txt','arcade/library-book-relay/BUILD.txt']],
  ['putt','arcade/moonlight-mini-putt/core.wasm','[data-putt-scene="title"]',['arcade/moonlight-mini-putt/COPYING.txt','arcade/moonlight-mini-putt/SOURCE.txt','arcade/moonlight-mini-putt/BUILD.txt']],
  ['lantern','arcade/lantern-circuit/core.wasm','[data-lantern-scene="title"]',['arcade/lantern-circuit/COPYING.txt','arcade/lantern-circuit/SOURCE.txt','arcade/lantern-circuit/BUILD.txt']],
  ['lens','arcade/observatory-lens/core.wasm','[data-lens-scene="title"]',['arcade/observatory-lens/COPYING.txt','arcade/observatory-lens/SOURCE.txt','arcade/observatory-lens/BUILD.txt','arcade/observatory-lens/NOTICE.txt']],
  ['frost','arcade/frostglass-twin-dock/core.wasm','[data-frost-scene="title"]',['arcade/frostglass-twin-dock/COPYING.txt','arcade/frostglass-twin-dock/SOURCE.txt','arcade/frostglass-twin-dock/BUILD.txt']],
  ['moonlanding','arcade/quiet-moon-landing/core.wasm','[data-moon-scene="title"]',['arcade/quiet-moon-landing/COPYING.txt','arcade/quiet-moon-landing/SOURCE.txt','arcade/quiet-moon-landing/BUILD.txt']],
  ['kittenballoon','arcade/kitten-balloon-relay/core.wasm','[data-kitten-scene="title"]',['arcade/kitten-balloon-relay/COPYING.txt','arcade/kitten-balloon-relay/SOURCE.txt','arcade/kitten-balloon-relay/BUILD.txt']],
  ['starnumber','arcade/star-number-grid/core.wasm','[data-star-grid-scene="title"]',['arcade/star-number-grid/COPYING.txt','arcade/star-number-grid/SOURCE.txt','arcade/star-number-grid/BUILD.txt']],
  ['imprinthall','arcade/prism-imprint-hall/core.wasm','[data-prism-hall-scene="title"]',['arcade/prism-imprint-hall/COPYING.txt','arcade/prism-imprint-hall/SOURCE.txt','arcade/prism-imprint-hall/BUILD.txt']],
  ['duskaviary','arcade/dusk-aviary-guide/core.wasm','[data-aviary-scene="title"]',['arcade/dusk-aviary-guide/COPYING.txt','arcade/dusk-aviary-guide/SOURCE.txt','arcade/dusk-aviary-guide/BUILD.txt']],
  ['tesserae','arcade/sunset-tesserae-box/core.wasm','[data-sunset-scene="title"]',['arcade/sunset-tesserae-box/COPYING.txt','arcade/sunset-tesserae-box/SOURCE.txt','arcade/sunset-tesserae-box/BUILD.txt']],
  ['livewire','arcade/livewire-lantern/core.wasm','[data-livewire-scene="title"]',['arcade/livewire-lantern/COPYING.txt','arcade/livewire-lantern/SOURCE.txt','arcade/livewire-lantern/BUILD.txt']],
  ['ebbtide','arcade/ebbtide-lock-survey/core.wasm','[data-ebbtide-scene="title"]',['arcade/ebbtide-lock-survey/COPYING.txt', 'arcade/ebbtide-lock-survey/SOURCE.txt', 'arcade/ebbtide-lock-survey/BUILD.txt']],
  ['footwork','arcade/split-footwork/core.wasm','[data-footwork-scene="title"]',['arcade/split-footwork/COPYING.txt', 'arcade/split-footwork/SOURCE.txt', 'arcade/split-footwork/BUILD.txt']],
  ['postcard','arcade/automaton-postcard-slide/core.wasm','[data-postcard-scene="title"]',['arcade/automaton-postcard-slide/COPYING.txt', 'arcade/automaton-postcard-slide/SOURCE.txt', 'arcade/automaton-postcard-slide/BUILD.txt']],
  ['mistcanopy','arcade/mist-canopy-lab/core.wasm','[data-mist-scene="title"]',['arcade/mist-canopy-lab/COPYING.txt', 'arcade/mist-canopy-lab/SOURCE.txt', 'arcade/mist-canopy-lab/BUILD.txt', 'arcade/mist-canopy-lab/NOTICE.txt']],
  ['foldatlas','arcade/fold-atlas-circuit/core.wasm','[data-fold-scene="title"]',['arcade/fold-atlas-circuit/COPYING.txt', 'arcade/fold-atlas-circuit/SOURCE.txt', 'arcade/fold-atlas-circuit/BUILD.txt']],
  ['sunpatch','arcade/sunpatch-nap-nook/core.wasm','[data-nook-scene="title"]',['arcade/sunpatch-nap-nook/COPYING.txt', 'arcade/sunpatch-nap-nook/SOURCE.txt', 'arcade/sunpatch-nap-nook/BUILD.txt']],
  ['markettrio','arcade/market-trio-conveyor/core.wasm','[data-trio-scene="title"]',['arcade/market-trio-conveyor/COPYING.txt', 'arcade/market-trio-conveyor/SOURCE.txt', 'arcade/market-trio-conveyor/BUILD.txt']],
  ['warpshuttle','arcade/warp-shuttle-sprint/core.wasm','[data-warp-scene="title"]',['arcade/warp-shuttle-sprint/COPYING.txt', 'arcade/warp-shuttle-sprint/SOURCE.txt', 'arcade/warp-shuttle-sprint/BUILD.txt']],
  ["mosslight","arcade/mosslight-breath-survey/core.wasm","[data-moss-scene=\"title\"]",["arcade/mosslight-breath-survey/COPYING.txt","arcade/mosslight-breath-survey/SOURCE.txt","arcade/mosslight-breath-survey/BUILD.txt"]],
  ["sunbeamguide","arcade/sunbeam-crossing-guide/core.wasm","[data-guide-scene=\"title\"]",["arcade/sunbeam-crossing-guide/COPYING.txt","arcade/sunbeam-crossing-guide/SOURCE.txt","arcade/sunbeam-crossing-guide/BUILD.txt"]],
  ["kanatrail","arcade/kana-trail-tickets/core.wasm","[data-trail-scene=\"title\"]",["arcade/kana-trail-tickets/COPYING.txt","arcade/kana-trail-tickets/SOURCE.txt","arcade/kana-trail-tickets/BUILD.txt"]],
  ["windowlightphoto","arcade/windowlight-photo-run/core.wasm","[data-photo-scene=\"title\"]",["arcade/windowlight-photo-run/COPYING.txt","arcade/windowlight-photo-run/SOURCE.txt","arcade/windowlight-photo-run/BUILD.txt"]],
  ["ridgerope","arcade/ridge-rope-partners/core.wasm","[data-rope-scene=\"title\"]",["arcade/ridge-rope-partners/COPYING.txt","arcade/ridge-rope-partners/SOURCE.txt","arcade/ridge-rope-partners/BUILD.txt"]],
  ["arcanebowl","arcade/arcane-panel-bowl/core.wasm","[data-bowl-scene=\"title\"]",["arcade/arcane-panel-bowl/COPYING.txt","arcade/arcane-panel-bowl/SOURCE.txt","arcade/arcane-panel-bowl/BUILD.txt"]],
  ["arrowlift","arcade/arrow-lift-courier/core.wasm","[data-lift-scene=\"title\"]",["arcade/arrow-lift-courier/COPYING.txt","arcade/arrow-lift-courier/SOURCE.txt","arcade/arrow-lift-courier/BUILD.txt"]],
  ["polariscoil","arcade/polaris-coil-ferry/core.wasm","[data-coil-scene=\"title\"]",["arcade/polaris-coil-ferry/COPYING.txt","arcade/polaris-coil-ferry/SOURCE.txt","arcade/polaris-coil-ferry/BUILD.txt"]],
  ["moonshade","arcade/moonshade-clearance-hall/core.wasm","[data-hall-scene=\"title\"]",["arcade/moonshade-clearance-hall/COPYING.txt","arcade/moonshade-clearance-hall/SOURCE.txt","arcade/moonshade-clearance-hall/BUILD.txt"]],
  ["starlift","arcade/starhouse-lift-keeper/core.wasm","[data-lift-scene=\"title\"]",["arcade/starhouse-lift-keeper/COPYING.txt","arcade/starhouse-lift-keeper/SOURCE.txt","arcade/starhouse-lift-keeper/BUILD.txt","arcade/starhouse-lift-keeper/NOTICE.txt"]],
  ["glazeguild","arcade/glaze-stamp-guild/core.wasm","[data-glaze-scene=\"title\"]",["arcade/glaze-stamp-guild/COPYING.txt","arcade/glaze-stamp-guild/SOURCE.txt","arcade/glaze-stamp-guild/BUILD.txt"]],
  ["echodial","arcade/echo-dial-receiver/core.wasm","[data-echo-scene=\"title\"]",["arcade/echo-dial-receiver/COPYING.txt","arcade/echo-dial-receiver/SOURCE.txt","arcade/echo-dial-receiver/BUILD.txt"]],
  ["saltwind","arcade/saltwind-barter-ports/core.wasm","[data-salt-scene=\"title\"]",["arcade/saltwind-barter-ports/COPYING.txt","arcade/saltwind-barter-ports/SOURCE.txt","arcade/saltwind-barter-ports/BUILD.txt"]],
  ["specimenscale","arcade/specimen-scale-bench/core.wasm","[data-scale-scene=\"title\"]",["arcade/specimen-scale-bench/COPYING.txt","arcade/specimen-scale-bench/SOURCE.txt","arcade/specimen-scale-bench/BUILD.txt"]],
  ["marbleworks","arcade/sunbeam-marble-works/core.wasm","[data-marble-scene=\"title\"]",["arcade/sunbeam-marble-works/COPYING.txt","arcade/sunbeam-marble-works/SOURCE.txt","arcade/sunbeam-marble-works/BUILD.txt"]],
  ["compassturn","arcade/compass-turn-observatory/core.wasm","[data-compass-scene=\"title\"]",["arcade/compass-turn-observatory/COPYING.txt","arcade/compass-turn-observatory/SOURCE.txt","arcade/compass-turn-observatory/BUILD.txt"]],
  ["starlanternescort","arcade/star-lantern-escort/core.wasm","[data-escort-scene=\"title\"]",["arcade/star-lantern-escort/COPYING.txt","arcade/star-lantern-escort/SOURCE.txt","arcade/star-lantern-escort/BUILD.txt"]],
  ["thermaltrail","arcade/thermal-specimen-trail/core.wasm","[data-thermal-scene=\"title\"]",["arcade/thermal-specimen-trail/COPYING.txt","arcade/thermal-specimen-trail/SOURCE.txt","arcade/thermal-specimen-trail/BUILD.txt"]],
  ["paperwing","arcade/paperwing-formation/core.wasm","[data-wing-scene=\"title\"]",["arcade/paperwing-formation/COPYING.txt","arcade/paperwing-formation/SOURCE.txt","arcade/paperwing-formation/BUILD.txt"]],
  ["icicletray","arcade/icicle-tray-keeper/core.wasm","[data-ice-scene=\"title\"]",["arcade/icicle-tray-keeper/COPYING.txt","arcade/icicle-tray-keeper/SOURCE.txt","arcade/icicle-tray-keeper/NOTICE.txt","arcade/icicle-tray-keeper/BUILD.txt"]],
  ["campuscart","arcade/campus-cart-survey/core.wasm","[data-cart-scene=\"title\"]",["arcade/campus-cart-survey/COPYING.txt","arcade/campus-cart-survey/SOURCE.txt","arcade/campus-cart-survey/BUILD.txt"]],
  ["constellation","arcade/constellation-junction/core.wasm","[data-junction-scene=\"title\"]",["arcade/constellation-junction/COPYING.txt","arcade/constellation-junction/SOURCE.txt","arcade/constellation-junction/BUILD.txt"]],
  ["pulserail","arcade/pulse-rail-observatory/core.wasm","[data-pulse-scene=\"title\"]",["arcade/pulse-rail-observatory/COPYING.txt","arcade/pulse-rail-observatory/SOURCE.txt","arcade/pulse-rail-observatory/BUILD.txt"]],
  ["traitdesk","arcade/trait-sorting-desk/core.wasm","[data-trait-scene=\"title\"]",["arcade/trait-sorting-desk/COPYING.txt","arcade/trait-sorting-desk/SOURCE.txt","arcade/trait-sorting-desk/BUILD.txt"]],
  ["beatstamp","arcade/beatstamp-workshop/core.wasm","[data-stamp-scene=\"title\"]",["arcade/beatstamp-workshop/COPYING.txt","arcade/beatstamp-workshop/SOURCE.txt","arcade/beatstamp-workshop/BUILD.txt"]],
  ["shadowwindow","arcade/shadow-window-survey/core.wasm","[data-shadow-scene=\"title\"]",["arcade/shadow-window-survey/COPYING.txt","arcade/shadow-window-survey/SOURCE.txt","arcade/shadow-window-survey/BUILD.txt"]],
  ["waterhatch","arcade/water-stop-hatches/core.wasm","[data-hatch-scene=\"title\"]",["arcade/water-stop-hatches/COPYING.txt","arcade/water-stop-hatches/SOURCE.txt","arcade/water-stop-hatches/BUILD.txt"]],
  ["whitestair","arcade/white-stair-model-room/core.wasm","[data-stair-scene=\"title\"]",["arcade/white-stair-model-room/COPYING.txt","arcade/white-stair-model-room/SOURCE.txt","arcade/white-stair-model-room/BUILD.txt"]],
  ["reflectionrelay","arcade/reflection-club-relay/core.wasm","[data-relay-scene=\"title\"]",["arcade/reflection-club-relay/COPYING.txt","arcade/reflection-club-relay/SOURCE.txt","arcade/reflection-club-relay/BUILD.txt"]],
  ["climatetray","arcade/climate-tray-lab/climate-tray-lab.wasm","[data-climate-ready=\"yes\"][data-climate-page=\"title\"]",["arcade/climate-tray-lab/COPYING.txt","arcade/climate-tray-lab/SOURCE.txt","arcade/climate-tray-lab/BUILD.txt"]],
  ["washi","arcade/washi-crease-courier/core.wasm","[data-washi-scene=\"title\"]",["arcade/washi-crease-courier/COPYING.txt","arcade/washi-crease-courier/SOURCE.txt","arcade/washi-crease-courier/BUILD.txt"]],
  ["fandoor","arcade/fan-door-conservatory/core.wasm","[data-fan-scene=\"title\"]",["arcade/fan-door-conservatory/COPYING.txt","arcade/fan-door-conservatory/SOURCE.txt","arcade/fan-door-conservatory/BUILD.txt"]],
  ["cloudheight","arcade/cloud-height-control/core.wasm","[data-height-scene=\"title\"]",["arcade/cloud-height-control/COPYING.txt","arcade/cloud-height-control/SOURCE.txt","arcade/cloud-height-control/BUILD.txt"]],
  ["greencarts","arcade/greenhouse-switch-carts/core.wasm","[data-carts-scene=\"title\"]",["arcade/greenhouse-switch-carts/COPYING.txt","arcade/greenhouse-switch-carts/SOURCE.txt","arcade/greenhouse-switch-carts/BUILD.txt"]],
  ["skybridge","arcade/skybridge-sort-sprint/core.wasm","[data-sprint-scene=\"title\"]",["arcade/skybridge-sort-sprint/COPYING.txt","arcade/skybridge-sort-sprint/SOURCE.txt","arcade/skybridge-sort-sprint/BUILD.txt"]],
  ["wordspecimens","arcade/word-specimens/core.wasm","[data-words-scene=\"title\"]",["arcade/word-specimens/COPYING.txt","arcade/word-specimens/SOURCE.txt","arcade/word-specimens/BUILD.txt"]],
  ["komorebiclinic","arcade/komorebi-clinic/core.wasm","[data-clinic-scene=\"title\"]",["arcade/komorebi-clinic/COPYING.txt","arcade/komorebi-clinic/SOURCE.txt","arcade/komorebi-clinic/BUILD.txt"]],
  ["gearrescue","arcade/gear-rescue/core.wasm","[data-gear-scene=\"title\"]",["arcade/gear-rescue/COPYING.txt","arcade/gear-rescue/SOURCE.txt","arcade/gear-rescue/BUILD.txt"]],
  ["windtunnel","arcade/windtunnel-weather-courier/core.wasm","[data-tunnel-scene=\"title\"]",["arcade/windtunnel-weather-courier/COPYING.txt","arcade/windtunnel-weather-courier/SOURCE.txt","arcade/windtunnel-weather-courier/BUILD.txt"]],
  ["wallglowskating","arcade/wall-glow-skating/core.wasm","[data-skate-scene=\"title\"]",["arcade/wall-glow-skating/COPYING.txt","arcade/wall-glow-skating/SOURCE.txt","arcade/wall-glow-skating/BUILD.txt"]],
  ["displayshelf","arcade/display-shelf/core.wasm","[data-shelf-scene=\"title\"]",["arcade/display-shelf/COPYING.txt","arcade/display-shelf/SOURCE.txt","arcade/display-shelf/BUILD.txt"]],
  ["waterlabpulse","arcade/waterlab-pulse-line/core.wasm","[data-pulse-scene=\"title\"]",["arcade/waterlab-pulse-line/COPYING.txt","arcade/waterlab-pulse-line/SOURCE.txt","arcade/waterlab-pulse-line/BUILD.txt"]],
  ["artsupplylot","arcade/art-supply-lot/core.wasm","[data-lot-scene=\"title\"]",["arcade/art-supply-lot/COPYING.txt","arcade/art-supply-lot/SOURCE.txt","arcade/art-supply-lot/BUILD.txt"]],
  ["chalkdrift","arcade/chalk-drift-relay/core.wasm","[data-chalk-scene=\"title\"]",["arcade/chalk-drift-relay/COPYING.txt","arcade/chalk-drift-relay/SOURCE.txt","arcade/chalk-drift-relay/BUILD.txt"]],
  ['forkline','arcade/forkline-rally/core.wasm','[data-forkline-scene="title"]',['arcade/forkline-rally/COPYING.txt','arcade/forkline-rally/SOURCE.txt','arcade/forkline-rally/BUILD.txt']],
  ['starlit','arcade/starlit-parcel-deck/core.wasm','[data-starlit-scene="title"]',['arcade/starlit-parcel-deck/COPYING.txt','arcade/starlit-parcel-deck/SOURCE.txt','arcade/starlit-parcel-deck/BUILD.txt']],
  ['bracket','arcade/lantern-bracket-lab/core.wasm','[data-lantern-scene="title"]',['arcade/lantern-bracket-lab/COPYING.txt','arcade/lantern-bracket-lab/SOURCE.txt','arcade/lantern-bracket-lab/BUILD.txt']],
  ['word','arcade/word-window-archive/core.wasm','[data-word-scene="title"]',['arcade/word-window-archive/COPYING.txt','arcade/word-window-archive/SOURCE.txt','arcade/word-window-archive/BUILD.txt']],
  ['skybook','arcade/cloud-notebook/core.wasm','[data-cloud-scene="title"]',['arcade/cloud-notebook/COPYING.txt','arcade/cloud-notebook/SOURCE.txt','arcade/cloud-notebook/BUILD.txt']],
  ['shadow','arcade/komorebi-shadow-press/core.wasm','[data-shadow-scene="title"]',['arcade/komorebi-shadow-press/COPYING.txt','arcade/komorebi-shadow-press/SOURCE.txt','arcade/komorebi-shadow-press/BUILD.txt']],
  ['ribbon','arcade/ribbon-duet/core.wasm','[data-duet-scene="title"]',['arcade/ribbon-duet/COPYING.txt','arcade/ribbon-duet/SOURCE.txt','arcade/ribbon-duet/BUILD.txt']],
  ['acorn','arcade/acorn-loop-catcher/core.wasm','[data-acorn-scene="title"]',['arcade/acorn-loop-catcher/COPYING.txt','arcade/acorn-loop-catcher/SOURCE.txt','arcade/acorn-loop-catcher/BUILD.txt']],
  ['ledger','arcade/orbit-ledger/core.wasm','[data-ledger-scene="title"]',['arcade/orbit-ledger/COPYING.txt','arcade/orbit-ledger/SOURCE.txt','arcade/orbit-ledger/BUILD.txt']],
  ['tailwind','arcade/tailwind-handoff-lab/core.wasm','[data-tailwind-scene="title"]',['arcade/tailwind-handoff-lab/COPYING.txt','arcade/tailwind-handoff-lab/SOURCE.txt','arcade/tailwind-handoff-lab/BUILD.txt']],
  ['canal','arcade/canal-colorworks/core.wasm','[data-canal-scene="title"]',['arcade/canal-colorworks/COPYING.txt','arcade/canal-colorworks/SOURCE.txt','arcade/canal-colorworks/BUILD.txt']],
  ['prism','arcade/prism-seal-bench/core.wasm','[data-prism-scene="title"]',['arcade/prism-seal-bench/COPYING.txt','arcade/prism-seal-bench/SOURCE.txt','arcade/prism-seal-bench/BUILD.txt']],
  ['dawn','arcade/overnight-gear-courier/core.wasm','[data-dawn-scene="cover"]',['arcade/overnight-gear-courier/COPYING.txt','arcade/overnight-gear-courier/SOURCE.txt','arcade/overnight-gear-courier/BUILD.txt']],
  ['memory-post','arcade/starlight-memory-post/core.wasm','[data-smp-scene="title"]',['arcade/starlight-memory-post/COPYING.txt','arcade/starlight-memory-post/SOURCE.txt','arcade/starlight-memory-post/BUILD.txt']],
  ['phase-rail','arcade/phase-rail-workshop/core.wasm','[data-ph-scene="cover"]',['arcade/phase-rail-workshop/COPYING.txt','arcade/phase-rail-workshop/SOURCE.txt','arcade/phase-rail-workshop/BUILD.txt']],
  ['sunbeam','arcade/sunbeam-sums/core.wasm','[data-sun-scene="title"]',['arcade/sunbeam-sums/COPYING.txt','arcade/sunbeam-sums/SOURCE.txt','arcade/sunbeam-sums/BUILD.txt']],
  ['windward','arcade/windward-ring-flight/core.wasm','[data-wind-scene="cover"]',['arcade/windward-ring-flight/COPYING.txt','arcade/windward-ring-flight/SOURCE.txt','arcade/windward-ring-flight/BUILD.txt']],
  ['snowline','arcade/snowline-repair-cart/core.wasm','[data-snow-scene="cover"]',['arcade/snowline-repair-cart/COPYING.txt','arcade/snowline-repair-cart/SOURCE.txt','arcade/snowline-repair-cart/BUILD.txt','arcade/snowline-repair-cart/NOTICE.txt']],
  ['klondike','arcade/pocket-klondike-workshop/core.wasm','[data-kc-phase="0"]',['arcade/pocket-klondike-workshop/COPYING.txt','arcade/pocket-klondike-workshop/SOURCE.txt','arcade/pocket-klondike-workshop/BUILD.txt']],
  ['arc','arcade/clockwork-arc-lab/core.wasm','[data-arc-scene="cover"]',['arcade/clockwork-arc-lab/COPYING.txt','arcade/clockwork-arc-lab/SOURCE.txt','arcade/clockwork-arc-lab/BUILD.txt']],
  ['letterpress','arcade/letterpress-paths/core.wasm','[data-post-scene="cover"]',['arcade/letterpress-paths/COPYING.txt','arcade/letterpress-paths/SOURCE.txt','arcade/letterpress-paths/BUILD.txt']],
  ['rook','arcade/little-rook-studio/core.wasm','[data-lr-phase="0"]',['arcade/little-rook-studio/COPYING.txt','arcade/little-rook-studio/SOURCE.txt','arcade/little-rook-studio/BUILD.txt']],
  ['bangi','arcade/bangi-star-seeds/core.wasm','[data-bg-phase="0"]',['arcade/bangi-star-seeds/COPYING.txt','arcade/bangi-star-seeds/SOURCE.txt','arcade/bangi-star-seeds/BUILD.txt']],
  ['spark','arcade/spark-chime-school/core.wasm','[data-spark-scene="cover"]',['arcade/spark-chime-school/COPYING.txt','arcade/spark-chime-school/SOURCE.txt','arcade/spark-chime-school/BUILD.txt']],
  ['starlamp','arcade/starlamp-beat-lab/core.wasm','[data-beat-scene="cover"]',['arcade/starlamp-beat-lab/COPYING.txt','arcade/starlamp-beat-lab/SOURCE.txt','arcade/starlamp-beat-lab/BUILD.txt']],
  ['hashi','arcade/hashi-star-waterway/core.wasm','[data-hs-phase="0"]',['arcade/hashi-star-waterway/COPYING.txt','arcade/hashi-star-waterway/SOURCE.txt','arcade/hashi-star-waterway/BUILD.txt']],
  ['catacomb','arcade/catacomb-archive/core.wasm','[data-archive-scene="cover"]',['arcade/catacomb-archive/COPYING.txt','arcade/catacomb-archive/SOURCE.txt','arcade/catacomb-archive/BUILD.txt']],
  ['rift','arcade/rift-glowlane/core.wasm','[data-rift-scene="cover"]',['arcade/rift-glowlane/COPYING.txt','arcade/rift-glowlane/SOURCE.txt','arcade/rift-glowlane/BUILD.txt']],
  ['canopy','arcade/mystic-balloon-canopy-lab/core.wasm','[data-mb-phase="0"]',['arcade/mystic-balloon-canopy-lab/COPYING.txt','arcade/mystic-balloon-canopy-lab/SOURCE.txt','arcade/mystic-balloon-canopy-lab/BUILD.txt']],
  ['whist','arcade/german-whist-lantern-library/core.wasm','[data-whist-ready="true"]',['arcade/german-whist-lantern-library/COPYING.txt','arcade/german-whist-lantern-library/SOURCE.txt','arcade/german-whist-lantern-library/BUILD.txt']],
 ['sirene','arcade/sirene-tide-lantern/core.wasm','[data-tide-scene="cover"]',['arcade/sirene-tide-lantern/COPYING.txt','arcade/sirene-tide-lantern/SOURCE.txt','arcade/sirene-tide-lantern/BUILD.txt']],
  ['escaper','arcade/escaper-droid-mirror-archive/core.wasm','[data-ed-phase="0"]',['arcade/escaper-droid-mirror-archive/COPYING.txt','arcade/escaper-droid-mirror-archive/SOURCE.txt','arcade/escaper-droid-mirror-archive/BUILD.txt']],
  ['fourlights','arcade/fantasy-rampage-four-lights/core.wasm','[data-four-lights-scene="cover"]',['arcade/fantasy-rampage-four-lights/COPYING.txt','arcade/fantasy-rampage-four-lights/SOURCE.txt','arcade/fantasy-rampage-four-lights/BUILD.txt']],
  ['microtd','arcade/microtd-garden-lab/core.wasm','[data-micro-phase="0"]',['arcade/microtd-garden-lab/COPYING.txt','arcade/microtd-garden-lab/SOURCE.txt','arcade/microtd-garden-lab/BUILD.txt']],
  ['ardubuggy','arcade/ardubuggy-lunar-relay/core.wasm','[data-ab-phase="0"]',['arcade/ardubuggy-lunar-relay/COPYING.txt','arcade/ardubuggy-lunar-relay/SOURCE.txt','arcade/ardubuggy-lunar-relay/BUILD.txt']],
  ['banana','arcade/banana-rocker-balance/core.wasm','[data-balance-scene="cover"]',['arcade/banana-rocker-balance/COPYING.txt','arcade/banana-rocker-balance/SOURCE.txt','arcade/banana-rocker-balance/BUILD.txt']],
  ['starvault','arcade/ardudemon-starvault/core.wasm','[data-starvault-scene="cover"]',['arcade/ardudemon-starvault/COPYING.txt','arcade/ardudemon-starvault/SOURCE.txt','arcade/ardudemon-starvault/BUILD.txt']],
  ['octet','arcade/octet-night-pilot/core.wasm','[data-oc-phase="0"]',['arcade/octet-night-pilot/COPYING.txt','arcade/octet-night-pilot/SOURCE.txt','arcade/octet-night-pilot/BUILD.txt']],
  ['lagunita','arcade/lagunita-lakeshore/core.wasm','[data-lake-phase="0"]',['arcade/lagunita-lakeshore/COPYING.txt','arcade/lagunita-lakeshore/SOURCE.txt','arcade/lagunita-lakeshore/BUILD.txt']],
  ['undertow','arcade/undertow-beacon/core.wasm','[data-undertow-scene="cover"]',['arcade/undertow-beacon/COPYING.txt','arcade/undertow-beacon/SOURCE.txt','arcade/undertow-beacon/BUILD.txt']],
  ['tackle','arcade/tackle-box-pilot/core.wasm','[data-tk-phase="0"]',['arcade/tackle-box-pilot/COPYING.txt','arcade/tackle-box-pilot/SOURCE.txt','arcade/tackle-box-pilot/BUILD.txt']],
  ['jumpboy','arcade/jump-boy-2/core.wasm','[data-jb2-scene="cover"]',['arcade/jump-boy-2/COPYING.txt','arcade/jump-boy-2/SOURCE.txt','arcade/jump-boy-2/BUILD.txt']],
 ['dazzle','arcade/dazzle-glasswind/core.wasm','[data-daz-phase="0"]',['arcade/dazzle-glasswind/COPYING.txt','arcade/dazzle-glasswind/SOURCE.txt','arcade/dazzle-glasswind/BUILD.txt']],
  ['peg','arcade/star-peg-solitaire/core.wasm','[data-peg-phase="0"]',['arcade/star-peg-solitaire/COPYING.txt','arcade/star-peg-solitaire/SOURCE.txt','arcade/star-peg-solitaire/BUILD.txt']],
  ['mosaic','arcade/tiles-mosaic/core.wasm','[data-mosaic-scene="cover"]',['arcade/tiles-mosaic/COPYING.txt','arcade/tiles-mosaic/SOURCE.txt','arcade/tiles-mosaic/BUILD.txt']],
 ['specimen','arcade/go-home-specimen-lab/core.wasm','[data-goh-phase="0"]',['arcade/go-home-specimen-lab/COPYING.txt','arcade/go-home-specimen-lab/SOURCE.txt','arcade/go-home-specimen-lab/BUILD.txt']],
  ['incher','arcade/incher/core.wasm','[data-incher-scene="cover"]',['arcade/incher/COPYING.txt','arcade/incher/SOURCE.txt']],
 ['stellar','arcade/stellar-impact/core.wasm','[data-stellar-page="cover"]',['arcade/stellar-impact/COPYING.txt','arcade/stellar-impact/SOURCE.txt']],
  ['floor','arcade/floor-fall-pilot/core.wasm','[data-floor-phase="0"]',['arcade/floor-fall-pilot/LICENSE.txt','arcade/floor-fall-pilot/SOURCE.txt','arcade/floor-fall-pilot/BUILD.txt']],
  ['packer','arcade/santas-happy-little-packer/core.wasm','[data-packer-page="cover"]',['arcade/santas-happy-little-packer/COPYING.txt','arcade/santas-happy-little-packer/SOURCE.txt']],
  ['ring','arcade/ring-puzzle-pilot/core.wasm','[data-ring-phase="0"]',['arcade/ring-puzzle-pilot/COPYING.txt']],
  ['hockey','arcade/reverse-mermaid-hockey/core.wasm','[data-hockey-page="cover"]',['arcade/reverse-mermaid-hockey/COPYING.txt','arcade/reverse-mermaid-hockey/SOURCE.txt']],
  ['knight','arcade/knight-move-pilot/core.wasm','[data-knight-phase="0"]',['arcade/knight-move-pilot/COPYING.txt']],
  ['montana','arcade/montana/core.wasm','[data-mt-mode="title"]',['licenses/frank-van-de-ven-montana-MIT.txt','arcade/montana/SOURCE.txt']],
  ['pocketchi','arcade/pocketchi-pilot/core.wasm','[data-pocketchi-phase="0"]',['arcade/pocketchi-pilot/COPYING.txt','arcade/pocketchi-pilot/SOURCE.txt']],
  ['skiing','arcade/ardu-skiing/core.wasm','[data-sk-mode="title"]',['licenses/frank-van-de-ven-ardu-skiing-MIT.txt','arcade/ardu-skiing/SOURCE.txt']],
  ['logix','arcade/logix-pilot/core.wasm','[data-logix-phase="0"]',['arcade/logix-pilot/COPYING.txt','arcade/logix-pilot/SOURCE.txt']],
  ['greenhouse', 'arcade/laser-maze/core.wasm', '[data-lg-phase="ready"]', ['licenses/frank-van-de-ven-laser-maze-MIT.txt','arcade/laser-maze/SOURCE.txt']],
  ['starcross', 'arcade/starcross-pilot/core.wasm', '[data-starcross-phase="0"]', ['arcade/starcross-pilot/COPYING.txt','arcade/starcross-pilot/SOURCE.txt']],
  ['rally', 'arcade/ardu-racer/core.wasm', '[data-ar-mode="intro"]', ['licenses/tony-mamacos-ardu-racer-MIT.txt','arcade/ardu-racer/SOURCE.txt']],
  ['maze', 'arcade/maze-rider/core.wasm', '[data-mr-phase="title"]', ['licenses/freezingsnail-maze-rider-MIT.txt','arcade/maze-rider/SOURCE.txt']],
  ['joinery', 'arcade/joinery-pilot/core.wasm', '[data-joinery-phase="0"]', ['arcade/joinery-pilot/COPYING.txt','arcade/joinery-pilot/SOURCE.txt']],
  ['cloud', 'arcade/cloudgarden-pilot/core.wasm', '[data-cloudgarden-phase="0"]', ['arcade/cloudgarden-pilot/COPYING.txt','arcade/cloudgarden-pilot/SOURCE.txt']],
  ['rooftop', 'arcade/rooftop-rescue/core.wasm', '[data-rr-phase="ready"]', ['licenses/bert-veer-rooftop-rescue-MIT.txt','arcade/rooftop-rescue/SOURCE.txt']],
  ['flappy', 'arcade/flappy-ball/core.wasm', '[data-fb="ready"]', ['licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt']],
  ['pawn', 'arcade/pawn-path/core.wasm', '[data-pp="title"]', ['licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt']],
  ['water', 'arcade/waterline-pilot/core.wasm', '[data-waterline-phase="0"]', ['arcade/waterline-pilot/COPYING.txt','arcade/waterline-pilot/SOURCE.txt']],
  ['hopper', 'arcade/hopper-pilot/core.wasm', '[data-spire-ready="true"]', [
    'arcade/hopper-pilot/COPYING.txt','arcade/hopper-pilot/SOURCE.txt',
  ]],
  ['hollow', 'arcade/hollow-pilot/core.wasm', '[data-hollow-ready="true"]', [
    'arcade/hollow-pilot/COPYING.txt','arcade/hollow-pilot/SOURCE.txt',
  ]],
  ['breakout', 'arcade/breakout-v/core.wasm', '[data-bv-phase="ready"]', [
    'licenses/boochow-breakout-v-MIT.txt',
  ]],
];

try {
  // The production output supplies WASMs and notices; compile only the entry
  // fixture independently so discovery need not be spoofed in the actual app.
  await writeFile(html, '<!doctype html><html><meta name="viewport" content="width=device-width"><div id="root"></div><script type="module" src="./'+entry+'"></script></html>');
  await writeFile(entry, [
    "import React from 'react';",
    "import {createRoot} from 'react-dom/client';",
    "import {SpirePilot} from './src/mini-games/after-school-rush/pocket/spire/SpirePilot';",
    "import {HollowPilot} from './src/mini-games/after-school-rush/pocket/hollow/HollowPilot';",
    "import BreakoutVPilot from './src/mini-games/after-school-rush/pocket/breakout-v/BreakoutVPilot';",
    "import FlappyBallPilot from './src/mini-games/after-school-rush/pocket/flappy-ball/FlappyBallPilot';",
    "import PawnPathPilot from './src/mini-games/after-school-rush/pocket/pawn-path/PawnPathPilot';",
    "import {WaterlinePilot} from './src/mini-games/after-school-rush/pocket/waterline/WaterlinePilot';",
    "import {CloudGardenPilot} from './src/mini-games/after-school-rush/pocket/cloudgarden/CloudGardenPilot';",
    "import RooftopRescuePilot from './src/mini-games/after-school-rush/pocket/rooftop-rescue/RooftopRescuePilot';",
    "import MazeRiderPilot from './src/mini-games/after-school-rush/pocket/maze-rider/MazeRiderPilot';",
    "import {JoineryPilot} from './src/mini-games/after-school-rush/pocket/joinery/JoineryPilot';",
    "import LightGreenhousePilot from './src/mini-games/after-school-rush/pocket/laser-maze/LightGreenhousePilot';",
    "import {StarCrossPilot} from './src/mini-games/after-school-rush/pocket/starcross/StarCrossPilot';",
    "import ResearchRallyPilot from './src/mini-games/after-school-rush/pocket/ardu-racer/ResearchRallyPilot';",
    "import MontanaStudyPilot from './src/mini-games/after-school-rush/pocket/montana/MontanaStudyPilot';",
    "import ArduSkiingPilot from './src/mini-games/after-school-rush/pocket/ardu-skiing/ArduSkiingPilot';",
    "import {LagunitaLakeshore} from './src/mini-games/after-school-rush/pocket/lagunita-lakeshore/LagunitaLakeshore';",
    "import {BuckClockwork} from './src/mini-games/after-school-rush/pocket/buck-clockwork/BuckClockwork';",
    "import {TrollyFishPilot} from './src/mini-games/after-school-rush/pocket/trolly-fish/TrollyFishPilot';",
    "import {DownDraftShaft} from './src/mini-games/after-school-rush/pocket/downdraft-shaft/DownDraftShaft';",
    "import {PixelPortalPilot} from './src/mini-games/after-school-rush/pocket/pixelportal/PixelPortalPilot';",
    "import {JelliBoiPilot} from './src/mini-games/after-school-rush/pocket/jelliboi/JelliBoiPilot';",
    "import {FastAuroraCircuitPilot} from './src/mini-games/after-school-rush/pocket/fast-aurora-circuit/FastAuroraCircuitPilot';",
    "import {FarkleClassroomDice} from './src/mini-games/after-school-rush/pocket/farkle-classroom-dice/FarkleClassroomDice';",
    "import {PoopPanicPuddlePark} from './src/mini-games/after-school-rush/pocket/poop-panic-puddle-park/PoopPanicPuddlePark';",
    "import {HashiStarWaterwayPilot} from './src/mini-games/after-school-rush/pocket/hashi-star-waterway/HashiStarWaterwayPilot';",
    "import {ShadowBreezeMail} from './src/mini-games/after-school-rush/pocket/shadow-breeze-mail/ShadowBreezeMail';",
    "import {StarlampBeatLab} from './src/mini-games/after-school-rush/pocket/starlamp-beat-lab/StarlampBeatLab';",
    "import {RainGardenRelay} from './src/mini-games/after-school-rush/pocket/rain-garden-relay/RainGardenRelay';",
    "import {SatelliteRelay} from './src/mini-games/after-school-rush/pocket/satellite-relay/SatelliteRelay';",
    "import {MoonlightMiniPutt} from './src/mini-games/after-school-rush/pocket/moonlight-mini-putt/MoonlightMiniPutt';",
    "import {LanternCircuitCourier} from './src/mini-games/after-school-rush/pocket/lantern-circuit/LanternCircuitCourier';",
    "import {ObservatoryLensMatch} from './src/mini-games/after-school-rush/pocket/observatory-lens/ObservatoryLensMatch';",
    "import {FrostglassTwinDock} from './src/mini-games/after-school-rush/pocket/frostglass-twin-dock/FrostglassTwinDock';",
    "import {QuietMoonLanding} from './src/mini-games/after-school-rush/pocket/quiet-moon-landing/QuietMoonLanding';",
    "import {KittenBalloonRelay} from './src/mini-games/after-school-rush/pocket/kitten-balloon-relay/KittenBalloonRelay';",
    "import {StarNumberGrid} from './src/mini-games/after-school-rush/pocket/star-number-grid/StarNumberGrid';",
    "import {PrismImprintHall} from './src/mini-games/after-school-rush/pocket/prism-imprint-hall/PrismImprintHall';",
    "import {DuskAviaryGuide} from './src/mini-games/after-school-rush/pocket/dusk-aviary-guide/DuskAviaryGuide';",
    "import {SunsetTesseraeBox} from './src/mini-games/after-school-rush/pocket/sunset-tesserae-box/SunsetTesseraeBox';",
    "import {LivewireLantern} from './src/mini-games/after-school-rush/pocket/livewire-lantern/LivewireLantern';",
    "import {EbbtideLockSurvey} from './src/mini-games/after-school-rush/pocket/ebbtide-lock-survey/EbbtideLockSurvey';",
    "import {SplitFootwork} from './src/mini-games/after-school-rush/pocket/split-footwork/SplitFootwork';",
    "import {AutomatonPostcardSlide} from './src/mini-games/after-school-rush/pocket/automaton-postcard-slide/AutomatonPostcardSlide';",
    "import {MistCanopyLab} from './src/mini-games/after-school-rush/pocket/mist-canopy-lab/MistCanopyLab';",
    "import {FoldAtlasCircuit} from './src/mini-games/after-school-rush/pocket/fold-atlas-circuit/FoldAtlasCircuit';",
    "import {SunpatchNapNook} from './src/mini-games/after-school-rush/pocket/sunpatch-nap-nook/SunpatchNapNook';",
    "import {MarketTrioConveyor} from './src/mini-games/after-school-rush/pocket/market-trio-conveyor/MarketTrioConveyor';",
    "import {WarpShuttleSprint} from './src/mini-games/after-school-rush/pocket/warp-shuttle-sprint/WarpShuttleSprint';",
    "import {MosslightBreathSurvey} from './src/mini-games/after-school-rush/pocket/mosslight-breath-survey/MosslightBreathSurvey';",
    "import {SunbeamCrossingGuide} from './src/mini-games/after-school-rush/pocket/sunbeam-crossing-guide/SunbeamCrossingGuide';",
    "import {KanaTrailTickets} from './src/mini-games/after-school-rush/pocket/kana-trail-tickets/KanaTrailTickets';",
    "import {WindowlightPhotoRun} from './src/mini-games/after-school-rush/pocket/windowlight-photo-run/WindowlightPhotoRun';",
    "import {RidgeRopePartners} from './src/mini-games/after-school-rush/pocket/ridge-rope-partners/RidgeRopePartners';",
    "import {ArcanePanelBowl} from './src/mini-games/after-school-rush/pocket/arcane-panel-bowl/ArcanePanelBowl';",
    "import {ArrowLiftCourier} from './src/mini-games/after-school-rush/pocket/arrow-lift-courier/ArrowLiftCourier';",
    "import {PolarisCoilFerry} from './src/mini-games/after-school-rush/pocket/polaris-coil-ferry/PolarisCoilFerry';",
    "import {MoonshadeClearanceHall} from './src/mini-games/after-school-rush/pocket/moonshade-clearance-hall/MoonshadeClearanceHall';",
    "import {StarhouseLiftKeeper} from './src/mini-games/after-school-rush/pocket/starhouse-lift-keeper/StarhouseLiftKeeper';",
    "import {GlazeStampGuild} from './src/mini-games/after-school-rush/pocket/glaze-stamp-guild/GlazeStampGuild';",
    "import {EchoDialReceiver} from './src/mini-games/after-school-rush/pocket/echo-dial-receiver/EchoDialReceiver';",
    "import {SaltwindBarterPorts} from './src/mini-games/after-school-rush/pocket/saltwind-barter-ports/SaltwindBarterPorts';",
    "import {SpecimenScaleBench} from './src/mini-games/after-school-rush/pocket/specimen-scale-bench/SpecimenScaleBench';",
    "import {SunbeamMarbleWorks} from './src/mini-games/after-school-rush/pocket/sunbeam-marble-works/SunbeamMarbleWorks';",
    "import {CompassTurnObservatory} from './src/mini-games/after-school-rush/pocket/compass-turn-observatory/CompassTurnObservatory';",
    "import {StarLanternEscort} from './src/mini-games/after-school-rush/pocket/star-lantern-escort/StarLanternEscort';",
    "import {ThermalSpecimenTrail} from './src/mini-games/after-school-rush/pocket/thermal-specimen-trail/ThermalSpecimenTrail';",
    "import {PaperwingFormation} from './src/mini-games/after-school-rush/pocket/paperwing-formation/PaperwingFormation';",
    "import {IcicleTrayKeeper} from './src/mini-games/after-school-rush/pocket/icicle-tray-keeper/IcicleTrayKeeper';",
    "import {CampusCartSurvey} from './src/mini-games/after-school-rush/pocket/campus-cart-survey/CampusCartSurvey';",
    "import {ConstellationJunction} from './src/mini-games/after-school-rush/pocket/constellation-junction/ConstellationJunction';",
    "import {PulseRailObservatory} from './src/mini-games/after-school-rush/pocket/pulse-rail-observatory/PulseRailObservatory';",
    "import {TraitSortingDesk} from './src/mini-games/after-school-rush/pocket/trait-sorting-desk/TraitSortingDesk';",
    "import {BeatstampWorkshop} from './src/mini-games/after-school-rush/pocket/beatstamp-workshop/BeatstampWorkshop';",
    "import {ShadowWindowSurvey} from './src/mini-games/after-school-rush/pocket/shadow-window-survey/ShadowWindowSurvey';",
    "import {WaterStopHatches} from './src/mini-games/after-school-rush/pocket/water-stop-hatches/WaterStopHatches';",
    "import {WhiteStairModelRoom} from './src/mini-games/after-school-rush/pocket/white-stair-model-room/WhiteStairModelRoom';",
    "import {ReflectionClubRelay} from './src/mini-games/after-school-rush/pocket/reflection-club-relay/ReflectionClubRelay';",
    "import {ClimateTrayLab} from './src/mini-games/after-school-rush/pocket/climate-tray-lab/ClimateTrayLab';",
    "import {WashiCreaseCourier} from './src/mini-games/after-school-rush/pocket/washi-crease-courier/WashiCreaseCourier';",
    "import FanDoorConservatory from './src/mini-games/after-school-rush/pocket/fan-door-conservatory/FanDoorConservatory';",
    "import {CloudHeightControl} from './src/mini-games/after-school-rush/pocket/cloud-height-control/CloudHeightControl';",
    "import {GreenhouseSwitchCarts} from './src/mini-games/after-school-rush/pocket/greenhouse-switch-carts/GreenhouseSwitchCarts';",
    "import {SkybridgeSortSprint} from './src/mini-games/after-school-rush/pocket/skybridge-sort-sprint/SkybridgeSortSprint';",
    "import {WordSpecimens} from './src/mini-games/after-school-rush/pocket/word-specimens/WordSpecimens';",
    "import {KomorebiClinic} from './src/mini-games/after-school-rush/pocket/komorebi-clinic/KomorebiClinic';",
    "import {GearRescue} from './src/mini-games/after-school-rush/pocket/gear-rescue/GearRescue';",
    "import {WindtunnelWeatherCourier} from './src/mini-games/after-school-rush/pocket/windtunnel-weather-courier/WindtunnelWeatherCourier';",
    "import {WallGlowSkating} from './src/mini-games/after-school-rush/pocket/wall-glow-skating/WallGlowSkating';",
    "import {DisplayShelf} from './src/mini-games/after-school-rush/pocket/display-shelf/DisplayShelf';",
    "import {WaterLabPulseLine} from './src/mini-games/after-school-rush/pocket/waterlab-pulse-line/WaterLabPulseLine';",
    "import {ArtSupplyLot} from './src/mini-games/after-school-rush/pocket/art-supply-lot/ArtSupplyLot';",
    "import {ChalkDriftRelay} from './src/mini-games/after-school-rush/pocket/chalk-drift-relay/ChalkDriftRelay';",
    "import {ForklineRally} from './src/mini-games/after-school-rush/pocket/forkline-rally/ForklineRally';",
    "import {StarlitParcelDeck} from './src/mini-games/after-school-rush/pocket/starlit-parcel-deck/StarlitParcelDeck';",
    "import {LanternBracketLab} from './src/mini-games/after-school-rush/pocket/lantern-bracket-lab/LanternBracketLab';",
    "import {WordWindowArchive} from './src/mini-games/after-school-rush/pocket/word-window-archive/WordWindowArchive';",
    "import {CloudNotebook} from './src/mini-games/after-school-rush/pocket/cloud-notebook/CloudNotebook';",
    "import {KomorebiShadowPress} from './src/mini-games/after-school-rush/pocket/komorebi-shadow-press/KomorebiShadowPress';",
    "import {RibbonDuet} from './src/mini-games/after-school-rush/pocket/ribbon-duet/RibbonDuet';",
    "import {AcornLoopCatcher} from './src/mini-games/after-school-rush/pocket/acorn-loop-catcher/AcornLoopCatcher';",
    "import {OrbitLedger} from './src/mini-games/after-school-rush/pocket/orbit-ledger/OrbitLedger';",
    "import {TailwindHandoffLab} from './src/mini-games/after-school-rush/pocket/tailwind-handoff-lab/TailwindHandoffLab';",
    "import {CanalColorworks} from './src/mini-games/after-school-rush/pocket/canal-colorworks/CanalColorworks';",
    "import {PrismSealBench} from './src/mini-games/after-school-rush/pocket/prism-seal-bench/PrismSealBench';",
    "import {DawnGearCourier} from './src/mini-games/after-school-rush/pocket/overnight-gear-courier/DawnGearCourier';",
    "import {StarlightMemoryPost} from './src/mini-games/after-school-rush/pocket/starlight-memory-post/StarlightMemoryPost';",
    "import {PhaseRailWorkshop} from './src/mini-games/after-school-rush/pocket/phase-rail-workshop/PhaseRailWorkshop';",
    "import {SunbeamSums} from './src/mini-games/after-school-rush/pocket/sunbeam-sums/SunbeamSums';",
    "import {WindwardRingFlight} from './src/mini-games/after-school-rush/pocket/windward-ring-flight/WindwardRingFlight';",
    "import {SnowlineRepairCart} from './src/mini-games/after-school-rush/pocket/snowline-repair-cart/SnowlineRepairCart';",
    "import {LibraryBookRelay} from './src/mini-games/after-school-rush/pocket/library-book-relay/LibraryBookRelay';",
    "import {KlondikeWorkshopPilot} from './src/mini-games/after-school-rush/pocket/pocket-klondike-workshop/KlondikeWorkshopPilot';",
    "import {ClockworkArcLab} from './src/mini-games/after-school-rush/pocket/clockwork-arc-lab/ClockworkArcLab';",
    "import {LetterpressPaths} from './src/mini-games/after-school-rush/pocket/letterpress-paths/LetterpressPaths';",
    "import {LittleRookStudioPilot} from './src/mini-games/after-school-rush/pocket/little-rook-studio/LittleRookStudioPilot';",
    "import {BangiStarSeedsPilot} from './src/mini-games/after-school-rush/pocket/bangi-star-seeds/BangiStarSeedsPilot';",
    "import {SparkChimeSchool} from './src/mini-games/after-school-rush/pocket/spark-chime-school/SparkChimeSchool';",
    "import {CatacombArchive} from './src/mini-games/after-school-rush/pocket/catacomb-archive/CatacombArchive';",
    "import {RiftGlowlane} from './src/mini-games/after-school-rush/pocket/rift-glowlane/RiftGlowlane';",
    "import {MysticBalloonCanopyPilot} from './src/mini-games/after-school-rush/pocket/mystic-balloon-canopy-lab/MysticBalloonCanopyPilot';",
    "import {GermanWhistLanternLibrary} from './src/mini-games/after-school-rush/pocket/german-whist-lantern-library/GermanWhistLanternLibrary';",
    "import {SireneTideLantern} from './src/mini-games/after-school-rush/pocket/sirene-tide-lantern/SireneTideLantern';",
    "import {EscaperDroidPilot} from './src/mini-games/after-school-rush/pocket/escaper-droid/EscaperDroidPilot';",
    "import {FantasyRampageFourLights} from './src/mini-games/after-school-rush/pocket/fantasy-rampage-four-lights/FantasyRampageFourLights';",
    "import {MicroTdGardenLab} from './src/mini-games/after-school-rush/pocket/microtd-garden-lab/MicroTdGardenLab';",
    "import {ArduBuggyPilot} from './src/mini-games/after-school-rush/pocket/ardubuggy/ArduBuggyPilot';",
    "import {BananaRockerBalance} from './src/mini-games/after-school-rush/pocket/banana-rocker-balance/BananaRockerBalance';",
    "import {ArduDemonStarvault} from './src/mini-games/after-school-rush/pocket/ardudemon-starvault/ArduDemonStarvault';",
    "import {OctetNightPilot} from './src/mini-games/after-school-rush/pocket/octet-night/OctetNightPilot';",
    "import {UndertowBeaconPilot} from './src/mini-games/after-school-rush/pocket/undertow-beacon/UndertowBeaconPilot';",
    "import {TackleBoxPilot} from './src/mini-games/after-school-rush/pocket/tackle-box/TackleBoxPilot';",
    "import {JumpBoy2Pilot} from './src/mini-games/after-school-rush/pocket/jump-boy-2/JumpBoy2Pilot';",
    "import {DazzleGlasswind} from './src/mini-games/after-school-rush/pocket/dazzle-glasswind/DazzleGlasswind';",
    "import {StarPegSolitaire} from './src/mini-games/after-school-rush/pocket/star-peg-solitaire/StarPegSolitaire';",
    "import {TilesMosaicPilot} from './src/mini-games/after-school-rush/pocket/tiles-mosaic/TilesMosaicPilot';",
    "import {GoHomeSpecimenLab} from './src/mini-games/after-school-rush/pocket/go-home-specimen-lab/GoHomeSpecimenLab';",
    "import {IncherPilot} from './src/mini-games/after-school-rush/pocket/incher/IncherPilot';",
    "import {StellarImpactPilot} from './src/mini-games/after-school-rush/pocket/stellar-impact/StellarImpactPilot';",
    "import {FloorFallPilot} from './src/mini-games/after-school-rush/pocket/floor-fall/FloorFallPilot';",
    "import {SantaPackerPilot} from './src/mini-games/after-school-rush/pocket/santas-happy-little-packer/SantaPackerPilot';",
    "import {ReverseMermaidHockeyPilot} from './src/mini-games/after-school-rush/pocket/reverse-mermaid-hockey/ReverseMermaidHockeyPilot';",
    "import {RingPuzzlePilot} from './src/mini-games/after-school-rush/pocket/ring-puzzle/RingPuzzlePilot';",
    "import {KnightMovePilot} from './src/mini-games/after-school-rush/pocket/knight-move/KnightMovePilot';",
    "import LogixPilot from './src/mini-games/after-school-rush/pocket/logix/LogixPilot';",
    "import PocketchiPilot from './src/mini-games/after-school-rush/pocket/pocketchi/PocketchiPilot';",
    "import {PocketDeviceFrame} from './src/mini-games/arduboy/PocketDeviceFrame';",
    "const play=new URLSearchParams(location.search).get('play');",
    "createRoot(document.getElementById('root')!).render(play==='putt'?<MoonlightMiniPutt/>:play==='book-relay'?<LibraryBookRelay/>:play==='lantern'?<LanternCircuitCourier/>:play==='lens'?<ObservatoryLensMatch/>:play==='frost'?<FrostglassTwinDock/>:play==='moonlanding'?<QuietMoonLanding/>:play==='kittenballoon'?<KittenBalloonRelay/>:play==='starnumber'?<StarNumberGrid/>:play==='imprinthall'?<PrismImprintHall/>:play==='duskaviary'?<DuskAviaryGuide/>:play==='tesserae'?<SunsetTesseraeBox/>:play==='livewire'?<LivewireLantern/>:play==='ebbtide'?<EbbtideLockSurvey/>: play==='footwork'?<SplitFootwork/>: play==='postcard'?<AutomatonPostcardSlide/>: play==='mistcanopy'?<MistCanopyLab/>:play==='foldatlas'?<FoldAtlasCircuit/>: play==='sunpatch'?<SunpatchNapNook/>: play==='markettrio'?<MarketTrioConveyor/>: play==='warpshuttle'?<WarpShuttleSprint/>:play==='mosslight'?<MosslightBreathSurvey/>:play==='sunbeamguide'?<SunbeamCrossingGuide/>:play==='kanatrail'?<KanaTrailTickets/>:play==='windowlightphoto'?<WindowlightPhotoRun/>:play==='ridgerope'?<RidgeRopePartners/>:play==='arcanebowl'?<ArcanePanelBowl/>:play==='arrowlift'?<ArrowLiftCourier/>:play==='polariscoil'?<PolarisCoilFerry/>:play==='moonshade'?<MoonshadeClearanceHall/>:play==='starlift'?<StarhouseLiftKeeper/>:play==='glazeguild'?<GlazeStampGuild/>:play==='echodial'?<EchoDialReceiver/>:play==='saltwind'?<SaltwindBarterPorts/>:play==='specimenscale'?<SpecimenScaleBench/>:play==='marbleworks'?<SunbeamMarbleWorks/>:play==='compassturn'?<CompassTurnObservatory/>: play==='starlanternescort'?<StarLanternEscort/>: play==='thermaltrail'?<ThermalSpecimenTrail/>: play==='icicletray'?<IcicleTrayKeeper/>:play==='campuscart'?<CampusCartSurvey/>:play==='constellation'?<ConstellationJunction/>:play==='pulserail'?<PulseRailObservatory/>:play==='traitdesk'?<TraitSortingDesk/>:play==='beatstamp'?<BeatstampWorkshop/>:play==='shadowwindow'?<ShadowWindowSurvey/>:play==='waterhatch'?<WaterStopHatches/>:play==='whitestair'?<WhiteStairModelRoom/>:play==='reflectionrelay'?<ReflectionClubRelay/>:play==='climatetray'?<ClimateTrayLab/>:play==='artsupplylot'?<ArtSupplyLot/>:play==='washi'?<WashiCreaseCourier/>:play==='fandoor'?<FanDoorConservatory/>:play==='cloudheight'?<CloudHeightControl/>:play==='greencarts'?<GreenhouseSwitchCarts/>:play==='skybridge'?<SkybridgeSortSprint/>:play==='wordspecimens'?<WordSpecimens/>:play==='komorebiclinic'?<KomorebiClinic/>:play==='gearrescue'?<GearRescue/>:play==='windtunnel'?<WindtunnelWeatherCourier/>:play==='wallglowskating'?<WallGlowSkating/>:play==='displayshelf'?<DisplayShelf/>:play==='waterlabpulse'?<WaterLabPulseLine/>:play==='paperwing'?<PaperwingFormation/>: play==='chalkdrift'?<ChalkDriftRelay/>:  play==='forkline'?<ForklineRally/>:play==='starlit'?<StarlitParcelDeck/>:play==='bracket'?<LanternBracketLab/>:play==='word'?<WordWindowArchive/>:play==='skybook'?<CloudNotebook/>:play==='shadow'?<KomorebiShadowPress/>:play==='ribbon'?<RibbonDuet/>:play==='acorn'?<AcornLoopCatcher/>:play==='ledger'?<OrbitLedger/>:play==='tailwind'?<TailwindHandoffLab/>:play==='canal'?<CanalColorworks/>:play==='prism'?<PrismSealBench/>:play==='dawn'?<DawnGearCourier/>:play==='memory-post'?<StarlightMemoryPost/>:play==='phase-rail'?<PhaseRailWorkshop/>:play==='sunbeam'?<SunbeamSums/>:play==='windward'?<WindwardRingFlight/>:play==='snowline'?<SnowlineRepairCart/>:play==='klondike'?<KlondikeWorkshopPilot/>:play==='fast'?<FastAuroraCircuitPilot/>:play==='farkle'?<FarkleClassroomDice/>:play==='park'?<PoopPanicPuddlePark/>:play==='hashi'?<HashiStarWaterwayPilot/>:play==='breeze'?<ShadowBreezeMail/>:play==='starlamp'?<StarlampBeatLab/>:play==='rain'?<RainGardenRelay/>:play==='relay'?<SatelliteRelay/>:play==='arc'?<ClockworkArcLab/>:play==='letterpress'?<LetterpressPaths/>:play==='rook'?<LittleRookStudioPilot/>:play==='bangi'?<BangiStarSeedsPilot/>:play==='spark'?<SparkChimeSchool/>:play==='catacomb'?<CatacombArchive/>:play==='rift'?<RiftGlowlane/>:play==='canopy'?<MysticBalloonCanopyPilot/>:play==='whist'?<GermanWhistLanternLibrary/>:play==='sirene'?<SireneTideLantern/>:play==='escaper'?<EscaperDroidPilot/>:play==='fourlights'?<FantasyRampageFourLights renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='microtd'?<MicroTdGardenLab/>:play==='trolly'?<TrollyFishPilot/>:play==='downdraft'?<DownDraftShaft/>:play==='pixelportal'?<PixelPortalPilot/>:play==='buck'?<BuckClockwork/>:play==='jelliboi'?<JelliBoiPilot/>:play==='ardubuggy'?<ArduBuggyPilot/>:play==='banana'?<BananaRockerBalance renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='starvault'?<ArduDemonStarvault renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='octet'?<OctetNightPilot/>:play==='lagunita'?<LagunitaLakeshore/>:play==='undertow'?<UndertowBeaconPilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='tackle'?<TackleBoxPilot/>:play==='jumpboy'?<JumpBoy2Pilot/>:play==='dazzle'?<DazzleGlasswind/>:play==='peg'?<StarPegSolitaire/>:play==='mosaic'?<TilesMosaicPilot/>:play==='specimen'?<GoHomeSpecimenLab/>:play==='incher'?<IncherPilot/>:play==='stellar'?<StellarImpactPilot/>:play==='floor'?<FloorFallPilot/>:play==='packer'?<SantaPackerPilot/>:play==='ring'?<RingPuzzlePilot/>:play==='hockey'?<ReverseMermaidHockeyPilot/>:play==='knight'?<KnightMovePilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='montana'?<MontanaStudyPilot/>:play==='pocketchi'?<PocketchiPilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='skiing'?<ArduSkiingPilot/>:play==='logix'?<LogixPilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='hopper'?<SpirePilot onBack={()=>{}}/>:play==='hollow'?<HollowPilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='water'?<WaterlinePilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='flappy'?<FlappyBallPilot/>:play==='pawn'?<PawnPathPilot/>:play==='cloud'?<CloudGardenPilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='rooftop'?<RooftopRescuePilot/>:play==='maze'?<MazeRiderPilot/>:play==='joinery'?<JoineryPilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:play==='greenhouse'?<LightGreenhousePilot/>:play==='rally'?<ResearchRallyPilot/>:play==='starcross'?<StarCrossPilot renderDevice={props=><PocketDeviceFrame {...props}/>}/>:<BreakoutVPilot/>);",
  ].join('\n'));
  await build({configFile:false,base:'./',publicDir:false,logLevel:'warn',esbuild:{jsx:'automatic'},build:{outDir:scratch,emptyOutDir:false,rollupOptions:{input:html}}});

  const mime={js:'text/javascript',css:'text/css',html:'text/html',wasm:'application/wasm',txt:'text/plain; charset=utf-8'};
  server = createServer(async(req,res) => {
    try {
      const requested = new URL(req.url, 'http://localhost').pathname;
      if (!requested.startsWith(prefix)) { res.writeHead(404).end(); return; }
      const relative = requested.slice(prefix.length);
      const fromDist = dataFiles.has(relative);
      if (!fromDist && relative && !/^assets\/[a-zA-Z0-9_.-]+\.(?:js|css)$/.test(relative)) { res.writeHead(404).end(); return; }
      const file = fromDist ? join(production,relative) : join(scratch,relative || html);
      res.setHeader('Content-Type',mime[(relative || html).split('.').at(-1)]);
      res.end(await readFile(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const host='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  for(const [game,kernel,ready,links] of cases) {
    const page=await browser.newPage();
    const errors=[], kernelRequests=[];
    page.on('pageerror', error=>errors.push(error.message));
    page.on('request',request=>{const path=new URL(request.url()).pathname;if(path.endsWith('.wasm'))kernelRequests.push(path);});
    await page.goto(host+prefix+'?play='+game);
    await page.locator(ready).waitFor({timeout:15000});
    assert.deepEqual(kernelRequests,[prefix+kernel],game+' must request its actual WASM under the Pages base');
    for(const link of links) {
      const actual = (await page.locator('a').evaluateAll(nodes=>nodes.map(node=>node.href))).find(href=>href===host+prefix+link);
      const packageOnlyLicense=(game==='climatetray'||game==='fandoor')&&link.endsWith('/COPYING.txt');
      assert(packageOnlyLicense||actual,game+' local clickable credit missing: '+link);
      const response = await page.request.get(actual??host+prefix+link);
      assert.equal(response.status(),200,actual??link);
      assert((await response.body()).equals(await readFile(join('public',link))),actual+' must return its exact complete notice');
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS production /math-rogue/ WASM and clickable attribution:',game);
  }
} finally {
  await browser?.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  await Promise.all([html,entry,scratch].map(file=>rm(file,{force:true,recursive:true})));
}
