import { startRushMix } from './fixtures/rush-title-navigation.mjs';
import assert from 'node:assert/strict';
import {EXPECTED_RUSH_SHELVES,EXPECTED_RUSH_COUNT} from './fixtures/pocket-native-expectations.mjs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const cache=await mkdtemp(join(tmpdir(),'native-pocket-rush-'));
const output=process.env.QA_OUTPUT;
if(output)await mkdir(output,{recursive:true});
const site='/rush-test';
import {lakeshoreDriver} from './fixtures/lake-rush-browser-driver.mjs';
import {aviaryDriver,aviaryKeys,aviaryTrial} from './fixtures/dusk-aviary-rush-driver.mjs';
import {nookDriver,nookKeys,nookTrial} from './fixtures/sunpatch-nook-rush-driver.mjs';
import {puddleParkDriver} from './fixtures/puddle-park-rush-driver.mjs';
import {octetDriver} from './fixtures/octet-night-rush-browser-driver.mjs';
const cloud='yard/pocket-cloudgarden',pet='yard/pocket-pocketchi',tackle='yard/pocket-tackle-box',lakeshore='yard/pocket-lagunita-lakeshore',octet='yard/pocket-octet-night';
import {rainGardenDriver} from './fixtures/rain-garden-rush-driver.mjs';
const puddle='yard/pocket-poop-panic-puddle-park';
const rain='yard/pocket-rain-garden-relay';
const aviary='yard/pocket-dusk-aviary-guide';
const sunpatch='yard/pocket-sunpatch-nap-nook';
const saved='learning-rogue:licensed-pocket-wave:v1';
const oldValues={
 'learning-rogue:after-school-rush:best:v1':'12345',
 'learning-rogue:after-school-rush:story:v1':'[10,20,30]',
 'learning-rogue-mini-rush-story-encounters-v1':'["gym/retired-fixture"]',
};
const newBest='learning-rogue:pocket-rush:best:v1';
const expected=[
 'roof/hopper-spire-pilot','gym/pocket-breakout-v','lab/pocket-hollow-seeker','roof/pocket-flappy-ball',
 'lab/pocket-waterline','yard/pocket-pawn-path',cloud,'roof/pocket-rooftop-rescue','yard/pocket-maze-rider','lab/pocket-joinery',
 'lab/pocket-light-greenhouse','roof/pocket-starcross','yard/pocket-research-rally',
 'lab/pocket-montana',pet,'gym/pocket-ardu-skiing','lab/pocket-logix','lab/pocket-knight-move','gym/pocket-reverse-mermaid-hockey','lab/pocket-ring-puzzle','lab/pocket-santa-packer','lab/pocket-floor-fall','roof/pocket-stellar-impact','yard/pocket-incher','lab/pocket-go-home-specimen-lab','lab/pocket-tiles-mosaic','lab/pocket-star-peg-solitaire','yard/pocket-dazzle-glasswind','roof/pocket-jump-boy-2',tackle,'lab/pocket-undertow-beacon',lakeshore,octet,'lab/pocket-ardudemon-starvault','yard/pocket-jelliboi-lantern-tide','yard/pocket-buck-clockwork','lab/pocket-pixelportal-tidal-arches','yard/pocket-downdraft-shaft','yard/pocket-trolly-fish-lantern-current',
 'lab/pocket-banana-rocker','yard/pocket-ardubuggy-lunar-relay','lab/pocket-microtd-garden-lab',
 'lab/pocket-fantasy-rampage','lab/pocket-escaper-droid-mirror-archive','yard/pocket-fast-aurora-circuit',
 'yard/pocket-sirene-tide-lantern',
 'lab/pocket-german-whist-lantern-library',
 'lab/pocket-mystic-balloon-canopy-lab',
 'lab/pocket-rift-glowlane',
 'yard/pocket-poop-panic-puddle-park',
 'lab/pocket-farkle-classroom-dice',
 'lab/pocket-catacomb-archive',
 'lab/pocket-hashi-star-waterway',
 'lab/pocket-starlamp-beat-lab',
 'yard/pocket-shadow-breeze-mail',
 'lab/pocket-spark-chime-school',
 'lab/pocket-bangi-star-seeds',
 'lab/pocket-satellite-relay', rain,
 'lab/pocket-little-rook-studio',
 'yard/pocket-letterpress-paths',
 'yard/pocket-clockwork-arc-lab',
 'lab/pocket-klondike-workshop',
 'yard/pocket-snowline-repair-cart',
 'lab/pocket-library-book-relay',
 'gym/pocket-moonlight-mini-putt',
 'yard/pocket-windward-ring-flight',
 'lab/pocket-sunbeam-sums',
 'yard/pocket-phase-rail-workshop',
 'lab/pocket-starlight-memory-post',
 'yard/pocket-dawn-gear-courier',
 'lab/pocket-prism-seal-bench',
 'yard/pocket-lantern-circuit-courier',
 'lab/pocket-canal-colorworks',
 'roof/pocket-observatory-lens-match',
 'lab/pocket-tailwind-handoff-lab',
 'lab/pocket-frostglass-twin-dock',
 'lab/pocket-orbit-ledger',
 'yard/pocket-acorn-loop-catcher',
 'gym/pocket-ribbon-duet',
 'lab/pocket-komorebi-shadow-press',
 'yard/pocket-cloud-notebook',
 'lab/pocket-word-window-archive',
 'lab/pocket-lantern-bracket-lab',
 'yard/pocket-starlit-parcel-deck',
 'yard/pocket-quiet-moon-landing',
 'gym/pocket-kitten-balloon-relay',
 'lab/pocket-star-number-grid',
 'yard/pocket-forkline-rally',
 'yard/pocket-prism-imprint-hall',
 'yard/pocket-dusk-aviary-guide',
 'lab/pocket-sunset-tesserae-box',
 'yard/pocket-livewire-lantern',
 'yard/pocket-ebbtide-lock-survey',
 'gym/pocket-split-footwork',
 'lab/pocket-automaton-postcard-slide',
 'yard/pocket-mist-canopy-lab',
 'yard/pocket-fold-atlas-circuit',
 'yard/pocket-sunpatch-nap-nook',
 'lab/pocket-market-trio-conveyor',
 'yard/pocket-warp-shuttle-sprint',
 "yard/pocket-mosslight-breath-survey",
 "yard/pocket-sunbeam-crossing-guide",
 "lab/pocket-kana-trail-tickets",
 "yard/pocket-windowlight-photo-run",
 "yard/pocket-ridge-rope-partners",
 "gym/pocket-arcane-panel-bowl",
 "lab/pocket-arrow-lift-courier",
 "yard/pocket-polaris-coil-ferry",
 "yard/pocket-moonshade-clearance-hall",
 "yard/pocket-starhouse-lift-keeper",
 "lab/pocket-glaze-stamp-guild",
 "yard/pocket-echo-dial-receiver",
 "yard/pocket-saltwind-barter-ports",
 "yard/pocket-specimen-scale-bench",
 "lab/pocket-sunbeam-marble-works",
 "yard/pocket-chalk-drift-relay",
 "yard/pocket-compass-turn-observatory",
 "yard/pocket-star-lantern-escort",
 "lab/pocket-thermal-specimen-trail",
 "yard/pocket-paperwing-formation",
 "yard/pocket-icicle-tray-keeper",
 "yard/pocket-campus-cart-survey",
 "lab/pocket-constellation-junction",
 "yard/pocket-pulse-rail-observatory",
 "lab/pocket-trait-sorting-desk",
 "yard/pocket-beatstamp-workshop",
 "lab/pocket-shadow-window-survey",
 "yard/pocket-water-stop-hatches",
 "yard/pocket-white-stair-model-room",
 "gym/pocket-reflection-club-relay",
 "yard/pocket-climate-tray-lab",
 "lab/pocket-art-supply-lot",
 "lab/pocket-washi-crease-courier",
 "lab/pocket-fan-door-conservatory",
 "lab/pocket-cloud-height-control",
 "yard/pocket-greenhouse-switch-carts",
 "yard/pocket-skybridge-sort-sprint",
 "lab/pocket-word-specimens",
 "yard/pocket-komorebi-clinic",
 "yard/pocket-gear-rescue",
 "yard/pocket-windtunnel-weather-courier",
 "gym/pocket-wall-glow-skating",
 "lab/pocket-display-shelf",
 "lab/pocket-waterlab-pulse-line",
 "lab/pocket-microcheckers-crown-path",
 "yard/pocket-single-ennead-starcard",
 "yard/pocket-love-rush-heart-courier",
 "lab/pocket-cyber-symbol-grid",
 "lab/pocket-tres-number-tile-merge",
 "yard/pocket-obs-pulse-reversal",
 "yard/pocket-bridge-builder-skyway",
 "yard/pocket-keykat-it-uptime-desk",
 "lab/pocket-leword-vocabulary",
 "lab/pocket-tictaccurly-star-lines",
 "yard/pocket-bounce-gravity-observatory",
 "lab/pocket-crate-terrace-workshop",
 "lab/pocket-pipes-starlight-conduit",
 "gym/pocket-lift-pulse-relay",
 "lab/pocket-nightlight-inspection",
 "lab/pocket-crystal-drift",
 "lab/pocket-prism-ball-lab",
 "lab/pocket-newblocks-atelier-rows",
 "yard/pocket-seed-train-observatory",
 "lab/pocket-keyway-archive",
 "yard/pocket-dewdrop-colony",
 "lab/pocket-microcity-campus-grid",
 "yard/pocket-lantern-shelter",
 "lab/pocket-seed-bounce-rescue",
 "roof/pocket-jumping-jack-windgate",
 "lab/pocket-prism-cargo-path",
 "yard/pocket-sky-harvest",
 "yard/pocket-tri-form-relay",
 "yard/pocket-banana-reaper-orchard-bell",
 "yard/pocket-radical-gear-workshop",
 "lab/pocket-alignment-twinstone",
 "lab/pocket-shape-rotation-atelier",
 "lab/pocket-star-sigil-atelier",
 "lab/pocket-size-matters-area-studio",
 "roof/pocket-observatory-balloon",
 "lab/pocket-panfish-observation-tank",
 "yard/pocket-elastic-wheel-lab",
 "roof/pocket-pin-climb-rotary-anchor",
 "lab/pocket-dot-count-mosaic",
 "roof/pocket-swing-cloud-relay",
 "yard/pocket-klein-corridor-trail",
 "lab/pocket-timed-signal-junction",
 "lab/pocket-knight-caravan-crossing",
 "lab/pocket-symmetry-ring-workshop",
 "lab/pocket-dividing-pond-lab",
 "yard/pocket-five-path-blockade",
 "lab/pocket-stair-carry-workshop",
 "yard/pocket-wind-sway-tower-lab",
 "yard/pocket-bit-signal-survey",
 "lab/pocket-dice-stack-archive",
 "yard/pocket-specimen-hoist-workshop",
 "yard/pocket-star-assembly-survey",
 "lab/pocket-soil-link-survey",
 "yard/pocket-restoring-floor-courier",
 "yard/pocket-foliage-observation-album",
 "yard/pocket-trolley-brake-trial",
 "yard/pocket-stack-leap-relay",
 "lab/pocket-hidden-glimmer-survey",
 "lab/pocket-quick-buzz-quiz-meet",
 "lab/pocket-forked-field-notebook",
 "gym/pocket-air-tag-relay",
 "yard/pocket-wall-latch-survey",
 "lab/pocket-two-stage-lab-contest",
 "lab/pocket-perimeter-envelope-archive",
 "lab/pocket-instruction-sorting-desk",
 "yard/pocket-drifting-footbridge-relay",
 "lab/pocket-reopening-corridor-survey",
 "yard/pocket-misfiled-specimen-recovery",
 "lab/pocket-three-line-marker-court",
 "lab/pocket-falling-twin-cluster-lab",
 "lab/pocket-linked-notch-record-race",
 "lab/pocket-hidden-shape-match",
];

const archiveEntries = page => page.locator('[data-asr-library-entry]');
const anonymousCards = page => archiveEntries(page).filter({has:page.locator('.asr-locked-thumb')});
async function requireAnonymous(page, count) {
 const rows=anonymousCards(page);
 assert.equal(await rows.count(),count);
 assert.equal(await rows.locator('img,picture,svg,[data-rush-media],.asr-pocket-byline,a').count(),0);
 assert(await rows.evaluateAll(items=>items.every(b=>b.disabled&&b.getAttribute('data-asr-library-entry')===''&&b.dataset.asrLocked==='true')));
}
const statusClipping=page=>page.locator('[data-asr-library-entry]').evaluateAll(cards=>cards.flatMap(card=>{
 const frame=card.getBoundingClientRect();
 return [...card.querySelectorAll('.asr-pocket-byline,[data-pocket-status]')].filter(node=>{
  const text=node.getBoundingClientRect();
  return text.top<frame.top+2||text.bottom>frame.bottom-2||text.left<frame.left||text.right>frame.right;
 }).map(node=>[card.getAttribute('data-asr-library-entry'),node.textContent]);
}));
// Keep production delivery lazy; decode only the actually visible cards for evidence screenshots.
const decodeFront=async(locator)=>locator.evaluateAll(async images=>{
 const front=images.filter(img=>{const box=img.getBoundingClientRect();return box.width>0&&box.height>0&&box.right>0&&box.left<innerWidth&&box.bottom>0&&box.top<innerHeight;});
 for(const img of front)img.loading='eager';
 await Promise.all(front.map(img=>img.decode()));
 return front.map(img=>({ratio:img.naturalWidth/img.naturalHeight,width:img.getBoundingClientRect().width,height:img.getBoundingClientRect().height}));
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:cache,logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{
  name:'observe-native-clock',enforce:'pre',
  transform(code,id){
   if(id.endsWith('/pocket/cloudgarden/CloudGardenPilot.tsx')){
    const mark='const frame=cloudSnapshot(core);';
    if(!code.includes(mark))throw Error('read-only native observer anchor was removed');
    return code.replace(mark,mark+' Object.assign(window,{__cloudNative:{ticks:frame.ticks,phase:frame.phase,x:frame.x,charges:frame.cloudsLeft,sprouts:frame.sprouts}});');
   }
  },
  configureServer(server){server.middlewares.use(site,async(_req,res)=>{
   res.setHeader('content-type','text/html');
   res.end(await server.transformIndexHtml(site,'<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/after-school-rush.tsx"></script></html>'));
  });},
 }]});
try{
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+site;
 for(const [width,height] of [[320,568],[568,320]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,locale:'ja-JP'});
  await p.goto(url+'?lang=HIRAGANA',{waitUntil:'domcontentloaded',timeout:90_000});
  await p.getByRole('button',{name:'ずかん',exact:true}).tap({timeout:90_000});
  assert.equal(await p.locator('[data-asr-library-entry]').count(),expected.length);
  await requireAnonymous(p,expected.length);
  assert.deepEqual(await statusClipping(p),[],'all kana author and status captions fit '+width+'×'+height);
  const race=p.locator('[data-pocket-genre=race]');
  await race.tap();
  assert.equal(await p.locator('[data-asr-library-entry="yard/pocket-research-rally"]').count(),0);
  await requireAnonymous(p,EXPECTED_RUSH_SHELVES.race.length);
  if(output)await p.screenshot({path:join(output,'pocket-race-kana-'+width+'x'+height+'.png')});
  await p.close();
 }

 const titleDraws=new Set();
 for(const [w,h,touch] of [[1280,800,false],[390,844,true],[844,390,true],[568,320,true]]){
  const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];p.on('pageerror',error=>errors.push(error.message));p.setDefaultTimeout(process.env.QA_TITLE_ONLY==='1'?60_000:18_000);
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await p.addInitScript(old=>{if(!sessionStorage.getItem('test-native-old-save')){
   for(const [key,value] of Object.entries(old))localStorage.setItem(key,value);
   sessionStorage.setItem('test-native-old-save','1');
  }},oldValues);
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90_000});
  const oldBytes=()=>p.evaluate(keys=>Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)])),Object.keys(oldValues));
  const buttons=p.getByRole('button',{name:'図鑑',exact:true});
  const start=p.locator('[data-asr-open-start]');
  const openStart=()=>act(start);
  const act=loc=>touch?loc.tap():loc.click();
  const reach=async(fn,label,max=240)=>{for(let i=0;i<max;i++){if(await fn())return;await p.clock.runFor(25);}throw Error('Never reached '+label);};
  const title=()=>p.getByRole('heading',{name:'ミニゲームラッシュ',exact:true});
  const card=p.locator('[data-asr-library-entry="'+cloud+'"]');
  const cabinet=p.locator('.asr-native-cabinet');
  const host=p.locator('.cloudgarden-pilot');
  const native=()=>p.evaluate(()=>window.__cloudNative);
  const memory=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}').entries??{},saved);
  const goTitle=()=>act(p.getByRole('button',{name:/タイトルへ/}));
  const noLegacy=async()=>assert.equal(await p.locator('.asr-chapter-menu,.asr-action-stage,.asr-original,[data-asr-mode=story],[data-asr-mode=practice]').count(),0);
  await title().waitFor({timeout:90_000});await noLegacy();
  assert.match(await p.locator('.asr-best').innerText(),/0$/,'Old scoring rules are not reported as native personal best');
  assert.deepEqual(await oldBytes(),oldValues);
  assert.equal(await p.getByRole('button',{name:/ストーリー|章一覧|練習/}).count(),0);
  assert.equal(await p.locator('.asr-rush-menu button').count(),3);
  const cover=p.locator('.asr-rush-illustration img');
  await cover.evaluate(img=>img.decode());
  assert.match(await cover.evaluate(img=>img.currentSrc),new RegExp('arduboy-title-'+(w<h?'portrait':'landscape')+'\\.webp$'));
  const strips=p.locator('.asr-title-strip');
  assert.deepEqual(await strips.evaluateAll(rows=>rows.map(row=>[
   row.dataset.scrollDirection,
   getComputedStyle(row.querySelector('.asr-title-strip-track')).animationDirection,
  ])),[['left','alternate'],['right','alternate-reverse']]);
  const titleThumbnails=strips.locator('img');
  assert.equal(await titleThumbnails.count(),32);
  const drawn=await strips.locator('[data-rush-title-shot]').evaluateAll(rows=>rows.map(r=>r.getAttribute('data-rush-title-shot')));
  assert.equal(new Set(drawn).size,32,'no title card repeated in the strip composition');
  assert(drawn.every(id=>expected.includes(id)),'title frames come from the actual licensed roster');
  titleDraws.add(drawn.join('|'));
  assert(await strips.evaluateAll(rows=>rows.every(row=>row.querySelector('.asr-title-strip-track').scrollWidth>=row.clientWidth)),
   'at both alternating ends the panel stays covered');
  assert(await titleThumbnails.evaluateAll(images=>images.every(img=>img.loading==='lazy'&&img.width>0&&/\/gameplay-thumbs\/[^/]+\.webp$/.test(img.getAttribute('src')))),
    'title loads only compact active gameplay thumbnails, with lazy decoding');
  const front=await decodeFront(titleThumbnails);
  assert(front.length>=4&&front.every(img=>img.ratio===2),'visible reel cards each decode at the actual 2:1 resolution');
  await p.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await p.locator('.asr-title-strip-track').first().evaluate(track=>getComputedStyle(track).animationName),'none');
  await p.emulateMedia({reducedMotion:'no-preference'});
  if(output)await p.screenshot({path:join(output,'pocket-title-'+w+'.png')});
  const about=p.getByRole('button',{name:'Arduboyとは'});
  await act(about);
  const dialog=p.getByRole('dialog',{name:'Arduboyとは'});
  await dialog.waitFor();
  assert.equal(await dialog.getByRole('link',{name:'Arduboy公式サイト'}).getAttribute('href'),'https://www.arduboy.com/');
  assert.equal(await dialog.getByRole('link',{name:'作品別の出典・ライセンス'}).count(),1);
  if(w===1280)await p.keyboard.press('Escape');
  else await act(dialog.getByRole('button',{name:'閉じる'}));
  await dialog.waitFor({state:'hidden'});
  assert.deepEqual(await strips.locator('[data-rush-title-shot]').evaluateAll(rows=>rows.map(r=>r.getAttribute('data-rush-title-shot'))),drawn,'no artwork jitter after dialog changes');
  await p.waitForFunction(()=>document.activeElement?.textContent==='Arduboyとは');
  await openStart();
  assert.equal(await p.locator('[data-pocket-stage]').count(),6);
  const starts=await p.locator('[data-pocket-stage],.asr-pocket-title .asr-menu button').evaluateAll(buttons=>buttons.map(b=>{
   const r=b.getBoundingClientRect(), hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
   return [b.getAttribute('data-pocket-stage')??b.textContent,r.height,b.contains(hit),r.top>=0&&r.bottom<=innerHeight];
  }));
  for(const [genre,height,hit,visible] of starts)assert(height>=44&&hit&&visible,'Reachable genre stage: '+genre+' at '+w+'×'+h+' '+JSON.stringify(starts));
  await goTitle();
  await act(buttons);
  assert.equal(await archiveEntries(p).count(),expected.length);
  await requireAnonymous(p,expected.length);
  const firstBlank=anonymousCards(p).first().locator('.asr-locked-thumb');
  const blankRect=await firstBlank.boundingBox();
  assert(blankRect&&blankRect.width>=58&&Math.abs(blankRect.width-2*blankRect.height)<1.5,'generic library placeholder preserves the touch-size 2:1 preview');
  if(output)await p.screenshot({path:join(output,'pocket-gameplay-library-'+w+'.png')});
  if(process.env.QA_TITLE_ONLY==='1'){
   await goTitle();
   await startRushMix(p,act);
   await p.locator('[data-asr-screen=ready]').waitFor();
   const opening=p.locator('.asr-round-showcase [data-rush-media]');
   const openingId=await cabinet.getAttribute('data-asr-entry');
   assert.equal(await opening.getAttribute('data-rush-media'),openingId);
   await opening.locator('img').evaluate(img=>img.decode());
   assert((await opening.locator('img').getAttribute('src')).endsWith('/'+openingId.replace('/','--')+'.webp'));
   assert.deepEqual(await strips.locator('[data-rush-title-shot]').count(),0);
   if(output)await p.screenshot({path:join(output,'pocket-gameplay-round-'+w+'.png')});
   await p.close();
   console.log('PASS title, Arduboy dialog, Mix launch and library',w,h);
   continue;
  }
  assert.deepEqual(await statusClipping(p),[],'all author and status captions stay inside their own cards at '+w+'×'+h);
  const genreSizes=['action','puzzle','explore','race','sports','care'].map(genre=>[genre,EXPECTED_RUSH_SHELVES[genre].length]);
  assert.equal(genreSizes.reduce((n,[,size])=>n+size,0),EXPECTED_RUSH_COUNT);
  const canonicalShelves=await p.evaluate(async genres=>{
   const {pocketList}=await import('/src/mini-games/after-school-rush/pocket/genreCatalog.ts');
   return Object.fromEntries(genres.map(genre=>[genre,pocketList(genre).map(entry=>entry.key)]));
  },genreSizes.map(([genre])=>genre));
  assert.deepEqual(Object.values(canonicalShelves).flat().sort(),[...expected].sort(),'genre shelves must partition the complete known roster exactly once');
  assert(canonicalShelves.action.includes('roof/pocket-observatory-lens-match'),'Observatory Lens Match belongs to Action');
  assert(canonicalShelves.puzzle.includes('lab/pocket-starlight-memory-post'),'Memory Post belongs to Puzzle');
  assert(canonicalShelves.puzzle.includes('lab/pocket-prism-seal-bench'),'Prism Seal Bench belongs to Puzzle');
  assert(canonicalShelves.puzzle.includes('lab/pocket-canal-colorworks'),'Canal Colorworks belongs to Puzzle');
  assert(canonicalShelves.puzzle.includes('lab/pocket-tailwind-handoff-lab'),'Tailwind Handoff Lab belongs to Puzzle');
  assert(canonicalShelves.puzzle.includes('lab/pocket-komorebi-shadow-press'),'Komorebi Shadow Press belongs to Puzzle');
   assert(canonicalShelves.sports.includes('gym/pocket-ribbon-duet'),'Ribbon Duet belongs to Sports');
  assert(canonicalShelves.action.includes('yard/pocket-acorn-loop-catcher'),'Acorn Loop belongs to Action');
   assert(canonicalShelves.puzzle.includes('lab/pocket-orbit-ledger'),'Orbit Ledger belongs to Puzzle');
  assert(canonicalShelves.puzzle.includes('lab/pocket-frostglass-twin-dock'),'Frostglass Twin Dock belongs to Puzzle');
  assert(canonicalShelves.action.includes('yard/pocket-starlit-parcel-deck'),'Starlit Parcel Deck belongs to Action');
  assert(canonicalShelves.puzzle.includes('lab/pocket-lantern-bracket-lab'),'Lantern Bracket Lab belongs to Puzzle');
  assert(canonicalShelves.puzzle.includes('lab/pocket-word-window-archive'),'Word Window Archive belongs to Puzzle');
   assert(canonicalShelves.explore.includes('yard/pocket-cloud-notebook'),'Cloud Notebook belongs to Explore');
  assert(canonicalShelves.explore.includes('yard/pocket-lantern-circuit-courier'),'Lantern Circuit Courier belongs to Explore');
  assert(canonicalShelves.race.includes('yard/pocket-dawn-gear-courier'),'Dawn Gear Courier belongs to Race');
  assert(canonicalShelves.explore.includes('yard/pocket-quiet-moon-landing'),'Quiet Moon Landing Lab belongs to explore');
  assert(canonicalShelves.sports.includes('gym/pocket-kitten-balloon-relay'),'Kitten Balloon Relay belongs to sports');
  assert(canonicalShelves.puzzle.includes('lab/pocket-star-number-grid'),'Star Number Grid belongs to puzzle');
  assert(canonicalShelves.race.includes('yard/pocket-forkline-rally'),'Forkline Rally belongs to race');
  assert(canonicalShelves.explore.includes('yard/pocket-prism-imprint-hall'),'Prism Imprint Hall belongs to explore');
  assert(canonicalShelves.care.includes('yard/pocket-dusk-aviary-guide'),'Dusk Aviary Guide belongs to care');
  assert(canonicalShelves.puzzle.includes('lab/pocket-sunset-tesserae-box'),'Sunset Tesserae Box belongs to puzzle');
  assert(canonicalShelves.action.includes('yard/pocket-livewire-lantern'),'Livewire Lantern belongs to action');
  assert(canonicalShelves.explore.includes('yard/pocket-ebbtide-lock-survey'),'Ebbtide Lock Survey belongs to explore');
  assert(canonicalShelves.sports.includes('gym/pocket-split-footwork'),'After-School Split Footwork belongs to sports');
  assert(canonicalShelves.puzzle.includes('lab/pocket-automaton-postcard-slide'),'Automaton Postcard Slide belongs to puzzle');
  assert(canonicalShelves.action.includes('yard/pocket-mist-canopy-lab'),'Mist Canopy Lab belongs to action');
  assert(canonicalShelves.explore.includes('yard/pocket-fold-atlas-circuit'),'Fold Atlas Circuit belongs to explore');
  assert(canonicalShelves.care.includes('yard/pocket-sunpatch-nap-nook'),'Sunpatch Nap Nook belongs to care');
  assert(canonicalShelves.puzzle.includes('lab/pocket-market-trio-conveyor'),'Market Trio Conveyor belongs to puzzle');
  assert(canonicalShelves.action.includes('yard/pocket-warp-shuttle-sprint'),'Warp Shuttle Sprint belongs to action');
   assert(canonicalShelves.explore.includes("yard/pocket-mosslight-breath-survey"),"Mosslight Breath Survey belongs to explore");
   assert(canonicalShelves.care.includes("yard/pocket-sunbeam-crossing-guide"),"Sunbeam Crossing Guide belongs to care");
   assert(canonicalShelves.puzzle.includes("lab/pocket-kana-trail-tickets"),"Kana Trail Tickets belongs to puzzle");
   assert(canonicalShelves.action.includes("yard/pocket-windowlight-photo-run"),"Windowlight Photo Run belongs to action");
   assert(canonicalShelves.explore.includes("yard/pocket-ridge-rope-partners"),"Ridge Rope Partners belongs to explore");
   assert(canonicalShelves.sports.includes("gym/pocket-arcane-panel-bowl"),"Arcane Panel Bowl belongs to sports");
   assert(canonicalShelves.puzzle.includes("lab/pocket-arrow-lift-courier"),"Arrow Lift Courier belongs to puzzle");
   assert(canonicalShelves.action.includes("yard/pocket-polaris-coil-ferry"),"Polaris Coil Ferry belongs to action");
   assert(canonicalShelves.explore.includes("yard/pocket-moonshade-clearance-hall"),"Moonshade Clearance Hall belongs to explore");
   assert(canonicalShelves.care.includes("yard/pocket-starhouse-lift-keeper"),"Starhouse Lift Keeper belongs to care");
   assert(canonicalShelves.puzzle.includes("lab/pocket-glaze-stamp-guild"),"Glaze Stamp Guild belongs to puzzle");
   assert(canonicalShelves.action.includes("yard/pocket-echo-dial-receiver"),"Echo Dial Receiver belongs to action");
   assert(canonicalShelves.explore.includes("yard/pocket-saltwind-barter-ports"),"Saltwind Barter Ports belongs to explore");
   assert(canonicalShelves.care.includes("yard/pocket-specimen-scale-bench"),"Specimen Scale Bench belongs to care");
   assert(canonicalShelves.puzzle.includes("lab/pocket-sunbeam-marble-works"),"Sunbeam Marble Works belongs to puzzle");
   assert(canonicalShelves.race.includes("yard/pocket-chalk-drift-relay"),"Chalk Drift Relay belongs to race");
  for(const [genre,size] of genreSizes){
   const filter=p.locator('[data-pocket-genre="'+genre+'"]');
   assert(await filter.evaluate(b=>{const r=b.getBoundingClientRect();return r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),genre+' shelf touch target');
   await act(filter);
   const visible=await p.locator('[data-asr-library-entry]').evaluateAll(cards=>cards.map(card=>card.getAttribute('data-asr-library-entry')));
   assert.equal(visible.length,size,genre+' shelf count');
   assert.deepEqual(canonicalShelves[genre],EXPECTED_RUSH_SHELVES[genre],genre+' exact independent expected shelf order');
   assert(visible.every(id=>id===''),genre+' does not disclose its locked titles');
   await requireAnonymous(p,size);
  }
  assert.equal(await card.count(),0,'the undiscovered Cloud cabinet is anonymous');
  await goTitle();

  // A real mix seed selects the first trial; never mutate gameplay state.
  const seed=await p.evaluate(async id=>{
   const {pocketRound}=await import('/src/mini-games/after-school-rush/pocket/genreCatalog.ts');
   const seed=Array.from({length:256},(_,i)=>i).find(n=>pocketRound(n,1).key===id);
   if(seed===undefined)throw Error('Cloud must occur in the ordinary first draw');
   const old=Math.random;window.__restoreRng=()=>{Math.random=old;delete window.__restoreRng;};
   Math.random=()=>seed/2**32;
   return seed;
  },cloud);
  const mix=()=>startRushMix(p,act);
  const cdp=touch?await p.context().newCDPSession(p):null;
  async function hold(mask){
   const key={1:'ArrowLeft',2:'ArrowRight',32:'x'}[mask];
   if(!touch){await p.keyboard.down(key);return ()=>p.keyboard.up(key);}
   const target=host.locator('[data-cloudgarden-control="'+mask+'"]');
   assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'live ≥44px native control');
   const r=await target.boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:mask}]});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function ticks(count){
   const target=(await native()).ticks+count;
   for(let i=0;i<(count+8)*25;i++){
    const left=target-(await native()).ticks;if(!left)return;
    assert(left>0,'Native tick observer overshot');
    await p.clock.runFor(left>4?Math.floor((left-3)*1000/60):1);
   }
   throw Error('Native renderer never processed '+target);
  }
  async function plant(round,shouldBeNew=false){
   await reach(async()=>await cabinet.getAttribute('data-asr-round')===String(round)&&await cabinet.getAttribute('data-asr-entry')===cloud,'native garden round '+round);
   await noLegacy();
   await reach(async()=>await host.isVisible()&&(await native())?.phase===1,'native source ready');
   if(shouldBeNew)assert.deepEqual(await memory(),{},'native READY alone does not award discovery');
   let release=await hold(1);await ticks(3);await release();
   await ticks(121-(await native()).ticks);
   assert.equal((await native()).phase,2);
   assert.equal((await native()).x,59);
   for(let i=0;i<3;i++){
    release=await hold(32);await ticks(1);await release();await ticks(1);
    assert.equal((await native()).sprouts,0,'A successfully summoned cloud alone is not an automatic clear');
    assert.equal(await cabinet.getAttribute('data-asr-phase'),'play');
   }
   assert.equal((await native()).charges,97);
   await ticks(83);
   release=await hold(2);await ticks(2);await release();
   await reach(async()=>(await native()).sprouts>=1,'actual source sprout');
   await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'verified trial clear');
   assert.deepEqual((await memory())[cloud],{best:0});
  }
  async function duel(round){
   const actor=p.locator('.pocketchi-pilot');
   const value=async key=>Number(await actor.getAttribute('data-pocketchi-'+key));
   await reach(async()=>await cabinet.getAttribute('data-asr-round')===String(round)&&await cabinet.getAttribute('data-asr-entry')===pet,'native Pocketchi round '+round);
   await reach(async()=>await actor.isVisible()&&await value('phase')===1,'native home ready to duel');
   const button=async key=>{await p.keyboard.down(key);await p.clock.runFor(74);await p.keyboard.up(key);await p.clock.runFor(72);};
   await button('x');
   await reach(async()=>await value('phase')===4,'native pointer active',180);
   await reach(async()=>((await value('mask'))&(1<<await value('marker')))!==0,'pointer on an actual bright diamond',200);
   await button('z');
   await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'genuine native duel victory',220);
   assert.equal(await value('wins'),1);
   assert.deepEqual((await memory())[pet],{best:0});
  }
  await mix();await p.evaluate(()=>window.__restoreRng());await plant(1,true);
  if(output)await p.screenshot({path:join(output,'pocket-trial-'+w+'.png')});
  await reach(async()=>await cabinet.getAttribute('data-asr-round')==='2','second native trial');
  const second=await cabinet.getAttribute('data-asr-entry');
  assert(expected.includes(second)&&second!==cloud);await noLegacy();
  console.log('PASS actual Mix WASM trial to another native title',w,h,seed,second);

  // Keep the eight genuine Care clears, study, and original auto-rain check.
  // Place Toyokumono, Guide, Lift and new Scale in slots 9–12, preserving the actual earlier eight.
  // The preceding eight different rounds (including Sunpatch) use actual controls.
  if(w===1280){
   await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await title().waitFor({timeout:90_000});
   await p.evaluate(async ({ninth,preceding})=>{
    const {pocketRound}=await import('/src/mini-games/after-school-rush/pocket/genreCatalog.ts');
    const expected=new Set(preceding);
    // Independent witness for the approved 20-entry Care shelf; validate it against the real dealer.
    const seed=2787206102;
    const actual=Array.from({length:8},(_,i)=>pocketRound(seed,i+1,'care').key);
    const tail=[ninth,'yard/pocket-sunbeam-crossing-guide','yard/pocket-starhouse-lift-keeper','yard/pocket-specimen-scale-bench'];
    if(new Set(actual).size!==expected.size||!actual.every(key=>expected.has(key))||!tail.every((key,i)=>pocketRound(seed,9+i,'care').key===key)){
     throw Error('Reviewed natural Care witness must retain each of the eight genuine playable rounds and the exact following four');
    }
    const old=Math.random;window.__restoreRng=()=>{Math.random=old;delete window.__restoreRng;};
    Math.random=()=>seed/2**32;
   },{ninth:cloud,preceding:[pet,tackle,lakeshore,octet,puddle,rain,aviary,sunpatch]});
   await openStart();
   await act(p.locator('[data-pocket-stage=care]'));
   await p.evaluate(()=>window.__restoreRng());
   const played=new Set();
   for(let i=1;i<=8;i++){
    await reach(async()=>await cabinet.getAttribute('data-asr-round')===String(i),'care round '+i);
    const id=await cabinet.getAttribute('data-asr-entry');played.add(id);
    if(id===cloud)await plant(i);
    else if(id===pet)await duel(i);
    else if(id===tackle){
     assert.equal(id,tackle);
     const fish=p.locator('.tackle-box-pilot');
     const value=async key=>await fish.getAttribute('data-tk-'+key);
     const keyA=async()=>{await p.keyboard.down('z');await p.clock.runFor(44);await p.keyboard.up('z');await p.clock.runFor(40);};
     await reach(async()=>await fish.isVisible()&&await value('phase')==='1','live Moonwake trial dock');
     await fish.focus();await keyA();
     await reach(async()=>await value('phase')==='4','fresh bite after a real cast');
     for(let presses=0;presses<25&&await value('phase')==='4';presses++)await keyA();
     await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'real care reel catch');
     assert.equal(await value('meter'),'126');
     assert.deepEqual((await memory())[tackle],{best:0});
    }else if(id===puddle){
     const cleanup=p.locator('.poop-panic-puddle-park');
     const craft=puddleParkDriver({host:cleanup,reach,tick:ms=>p.clock.runFor(ms),hold:async mask=>{
      const mapping={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown'};
      const keys=Object.keys(mapping).filter(x=>Number(x)&mask).map(x=>mapping[x]);
      for(const key of keys)await p.keyboard.down(key);
      return async()=>{for(const key of keys.toReversed())await p.keyboard.up(key);};
     }});
     await craft.want('ready',true);await craft.want('scene','yard');await craft.want('phase',0);
      await cleanup.focus();await craft.win();
     await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'real Puddle Park cleanup');
     assert.deepEqual((await memory())[puddle],{best:0});
    }else if(id===rain){
     const host=p.locator('.rain-garden-relay');
     const d=rainGardenDriver({host,reach,hold:async mask=>{
      const key=({1:'ArrowLeft',2:'ArrowRight',16:'z'})[mask];assert(key);
      await p.keyboard.down(key);return ()=>p.keyboard.up(key);
     }});
     await reach(async()=>await host.isVisible()&&await d.attr('scene')==='bed','actual short greenhouse in Care');
     await host.focus();await d.short();
     await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'genuine Care rain watered both beds');
     assert.deepEqual((await memory())[rain],{best:0});
    }else if(id===octet){
     const garden=p.locator('.octet-night-pilot'),d=octetDriver({host:garden,reach,tap:async mask=>{
      const key=({1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'})[mask];
      assert(key);await p.keyboard.down(key);await p.clock.runFor(45);await p.keyboard.up(key);await p.clock.runFor(38);
     }});
     await reach(async()=>await garden.isVisible()&&await d.attr('phase')==='2','real Evening Wind garden in the Care shelf');
     await garden.focus();await d.solve();
     await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'real Care daytime and nighttime crops delivered');
     assert.deepEqual((await memory())[octet],{best:0});
    }else if(id===aviary){
     const host=p.locator('.dusk-aviary-guide');
     const d=aviaryDriver({host,reach,advance:ms=>p.clock.runFor(ms),hold:async mask=>{
      const inputs=Object.entries(aviaryKeys).filter(([bit])=>Number(bit)&mask).map(([,key])=>key);
      for(const key of inputs)await p.keyboard.down(key);
      return async()=>{for(const key of inputs.toReversed())await p.keyboard.up(key);};
     }});
     await reach(async()=>await host.isVisible()&&Number(await host.getAttribute('data-aviary-ld'))>0,'real new Care aviary with two approaching birds');
     await host.focus();await d.route(aviaryTrial);
     await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'actual Care aviary accepted both birds');
     assert.deepEqual((await memory())[aviary],{best:0});
    }else if(id===sunpatch){
     const host=p.locator('.sunpatch-nap-nook');
     const d=nookDriver({host,reach,advance:ms=>p.clock.runFor(ms),hold:async mask=>{
      const inputs=Object.entries(nookKeys).filter(([bit])=>Number(bit)&mask).map(([,key])=>key);
      for(const key of inputs)await p.keyboard.down(key);
      return async()=>{for(const key of inputs.toReversed())await p.keyboard.up(key);};
     }});
     await reach(async()=>await host.isVisible()&&await host.getAttribute('data-nook-slot')==='7'&&await host.getAttribute('data-nook-p1')==='4','actual native Care consultation ready');
     await host.focus();await d.room(nookTrial);
     await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'actual Care two confirmed adjustments');
     assert.deepEqual((await memory())[sunpatch],{best:0});
    }else{
     assert.equal(id,lakeshore);
     const town=p.locator('.lagunita-lakeshore'),d=lakeshoreDriver({page:p,host:town,reach,tap:async mask=>{
      const key=({1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'})[mask];
      assert(key);await p.keyboard.down(key);await p.clock.runFor(58);await p.keyboard.up(key);await p.clock.runFor(46);
     }});
     await reach(async()=>await town.isVisible()&&await d.attr('phase')==='2','real Lakeshore town in the Care shelf');
     await town.focus();await d.solve();
     await reach(()=>p.locator('.asr-verdict[data-outcome=clear]').isVisible(),'real Care construction and population target');
     assert.deepEqual((await memory())[lakeshore],{best:0});
    }
    assert.equal(await cabinet.getAttribute('data-asr-genre'),'care');
    assert.equal(await cabinet.getAttribute('data-asr-finale'),i===8?'true':null);
   }
   assert.deepEqual(played,new Set([pet,tackle,lakeshore,octet,puddle,rain,aviary,sunpatch]),'eight real rounds cover the eight titles before the scheduled ninth Cloud title');
   const quiz=p.locator('[data-asr-quiz]');
   await reach(()=>quiz.isVisible(),'study after real eighth trial');
   const quizOptions=quiz.locator('button[data-gamepad-zone=challenge-options]');
   for(let q=1;q<=3;q++){
    // Deferred screens use React Suspense; the page's paused test clock must also
    // advance long enough for React to commit the actual asynchronously loaded questions.
    for(let i=0;i<1200&&!(await quizOptions.first().isVisible());i++){
     await p.clock.runFor(25);
     if(i%10===0)await new Promise(resolve=>setTimeout(resolve,20));
    }
    assert(await quizOptions.first().isVisible(),`No rendered quiz options: ${await quiz.innerText()} (${errors.join('; ')})`);
    const board=quiz.locator('[data-gamepad-initial-scope^="unit-board-"]');
    // The normal first visit presents a study board. Close it through the same
    // visible return button a player uses before interacting with the quiz.
    if(await board.isVisible())await act(board.locator('button[data-gamepad-zone=unit-board-return]'));
    const question=await quiz.locator('.basic-challenge-question').innerText();
    const n=question.match(/([0-9]+)\s*\+\s*([0-9]+)/);
    const opts=quiz.locator('button[data-gamepad-zone=challenge-options]');
    const answer=n?opts.getByText(String(Number(n[1])+Number(n[2])),{exact:true}):opts.first();
    await act(answer);
    await reach(async()=>await p.evaluate(()=>window.__answers?.length??0)===q,'recorded study answer '+q);
    await p.clock.runFor(1800);
   }
   await reach(async()=>await cabinet.getAttribute('data-asr-round')==='9','next genre stage after three questions');
   assert.equal(await cabinet.getAttribute('data-asr-entry'),cloud);
   for(let n=9;n<=11;n++){
    const round=cabinet.filter({has:p.locator('meter')});
    await reach(async()=>await round.count()>0&&await round.getAttribute('data-asr-round')===String(n),'real remaining care trial '+n);
    if(n===9){
     await reach(async()=>(await native())?.sprouts>0,'original auto-rain makes seedlings without player input',760);
     assert.equal(await cabinet.getAttribute('data-asr-round'),'9');
     assert.equal(await cabinet.getAttribute('data-asr-phase'),'play','Unassisted source seedlings did not clear the Rush trial');
    }
    const missed=p.locator('.asr-native-cabinet[data-asr-round="'+n+'"][data-asr-phase=feedback]:is([data-asr-outcome=mistake],[data-asr-outcome=time])');
    for(let tick=0;tick<100&&!await missed.isVisible();tick++)await p.clock.runFor(375);
    assert(await missed.isVisible(),'Real source/host miss not visible for round '+n+'; actual '+await p.locator('.asr-root').getAttribute('data-asr-screen')+' '+await cabinet.getAttribute('data-asr-round'));
    await p.clock.runFor(800);
   }
   await reach(()=>p.locator('.asr-root[data-asr-screen=results]').isVisible(),'native session results');
   assert(Number(await p.evaluate(k=>localStorage.getItem(k),newBest))>0,'actual native session stores its own personal best');
   assert.deepEqual(await oldBytes(),oldValues,'Retired records byte-identical after saving native best');
   console.log('PASS eight genuine native clears, three real study answers and ninth native trial');
  }
  await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await title().waitFor({timeout:90_000});await act(buttons);
  assert.equal(await card.isDisabled(),false);
  const expectedUnlocked=w===1280?[cloud,pet,tackle,lakeshore,octet,puddle,rain,aviary,sunpatch]:[cloud];
  const unlockedIds=await p.locator('[data-asr-library-entry]:not(:disabled)').evaluateAll(rows=>rows.map(row=>row.getAttribute('data-asr-library-entry')));
  assert.deepEqual(unlockedIds.toSorted(),expectedUnlocked.toSorted(),'exact newly encountered games remain visible after reload');

  await requireAnonymous(p,expected.length-expectedUnlocked.length);
  assert.deepEqual(await archiveEntries(p).evaluateAll(rows=>rows.map(row=>row.dataset.asrLibraryEntry)),
   expected.map(id=>expectedUnlocked.includes(id)?id:''),'each old unlocked title retains its exact historic catalog slot');
  assert.equal(await p.locator('[data-asr-library-entry] img.asr-game-thumb').count(),expectedUnlocked.length);
  assert(await p.locator('[data-asr-library-entry]:not(:disabled)').evaluateAll(rows=>rows.every(row=>{
   const id=row.dataset.asrLibraryEntry,f=row.querySelector('[data-rush-media]'),img=f?.querySelector('img');
   return f?.getAttribute('data-rush-media')===id&&img?.loading==='lazy'&&img.src.endsWith('/'+id.replace('/','--')+'.webp');
  })),'only each discovered title now mounts its own confirmed play image');
  // This unlocked slot may be below the scrollable shelf viewport on phones.
  // Reach the real card first; don't mistake an intentionally lazy offscreen image for a failed ratio.
  const revealed=card.locator('img.asr-game-thumb');
  await revealed.scrollIntoViewIfNeeded();
  const preview=await revealed.evaluate(async img=>{
   img.loading='eager';
   await img.decode();
   const box=img.getBoundingClientRect();
   return {naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,width:box.width,height:box.height};
  });
  assert(preview.naturalWidth===2*preview.naturalHeight&&preview.width>=58&&Math.abs(preview.width-2*preview.height)<1.5,
   'revealed gallery preview retains the authentic 2:1 artwork and display geometry: '+JSON.stringify(preview));
  assert.match(await card.innerText(),/Toyokumono/);
  assert.deepEqual(await statusClipping(p),[],'revealed origin bylines still fit');
  await act(card);await host.waitFor();
  assert.equal(await host.locator('[data-licensed-embedded]').count(),0);
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  const lcd=host.locator('.arduboy-display');await lcd.waitFor();
  if(w>h){const r=await lcd.boundingBox();assert(r&&Math.abs(w/2-(r.x+r.width/2))<=1.5,'centered native LCD');}
  if(output)await host.screenshot({path:join(output,'pocket-full-'+w+'.png')});
  await noLegacy();
  await act(p.locator('[data-asr-library-back]'));await card.waitFor();
  assert.deepEqual(await oldBytes(),oldValues);
  assert.deepEqual(errors,[]);
  await cdp?.detach();await p.close();
 }
 assert(titleDraws.size>1,'independent visits draw different randomized title artwork');
}finally{
 await browser.close();await vite.close();await rm(cache,{force:true,recursive:true});
}
