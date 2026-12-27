import { startRushMix } from './fixtures/rush-title-navigation.mjs';
import assert from 'node:assert/strict';
import {writeFile,rm,mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {victoryTape} from './fixtures/stellar-pilot-tape.mjs';
import {winningTape} from './fixtures/incher-pilot-tape.mjs';
const {instance:{exports:incherRules}}=await WebAssembly.instantiate(await readFile('public/arcade/incher/core.wasm'));
const incherFull=winningTape(incherRules,0,0),incherShort=winningTape(incherRules,0,1);
import {tileRoute} from './fixtures/tiles-mosaic-pilot-tape.mjs';
import {buckRushDriver,clockworkSave,clockworkPacing} from './fixtures/buck-clockwork-rush-driver.mjs';
import {steerTide} from './fixtures/jelliboi-route.mjs';
import {fourLightsDriver} from './fixtures/fantasy-rampage-rush-browser-driver.mjs';
import {driveAurora,observeAurora} from './fixtures/fast-aurora-circuit-route.mjs';
import {archiveRoute} from './fixtures/escaper-droid-archive-route.mjs';
import {driveCanopy,readCanopyBrowser,setCanopyContacts} from './fixtures/mystic-balloon-canopy-route.mjs';
import {farkleDriver} from './fixtures/farkle-rush-driver.mjs';
import {puddleParkDriver} from './fixtures/puddle-park-rush-driver.mjs';
import {tideDriver} from './fixtures/sirene-tide-rush-browser-driver.mjs';
import {glowlaneDriver} from './fixtures/rift-rush-browser-driver.mjs';
import {observeWaterway,solveWaterway} from './fixtures/hashi-star-waterway-route.mjs';
import {rainGardenDriver,rainGardenSave} from './fixtures/rain-garden-rush-driver.mjs';
import {relayRushDriver,relaySave} from './fixtures/satellite-relay-rush-driver.mjs';
import {breezeRushDriver,breezeSave} from './fixtures/shadow-breeze-mail-rush-driver.mjs';
import {beatCabinet} from './fixtures/starlamp-beat-rush-driver.mjs';
import {sparkRushDriver} from './fixtures/spark-chime-rush-driver.mjs';
import {bangiRushDriver} from './fixtures/bangi-star-seeds-rush-driver.mjs';
import {letterpressDriver,letterpressSave} from './fixtures/letterpress-paths-rush-driver.mjs';
import {arcLabDriver,arcLabSave} from './fixtures/clockwork-arc-lab-rush-driver.mjs';
import {rookRushDriver} from './fixtures/little-rook-rush-driver.mjs';
import {moonlightPuttDriver,moonlightPuttSave} from './fixtures/moonlight-mini-putt-rush-driver.mjs';
import {windwardDriver,windwardSave} from './fixtures/windward-flight-rush-driver.mjs';
import {phaseRailDriver,phaseRailSave,phaseKeys} from './fixtures/phase-rail-workshop-driver.mjs';
import {memoryPostDriver,memoryPostSave,memoryKeys} from './fixtures/starlight-memory-post-rush-driver.mjs';
import {lanternDriver,lanternKeys,lanternSave,lanternShort,lanternFull} from './fixtures/lantern-circuit-rush-driver.mjs';
import {lensDriver,lensKeys,lensSave} from './fixtures/observatory-lens-rush-driver.mjs';
import {frostDriver,frostKeys,frostSave,frostShort,frostFull} from './fixtures/frostglass-twin-dock-rush-driver.mjs';
import {parcelDriver,parcelSave,parcelKeys} from './fixtures/starlit-parcel-rush-driver.mjs';
import {rooms as parcelCourses} from './fixtures/starlit-parcel-deck.mjs';
import {batch89Modes,batch89Cases,playBatch89Short,assertBatch89Verdict,playBatch89Full} from './fixtures/rush-89-batch.mjs';
import {batch93Modes,batch93Cases,playBatch93Short,assertBatch93Verdict,playBatch93Full} from './fixtures/rush-93-batch.mjs';
import {batch97Modes,batch97Cases,playBatch97Short,assertBatch97Verdict,playBatch97Full} from './fixtures/rush-97-batch.mjs';
import {batch101Modes,batch101Cases,playBatch101Short,assertBatch101Verdict,playBatch101Full} from './fixtures/rush-101-batch.mjs';
import {batch105Modes,batch105Cases,playBatch105Short,assertBatch105Verdict,playBatch105Full} from './fixtures/rush-105-batch.mjs';
import {batch109Modes,batch109Cases,playBatch109Short,assertBatch109Verdict,playBatch109Full} from './fixtures/rush-109-batch.mjs';
import {batch113Modes,batch113Cases,playBatch113Short,assertBatch113Verdict,playBatch113Full} from './fixtures/rush-113-batch.mjs';
import {batch117Modes,batch117Cases,playBatch117Short,assertBatch117Verdict,playBatch117Full} from './fixtures/rush-117-batch.mjs';
import {batch121Modes,batch121Cases,playBatch121Short,assertBatch121Verdict,playBatch121Full} from './fixtures/rush-121-batch.mjs';
import {batch125Modes,batch125Cases,playBatch125Short,assertBatch125Verdict,playBatch125Full} from './fixtures/rush-125-batch.mjs';
import {batch129Modes,batch129Cases,playBatch129Short,assertBatch129Verdict,playBatch129Full} from './fixtures/rush-129-batch.mjs';
import {batch133Modes,batch133Cases,playBatch133Short,assertBatch133Verdict,playBatch133Full} from './fixtures/rush-133-batch.mjs';
import {batch137Modes,batch137Cases,playBatch137Short,assertBatch137Verdict,playBatch137Full} from './fixtures/rush-137-batch.mjs';
import {batch141Modes,batch141Cases,playBatch141Short,assertBatch141Verdict,playBatch141Full} from './fixtures/rush-141-batch.mjs';
import {batch145Modes,batch145Cases,playBatch145Short,assertBatch145Verdict,playBatch145Full} from './fixtures/rush-145-batch.mjs';
import {batch149Modes,batch149Cases,playBatch149Short,assertBatch149Verdict,playBatch149Full} from './fixtures/rush-149-batch.mjs';
import {batch157Modes,batch157Cases,playBatch157Short,assertBatch157Verdict,playBatch157Full} from './fixtures/rush-157-batch.mjs';
import {batch161Modes,batch161Cases,playBatch161Short,assertBatch161Verdict,playBatch161Full} from './fixtures/rush-161-batch.mjs';
import {batch165Modes,batch165Cases,playBatch165Short,assertBatch165Verdict,playBatch165Full} from './fixtures/rush-165-batch.mjs';
import {batch169Modes,batch169Cases,playBatch169Short,assertBatch169Verdict,playBatch169Full} from './fixtures/rush-169-batch.mjs';
import {batch173Modes,batch173Cases,playBatch173Short,assertBatch173Verdict,playBatch173Full} from './fixtures/rush-173-batch.mjs';
import {batch177Modes,batch177Cases,playBatch177Short,assertBatch177Verdict,playBatch177Full} from './fixtures/rush-177-batch.mjs';
import {balloonNaturalSeeds,batch181Modes,batch181Cases,playBatch181Short,assertBatch181Verdict,playBatch181Full} from './fixtures/rush-181-batch.mjs';
import {swingNaturalSeeds,batch185Modes,batch185Cases,playBatch185Short,assertBatch185Verdict,playBatch185Full} from './fixtures/rush-185-batch.mjs';
import {batch189Modes,batch189Cases,playBatch189Short,assertBatch189Verdict,playBatch189Full} from './fixtures/rush-189-batch.mjs';
import {batch193NaturalSeeds,batch193Modes,batch193Cases,playBatch193Short,assertBatch193Verdict,playBatch193Full} from './fixtures/rush-193-batch.mjs';
import {batch197NaturalSeeds,batch197Modes,batch197Cases,playBatch197Short,assertBatch197Verdict,playBatch197Full} from './fixtures/rush-197-batch.mjs';
import {batch201NaturalSeeds,batch201Modes,batch201Cases,playBatch201Short,assertBatch201Verdict,playBatch201Full} from './fixtures/rush-201-batch.mjs';
import {batch205NaturalSeeds,batch205Modes,batch205Cases,playBatch205Short,assertBatch205Verdict,playBatch205Full} from './fixtures/rush-205-batch.mjs';
import {batch209NaturalSeeds,batch209Modes,batch209Cases,playBatch209Short,assertBatch209Verdict,playBatch209Full} from './fixtures/rush-209-batch.mjs';
import {batch213NaturalSeeds,batch213Modes,batch213Cases,playBatch213Short,assertBatch213Verdict,playBatch213Full} from './fixtures/rush-213-batch.mjs';
import {batch217NaturalSeeds,batch217Modes,batch217Cases,playBatch217Short,assertBatch217Verdict,playBatch217Full} from './fixtures/rush-217-batch.mjs';
import {batch153Modes,batch153Cases,playBatch153Short,assertBatch153Verdict,playBatch153Full} from './fixtures/rush-153-batch.mjs';
import {bracketDriver,bracketSave,bracketKeys} from './fixtures/lantern-bracket-rush-driver.mjs';
import {wordDriver,wordSave,wordKeys} from './fixtures/word-window-archive-rush-driver.mjs';
import {wordRiddles} from './fixtures/word-window-riddles.mjs';
import {skyDriver,skySave,skyKeys} from './fixtures/cloud-notebook-rush-driver.mjs';
import {shadowDriver,shadowSave,shadowKeys} from './fixtures/komorebi-shadow-press-rush-driver.mjs';
import {shadowLayouts} from './fixtures/komorebi-shadow-layouts.mjs';
import {duetDriver,duetSave,duetKeys} from './fixtures/ribbon-duet-rush-driver.mjs';
import {acornDriver,acornSave,acornKeys} from './fixtures/acorn-loop-catcher-rush-driver.mjs';
import {ledgerDriver,ledgerSave,ledgerKeys} from './fixtures/orbit-ledger-rush-driver.mjs';
import {tailwindDriver,tailwindSave,tailwindKeys} from './fixtures/tailwind-handoff-lab-rush-driver.mjs';
import {canalDriver,canalSave,canalKeys} from './fixtures/canal-colorworks-rush-driver.mjs';
import {prismDriver,prismSave,prismKeys} from './fixtures/prism-seal-bench-rush-driver.mjs';
import {dawnDriver,dawnSave} from './fixtures/dawn-gear-courier-rush-driver.mjs';
import {sunbeamDriver,sunbeamSave} from './fixtures/sunbeam-sums-rush-driver.mjs';
import {snowlineDriver,snowlineSave} from './fixtures/snowline-cart-rush-driver.mjs';
import {bookRelayDriver,libraryBookSave} from './fixtures/library-book-relay-driver.mjs';
import {klonRushDriver} from './fixtures/pocket-klondike-rush-driver.mjs';
import {catacombDriver} from './fixtures/catacomb-rush-browser-driver.mjs';
import {bananaRockerRushDriver} from './fixtures/banana-rocker-rush-browser-driver.mjs';
import {lunarInput,lunarMarks} from './fixtures/ardubuggy-lunar-relay-route.mjs';
import {starvaultDriver} from './fixtures/ardudemon-rush-browser-driver.mjs';
import {octetDriver} from './fixtures/octet-night-rush-browser-driver.mjs';
import {lakeshoreDriver} from './fixtures/lake-rush-browser-driver.mjs';
import {selectNaturalRushCases} from './fixtures/pocket-natural-shards.mjs';
import {newShaftDriver,shaftSave,shaftSettings} from './fixtures/downdraft-shaft-rush-driver.mjs';
import {microOpen,microRelease,microPrepareSecond} from './fixtures/microtd-garden-trial.mjs';
import {steerCourier,parseCourier} from './fixtures/trolly-fish-route.mjs';
const {instance:{exports:mosaicRules}}=await WebAssembly.instantiate(await readFile('public/arcade/tiles-mosaic/core.wasm'));
const mosaicFull=tileRoute(mosaicRules),mosaicShort=tileRoute(mosaicRules,0,true);
import {winJump,loseJump} from './fixtures/jump-boy-2-tape.mjs';
const {instance:{exports:jumpRules}}=await WebAssembly.instantiate(await readFile('public/arcade/jump-boy-2/core.wasm'));
const jumpIdle=(()=>{
 jumpRules.jb_begin(0,1,0);
 for(let i=0;i<480&&jumpRules.jb_get(0)<2;i++)jumpRules.jb_tick(0);
 if(jumpRules.jb_get(26)||jumpRules.jb_get(7))throw Error('Idle Jump Boy must not move or collect at standstill');
 return {phase:jumpRules.jb_get(0),time:jumpRules.jb_get(1)};
})();
import {winBeacon,loseBeacon} from './fixtures/undertow-beacon-tape.mjs';
const {instance:{exports:undertowRules}}=await WebAssembly.instantiate(await readFile('public/arcade/undertow-beacon/core.wasm'));
const undertowShort=winBeacon(undertowRules,0,true),undertowFull=winBeacon(undertowRules,0,false),undertowDusk=loseBeacon(undertowRules);
const stellarBytes=await readFile('public/arcade/stellar-impact/core.wasm');
const output=process.env.QA_OUTPUT??'tmp/pocket-four-new-proof';

await mkdir(output,{recursive:true});
let wroteFixture=false,vite,browser;
const fixture='.pocket-four-new-natural-'+Date.now()+'-'+process.pid+'.tsx';
try {
 await writeFile(fixture,`import React from 'react';
 import {createRoot} from 'react-dom/client';
 import Rush from './src/mini-games/after-school-rush/AfterSchoolRush';
 import {pocketRound} from './src/mini-games/after-school-rush/pocket/genreCatalog';
 import './src/styles.css';
 import {genuineSecondRoundSeeds,NATURAL_RUSH_SEED_LIMIT} from './scripts/fixtures/pocket-native-expectations.mjs';
 Object.assign(window,{__w3Find:(id:string,suggested?:number)=>{
  if(suggested!==undefined){if(pocketRound(suggested,1).key!=='yard/pocket-cloudgarden'||pocketRound(suggested,2).key!==id)throw Error('Not a natural second-round seed '+suggested);return suggested;}
  // Match the actual two draws. No writing a trial or simulating victory.
  const probe=genuineSecondRoundSeeds(pocketRound,[id]);
  if(probe.missing.length)throw Error('No natural two-round path for '+id+' below '+NATURAL_RUSH_SEED_LIMIT);
  return probe.found.get(id);
 }});
 createRoot(document.getElementById('root')).render(<Rush onBack={()=>{document.body.dataset.back='yes';}}/>);`,{flag:'wx'});
 wroteFixture=true;
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(output,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'hopper-fixture',enforce:'pre',transform(code,id){
   if(!id.endsWith('/pocket/cloudgarden/CloudGardenPilot.tsx'))return;
   const anchor='const frame=cloudSnapshot(core);';
   if(!code.includes(anchor))throw Error('Original garden observations need Native snapshot');
   return code.replace(anchor,anchor+' Object.assign(window,{__cloudNative:{ticks:frame.ticks,phase:frame.phase,x:frame.x,charges:frame.cloudsLeft,sprouts:frame.sprouts}});');
  },configureServer(server){server.middlewares.use('/hopper-pilot',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/hopper-pilot','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script></html>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/hopper-pilot';
 const save='learning-rogue:licensed-pocket-wave:v1';
 const cloud='yard/pocket-cloudgarden';
 const modes=[
  ...batch89Modes,
  ...batch93Modes,
  ...batch97Modes,
  ...batch101Modes,
  ...batch105Modes,
  ...batch109Modes,
  ...batch113Modes,
  ...batch117Modes,
  ...batch121Modes,
  ...batch125Modes,
  ...batch129Modes,
  ...batch133Modes,
  ...batch137Modes,
  ...batch141Modes,
  ...batch145Modes,
  ...batch149Modes,
  ...batch153Modes,
  ...batch157Modes,
  ...batch161Modes,
  ...batch165Modes,
  ...batch169Modes,
  ...batch173Modes,
  ...batch177Modes,
  ...batch181Modes,
  ...batch185Modes,
  ...batch189Modes,
  ...batch193Modes,
  ...batch197Modes,
  ...batch201Modes,
  ...batch205Modes,
  ...batch209Modes,
  ...batch213Modes,
  ...batch217Modes,
  {id:'lab/pocket-montana',shell:'.mt-pilot',type:'montana',attr:'data-mt-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowDown',8:'ArrowUp',16:'z',32:'x'},control:'data-mt-button',title:'[data-mt-mode="title"]',titleName:'Montana',author:'Frank van de Ven'},
  {id:'yard/pocket-pocketchi',shell:'.pocketchi-pilot',type:'pet',attr:'data-pocketchi-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-pocketchi-button',title:'[data-pocketchi-phase="0"]',titleName:'Pocketchi',author:'Fran J. Alvarez'},
  {id:'gym/pocket-ardu-skiing',shell:'.ski-pilot',type:'ski',attr:'data-sk-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-sk-button',title:'[data-sk-mode="title"]',titleName:'Ardu Skiing',author:'Frank van de Ven'},
  {id:'gym/pocket-reverse-mermaid-hockey',shell:'.reverse-mermaid-hockey',type:'hockey',attr:'data-hockey-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-hockey-button',title:'[data-hockey-page="cover"]',titleName:'Reverse Mermaid Hockey',author:'TEAM a.r.g.'},
  {id:'lab/pocket-knight-move',shell:'.knight-move-pilot',type:'knight',attr:'data-knight-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-knight-button',title:'[data-knight-phase="0"]',titleName:'Knight Move',author:'OBONO'},
  {id:'lab/pocket-ring-puzzle',shell:'.ring-puzzle-pilot',type:'ring',attr:'data-ring-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-ring-control',title:'[data-ring-phase="0"]',titleName:'Ring Puzzle',author:'Skuratovich Sergey'},
  {id:'lab/pocket-floor-fall',shell:'.floor-fall-pilot',type:'floor',attr:'data-floor-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-floor-control',title:'[data-floor-phase="0"]',titleName:'Floor Fall',author:'Pharap'},
  {id:'lab/pocket-santa-packer',shell:'.starlight-packer',type:'packer',attr:'data-packer-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-packer-button',title:'[data-packer-page="cover"]',titleName:"Santa's Happy Little Packer",author:'Erwin Ried'},
  {id:'lab/pocket-undertow-beacon',shell:'.undertow-beacon-pilot',type:'undertow',attr:'data-undertow-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-undertow-button',title:'[data-undertow-scene="cover"]',titleName:'Undertow',author:'bitb4nger'},
  {id:'yard/pocket-tackle-box',shell:'.tackle-box-pilot',type:'tackle',attr:'data-tk-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-tk-control',title:'[data-tk-phase="0"]',titleName:'Tackle Box',author:'Matt Greer'},
  {id:'roof/pocket-jump-boy-2',shell:'.jump-boy-2-pilot',type:'jumpboy',attr:'data-jb2-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-jb2-button',title:'[data-jb2-scene="cover"]',titleName:'Jump Boy 2',author:'t-iwasaki'},
  {id:'yard/pocket-dazzle-glasswind',shell:'.dazzle-glasswind',type:'dazzle',attr:'data-daz-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-daz-control',title:'[data-daz-phase="0"]',titleName:'Dazzle Dash',author:'Peter Brown'},
  {id:'lab/pocket-star-peg-solitaire',shell:'.star-peg-solitaire',type:'peg',attr:'data-peg-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-peg-control',title:'[data-peg-phase="0"]',titleName:'Peg Solitaire',author:'Frank van de Ven'},
  {id:'lab/pocket-tiles-mosaic',shell:'.tiles-mosaic-pilot',type:'mosaic',attr:'data-mosaic-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-mosaic-button',title:'[data-mosaic-scene="cover"]',titleName:'Tiles',author:'Frank van de Ven'},
  {id:'lab/pocket-go-home-specimen-lab',shell:'.go-home-specimen-lab',type:'specimen',attr:'data-goh-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-goh-control',title:'[data-goh-phase="0"]',titleName:'Go Home',author:'Frank van de Ven'},
  {id:'yard/pocket-incher',shell:'.incher-pilot',type:'incher',attr:'data-incher-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-incher-button',title:'[data-incher-scene="cover"]',titleName:'Incher',author:'Dial (DLeinHellios)'},
  {id:'roof/pocket-stellar-impact',shell:'.stellar-impact-pilot',type:'stellar',attr:'data-stellar-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-stellar-button',title:'[data-stellar-page="cover"]',titleName:'Stellar Impact',author:'Athene Allen'},
  {id:'lab/pocket-logix',shell:'.logix-pilot',type:'logix',attr:'data-logix-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-logix-button',title:'[data-logix-phase="0"]',titleName:'Logix',author:'Filmote'},
  {id:'lab/pocket-ardudemon-starvault',shell:'.ardudemon-starvault',type:'starvault',attr:'data-starvault-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-starvault-control',title:'[data-starvault-scene="cover"]',titleName:'ArduDemon',author:'Sublinear'},
  {id:'yard/pocket-octet-night',shell:'.octet-night-pilot',type:'octet',attr:'data-oc-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-oc-control',title:'[data-oc-phase="0"]',titleName:'Octet Night',author:'Fran J. Alvarez'},
  {id:'yard/pocket-jelliboi-lantern-tide',shell:'.jelliboi-pilot',type:'jelliboi',attr:'data-jl-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-jl-control',title:'[data-jl-phase="0"]',titleName:'JelliBoi',author:'FreezingSnail'},
  {id:'yard/pocket-lagunita-lakeshore',shell:'.lagunita-lakeshore',type:'lagunita',attr:'data-lake-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-lake-control',title:'[data-lake-phase="0"]',titleName:'Lagunita',author:'Renato Grottesi / Guus Sliepen'},
  {id:'yard/pocket-trolly-fish-lantern-current',shell:'.trolly-fish-pilot',type:'trolly',attr:'data-tf-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-tf-control',title:'[data-tf-phase="0"]',titleName:'Trolly Fish',author:'TEAM a.r.g.'},
  {id:'yard/pocket-downdraft-shaft',shell:'.downdraft-shaft',type:'downdraft',attr:'data-down-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-down-control',title:'[data-down-phase="0"]',titleName:'DownDraft',author:'Tony Mamacos'},
  {id:'lab/pocket-pixelportal-tidal-arches',shell:'.pixelportal-pilot',type:'pixelportal',attr:'data-pa-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-pa-control',title:'[data-pa-phase="0"]',titleName:'PixelPortal',author:'jaguile6'},
  {id:'yard/pocket-buck-clockwork',shell:'.buck-clockwork',type:'buck',attr:'data-buck-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-buck-control',title:'[data-buck-phase="0"]',titleName:'Buck Off',author:'jaychugstein'},
  {id:'yard/pocket-ardubuggy-lunar-relay',shell:'.ardubuggy-lunar-relay',type:'lunar',attr:'data-ab-',keys:{1:'ArrowLeft',2:'ArrowRight',16:'z',32:'x'},control:'data-ab-control',title:'[data-ab-phase="0"]',titleName:'ArduBuggy',author:'NonoNano'},
  {id:'lab/pocket-banana-rocker',shell:'.banana-rocker-balance',type:'banana',attr:'data-balance-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-balance-control',title:'[data-balance-scene="cover"]',titleName:'Banana Rocker',author:'Tommy (rockTronica)'},
  {id:'lab/pocket-microtd-garden-lab',shell:'.microtd-garden-lab',type:'microtd',attr:'data-micro-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-micro-control',title:'.microtd-garden-lab[data-micro-phase="0"]',titleName:'MicroTD',author:'Miloslav Číž (drummyfish)'},
  {id:'yard/pocket-fast-aurora-circuit',shell:'.fast-aurora-circuit',type:'fast',attr:'data-fc-',keys:{1:'ArrowLeft',2:'ArrowRight',16:'z',32:'x'},control:'data-fc-control',title:'[data-fc-phase="0"]',titleName:'Fast',author:'Byron Holldorf'},
  {id:'lab/pocket-escaper-droid-mirror-archive',shell:'.escaper-droid-mirror-archive',type:'escaper',attr:'data-ed-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-ed-control',title:'[data-ed-phase="0"]',titleName:'Escaper Droid',author:'TEAM a.r.g.'},
  {id:'lab/pocket-fantasy-rampage',shell:'.fantasy-rampage-four-lights',type:'fourlights',attr:'data-four-lights-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-four-lights-control',title:'[data-four-lights-scene="cover"]',titleName:'Fantasy Rampage',author:'TEAM a.r.g.'},
  {id:'lab/pocket-mystic-balloon-canopy-lab',shell:'.mystic-balloon-canopy-lab',type:'canopy',attr:'data-mb-',keys:{1:'ArrowLeft',2:'ArrowRight',16:'z',32:'x'},control:'data-mb-control',title:'[data-mb-phase="0"]',titleName:'Mystic Balloon',author:'TEAM a.r.g.'},
  {id:'lab/pocket-german-whist-lantern-library',shell:'.german-whist-lantern-library',type:'whist',attr:'data-whist-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-whist-control',title:'[data-whist-scene="cover"]',titleName:'German Whist',author:'Press Play On Tape'},
  {id:'yard/pocket-sirene-tide-lantern',shell:'.sirene-tide-lantern',type:'sirene',attr:'data-tide-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-tide-control',title:'[data-tide-scene="cover"]',titleName:'Sirène',author:'TEAM a.r.g.'},
  {id:'yard/pocket-poop-panic-puddle-park',shell:'.poop-panic-puddle-park',type:'puddle',attr:'data-park-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-park-control',title:'[data-park-scene="cover"]',titleName:'Poop Panic',author:'inajob'},
  {id:'lab/pocket-rift-glowlane',shell:'.rift-glowlane',type:'rift',attr:'data-rift-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-rift-control',title:'[data-rift-scene="cover"]',titleName:'Rift',author:'sub1inear'},
  {id:'lab/pocket-farkle-classroom-dice',shell:'.farkle-classroom-dice',type:'farkle',attr:'data-dice-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-dice-control',title:'[data-dice-scene="cover"]',titleName:'Farkle',author:'Press Play On Tape'},
  {id:'lab/pocket-hashi-star-waterway',shell:'.hashi-star-waterway',type:'hashi',attr:'data-hs-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-hs-control',title:'[data-hs-phase="0"]',titleName:'Hashi',author:'Sebastian Nowozin'},
  {id:'lab/pocket-starlamp-beat-lab',shell:'.starlamp-beat-lab',type:'starlamp',attr:'data-beat-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-beat-control',title:'[data-beat-scene="cover"]',titleName:'Starlamp Beat',author:'shiyouganai'},
  {id:'yard/pocket-shadow-breeze-mail',shell:'.shadow-breeze-mail',type:'breeze',attr:'data-breeze-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-breeze-control',title:'[data-breeze-scene="cover"]',titleName:'Shadow Runner',author:'TEAM a.r.g.'},
  {id:'yard/pocket-rain-garden-relay',shell:'.rain-garden-relay',type:'rain',attr:'data-rain-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-rain-control',title:'[data-rain-scene="cover"]',titleName:'Rain Garden Relay',author:'Press Play On Tape'},
  {id:'lab/pocket-satellite-relay',shell:'.satellite-relay',type:'relay',attr:'data-relay-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-relay-control',title:'[data-relay-scene="cover"]',titleName:'Satellite Relay Workshop',author:'Freezing Snail'},
  {id:'gym/pocket-moonlight-mini-putt',shell:'.moonlight-mini-putt',type:'putt',attr:'data-putt-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-putt-control',title:'[data-putt-scene="title"]',titleName:'2D Minigolf',author:'David (Bennett) Ballentine'},
  {id:'yard/pocket-lantern-circuit-courier',shell:'.lantern-circuit',type:'lantern',attr:'data-lantern-',keys:lanternKeys,control:'data-lantern-control',title:'[data-lantern-scene="title"]',titleName:'Star Honor',author:'Wenceslao Villanueva Jr'},
  {id:'roof/pocket-observatory-lens-match',shell:'.observatory-lens',type:'lens',attr:'data-lens-',keys:lensKeys,control:'data-lens-control',title:'[data-lens-scene="title"]',titleName:'Arduboy extension prototype',author:'NoobGeek-Ilia'},
  {id:'lab/pocket-frostglass-twin-dock',shell:'.frostglass-twin-dock',type:'frost',attr:'data-frost-',keys:frostKeys,control:'data-frost-control',title:'[data-frost-scene="title"]',titleName:'Dark Star',author:'Mr.Blinky'},
  {id:'yard/pocket-starlit-parcel-deck',shell:'.starlit-parcel-deck',type:'starlitparcel',attr:'data-starlit-',keys:parcelKeys,control:'data-starlit-control',title:'[data-starlit-scene="title"]',titleName:'Back to the Jungle',author:'eried / Innovation Garage'},
  {id:'lab/pocket-lantern-bracket-lab',shell:'.lantern-bracket-lab',type:'glassbracket',attr:'data-lantern-',keys:bracketKeys,control:'data-lantern-control',title:'[data-lantern-scene="title"]',titleName:'Reversi',author:'OBONO'},
  {id:'lab/pocket-word-window-archive',shell:'.word-window-archive',type:'wordwindow',attr:'data-word-',keys:wordKeys,control:'data-word-control',title:'[data-word-scene="title"]',titleName:'Hangman',author:'serisman'},
   {id:'yard/pocket-cloud-notebook',shell:'.cloud-notebook',type:'skybook',attr:'data-cloud-',keys:skyKeys,control:'data-cloud-control',title:'[data-cloud-scene="title"]',titleName:'The Curse of AstaroK',author:'Press Play On Tape'},
  {id:'lab/pocket-komorebi-shadow-press',shell:'.komorebi-shadow-press',type:'shadow',attr:'data-shadow-',keys:shadowKeys,control:'data-shadow-control',title:'[data-shadow-scene="title"]',titleName:'ArduLO',author:'Jon Thysell'},
   {id:'gym/pocket-ribbon-duet',shell:'.ribbon-duet',type:'ribbon',attr:'data-duet-',keys:duetKeys,control:'data-duet-control',title:'[data-duet-scene="title"]',titleName:'StickFighter',author:'Tony Mamacos'},
  {id:'yard/pocket-acorn-loop-catcher',shell:'.acorn-loop-catcher',type:'acorn',attr:'data-acorn-',keys:acornKeys,control:'data-acorn-control',title:'[data-acorn-scene="title"]',titleName:'Crate Confusion',author:'phoboslab'},
   {id:'lab/pocket-orbit-ledger',shell:'.orbit-ledger',type:'ledger',attr:'data-ledger-',keys:ledgerKeys,control:'data-ledger-control',title:'[data-ledger-scene="title"]',titleName:'Cribbage',author:'Press Play On Tape'},
  {id:'lab/pocket-tailwind-handoff-lab',shell:'.tailwind-handoff-lab',type:'tailwind',attr:'data-tailwind-',keys:tailwindKeys,control:'data-tailwind-control',title:'[data-tailwind-scene="title"]',titleName:'Arduventure',author:'TEAM a.r.g.'},
  {id:'lab/pocket-canal-colorworks',shell:'.canal-colorworks',type:'canal',attr:'data-canal-',keys:canalKeys,control:'data-canal-control',title:'[data-canal-scene="title"]',titleName:'Flood Fill',author:'Gary Franz'},
  {id:'lab/pocket-prism-seal-bench',shell:'.prism-seal-bench',type:'prism',attr:'data-prism-',keys:prismKeys,control:'data-prism-control',title:'[data-prism-scene="title"]',titleName:'Psi Colo',author:'OBONO'},
  {id:'yard/pocket-dawn-gear-courier',shell:'.dawn-gear-courier',type:'dawn',attr:'data-dawn-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-dawn-control',title:'[data-dawn-scene="cover"]',titleName:'Road Trip',author:'Press Play On Tape'},
  {id:'lab/pocket-starlight-memory-post',shell:'.starlight-memory-post',type:'memory-post',attr:'data-smp-',keys:memoryKeys,control:'data-smp-control',title:'[data-smp-scene="title"]',titleName:'TnTank',author:'Vincentius Madya'},
  {id:'yard/pocket-phase-rail-workshop',shell:'.phase-rail-workshop',type:'phase-rail',attr:'data-ph-',keys:phaseKeys,control:'data-ph-control',title:'[data-ph-scene="cover"]',titleName:'Poitto',author:'inajob (@ina_ani)'},
  {id:'lab/pocket-sunbeam-sums',shell:'.sunbeam-sums',type:'sunbeam',attr:'data-sun-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-sun-control',title:'[data-sun-scene="title"]',titleName:'Calculate',author:'Frank van de Ven'},
  {id:'yard/pocket-windward-ring-flight',shell:'.windward-ring-flight',type:'windward',attr:'data-wind-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-wind-control',title:'[data-wind-scene="cover"]',titleName:'Escape From Earth',author:'jaychugstein'},
  {id:'yard/pocket-snowline-repair-cart',shell:'.snowline-repair-cart',type:'snowline',attr:'data-snow-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-snow-control',title:'[data-snow-scene="cover"]',titleName:'MicroTank',author:'Thomas Hartmann'},
  {id:'lab/pocket-library-book-relay',shell:'.library-book-relay',type:'book-relay',attr:'data-ll-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-ll-control',title:'[data-ll-scene="cover"]',titleName:'Forest Trader',author:'Brian Smith'},
  {id:'lab/pocket-klondike-workshop',shell:'.klondike-workshop',type:'klondike',attr:'data-kc-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-kc-control',title:'[data-kc-phase="0"]',titleName:'Solitaire',author:'Andy O’Neill'},
  {id:'yard/pocket-clockwork-arc-lab',shell:'.clockwork-arc-lab',type:'arc',attr:'data-arc-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-arc-control',title:'[data-arc-scene="cover"]',titleName:'Devil Pendulum World 1.02',author:'dima-78'},
  {id:'yard/pocket-letterpress-paths',shell:'.letterpress-paths',type:'letterpress',attr:'data-post-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-post-control',title:'[data-post-scene="cover"]',titleName:'Turtle Bridge',author:'Press Play On Tape'},
  {id:'lab/pocket-little-rook-studio',shell:'.little-rook-studio',type:'rook',attr:'data-lr-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-lr-control',title:'[data-lr-phase="0"]',titleName:'Little Rook Chess',author:'Oliver Kraus'},
  {id:'lab/pocket-bangi-star-seeds',shell:'.bangi-star-seeds',type:'bangi',attr:'data-bg-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-bg-control',title:'[data-bg-phase="0"]',titleName:'Bangi',author:'Ignacio Vina'},
  {id:'lab/pocket-spark-chime-school',shell:'.spark-chime-school',type:'spark',attr:'data-spark-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-spark-control',title:'[data-spark-scene="cover"]',titleName:'Spark Chime',author:'poevoid'},
  {id:'lab/pocket-catacomb-archive',shell:'.catacomb-archive',type:'catacomb',attr:'data-archive-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-archive-control',title:'[data-archive-scene="cover"]',titleName:'Catacombs of the Damned',author:'James Howard'},
 ];
 const pairs=[[1280,800,false,true],[568,320,true,true],[844,390,true,false]]
  // Every appended batch has its own exact physical paths below; do not duplicate it in the inherited matrix.
  .flatMap(([w,h,t,wins])=>modes.filter(mode=>!batch217Modes.includes(mode)&&!batch213Modes.includes(mode)&&!batch209Modes.includes(mode)&&!batch205Modes.includes(mode)&&!batch201Modes.includes(mode)&&!batch197Modes.includes(mode)&&!batch193Modes.includes(mode)&&!batch189Modes.includes(mode)&&!batch185Modes.includes(mode)&&!batch181Modes.includes(mode)&&!batch177Modes.includes(mode)&&!batch173Modes.includes(mode)&&!batch169Modes.includes(mode)&&!batch165Modes.includes(mode)&&!batch161Modes.includes(mode)&&!batch157Modes.includes(mode)&&!batch153Modes.includes(mode)&&!batch149Modes.includes(mode)&&!batch145Modes.includes(mode)&&!batch141Modes.includes(mode)&&!batch137Modes.includes(mode)&&!batch133Modes.includes(mode)&&!['downdraft','trolly','banana','lunar','microtd','fourlights','escaper','fast','sirene','whist','canopy','rift','puddle','farkle','catacomb','hashi','starlamp','breeze','spark','bangi','relay','rain','rook','letterpress','arc','klondike','snowline','book-relay','putt','windward','sunbeam','phase-rail','memory-post','dawn','prism','lantern','canal','lens','tailwind','frost','ledger','acorn','ribbon','shadow','skybook','wordwindow','glassbracket','starlitparcel'].includes(mode.type)&&!batch89Modes.includes(mode)&&!batch93Modes.includes(mode)&&!batch97Modes.includes(mode)&&!batch101Modes.includes(mode)&&!batch105Modes.includes(mode)&&!batch109Modes.includes(mode)&&!batch113Modes.includes(mode)&&!batch117Modes.includes(mode)&&!batch121Modes.includes(mode)&&!batch125Modes.includes(mode)&&!batch129Modes.includes(mode)).map(mode=>[w,h,t,wins,mode,false]))
 for(const type of ['packer','stellar','incher','specimen','mosaic','peg','dazzle','jumpboy','tackle','undertow'])pairs.push([320,568,true,false,modes.find(mode=>mode.type===type),true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='incher'),false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='mosaic'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='dazzle'),false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='dazzle'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='jumpboy'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='tackle'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='undertow'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='undertow'),false,true]);
 pairs.push([320,568,true,false,modes.find(mode=>mode.type==='lagunita'),true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='lagunita'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='lagunita'),true,true]);
 pairs.push([320,568,true,false,modes.find(mode=>mode.type==='octet'),true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='octet'),true,false,true]);
 pairs.push([320,568,true,false,modes.find(mode=>mode.type==='starvault'),true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='starvault'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='starvault'),false,true]);
 pairs.push([320,568,true,false,modes.find(mode=>mode.type==='jelliboi'),true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='jelliboi'),true,false,true]);
 pairs.push([320,568,true,false,modes.find(mode=>mode.type==='buck'),true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='buck'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='buck'),false,true]);
 pairs.push([320,568,true,false,modes.find(mode=>mode.type==='pixelportal'),true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='pixelportal'),true,false,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='pixelportal'),false,true]);
 const downMode=modes.find(mode=>mode.type==='downdraft');
 for(const [w,h,touch,win] of [[1280,800,false,true],[568,320,true,true],[844,390,true,false]])pairs.push([w,h,touch,win,downMode,false]);
 pairs.push([320,568,true,false,downMode,true]);
 pairs.push([390,844,true,false,downMode,true,false,true]);
 const trollyMode=modes.find(mode=>mode.type==='trolly');
 for(const [w,h,touch,win] of [[1280,800,false,true],[568,320,true,true],[844,390,true,false]])pairs.push([w,h,touch,win,trollyMode,false,!win]);
 pairs.push([320,568,true,false,trollyMode,true]);
 pairs.push([390,844,true,false,trollyMode,true,false,true]);
 pairs.push([390,844,true,false,trollyMode,false,true,true]);
 const bananaMode=modes.find(mode=>mode.type==='banana');
 pairs.push([1280,800,false,true,bananaMode,false],[568,320,true,true,bananaMode,false],[844,390,true,false,bananaMode,false]);
 pairs.push([320,568,true,false,modes.find(mode=>mode.type==='banana'),true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='banana'),true,false,true]);
 pairs.push([414,896,true,false,modes.find(mode=>mode.type==='banana'),true,true]);
 pairs.push([390,844,true,false,modes.find(mode=>mode.type==='banana'),false,true]);
 const lunarMode=modes.find(mode=>mode.type==='lunar');
 pairs.push([1280,800,false,true,lunarMode,false],[568,320,true,true,lunarMode,false],[844,390,true,false,lunarMode,false]);
 pairs.push([320,568,true,false,lunarMode,true],[390,844,true,false,lunarMode,true,false,true],[390,844,true,false,lunarMode,false,false,true]);
 const microMode=modes.find(mode=>mode.type==='microtd');
 pairs.push([1280,800,false,true,microMode,false],[568,320,true,true,microMode,false],
  [844,390,true,false,microMode,false,true],[320,568,true,false,microMode,true],
  [390,844,true,false,microMode,true,false,true],[414,896,true,false,microMode,true,true]);
 const fourlightsMode=modes.find(mode=>mode.type==='fourlights');
 pairs.push([1280,800,false,true,fourlightsMode,false],[568,320,true,true,fourlightsMode,false],[844,390,true,false,fourlightsMode,false]);
 pairs.push([320,568,true,false,fourlightsMode,true]);
 pairs.push([390,844,true,false,fourlightsMode,true,false,true]);
 pairs.push([390,844,true,false,fourlightsMode,false,true]);
 const archiveMode=modes.find(mode=>mode.type==='escaper');
 pairs.push([1280,800,false,true,archiveMode,false],[568,320,true,true,archiveMode,false],
  [844,390,true,false,archiveMode,false,true],[320,568,true,false,archiveMode,true],
  [390,844,true,false,archiveMode,true,false,true],[414,896,true,false,archiveMode,true,true],
  [390,844,true,false,archiveMode,false,true,true]);
 const fastMode=modes.find(mode=>mode.type==='fast');
 pairs.push([1280,800,false,true,fastMode,false],[568,320,true,true,fastMode,false],
  [844,390,true,false,fastMode,false],[320,568,true,false,fastMode,true],
  [390,844,true,false,fastMode,true,false,true],[414,896,true,false,fastMode,true,true]);
 const sireneMode=modes.find(mode=>mode.type==='sirene');
 pairs.push([1280,800,false,true,sireneMode,false],[568,320,true,true,sireneMode,false],
  [844,390,true,false,sireneMode,false,false],[390,844,true,false,sireneMode,false,true],
  [320,568,true,false,sireneMode,true],[390,844,true,false,sireneMode,true,false,true],
  [414,896,true,false,sireneMode,true,true,false]);
 const whistMode=modes.find(mode=>mode.type==='whist');
 pairs.push([1280,800,false,true,whistMode,false],[568,320,true,true,whistMode,false],
  [844,390,true,false,whistMode,false],[390,844,true,false,whistMode,false,true],
  [320,568,true,false,whistMode,true],[390,844,true,false,whistMode,true,true],
  [414,896,true,false,whistMode,true,false,true]);
 const canopyMode=modes.find(mode=>mode.type==='canopy');
 pairs.push([1280,800,false,true,canopyMode,false],[568,320,true,true,canopyMode,false],
  [844,390,true,false,canopyMode,false,false],[390,844,true,false,canopyMode,false,true],
  [320,568,true,false,canopyMode,true],[414,896,true,false,canopyMode,true,true,false],
  [390,844,true,false,canopyMode,true,false,true]);
 const riftMode=modes.find(mode=>mode.type==='rift');
 pairs.push([1280,800,false,true,riftMode,false],[568,320,true,true,riftMode,false],
  [844,390,true,false,riftMode,false,true],[390,844,true,false,riftMode,false,true,true],
  [320,568,true,false,riftMode,true],[390,844,true,false,riftMode,true,false,true],
  [414,896,true,false,riftMode,true,true,false]);
 const puddleMode=modes.find(mode=>mode.type==='puddle');
 pairs.push([1280,800,false,true,puddleMode,false],[568,320,true,true,puddleMode,false],
  [844,390,true,false,puddleMode,false,false],[390,844,true,false,puddleMode,false,true],
  [320,568,true,false,puddleMode,true],[390,844,true,false,puddleMode,true,true],
  [414,896,true,false,puddleMode,true,false,true]);
 const diceMode=modes.find(mode=>mode.type==='farkle');
 pairs.push([1280,800,false,true,diceMode,false],[568,320,true,true,diceMode,false],
  [844,390,true,false,diceMode,false,false],[390,844,true,false,diceMode,false,true,false],
  [414,896,true,false,diceMode,false,true,true],[320,568,true,false,diceMode,true],
  [844,390,false,false,diceMode,true,true,false],[390,844,true,false,diceMode,true,false,true]);
 const catacombMode=modes.find(mode=>mode.type==='catacomb');
 pairs.push([1280,800,false,true,catacombMode,false],[568,320,true,true,catacombMode,false],
  [844,390,true,false,catacombMode,false,true],[390,844,true,false,catacombMode,false,true,true],
  [320,568,true,false,catacombMode,true],[390,844,true,false,catacombMode,true,false,true],
  [414,896,true,false,catacombMode,true,true,false]);
 const hashiMode=modes.find(mode=>mode.type==='hashi');
 pairs.push([1280,800,false,true,hashiMode,false],[568,320,true,true,hashiMode,false],
  [844,390,true,false,hashiMode,false,false,false],[390,844,true,false,hashiMode,false,true,false],
  [320,568,true,false,hashiMode,true],[390,844,true,false,hashiMode,true,false,true],
  [414,896,true,false,hashiMode,true,true,false]);
 const beatMode=modes.find(mode=>mode.type==='starlamp');
 pairs.push([1280,800,false,true,beatMode,false],[568,320,true,true,beatMode,false],
  [844,390,true,false,beatMode,false,false,false],[414,896,true,false,beatMode,false,true,false],
  [320,568,true,false,beatMode,true,false,false],[390,844,true,false,beatMode,true,true,false],
  [844,390,true,false,beatMode,true,false,true],[1280,800,false,false,beatMode,true,true,true]);
 const breezeMode=modes.find(mode=>mode.type==='breeze');
 pairs.push([1280,800,false,true,breezeMode,false],[568,320,true,true,breezeMode,false],
  [844,390,true,true,breezeMode,false,true,true],
  [844,390,true,false,breezeMode,false,false,false],[390,844,true,false,breezeMode,false,true,false],
  [320,568,true,false,breezeMode,true,false,false],[390,844,true,false,breezeMode,true,true,false],
  [414,896,true,false,breezeMode,true,false,true]);
 const sparkMode=modes.find(mode=>mode.type==='spark');
 pairs.push([1280,800,false,true,sparkMode,false],[568,320,true,true,sparkMode,false],
  [844,390,true,false,sparkMode,false,false,false],[414,896,true,false,sparkMode,false,true,false],
  [320,568,true,false,sparkMode,true,false,false],[390,844,true,false,sparkMode,true,true,false],
  [844,390,true,false,sparkMode,true,false,true],[1280,800,false,false,sparkMode,true,true,true]);
 const bangiMode=modes.find(mode=>mode.type==='bangi');
 pairs.push([1280,800,false,true,bangiMode,false],[568,320,true,true,bangiMode,false],
  [844,390,true,false,bangiMode,false,false,false],[414,896,true,false,bangiMode,false,true,false],
  [320,568,true,false,bangiMode,true,false,false],[390,844,true,false,bangiMode,true,false,true],
  [844,390,true,false,bangiMode,true,true,false],[1280,800,false,false,bangiMode,true,true,true]);
 const relayMode=modes.find(mode=>mode.type==='relay');
 pairs.push([1280,800,false,true,relayMode,false],[568,320,true,true,relayMode,false],
  [844,390,true,false,relayMode,false,false,false],[390,844,true,false,relayMode,false,true,false],
  [320,568,true,false,relayMode,true,false,false],[390,844,true,false,relayMode,true,true,false],
  [414,896,true,false,relayMode,true,false,true],[1280,800,false,false,relayMode,true,true,true]);
 const rainMode=modes.find(mode=>mode.type==='rain');
 pairs.push([1280,800,false,true,rainMode,false],[568,320,true,true,rainMode,false],
  [844,390,true,false,rainMode,false,false,false],[390,844,true,false,rainMode,false,true,false],
  [320,568,true,false,rainMode,true,false,false],[390,844,true,false,rainMode,true,true,false],
  [414,896,true,false,rainMode,true,false,true],[1280,800,false,false,rainMode,true,true,true]);
 const rookMode=modes.find(mode=>mode.type==='rook');
 pairs.push([1280,800,false,true,rookMode,false],[568,320,true,true,rookMode,false],
  [844,390,true,false,rookMode,false,false,false],[414,896,true,false,rookMode,false,true,false],
  [320,568,true,false,rookMode,true,false,false],[390,844,true,false,rookMode,true,false,true],
  [844,390,true,false,rookMode,true,true,false],[1280,800,false,false,rookMode,true,true,true]);
 const postMode=modes.find(mode=>mode.type==='letterpress');
 pairs.push([1280,800,false,true,postMode,false],[568,320,true,true,postMode,false],
  [844,390,true,false,postMode,false,false,false],[414,896,true,false,postMode,false,true,false],
  [320,568,true,false,postMode,true,false,false],[390,844,true,false,postMode,true,false,true],
  [844,390,true,false,postMode,true,true,false],[1280,800,false,false,postMode,true,true,true]);
 const arcMode=modes.find(mode=>mode.type==='arc');
 pairs.push([1280,800,false,true,arcMode,false],[568,320,true,true,arcMode,false],
  [844,390,true,false,arcMode,false,false,false],[390,844,true,false,arcMode,false,true,false],
  [320,568,true,false,arcMode,true,false,false],[390,844,true,false,arcMode,true,false,true],
  [414,896,true,false,arcMode,true,true,false],[1280,800,false,false,arcMode,true,true,true]);
 const klonMode=modes.find(mode=>mode.type==='klondike');
 pairs.push([1280,800,false,true,klonMode,false],[568,320,true,true,klonMode,false],
  [844,390,true,false,klonMode,false,false,false],[414,896,true,false,klonMode,false,true,false],
  [320,568,true,false,klonMode,true,false,false],[390,844,true,false,klonMode,true,false,true],
  [844,390,true,false,klonMode,true,true,false],[1280,800,false,false,klonMode,true,true,true]);
 const snowMode=modes.find(mode=>mode.type==='snowline');
 pairs.push([1280,800,false,true,snowMode,false],[568,320,true,true,snowMode,false],
  [844,390,true,false,snowMode,false,false,false],[414,896,true,false,snowMode,false,true,false],
  [320,568,true,false,snowMode,true,false,false],[390,844,true,false,snowMode,true,false,true],
  [844,390,true,false,snowMode,true,true,false],[1280,800,false,false,snowMode,true,true,true]);
 const bookMode=modes.find(mode=>mode.type==='book-relay');
 pairs.push([1280,800,false,true,bookMode,false],[568,320,true,true,bookMode,false],
  [844,390,true,false,bookMode,false,false,false],[414,896,true,false,bookMode,false,true,false],
  [320,568,true,false,bookMode,true,false,false],[390,844,true,false,bookMode,true,false,true],
  [844,390,true,false,bookMode,true,true,false],[1280,800,false,false,bookMode,true,true,true]);
 const puttMode=modes.find(mode=>mode.type==='putt');
 pairs.push([1280,800,false,true,puttMode,false],[568,320,true,true,puttMode,false],
  [844,390,true,false,puttMode,false,false,false],[414,896,true,false,puttMode,false,true,false],
  [320,568,true,false,puttMode,true,false,false],[390,844,true,false,puttMode,true,false,true],
  [844,390,true,false,puttMode,true,true,false],[1280,800,false,false,puttMode,true,true,true]);
 const windMode=modes.find(mode=>mode.type==='windward');
 pairs.push([1280,800,false,true,windMode,false],[568,320,true,true,windMode,false],
  [844,390,true,false,windMode,false,false,false],[414,896,true,false,windMode,false,true,false],
  [320,568,true,false,windMode,true,false,false],[390,844,true,false,windMode,true,false,true],
  [844,390,true,false,windMode,true,true,false],[1280,800,false,false,windMode,true,true,true]);
 assert.equal(pairs.length,324,'all inherited real play cases retained before new Sunbeam tests');
 const sunbeamMode=modes.find(mode=>mode.type==='sunbeam');
 pairs.push([1280,800,false,true,sunbeamMode,false],[568,320,true,true,sunbeamMode,false],
  [844,390,true,false,sunbeamMode,false,false,false],[414,896,true,false,sunbeamMode,false,true,false],
  [320,568,true,false,sunbeamMode,true,false,false],[390,844,true,false,sunbeamMode,true,false,true],
  [844,390,true,false,sunbeamMode,true,true,false],[1280,800,false,false,sunbeamMode,true,true,true]);
 assert.equal(pairs.length,332,'all prior natural Rush case identities retained');
 const phaseMode=modes.find(mode=>mode.type==='phase-rail');
 pairs.push([1280,800,false,true,phaseMode,false],[568,320,true,true,phaseMode,false],
  [844,390,true,false,phaseMode,false,false,false],[414,896,true,false,phaseMode,false,true,false],
  [320,568,true,false,phaseMode,true,false,false],[390,844,true,false,phaseMode,true,false,true],
  [844,390,true,false,phaseMode,true,true,false],[1280,800,false,false,phaseMode,true,true,true]);
 assert.equal(pairs.length,340,'eight actual Phase Rail host cases added');
 const memoryPostMode=modes.find(mode=>mode.type==='memory-post');
 pairs.push([1280,800,false,true,memoryPostMode,false],[568,320,true,true,memoryPostMode,false],
  [844,390,true,false,memoryPostMode,false,false,false],[414,896,true,false,memoryPostMode,false,true,false],
  [320,568,true,false,memoryPostMode,true,false,false],[390,844,true,false,memoryPostMode,true,false,true],
  [844,390,true,false,memoryPostMode,true,true,false],[1280,800,false,false,memoryPostMode,true,true,true]);
 assert.equal(pairs.length,348,'eight actual Memory Post host cases added without changing the original 340');
 const gearMode=modes.find(mode=>mode.type==='dawn');
 pairs.push([1280,800,false,true,gearMode,false],[568,320,true,true,gearMode,false],
  [844,390,true,false,gearMode,false,false,false],[414,896,true,false,gearMode,false,true,false],
  [320,568,true,false,gearMode,true,false,false],[390,844,true,false,gearMode,true,false,true],
  [844,390,true,false,gearMode,true,true,false],[1280,800,false,false,gearMode,true,true,true]);
 assert.equal(pairs.length,356,'the 348 inherited real-entry cases retain order and eight Dawn cases are appended');
 const prismMode=modes.find(mode=>mode.type==='prism');
 pairs.push([1280,800,false,true,prismMode,false],[568,320,true,true,prismMode,false],
  [844,390,true,false,prismMode,false,false,false],[414,896,true,false,prismMode,false,true,false],
  [320,568,true,false,prismMode,true,false,false],[390,844,true,false,prismMode,true,false,true],
  [844,390,true,false,prismMode,true,true,false],[1280,800,false,false,prismMode,true,true,true]);
 assert.equal(pairs.length,364,'eight actual Prism host inputs append to unchanged 356');
 const lanternMode=modes.find(mode=>mode.type==='lantern');
 pairs.push([1280,800,false,true,lanternMode,false],[568,320,true,true,lanternMode,false],
  [844,390,true,false,lanternMode,false,false,false],[414,896,true,false,lanternMode,false,true,false],
  [320,568,true,false,lanternMode,true,false,false],[390,844,true,false,lanternMode,true,false,true],
  [844,390,true,false,lanternMode,true,true,false],[1280,800,false,false,lanternMode,true,true,true]);
 assert.equal(pairs.length,372,'eight actual lighthouse host paths append to unchanged 364');
 const canalMode=modes.find(mode=>mode.type==='canal');
 pairs.push([1280,800,false,true,canalMode,false],[568,320,true,true,canalMode,false],
  [844,390,true,false,canalMode,false,false,false],[414,896,true,false,canalMode,false,true,false],
  [320,568,true,false,canalMode,true,false,false],[390,844,true,false,canalMode,true,false,true],
  [844,390,true,false,canalMode,true,true,false],[1280,800,false,false,canalMode,true,true,true]);
 assert.equal(pairs.length,380,'eight real Canal paths append to the unchanged 372');
 const lensMode=modes.find(mode=>mode.type==='lens');
 pairs.push([1280,800,false,true,lensMode,false],[568,320,true,true,lensMode,false],
  [844,390,true,false,lensMode,false,false,false],[414,896,true,false,lensMode,false,true,false],
  [320,568,true,false,lensMode,true,false,false],[390,844,true,false,lensMode,true,false,true],
  [844,390,true,false,lensMode,true,true,false],[1280,800,false,false,lensMode,true,true,true]);
 assert.equal(pairs.length,388,'eight real observatory paths append to the unchanged 380');
 const tailwindMode=modes.find(mode=>mode.type==='tailwind');
 pairs.push([1280,800,false,true,tailwindMode,false],[568,320,true,true,tailwindMode,false],
  [844,390,true,false,tailwindMode,false,false,false],[414,896,true,false,tailwindMode,false,true,false],
  [320,568,true,false,tailwindMode,true,false,false],[390,844,true,false,tailwindMode,true,false,true],
  [844,390,true,false,tailwindMode,true,true,false],[1280,800,false,false,tailwindMode,true,true,true]);
 assert.equal(pairs.length,396,'eight actual Tailwind entries append to the unchanged 388');
 const frostMode=modes.find(mode=>mode.type==='frost');
 pairs.push([1280,800,false,true,frostMode,false],[568,320,true,true,frostMode,false],
  [844,390,true,false,frostMode,false,false,false],[414,896,true,false,frostMode,false,true,false],
  [320,568,true,false,frostMode,true,false,false],[390,844,true,false,frostMode,true,false,true],
  [844,390,true,false,frostMode,true,true,false],[1280,800,false,false,frostMode,true,true,true]);
 assert.equal(pairs.length,404,'eight actual Frostglass paths append to the unchanged 396');
 const ledgerMode=modes.find(mode=>mode.type==='ledger');
 pairs.push([1280,800,false,true,ledgerMode,false],[568,320,true,true,ledgerMode,false],
  [844,390,true,false,ledgerMode,false,false,false],[414,896,true,false,ledgerMode,false,true,false],
  [320,568,true,false,ledgerMode,true,false,false],[390,844,true,false,ledgerMode,true,false,true],
  [844,390,true,false,ledgerMode,true,true,false],[1280,800,false,false,ledgerMode,true,true,true]);
 assert.equal(pairs.length,412,'eight true Orbit Ledger cases append to the unchanged 404');
 const acornMode=modes.find(mode=>mode.type==='acorn');
  pairs.push([1280,800,false,true,acornMode,false],[568,320,true,true,acornMode,false],
   [844,390,true,false,acornMode,false,false,false],[414,896,true,false,acornMode,false,true,false],
   [320,568,true,false,acornMode,true,false,false],[390,844,true,false,acornMode,true,false,true],
   [844,390,true,false,acornMode,true,true,false],[1280,800,false,false,acornMode,true,true,true]);
  assert.equal(pairs.length,420,'eight true Acorn paths after all unchanged 412');
  const ribbonMode=modes.find(mode=>mode.type==='ribbon');
  pairs.push([1280,800,false,true,ribbonMode,false],[568,320,true,true,ribbonMode,false],
   [844,390,true,false,ribbonMode,false,false,false],[414,896,true,false,ribbonMode,false,true,false],
   [320,568,true,false,ribbonMode,true,false,false],[390,844,true,false,ribbonMode,true,false,true],
   [844,390,true,false,ribbonMode,true,true,false],[1280,800,false,false,ribbonMode,true,true,true]);
  assert.equal(pairs.length,428,'eight real Ribbon Duet paths added after the unchanged 420');
  const shadowMode=modes.find(mode=>mode.type==='shadow');
  pairs.push([1280,800,false,true,shadowMode,false,false,false,'solve'],[568,320,true,true,shadowMode,false,false,false,'solve'],
   [844,390,true,false,shadowMode,true,false,false,'preview'],[414,896,true,false,shadowMode,true,false,true,'two-marks'],
   [320,568,true,false,shadowMode,true,false,false,'idle'],[390,844,true,false,shadowMode,true,true,false,'wrong-budget'],
   [844,390,true,false,shadowMode,true,true,true,'one-brush'],[1280,800,false,false,shadowMode,true,false,true,'held-A']);
  assert.equal(pairs.length,436,'eight true Shadow Press paths after all unchanged 428');
  const skyMode=modes.find(mode=>mode.type==='skybook');
  pairs.push([1280,800,false,true,skyMode,false],[568,320,true,true,skyMode,false],
   [844,390,true,false,skyMode,false,false,false],[414,896,true,false,skyMode,false,true,false],
   [320,568,true,false,skyMode,true,false,false],[390,844,true,false,skyMode,true,false,true],
   [844,390,true,false,skyMode,true,true,false],[1280,800,false,false,skyMode,true,true,true]);
  assert.equal(pairs.length,444,'eight real Cloud Notebook routes added after unchanged 436');
  const wordMode=modes.find(mode=>mode.type==='wordwindow');
  pairs.push([1280,800,false,true,wordMode,false,false,false,null,'solve'],[568,320,true,true,wordMode,false,false,false,null,'solve'],
   [844,390,true,false,wordMode,true,false,false,null,'hint-preview'],[414,896,true,false,wordMode,true,false,true,null,'near-word'],
   [320,568,true,false,wordMode,true,false,false,null,'idle'],[390,844,true,false,wordMode,true,true,false,null,'wrong-budget'],
   [844,390,true,false,wordMode,true,false,true,null,'duplicate-miss'],[1280,800,false,false,wordMode,true,false,true,null,'held-A']);
  assert.equal(pairs.length,452,'eight true Word Window paths after all unchanged 444');
  const bracketMode=modes.find(mode=>mode.type==='glassbracket');
  pairs.push([1280,800,false,true,bracketMode,false,false,false,null,null,'solve'],[568,320,true,true,bracketMode,false,false,false,null,null,'solve-undo'],
   [390,844,true,false,bracketMode,true,false,false,null,null,'partial'],[414,896,true,false,bracketMode,true,false,false,null,null,'idle'],
   [320,568,true,false,bracketMode,true,true,false,null,null,'bad-budget'],[844,390,true,false,bracketMode,true,false,false,null,null,'host-clock'],
   [844,390,true,false,bracketMode,true,false,false,null,null,'undo'],[1280,800,false,false,bracketMode,true,false,false,null,null,'occupied']);
  assert.equal(pairs.length,460,'eight real glass bracket paths after unchanged 452');
  const parcelMode=modes.find(mode=>mode.type==='starlitparcel');
  pairs.push([1280,800,false,true,parcelMode,false,false,false,null,null,null,'solve'],[568,320,true,true,parcelMode,false,false,false,null,null,null,'solve'],
   [390,844,true,false,parcelMode,true,false,false,null,null,null,'dock-only'],[320,568,true,false,parcelMode,true,true,false,null,null,null,'collision'],
   [844,390,true,false,parcelMode,true,false,false,null,null,null,'brake'],[414,896,true,false,parcelMode,true,false,false,null,null,null,'idle'],
   [844,390,true,false,parcelMode,true,false,false,null,null,null,'first-parcel'],[932,430,true,false,parcelMode,true,false,false,null,null,null,'host-clock']);
  assert.equal(pairs.length,468,'eight real starlit parcel paths after the unchanged 460');
  pairs.push(...batch89Cases());
  assert.equal(pairs.length,500,'32 real game paths follow the unchanged 468');
  pairs.push(...batch93Cases());
  assert.equal(pairs.length,532,'previous exact scopes remain unchanged');
  pairs.push(...batch97Cases());
  assert.equal(pairs.length,564,'previous exact scopes remain unchanged');
  pairs.push(...batch101Cases());
  pairs.push(...batch105Cases());
  pairs.push(...batch109Cases());
  pairs.push(...batch113Cases());
  pairs.push(...batch117Cases());
  pairs.push(...batch121Cases());
  pairs.push(...batch125Cases());
  assert.equal(pairs.length,788,'all previous real native scenarios are unchanged');
  pairs.push(...batch129Cases());
  assert.equal(pairs.length,820,'32 new real native paths join the unchanged 788');
  pairs.push(...batch133Cases());
  assert.equal(pairs.length,852,'32 new real native paths join the unchanged 820');
  pairs.push(...batch137Cases());
  pairs.push(...batch141Cases());
  pairs.push(...batch145Cases());
  assert.equal(pairs.length,948,'32 new real native paths join the unchanged 916');
  pairs.push(...batch149Cases());
  assert.equal(pairs.length,980,'32 new real native paths join the unchanged 948');
  pairs.push(...batch153Cases());
  pairs.push(...batch157Cases());
  assert.equal(pairs.length,1044,'32 new real native paths join the unchanged 1012');
  pairs.push(...batch161Cases());
  assert.equal(pairs.length,1076,'32 new real native paths join the unchanged 1044');
  pairs.push(...batch165Cases());
  assert.equal(pairs.length,1108,'32 new real native paths join the unchanged 1076');
  pairs.push(...batch169Cases());
  assert.equal(pairs.length,1140,'32 new real native paths join the unchanged 1108');
  pairs.push(...batch173Cases());
  assert.equal(pairs.length,1172,'32 new real native paths join the unchanged 1140');
  pairs.push(...batch177Cases());
  assert.equal(pairs.length,1204,'32 new real native paths join the unchanged 1172');
  pairs.push(...batch181Cases());
  assert.equal(pairs.length,1236,'32 new real native paths join the unchanged 1204');
  pairs.push(...batch185Cases());
  assert.equal(pairs.length,1268,'32 new real native paths join the unchanged 1236');
  pairs.push(...batch189Cases());
  assert.equal(pairs.length,1300,'32 new real native paths join the unchanged 1268');
  pairs.push(...batch193Cases());
  assert.equal(pairs.length,1332,'32 new real native paths join the unchanged 1300');
  pairs.push(...batch197Cases());
  pairs.push(...batch201Cases());
  pairs.push(...batch205Cases());
  pairs.push(...batch209Cases());
  pairs.push(...batch213Cases());
  pairs.push(...batch217Cases());
  assert.equal(pairs.length,1524,'32 new real native paths join the unchanged 1492');
  const plan=selectNaturalRushCases(pairs,{only:process.env.POCKET_NATURAL_ONLY,shard:process.env.POCKET_NATURAL_SHARD});
 console.log('Natural Rush browser shard '+plan.index+'/'+plan.count+': '+plan.cases.length+' of '+plan.total+' scenarios');
 for(const [width,height,touch,wins,mode,unqualified,activeTimeout,browseOnly,shadowCase,wordCase,bracketCase,parcelCase,batchTest] of plan.cases){
  const inBatch=batch89Modes.includes(mode);
  const inLater=batch93Modes.includes(mode);
  const inNewest=batch97Modes.includes(mode);
  const inCentury=batch101Modes.includes(mode);
  const inNewWave=batch105Modes.includes(mode);
  const inFinalWave=batch109Modes.includes(mode);
  const inBatch113=batch113Modes.includes(mode);
  const inBatch117=batch117Modes.includes(mode);
  const inBatch121=batch121Modes.includes(mode);
  const inBatch125=batch125Modes.includes(mode);
  const inBatch129=batch129Modes.includes(mode);
  const inBatch133=batch133Modes.includes(mode);
  const inBatch137=batch137Modes.includes(mode);
  const inBatch141=batch141Modes.includes(mode);
  const inBatch145=batch145Modes.includes(mode);
  const inBatch149=batch149Modes.includes(mode);
  const inBatch153=batch153Modes.includes(mode);
  const inBatch157=batch157Modes.includes(mode);
  const inBatch161=batch161Modes.includes(mode);
  const inBatch165=batch165Modes.includes(mode);
  const inBatch169=batch169Modes.includes(mode);
  const inBatch173=batch173Modes.includes(mode);
  const inBatch177=batch177Modes.includes(mode);
  const inBatch181=batch181Modes.includes(mode);
  const inBatch185=batch185Modes.includes(mode);
  const inBatch189=batch189Modes.includes(mode);
  const inBatch193=batch193Modes.includes(mode);
  const inBatch197=batch197Modes.includes(mode);
  const inBatch201=batch201Modes.includes(mode);
  const inBatch205=batch205Modes.includes(mode);
  const inBatch209=batch209Modes.includes(mode);
  const inBatch213=batch213Modes.includes(mode);
  const inBatch217=batch217Modes.includes(mode);
  const hasBatchFixture=typeof mode.driver==='function'&&typeof mode.save==='string';
  if(batchTest)assert(hasBatchFixture,mode.type+' named scenario must provide a genuine input driver and full-game save key');
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  p.setDefaultTimeout(12500);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  if(mode.type==='buck'&&activeTimeout)await p.addInitScript(([key,pacing])=>{
   try{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(pacing));}catch{}
  },[clockworkSave,clockworkPacing]);
  if(mode.type==='downdraft'&&browseOnly)await p.addInitScript(([key,prefs])=>{
    try{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(prefs));}catch{}
  },[shaftSave,shaftSettings]);
  const act=locator=>touch?locator.tap():locator.click();
  const card=p.locator('[data-asr-library-entry="'+mode.id+'"]');
  const library=async()=>{await act(p.getByRole('button',{name:'図鑑',exact:true}));};
  const saved=()=>p.evaluate(([key,id])=>JSON.parse(localStorage.getItem(key)||'{}').entries?.[id]??null,[save,mode.id]);
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90_000});
  await p.getByRole('heading',{name:'ミニゲームラッシュ',exact:true}).waitFor({timeout:90_000});
  await library();
  assert.equal(await card.count(),0,'locked cabinet has no title-specific library entry');
  assert(await p.locator('[data-asr-locked="true"]:disabled .asr-locked-thumb').count()>0,'anonymous locked placeholders remain in the catalog');
  await act(p.getByRole('button',{name:/タイトルへ/}));
  const variant=(inBatch181||inBatch185||inBatch193||inBatch197||inBatch201||inBatch205||inBatch209||inBatch213||inBatch217)&&mode.seeded?((inBatch217&&mode.caseVariants)?mode.caseVariants[wins?(touch?1:0):mode.trials.indexOf(batchTest)+2]:(wins?(touch?1:0):mode.trials.indexOf(batchTest)+2)):null;
  const seed=await p.evaluate(([id,suggested])=>{
    const found=window.__w3Find(id,suggested??undefined); if(found===undefined)throw Error('No natural second-round rotation for '+id);
    // Choose only the initial Rush rotation so the unmodified second round is this port.
    // Restore the real RNG after launch, before providing any player input.
    window.__w3Rng=Math.random;Math.random=()=>found/2**32;return found;
  },[mode.id,variant===null?null:(inBatch217?batch217NaturalSeeds[mode.id]:inBatch213?batch213NaturalSeeds[mode.id]:inBatch209?batch209NaturalSeeds[mode.id]:inBatch205?batch205NaturalSeeds[mode.id]:inBatch201?batch201NaturalSeeds[mode.id]:inBatch197?batch197NaturalSeeds[mode.id]:inBatch193?batch193NaturalSeeds[mode.id]:inBatch185?swingNaturalSeeds:balloonNaturalSeeds)[variant]]);
  await startRushMix(p,act);
  const cabinet=p.locator('.asr-native-cabinet'),firstHost=p.locator('.cloudgarden-pilot');
  const native=()=>p.evaluate(()=>window.__cloudNative);
  const state=()=>p.evaluate(()=>{
   // Read the genuine mounted cabinet in one DOM operation: the real host
   // removes the previous round before mounting the next one.
   const e=document.querySelector('.asr-native-cabinet');
   return e?{tag:e.dataset.asrPhase,number:Number(e.dataset.asrRound),entry:e.dataset.asrEntry,outcome:e.dataset.asrOutcome}:{tag:null,number:null,entry:null,outcome:null};
  });
  const cdp=touch?await p.context().newCDPSession(p):null;
  const reach=async(fn,label,threshold=240)=>{for(let i=0;i<threshold;i++){if(await fn())return;await p.clock.runFor(25);}throw Error(mode.type+' never reached '+label);};
  await p.evaluate(()=>{Math.random=window.__w3Rng;delete window.__w3Rng;});
  await reach(async()=>await firstHost.isVisible()&&(await native())?.phase===1,'first genuine garden READY');
  const first=await state();assert.equal(first.number,1);assert.equal(first.entry,cloud);assert.equal(first.tag,'play');
  assert.equal(await saved(),null);
  async function holdGarden(mask){
   const key={1:'ArrowLeft',2:'ArrowRight',32:'x'}[mask];
   if(!touch){await p.keyboard.down(key);return ()=>p.keyboard.up(key);}
   const target=firstHost.locator('[data-cloudgarden-control="'+mask+'"]');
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

  let release=await holdGarden(1);await ticks(3);await release();
  await ticks(121-(await native()).ticks);assert.equal((await native()).x,59);
  for(let i=0;i<3;i++){release=await holdGarden(32);await ticks(1);await release();await ticks(1);}
  assert.equal((await native()).charges,97);
  await ticks(83);
  release=await holdGarden(2);await ticks(2);await release();
  await reach(async()=>(await state()).outcome==='clear','real first native success');
  assert.equal(await saved(),null,'first native trial cannot unlock another game');
  await reach(async()=>(await state()).number===2,'natural second native trial');
  const second=await state();
  assert.equal(second.tag,'ready');assert.equal(second.entry,mode.id);assert.equal(await saved(),null,'native READY has not been played');
  assert.equal(await p.locator('.asr-action-stage,.asr-original,.asr-chapter-menu').count(),0);
  console.log('NATURAL',mode.type,'first real native game',first.entry,'→',mode.id,'seed',seed,'goal',wins?'win':'miss');
  await reach(async()=>(await state()).tag==='play','second native PLAY');
  const playAt=await p.evaluate(()=>performance.now());
  const host=p.locator(mode.shell);await host.waitFor();
  const lcd=host.locator('.arduboy-display');await lcd.waitFor();
  const panel=await lcd.boundingBox();assert(panel);
  if(width>height)assert(Math.abs(panel.x+panel.width/2-width/2)<=1.5,'horizontal LCD center '+mode.type);
  const attr=n=>host.getAttribute(mode.attr+n);
  const hold=async mask=>{
   const buttons=Object.keys(mode.keys).map(Number).filter(n=>mask&n);
   if(!touch){
    for(const n of buttons)await p.keyboard.down(mode.keys[n]);
    return async()=>{for(const n of buttons.toReversed())await p.keyboard.up(mode.keys[n]);};
   }
   const points=[];
   for(const n of buttons){
    const nativeControl=mode.controlValues?.[n]??(['incher','mosaic','undertow'].includes(mode.type)?({1:1,2:2,4:3,8:4,16:5,32:6})[n]:n);
    const target=host.locator('['+mode.control+'="'+nativeControl+'"]'),box=await target.boundingBox();
    assert(box&&box.width>=44&&box.height>=44,n+' true touch dimensions');
    assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));}),'real controls must be reachable');
    points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:n});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const tap=async(mask,time=45)=>{const release=await hold(mask);await p.clock.runFor(time);await release();await p.clock.runFor(38);};
  const proof=async suffix=>{
   if(!process.env.QA_OUTPUT)return;
   const variation=hasBatchFixture?'-'+batchTest:mode.type==='starlitparcel'?'-'+parcelCase:mode.type==='glassbracket'?'-'+bracketCase:mode.type==='wordwindow'?'-'+wordCase:mode.type==='shadow'?'-'+shadowCase:mode.type==='acorn'?'-'+(unqualified?(activeTimeout?(browseOnly?'wrong-lane':'wrong-shape-twice'):(browseOnly?'closed-at-contact':'idle')):wins?'all-three-catches':activeTimeout?'first-then-two-mismatches':'first-then-deadline'):mode.type==='ledger'?'-'+(unqualified?(activeTimeout?(browseOnly?'wrong-filled-bay':'overflow-refused'):(browseOnly?'partial-only':'idle')):wins?'both-exact-totals':activeTimeout?'first-then-wrong-full-bay':'first-then-deadline'):mode.type==='frost'?'-'+(unqualified?(activeTimeout?(browseOnly?'wrong-shape':'spent-budget'):(browseOnly?'through-dock-undone':'idle')):wins?'both-shapes-docked':activeTimeout?'first-and-moved-away':'first-and-deadline'):mode.type==='tailwind'?'-'+(unqualified?(activeTimeout?(browseOnly?'too-slow':'too-fast'):(browseOnly?'correct-preview':'idle')):wins?'three-handoffs':activeTimeout?'first-and-mismatch':'first-and-deadline'):mode.type==='lens'?'-'+(unqualified?(activeTimeout?(browseOnly?'aligned-then-cancelled':'wrong-height-and-range'):(browseOnly?'aligned-still-held':'idle')):wins?'both-observations':activeTimeout?'one-and-wrong-reach':'one-then-time'):mode.type==='canal'?'-'+(unqualified?(activeTimeout?(browseOnly?'dry-budget':'wrong-dye'):(browseOnly?'unmarked-growth':'idle')):wins?'full-waterway':activeTimeout?'intake-and-budget':'intake-and-deadline'):mode.type==='lantern'?'-'+(unqualified?(activeTimeout?(browseOnly?'beacon-without-b':'wrong-port'):(browseOnly?'recharge-only':'idle')):wins?'both-beacons':activeTimeout?'first-and-next-arrival':'first-and-stop'):mode.type==='prism'?'-'+(unqualified?(activeTimeout?(browseOnly?'real-move-budget':'mismatched-dock'):(browseOnly?'aligned-without-press':'idle')):wins?'two-stamps':activeTimeout?'one-then-budget':'one-and-deadline'):mode.type==='dawn'?'-'+(unqualified?(activeTimeout?(browseOnly?'wrong-lane':'wrong-gear'):(browseOnly?'shift-and-brake':'idle')):wins?'two-real-deliveries':activeTimeout?'first-then-wrong-lane':'first-and-stopped'):mode.type==='memory-post'?'-'+(unqualified?(activeTimeout?(browseOnly?'four-misses':'two-misses'):(browseOnly?'move-and-hint':'idle')):wins?'two-letters':activeTimeout?'first-and-second-hint':'first-only'):mode.type==='phase-rail'?'-'+(unqualified?(activeTimeout?(browseOnly?'three-falls':'dry-switch'):(browseOnly?'switch-no-crossing':'idle')):wins?'both-bridges':activeTimeout?'one-and-toggle-second':'one-and-stop'):mode.type==='sunbeam'?'-'+(unqualified?(activeTimeout?(browseOnly?'three-wrong':'one-wrong'):(browseOnly?'move-only':'idle')):wins?'three-correct':activeTimeout?'late-recharge-host-time':'one-correct-native-time'):mode.type==='windward'?'-'+(unqualified?(activeTimeout?(browseOnly?'wrong-heading':'wrong-height'):(browseOnly?'rotation-only':'idle')):wins?'both-rings':activeTimeout?'one-then-pose':'one-and-coast') : mode.type==='putt'?'-'+(unqualified?(activeTimeout?(browseOnly?'stroke-limit':'missed'):(browseOnly?'retee-only':'idle')):wins?'both-cups':activeTimeout?'one-then-miss':'one') : mode.type==='book-relay'?'-'+(unqualified?(activeTimeout?(browseOnly?'steps':'wrong-desk'):(browseOnly?'pickup-only':'idle')):wins?'both-deliveries':activeTimeout?'one-and-second-desk':'one') : mode.type==='snowline'?'-'+(unqualified?(activeTimeout?(browseOnly?'slipped':'wrong-part'):(browseOnly?'pickup-only':'idle')):wins?'both-repairs':activeTimeout?'one-at-bench':'one') : mode.type==='arc'?'-'+(unqualified?(activeTimeout?(browseOnly?'cut-under':'dry-brake'):(browseOnly?'walk-only':'idle')):wins?'two-samples':activeTimeout?'one-then-walk':'one') : mode.type==='letterpress'?'-'+(unqualified?(activeTimeout?(browseOnly?'real-slips':'loaded-vault-refused'):(browseOnly?'closed-intake':'idle')):wins?'two-prints':activeTimeout?'printed-then-slipped':'printed-then-time') : mode.type==='rain'?'-'+(unqualified?(activeTimeout?(browseOnly?'closed':'dry'):browseOnly?'catch-only':'idle'):wins?'two-beds':activeTimeout?'one-and-closed':'one') : mode.type==='relay'?'-'+(unqualified?(activeTimeout?(browseOnly?'mismatch':'dry'):browseOnly?'aligned':'idle'):wins?'linked':activeTimeout?'one-mismatch':'one') : mode.type==='breeze'?'-'+(unqualified?(activeTimeout?'early':browseOnly?'wrong':'idle'):wins?(activeTimeout?'recovery':'clean'):(activeTimeout?'duck-only':'jump-only')):'';
   const path=join(output,mode.type+'-'+suffix+'-'+width+'x'+height+variation+'.png');
   if(suffix.includes('miss'))await p.screenshot({path});else await host.screenshot({path});
  };
  const v=async key=>Number(await attr(key));
  const batchArgs={mode,test:batchTest,seed,advance:ms=>p.clock.runFor(ms),hold,host,page:p,state,playAt,wins,saved,reach,proof,act,library,card,width,height,touch};
  if(hasBatchFixture){
   batchArgs.driver=mode.driver(batchArgs);
   batchArgs.record=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),mode.save);
  }
  const auroraSave='learning-rogue:fast-aurora-circuit:v1';
  const auroraMemory=()=>p.evaluate(key=>localStorage.getItem(key),auroraSave);
  const fastExpect=(k,want)=>reach(async()=>await attr(k)===String(want),'Aurora Circuit '+k+'='+want);
  const drive=(opts={})=>driveAurora({observe:()=>observeAurora(host),hold,tick:ms=>p.clock.runFor(ms),...opts});
  const canopySave='learning-rogue:mystic-balloon-canopy-lab:v1';
  const canopyMemory=()=>p.evaluate(k=>localStorage.getItem(k),canopySave);
  const canopyExpect=(k,want)=>reach(async()=>await attr(k)===String(want),'Canopy '+k+'='+want);
  // Preserve held input when its mask is unchanged; the two-tick inflation delay is part of the game.
  let canopyHeld=0;
  async function canopySet(mask){
   if(canopyHeld===mask)return;
   const keys=[[1,'ArrowLeft'],[2,'ArrowRight'],[16,'z'],[32,'x']];
   if(!touch){
    for(const [bit,key] of keys)if((canopyHeld&bit)&&!(mask&bit))await p.keyboard.up(key);
    for(const [bit,key] of keys)if((mask&bit)&&!(canopyHeld&bit))await p.keyboard.down(key);
   }else await setCanopyContacts(cdp,canopyHeld,mask,async bit=>{
    const target=host.locator('[data-mb-control="'+bit+'"]'),box=await target.boundingBox();
    assert(box&&box.width>=44&&box.height>=44,'Canopy touch areas are finger-sized');
    assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'Canopy actual controls are reachable');
    return {id:bit,x:box.x+box.width/2,y:box.y+box.height/2};
   });
   canopyHeld=mask;
  }
  const glide=opts=>driveCanopy({observe:()=>readCanopyBrowser(host),step:async(mask,frames)=>{
   await canopySet(mask);await p.clock.runFor(Math.ceil(frames*1000/60));
  },...opts});
  const whistSave='learning-rogue:german-whist-lantern-library:v1';
  const whistRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),whistSave);
  const whistWant=(k,want)=>reach(async()=>await attr(k)===String(want),'Lantern Library '+k+'='+want);
  const whistInput=n=>tap(n,65);
  async function whistMove(i){
   for(let j=0;j<24&&await v('cursor')!==i;j++){
     const at=await v('cursor');await whistInput(i-at>=4?8:at-i>=4?4:i>at?2:1);
   }
   assert.equal(await v('cursor'),i);
  }
  async function whistPlay(i,{advance=true}={}){
   const count=await v('committed');await whistMove(i);
   assert.equal((await attr('valid'))[i],'1','legal card played by real control');
   await whistInput(16);await whistWant('committed',count+1);await whistWant('phase',1);
   if(advance)await whistInput(16);
  }
  const dice=farkleDriver({host,reach,tap});
  const diceSave='learning-rogue:farkle-classroom-dice:v1';
  const diceRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),diceSave);
  const park=puddleParkDriver({host,reach,hold,tick:ms=>p.clock.runFor(ms)});
  const parkSave='learning-rogue:poop-panic-puddle-park:v1';
  const parkRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),parkSave);
  const hashiKey='learning-rogue:hashi-star-waterway:v1';
  const hashiSaved=()=>p.evaluate(k=>localStorage.getItem(k),hashiKey);
  const hsExpect=(k,n)=>reach(async()=>await attr(k)===String(n),'Waterway '+k+'='+n);
  const hsPress=bit=>tap(bit,54);
  const rain=rainGardenDriver({host,hold,reach});
  const rainRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),rainGardenSave);
  const relay=relayRushDriver({host,hold,reach});
  const relayRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),relaySave);
  const breeze=breezeRushDriver({host,hold,reach});
  const breezeRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),breezeSave);
  const beat=beatCabinet({page:p,host,tap,reach});
  const spark=sparkRushDriver({page:p,host,tap,reach});
  const bangi=bangiRushDriver({page:p,host,tap,reach});
  const arc=arcLabDriver({page:p,host,hold,reach});
  const arcRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),arcLabSave);
  const post=letterpressDriver({page:p,host,hold,reach});
  const postRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),letterpressSave);
  const rook=rookRushDriver({page:p,host,tap,reach});
  const putt=moonlightPuttDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const puttRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),moonlightPuttSave);
  const phaseRail=phaseRailDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const phaseRailRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),phaseRailSave);
  const lantern=lanternDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const lanternRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),lanternSave);
  const lens=lensDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const lensRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),lensSave);
  const frost=frostDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const frostRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),frostSave);
  const sky=skyDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const skyRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),skySave);
  const duet=duetDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const duetRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),duetSave);
  const parcel=parcelDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const parcelRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),parcelSave);
  const bracket=bracketDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const bracketRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),bracketSave);
  const word=wordDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const wordRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),wordSave);
  const shadow=shadowDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const shadowRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),shadowSave);
  const acorn=acornDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const acornRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),acornSave);
  const ledger=ledgerDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const ledgerRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),ledgerSave);
  const tailwind=tailwindDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const tailwindRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),tailwindSave);
  const canal=canalDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const canalRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),canalSave);
  const prism=prismDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const prismRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),prismSave);
  const dawn=dawnDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const dawnRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),dawnSave);
  const memoryPost=memoryPostDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const memoryPostRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),memoryPostSave);
  const sun=sunbeamDriver({host,tap,reach,advance:ms=>p.clock.runFor(ms)});
  const sunRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),sunbeamSave);
  const wind=windwardDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const windRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),windwardSave);
  const snow=snowlineDriver({host,hold,reach,advance:ms=>p.clock.runFor(ms)});
  const snowRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),snowlineSave);
  const book=bookRelayDriver({host,tap,reach,advance:ms=>p.clock.runFor(ms)});
  const bookRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),libraryBookSave);
  const klon=klonRushDriver({page:p,host,tap,reach});
  let rookTrialBoard;
  let bangiTrialLanes;
  const hsState=()=>observeWaterway(host);
  const hsPlay=until=>solveWaterway({observe:hsState,press:hsPress,until});
  const fossil=catacombDriver({host,hold,reach});
  const fossilSave='learning-rogue:catacomb-archive:v1';
  const fossilRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),fossilSave);
  const rift=glowlaneDriver({page:p,host,tap,hold,reach});
  const riftSave='learning-rogue:rift-glowlane:v1';
  const riftRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),riftSave);
  const tide=tideDriver({page:p,host,tap,hold,reach,cdp});
  const tideSave='learning-rogue:sirene-tide-lantern:v1';
  const tideRecord=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),tideSave);
  const archiveSave='learning-rogue:escaper-droid-mirror-archive:v1';
  const archiveMemory=()=>p.evaluate(key=>localStorage.getItem(key),archiveSave);
  const archiveExpect=(k,want)=>reach(async()=>await attr(k)===String(want),'Mirror Archive '+k+'='+want);
  async function archiveWalk(target='exit'){
   const ss=await host.evaluate(e=>{const d=e.dataset;return {grid:d.edGrid.split('/'),x:+d.edX,y:+d.edY,ordinary:+d.edOrdinary,
    exitKey:+d.edExitKey,ordinaryOpened:+d.edOrdinaryOpened,exitOpened:+d.edExitOpened};});
   for(const n of archiveRoute(ss.grid,ss,target))await tap(n,36);
  }
  async function archiveWrongDoor(){
   for(const n of [2,2,8,8,2])await tap(n,36);
   await archiveExpect('blocked',1);await archiveExpect('feedback',-1);
   await archiveWalk('diamond');await archiveExpect('ordinary',0);await archiveExpect('exit-key',1);
   if(await v('x')===6)await tap(1,36);await tap(1,36);
   await archiveExpect('feedback',-1);await archiveExpect('blocked',2);await archiveExpect('exit-key',1);
   assert.equal(await attr('qualified'),null);assert.equal(await saved(),null);
  }
  const lights=fourLightsDriver({page:p,host,tap,reach});
  const lightsKey='learning-rogue:fantasy-rampage-four-lights:v1';
  const lightsRecord=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),lightsKey);
  let lightsTrialHand=null;
  const microSave='learning-rogue:microtd-garden-lab:v1';
  const microRecord=()=>p.evaluate(key=>localStorage.getItem(key),microSave);
  const microPress=async sequence=>{for(const bit of sequence)await tap(bit);};
  const microPhase=(phase,why)=>reach(async()=>await attr('phase')===String(phase),why,450);
  const lunarSave='learning-rogue:ardubuggy-lunar-relay:v1';
  const lunarMemory=()=>p.evaluate(key=>localStorage.getItem(key),lunarSave);
  const lunarExpect=(k,want)=>reach(async()=>await attr(k)===String(want),'Lunar Relay '+k+'='+want);
  async function lunarDrive({until=()=>false,bridgeOnly=false}={}){
   for(let i=0;i<335&&await v('phase')===2&&!await until();i++){
    const obs=await host.evaluate(e=>{const d=e.dataset;return [+d.abProgress,+d.abX,+d.abSpeed,+d.abLift,d.abMarks];});
    const [at,x,speed,lift,raw]=obs;const map=lunarMarks(raw),marks=bridgeOnly?map.filter(([,kind])=>kind===2):map;
    const input=lunarInput({at,x,speed,lift,marks});
    if(!input){await p.clock.runFor(101);continue;}
    const release=await hold(input);await p.clock.runFor(input&48?36:83);await release();await p.clock.runFor(18);
   }
  }
  const trollySave='learning-rogue:trolly-fish-lantern-current:v1';
  const trollyMemory=()=>p.evaluate(key=>localStorage.getItem(key),trollySave);
  const trollyExpect=(k,want)=>reach(async()=>await attr(k)===String(want),'Lantern Current '+k+'='+want);
  async function trollyTap(bit,ms,rest=17){
   const release=await hold(bit);await p.clock.runFor(ms);await release();await p.clock.runFor(rest);
  }
  async function collectCourier(until){
   for(let i=0;i<460&&await v('phase')===2&&!await until();i++){
    const y=await v('y'),parcels=parseCourier(await attr('objects')),dir=steerCourier(y,parcels);
    if(!dir){await p.clock.runFor(50);continue;}
    const next=parcels.filter(o=>o.kind===0&&o.x>=18).sort((a,b)=>a.x-b.x)[0];
    const frames=Math.min(4,Math.max(1,Math.floor((Math.abs(next.y-y)-1)/1.5)));
    await trollyTap(dir,Math.ceil(frames*1000/60));
   }
  }
  async function restCourier(){
   for(let i=0;i<20&&Math.abs((await v('y'))-35)>1;i++){
    const y=await v('y');await trollyTap(y<35?8:4,17);
   }
   assert(Math.abs((await v('y'))-35)<=1,'honest return to the empty middle lane');
  }
  const shaft=mode.type==='downdraft'?newShaftDriver({p,host,cdp,touch,mode,reach}):null;
  const portalSave='learning-rogue:pixelportal-tidal-arches:v1';
  const portalMemory=()=>p.evaluate(key=>localStorage.getItem(key),portalSave);
  const archExpect=(k,val)=>reach(async()=>await attr(k)===String(val),'Tidal Arches '+k+'='+val,320);
  async function crossArch({inverted=true,end='clear'}={}){
   const lift=await hold(2);
   try{
    if(!inverted){
     for(let steps=0;steps<150&&(await v('x'))<24;steps++)await p.clock.runFor(8);
     const at=await v('x');assert(at>=24&&at<=25.9,'real normal-gate launch position: '+at);
     // Make an A edge without releasing the held keyboard direction.
     const endJump=await hold(16);await p.clock.runFor(32);await endJump();await p.clock.runFor(40);
    }
    await archExpect('crosses',1);await archExpect('kind',inverted?2:1);
    const before=await v('before'),after=await v('after');
    assert(inverted?before>0:before<0);
    assert.equal(after,inverted?-before:before,'the actual paired gate decided vertical velocity');
    assert(await v('cool')>0,'native lockout while the paired gate is still nearby');
    if(end==='drop')return;
    await archExpect('chip',true);
    if(end==='clear'){
     const threshold=await v('door-x')-6;
     for(let steps=0;steps<200&&(await v('x'))<threshold;steps++)await p.clock.runFor(8);
     assert(await v('x')>=threshold);
    }
   }finally{await lift();}
   if(end==='clear')await archExpect('phase',4);
  }
  const buck=buckRushDriver({page:p,host,hold,tap,reach});
  let pixelTrialFeature;
  const jellySave='learning-rogue:jelliboi-lantern-tide:v1';
  const jellyMemory=()=>p.evaluate(key=>localStorage.getItem(key),jellySave);
  const jellyExpect=(key,value)=>reach(async()=>await attr(key)===String(value),'Lantern Tide '+key+'='+value,480);
  const jellyDive=async()=>{const before=await v('y');await tap(16,64);assert(await v('y')>before,'held A produces a real dive');};
  const jellyRouteState=()=>host.evaluate(e=>{
   const d=e.dataset;
   return {phase:Number(d.jlPhase),age:Number(d.jlAge),x:Number(d.jlX),y:Number(d.jlY),burst:Number(d.jlBurst),
    pearls:Number(d.jlPearls),target:Number(d.jlTarget),goal:Number(d.jlGoal),lights:d.jlLights??''};
  });
  async function swimTide(retryable=false,fullControls=false){
   await jellyExpect('form',3);
   for(let n=0;n<(fullControls?430:350);n++){
    const s=await jellyRouteState();
    if(s.phase!==2)break;
    const light=s.lights.split(';').filter(Boolean).map(x=>x.split(',').map(Number))
     .map(([x,y,active])=>({x,y,active})).find(it=>it.active);
    // Once the actual full-course quota is met and the jelly is approaching
    // the last lantern, keep the real rightward drift. Another B here can arrive
    // after the clear tick and dismiss the result into the shelf before React paints it.
    if(fullControls&&s.target>0&&s.pearls===s.target&&s.x>=s.goal-18){
     await p.clock.runFor(84);continue;
    }
    const mask=steerTide(s.x,s.y,s.burst,light,s.goal);
    if(!mask){await p.clock.runFor(fullControls?32:84);continue;}
    // The full steering is feedback-controlled at shorter physical pulses than
    // the short Rush run. The real queued key/button releases still reach the
    // same native engine; never assign phase, pearls, course, or save directly.
    if(!fullControls){await tap(mask);continue;}
    const drop=await hold(mask);
    try{await p.clock.runFor(23);}finally{await drop();}
    await p.clock.runFor(31);
   }
   let result=await jellyRouteState();
   if(retryable&&result.phase===2){
    // A missed route may still be swimming at the observation budget. Only a
    // real terminal miss/deadline lets the visible A retry start a second run.
    console.log('Lantern Tide route remained in native play after the steering budget',result);
    await p.clock.runFor(70_400);
    result=await jellyRouteState();
   }
   if(retryable&&[5,6].includes(result.phase)){
    console.log('Real full Lantern Tide attempt ended before the lantern; retrying via the cabinet button',result);
    return false;
   }
   if(fullControls)assert.equal(result.phase,4,'full Lantern Tide actual terminal state '+JSON.stringify(result));
   else await jellyExpect('phase',4);
   assert.equal(await v('pearls'),await v('target'));assert(await v('x')>=await v('goal'),'a visible real lantern gate was reached');
   return true;
  }
  const banana=bananaRockerRushDriver({page:p,host,hold});
  const bananaSave='learning-rogue:banana-rocker-balance:v1';
  const bananaRecord=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),bananaSave);
  const star=starvaultDriver({page:p,host,hold,reach});
  const starvaultKey='learning-rogue:ardudemon-starvault:v1';
  const starvaultRecord=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),starvaultKey);
  let starTrialMap=null;
  const oct=octetDriver({host,reach,tap}),octetSave='learning-rogue:octet-night-evening-wind:v1';
  const octetMemory=()=>p.evaluate(key=>localStorage.getItem(key),octetSave);
  let octetTrialTiles;
  const undertowSave='learning-rogue:undertow-beacon:v1';
  const undertowInput={1:1,2:2,3:4,4:8,5:16,6:32};
  const undertowState=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),undertowSave);
  async function runUndertow(tape){
   for(const command of tape){
    if(command){await tap(undertowInput[command]);continue;}
    await reach(async()=>await attr('phase')==='4','real opponent turn has begun');
    await reach(async()=>['0','6'].includes(await attr('phase')),'animated opponent turn resolved');
   }
  }
  const lakeshoreSave='learning-rogue:lagunita-lakeshore:v1',lakeshoreRecords='learning-rogue:lagunita-lakeshore-records:v1';
  const lakeshoreMemory=()=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[lakeshoreSave,lakeshoreRecords]);
  const lake=lakeshoreDriver({page:p,host,tap,reach});
  const tackleSave='learning-rogue:tackle-box-moonwake:v1';
  async function castTackle(){
   await reach(async()=>await attr('phase')==='1','a loaded Moonwake dock');
   await host.focus();await tap(16);
   await reach(async()=>await attr('phase')==='4','a real bite after releasing A to cast');
   assert.equal(await v('meter'),64);
  }
  async function reelTackle(){
   for(let count=0;count<31&&await attr('phase')==='4';count++)await tap(16);
   await reach(async()=>await attr('phase')==='5'&&await v('meter')===126,'a real catch at the exact reel gauge endpoint');
  }
  const jumpSave='learning-rogue:jump-boy-2-moon-spring:v1';
  async function jumpTicks(n){
   const target=(await v('ticks'))+n;
   for(let i=0;i<(n+9)*42;i++){
    const left=target-(await v('ticks'));if(!left)return;
    assert(left>0,'30 Hz spring clock overshot');
    if(await v('phase')>=2)throw Error('Spring finished before planned tick '+target);
    await p.clock.runFor(left>5?Math.floor((left-3)*1000/30):1);
   }
   throw Error('Spring renderer never processed '+target);
  }
  async function playJump(route){
   for(let i=0;i<route.masks.length;){
    let j=i+1;while(j<route.masks.length&&route.masks[j]===route.masks[i])j++;
    const release=route.masks[i]?await hold(route.masks[i]):undefined;
    await jumpTicks(j-i);await release?.();i=j;
   }
  }
  const dazzleSave='learning-rogue:dazzle-glasswind:v1',dazzleRecords='learning-rogue:dazzle-glasswind-records:v1';
  const dazzleMemory=()=>p.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),[dazzleSave,dazzleRecords]);
  async function runDazzle(end){
   const r=await hold(2);
   await reach(async()=>await v('x')>=end,'Dazzle reaches the gap under held direction');
   await r();
  }
  async function clearDazzle(full){
   await runDazzle(full?89:85);
   const begin=await v('ticks');
   const jump=await hold(18);
   await reach(async()=>await v('ticks')>=begin+17,'original held A sustains the platform jump');
   assert(await v('y')<73,'real vertical motion rises above the ledge');
   await proof(full?'full-jump':'rush-jump');
   await jump();
   const land=await hold(2);
   await reach(async()=>await v('phase')===4,'grounded keyed exit');
   await land();
   assert.equal(await v('keys'),await v('required'));
   assert(await v('keys')>=1);
  }
  const mosaicKey='learning-rogue:tiles-mosaic:v1';
  async function tilesPlay(route,slow){
   for(const m of route.tape){
    await tap(({1:1,2:2,3:4,4:8,5:16,6:32})[m]);
    if(slow)await p.clock.runFor(315);
   }
   await reach(async()=>await v('phase')===2,'native completed mosaic');
   assert.equal(await v('score'),route.score);
   assert.equal(await v('lines'),route.lines);
  }
  const pegKey='learning-rogue:star-peg-solitaire:v1';
  async function pegCursor(goal){
   const start=await v('cursor'),cells=(await attr('board')).split(',').map(Number);
   const queue=[[start,[]]],seen=new Set([start]);
   while(queue.length){
    const [i,path]=queue.shift();
    if(i===goal){
     for(const [input,next] of path){await tap(input);await reach(async()=>await v('cursor')===next,'real peg cursor '+next);}
     return;
    }
    for(const [x,y,mask] of [[i%7-1,i/7|0,1],[i%7+1,i/7|0,2],[i%7,(i/7|0)-1,4],[i%7,(i/7|0)+1,8]]){
     const q=x+y*7;
     if(x>=0&&x<7&&y>=0&&y<7&&cells[q]!==2&&!seen.has(q)){seen.add(q);queue.push([q,[...path,[mask,q]]]);}
    }
   }
   assert.fail('peg target is reachable');
  }
  async function pegJump(from,to,moves){
   await pegCursor(from);await tap(16);await reach(async()=>await v('selected')===from,'original A selects peg');
   await pegCursor(to);await tap(16);await reach(async()=>await v('moves')===moves,'original A jumps');
  }
  const specimenKey='learning-rogue:go-home-specimen-lab:v1';
  const incherKey='learning-rogue:incher-greenhouse:v1';
  async function walkIncher(tape,speed){
   for(const [i,m] of tape.entries()){
    const input=({1:1,2:2,3:4,4:8})[m];
    await tap(input,m===tape[0]&&i===0?160:45);
    await reach(async()=>await v('turns')===i+1&&[0,3].includes(await v('phase')),'real greenhouse walk or exit '+(i+1));
    if(i<tape.length-1&&speed)await p.clock.runFor(speed);
   }
   await reach(async()=>await v('phase')===3&&await v('key')===1,'real key and opened gate');
   return v('score');
  }
  const stellarKey='learning-rogue:stellar-rescue:v1';
  async function stellarTicks(n){
   const target=(await v('ticks'))+n;
   for(let i=0;i<(n+8)*24;i++){
    const left=target-(await v('ticks'));if(left===0)return;assert(left>0,'Stellar clock overshot');
    if((await v('phase'))>=2)throw Error('Stellar stopped before the expected tick '+target);
    await p.clock.runFor(left>4?Math.floor((left-3)*1000/60):1);
   }
   throw Error('Stellar renderer never processed '+target);
  }
  async function flyStellar(trial){
   const idle=await v('ticks'),sector=await v('sector');
   assert(idle<30,'flight begins before the first original cooldown finishes');
   const expected=victoryTape(stellarBytes,trial,sector,idle);
   for(let i=0;i<expected.masks.length;){
    const mask=expected.masks[i];let j=i+1;
    while(j<expected.masks.length&&expected.masks[j]===mask)j++;
    const up=mask?await hold(mask):null;
    await stellarTicks(j-i);await up?.();i=j;
   }
   await reach(async()=>await v('phase')===2,'real original-cycle Stellar clear');
   assert.equal(await v('shots'),expected.shots);
   if(trial){assert.equal(await v('relays'),2);assert.equal(await v('hits'),expected.hits);assert((await v('uses'))>=1);}
   return expected.score;
  }
  const packerKey='learning-rogue:starlight-packer:v1';
  async function packerStart(){
   await tap(16);await reach(async()=>await v('phase')===1,'actual parcel carried');
   await tap(16);await reach(async()=>await v('filled')===3&&await v('left')===2,'first actual parcel placed');
   await tap(16);await reach(async()=>await v('phase')===1,'second parcel carried');
  }
  async function packerFinish(){
   await tap(2);await tap(2);
   await reach(async()=>await v('x')===2&&await v('valid')===1,'a free fit at the right edge');
   await tap(16);await reach(async()=>await v('filled')===6&&await v('left')===1,'second actual parcel placed');
   await tap(16);await reach(async()=>await v('phase')===1,'third parcel carried');
   await tap(8);
   await reach(async()=>await v('y')===1&&await v('valid')===1,'free lower corner fit');
   await tap(16);await reach(async()=>await v('phase')===2&&await v('filled')===9&&await v('left')===0,'real nine-square sleigh finish');
  }
  async function hockeyTicks(n){
   const target=(await v('ticks'))+n;
   for(let i=0;i<(n+8)*25;i++){
    const left=target-(await v('ticks'));if(left===0)return;assert(left>0,'Hockey clock overshot');
    await p.clock.runFor(left>4?Math.floor((left-3)*1000/60):1);
   }
   throw Error('Hockey renderer never processed '+target);
  }
  async function hockeyFaceoff(win){
   await reach(async()=>await attr('page')==='match'&&await v('phase')===0,'authentic rink faceoff');
   const left=(4-(await v('ticks'))%4)%4;
   await hockeyTicks(left);
   const serve=await hold(32);await hockeyTicks(1);await serve();
   assert.equal(await v('phase'),1);
   if(win){
    const steer=await hold(8);await hockeyTicks(3);await steer();
    assert.equal(await v('py'),29,'the real downward input redirects the first bank shot');
   }
  }
  async function ringTurn(dir){
   const moveCount=await v('moves');
   const releaseA=await hold(16);
   await reach(async()=>await v('mode')===1,'A is held before rotating the window');
   if(cdp){
    const points=[];
    for(const id of [16,dir]){
     const box=await host.locator('[data-ring-control="'+id+'"]').boundingBox();
     assert(box&&box.width>=44&&box.height>=44);
     points.push({id,x:box.x+box.width/2,y:box.y+box.height/2});
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   }else await p.keyboard.down(mode.keys[dir]);
   await reach(async()=>await v('moves')===moveCount+1,'one actual toroidal line turn');
   if(!cdp)await p.keyboard.up(mode.keys[dir]);await releaseA();await p.clock.runFor(40);
  }
  if(mode.type==='montana'){
   await reach(async()=>await attr('mode')==='title','source Montana title');assert.equal(await saved(),null);
   await tap(16);await reach(async()=>await attr('mode')==='play','native study deck');
   if(wins){
    for(const [idx,mask] of [16,4,16,4,16].entries()){
     await tap(mask);
     if(mask===16)await reach(async()=>await v('moves')===Math.floor(idx/2)+1,'actual legal card return '+idx);
    }
    assert.equal(await v('matched'),48);
   }
  }else if(mode.type==='pet'){
   await reach(async()=>await v('phase')===1,'short native care Home');
   await tap(32,72);await reach(async()=>await v('phase')===4,'live duel pointer');
   if(wins){
    await reach(async()=>((await v('mask'))&(1<<await v('marker')))!==0,'reachable moving diamond');
    await tap(16,74);await reach(async()=>await v('wins')===1,'real Pocketchi victory',220);
   }
  }else if(mode.type==='ski'){
   await reach(async()=>await attr('mode')==='title','ski title');assert.equal(await saved(),null);
   await tap(16);await reach(async()=>await attr('mode')==='count','Rush start countdown');assert.equal(await saved(),null);
   await reach(async()=>await attr('mode')==='play','actual ground movement');
   if(wins){
    await tap(2,150);await reach(async()=>await v('attempts')>=1,'native flag gate 1');
    await tap(1,175);await reach(async()=>await v('attempts')>=2,'native flag gate 2');
    await tap(2,325);await reach(async()=>await v('attempts')===3,'native flag gate 3');
    assert((await v('passes'))>=2);
   }
  }else if(mode.type==='mosaic'){
   await reach(async()=>await attr('scene')==='board'&&await v('phase')===0,'live three-piece Tiles tray');
   const initial=await attr('cells');assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     await tap(2);await reach(async()=>await v('sel')===1,'browsed the middle glass piece');
     await tap(2);await reach(async()=>await v('sel')===2,'browsed a third piece');
    }
    assert.equal(await attr('cells'),initial);assert.equal(await v('touched'),0);assert.equal(await saved(),null);
   }else if(wins){
    await tilesPlay(mosaicShort,true);
    assert.equal(await v('mask'),2056,'real simultaneous row and column clear');assert.deepEqual(await saved(),{best:0});
   }else{
    for(let i=0;i<3;i++){await tap(32);await reach(async()=>await v('bags')===2-i,'real authorized refill');}
    await tap(32);await reach(async()=>await v('phase')===3,'native fourth-refill loss');
    assert.deepEqual(await saved(),{best:0},'spending a refill is meaningful play');
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),mosaicKey),null,'Rush does not touch full workshop progress');
  }else if(mode.type==='lunar'){
   await lunarExpect('phase',2);await host.focus();
   assert.equal(await v('finish'),1750);assert.equal(await v('goal'),3);assert.equal(await v('need'),1);
   assert.equal(await saved(),null);assert.equal(await attr('qualified'),null);
   if(unqualified){
    if(browseOnly){
     await tap(2,320);assert(await v('speed')>2,'real throttle crosses the authored speed threshold');
     await tap(32,460);await lunarExpect('hops',1);assert.equal(await v('bridged'),0);
     await tap(16,35);await lunarExpect('scans',1);assert.equal(await v('samples'),0);
    }
    assert.equal(await saved(),null);assert.equal(await attr('qualified'),null);
   }else{
    if(!wins&&browseOnly){
     await lunarDrive({until:async()=>await v('bridged')===1,bridgeOnly:true});
     await lunarExpect('bridged',1);await lunarExpect('scans',0);await lunarExpect('samples',0);
    }else{
     await lunarDrive({until:async()=>await v('samples')===1});
     await lunarExpect('samples',1);await lunarExpect('bridged',0);
    }
    await lunarExpect('qualified',true);await reach(async()=>!!(await saved()),'actual lunar survey or trench crossing discovers the cabinet');
    if(wins){
     await lunarDrive();await lunarExpect('phase',4);
     const tags=lunarMarks(await attr('marks')),kinds=tags.filter(([,type,status])=>type!==2&&status===1).map(([,type])=>type);
     assert([0,1,3].every(k=>kinds.includes(k)),'real terrestrial, air and slow-gate scans all succeeded');
     assert((await v('bridged'))>=1);assert.equal(await v('damage'),0);
    }
   }
   assert.equal(await lunarMemory(),null,'short relay never stores a full course');
  }else if(mode.type==='fast'){
   await fastExpect('phase',2);await fastExpect('finish',2490);await fastExpect('goal',3);await host.focus();
   assert.equal(await attr('qualified'),null);assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){await tap(32,55);assert.equal(await v('powers'),0);}
    if(activeTimeout){await tap(16,370);assert((await v('speed'))<7,'actual A brakes the live ship');}
    assert.equal(await v('turns'),0);assert.equal(await v('heading'),0);assert.equal(await attr('qualified'),null);
   }else{
    const first=await drive({until:s=>s.passed>0,spend:false});
    assert.equal(first.passed,1);assert.equal(first.charged,0);assert.equal(first.powers,0);
    await fastExpect('qualified',true);await reach(async()=>!!(await saved()),'first restricted angle opens the real game');
    assert.deepEqual(await saved(),{best:0});
    if(wins){
     let boost=false;
     await drive({picture:async s=>{if(s.boost&&!boost){boost=true;await proof('rush-charged-boost-kana');}}});
     await fastExpect('phase',4);await fastExpect('powers',1);await fastExpect('charge',0);await fastExpect('hits',0);
     assert(boost,'consumed charge causes a visible finite boost');assert((await v('passed'))>=3);assert.equal(await v('charged'),1);
    }
   }
   assert.equal(await auroraMemory(),null,'short Aurora run does not store the full route list');
  }else if(mode.type==='canopy'){
   await canopyExpect('phase',2);await canopyExpect('exit',139);await host.focus();
   assert.equal(await attr('qualified'),null);assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     const [air,x]=[await v('air'),await v('x')];
     await tap(32,850);assert.equal(await v('ground'),1);assert.equal(await v('air'),air);assert.equal(await v('x'),x);
    }else if(activeTimeout){
     await glide({allowGlide:false});await canopySet(0);await canopyExpect('phase',5);
     assert.equal(await v('jumps'),1);assert.equal(await v('falls'),1);assert.equal(await v('feathers'),0);
    }
    assert.equal(await attr('qualified'),null);assert.equal(await saved(),null);
   }else{
    let seen=false;
    await glide({
     until:s=>s.phase!==2||!wins&&(activeTimeout?s.ground&&s.x>=87:s.caught===1),
     picture:async s=>{if(s.balloon&&s.feathers&&!seen){seen=true;await proof('rush-real-glide-kana');}},
    });
    await canopySet(0);
    await canopyExpect('caught',1);await canopyExpect('qualified',true);
    await reach(async()=>!!(await saved()),'real air marker under an effective glide discovers Canopy');
    assert(seen&&await v('feathers')>0);
    if(wins)await canopyExpect('phase',4);
    else if(!activeTimeout){await canopyExpect('phase',5);await canopyExpect('falls',1);}
    else await canopyExpect('ground',1);
   }
   assert.equal(await canopyMemory(),null,'short must not write the independent terrace save');
  }else if(mode.type==='whist'){
   await whistWant('ready',true);await whistWant('scene','table');await whistWant('phase',0);
   await host.focus();assert.equal(await v('stock'),4);assert.equal(await v('cards'),3);
   assert.equal(await v('qualified'),0);assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout){
     await whistPlay(1);await whistPlay(2);
     assert.equal(await v('stock'),0);assert.equal(await v('player')+await v('rival'),0);
     assert.equal(await v('committed'),2);
    }
    if(browseOnly){
     await whistInput(2);assert.equal(await v('cursor'),1);await whistInput(32);await whistWant('help',true);
     await whistInput(16);assert.equal(await v('committed'),0);
     await whistInput(32);await whistWant('help',false);
    }
    assert.equal(await v('qualified'),0);assert.equal(await saved(),null);
   }else{
    const choices=wins||activeTimeout?[1,2,1,0,0]:[0,2,2,0,0];
    for(let i=0;i<2;++i){await whistPlay(choices[i]);assert.equal(await v('qualified'),0);assert.equal(await saved(),null);}
    assert.equal(await v('stock'),0);assert.equal(await v('player')+await v('rival'),0);
    await whistPlay(choices[2],{advance:!activeTimeout});await whistWant('qualified',1);
    await reach(async()=>!!(await saved()),'real scored submission (not draft) discovers Whist');
    assert.deepEqual(await saved(),{best:0});
    if(!activeTimeout){
     for(const i of choices.slice(3))await whistPlay(i);
     await whistWant('phase',wins?2:3);assert.equal(await v('player'),wins?3:0);
     assert.equal(await v('rival'),wins?0:3);
    }else assert.equal(await v('committed'),3);
   }
   assert.equal(await whistRecord(),null,'short hand cannot edit the private full shelf');
  }else if(mode.type==='farkle'){
   await dice.want('ready',true);await host.focus();await dice.want('scene','board');await dice.want('phase',1);
   await dice.want('brief',1);await dice.want('limit',1080);await dice.want('goal',450);
   assert.equal(await dice.attr('faces'),'1,4,5,2,5,6');assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout){await dice.mark([1],0);await dice.want('held',2);}
    else if(browseOnly){
     await dice.mark([0],100);assert.equal(await saved(),null);
     await dice.press(32);await dice.want('help',1);
     const reading=await dice.get('age');await p.clock.runFor(375);
     assert((await dice.get('age'))>reading+10,'scorecard cannot stop the trial');
    }
    await dice.want('qualified',0);assert.equal(await saved(),null);
   }else if(activeTimeout&&browseOnly){
    await dice.mark([0],100);assert.equal(await saved(),null);
    await dice.point(6);await dice.press(16);await dice.want('qualified',1);await dice.want('used',1);
    await reach(async()=>!!(await saved()),'physically valid Farkle reroll discovers the game without a recorded point');
    assert.equal(await dice.get('score'),0);
   }else{
    const [first,next]=wins?[[[0,2,4],200],[[1,2,3,5],400]]:[[[0],100],[[5],100]];
    await dice.mark(...first);assert.equal(await saved(),null);
    await dice.commit();await dice.want('qualified',1);
    await reach(async()=>!!(await saved()),'recorded arithmetic set discovers the game');
    if(!activeTimeout){
     await dice.record(...next);await dice.want('phase',wins?4:5);
     await dice.want('score',wins?600:200);
    }
   }
   assert.equal(await diceRecord(),null,'Rush never writes full-course progress');
  }else if(mode.type==='puddle'){
   await park.want('ready',true);await park.want('phase',0);await host.focus();
   assert.equal(await park.get('brief'),1);assert.equal(await park.get('limit'),540);assert.equal(await park.get('goal'),7);
   assert.equal(await park.get('qualified'),0);assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout){
     await park.pulse(2,1570);await park.want('x',120);assert((await park.get('steps'))>=57);
    }else if(browseOnly){
     await park.pulse(32,72);await park.want('help',1);
     const prior=await park.get('tick');await park.pulse(2,380);
     assert((await park.get('tick'))>prior,'short instructions do not stop the clock');
     assert.equal(await park.get('steps'),0);
    }
    assert.equal(await park.get('clean'),0);assert.equal(await park.get('qualified'),0);
    assert.equal(await saved(),null);
   }else if(wins){
    const end=await park.win();assert(end.clean>=7);assert.equal(end.tick,540);
    await reach(async()=>!!(await saved()),'genuine completed care qualifies');
   }else{
    const first=await park.guide({until:f=>f.clean>=1});
    assert.equal(first.clean,1);assert.equal(first.qualify,1);
    await reach(async()=>!!(await saved()),'first real proximity cleanup qualifies');
    if(activeTimeout){await park.pulse(32,72);await park.want('help',1);}
   }
   assert.equal(await parkRecord(),null,'short park cannot advance separate full-route save');
  }else if(mode.type==='rain'){
   await rain.want('scene','bed');await rain.want('phase',0);await host.focus();
   assert.deepEqual(await host.locator('[data-rain-control="16"],[data-rain-control="32"]').allTextContents(),['A','B']);
   await rain.want('trial',1);await rain.want('limit',750);await rain.want('need-west',1);await rain.want('need-east',1);
   if(unqualified){
    if(browseOnly){await rain.collect(2,1);await proof('native-true-catch-not-full');}
    if(activeTimeout){
     if(!browseOnly)await rain.go(0); // dry attempt at a real ready end is not play.
     if(browseOnly){assert.equal(await rain.value('water'),1);await rain.closedWest();}
     else {await reach(async()=>await rain.value('gate-west')>9,'actually ready west bed');await rain.want('edge','dry');await rain.press(16);await rain.want('note',3);}
    }
    await rain.want('delivered',0);assert.equal(await saved(),null);
   }else{
    await rain.collect(2,1);
    assert.equal(await saved(),null,'collection alone is not a deliverable handoff');
    await rain.water(0,1);await reach(async()=>!!(await saved()),'real accepted first bed grants discovery');await rain.want('edge','done');
    await proof('native-genuine-west');
    if(wins){await rain.collect(3,2);await rain.water(1,2);await rain.want('phase',1);}
    else if(activeTimeout){await rain.collect(3,2);await rain.closedWest();}
   }
   assert.equal(await rainRecord(),null,'the short path never writes greenhouse full progress');
  }else if(mode.type==='relay'){
   await relay.want('scene','gallery');await relay.want('phase',0);await host.focus();
   assert.deepEqual(await host.locator('[data-relay-control="16"],[data-relay-control="32"]').allTextContents(),['A','B']);
   await relay.want('trial',1);await relay.want('limit',750);await relay.want('goal',2);
   assert.equal(await saved(),null);
   assert.deepEqual((await relay.observe()).nodes,[[42,24,1],[94,14,2]]);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     await relay.approach();await relay.want('form',0);await relay.want('stable',0);
     await relay.press(16);await relay.want('miss',1);
    }else if(activeTimeout){
     await relay.press(2,4);await relay.want('x',24);await relay.press(32,1);await relay.want('form',1);
     await relay.press(16);await relay.want('miss',1);
    }else if(browseOnly){
     await relay.align();await relay.want('stable',7);await proof('real-alignment-only');
     await relay.at((await relay.number('tick'))+20);await relay.want('stable',7);
    }
    await relay.want('done',0);assert.equal(await saved(),null);
   }else{
    await relay.align();await relay.want('stable',7);assert.equal(await saved(),null,'alignment is not a confirmed link');
    await proof('real-dock');await relay.lock();await relay.want('done',1);
    await reach(async()=>!!(await saved()),'real first completed relay grants discovery');
    if(wins){await relay.align();await relay.lock();await relay.want('phase',1);await relay.want('done',2);}
    else if(activeTimeout){await relay.approach();await relay.want('form',1);await relay.want('stable',0);await relay.press(16);await relay.want('miss',1);}
   }
   assert.equal(await relayRecord(),null,'the short path never writes full course progress');
  }else if(mode.type==='arc'){
   await arc.want('scene','course');await arc.want('phase',0);await host.focus();
   assert.deepEqual(await host.locator('[data-arc-control="16"],[data-arc-control="32"]').allTextContents(),['A','B']);
   await arc.want('trial',1);await arc.want('limit',660);await arc.want('goal',2);await arc.want('gx',35);
   assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){await arc.walk(await arc.num('gx'));await arc.want('got',0);assert.equal(await saved(),null);}
    if(activeTimeout){
     await arc.jump();await arc.cut();await arc.want('braces',1);await arc.want('air',0);
     await proof(browseOnly?'actual-brake-under-sample':'actual-dry-brake');
    }else if(browseOnly){
     await arc.want('jumps',0);await proof('actually-walked-beneath-sample');
    }
    await arc.want('phase',0);await arc.want('got',0);assert.equal(await saved(),null);
   }else{
    await arc.sample(1);await proof('genuine-airborne-sample');
    await reach(async()=>!!(await saved()),'actual airborne sample grants discovery');
    if(wins){await arc.sample(2);await arc.want('phase',1);await arc.want('got',2);}
    else if(activeTimeout){await arc.walk(await arc.num('gx'));await arc.want('got',1);await arc.want('jumps',1);await proof('second-sample-ground-refused');}
   }
   assert.equal(await arcRecord(),null,'the short experiment never writes a full course record');
  }else if(mode.type==='book-relay'){
   await book.want('scene','aisles');await book.want('phase',0);await book.want('trial',1);await book.want('limit',750);
   assert.deepEqual(await host.locator('[data-ll-control="16"],[data-ll-control="32"]').allTextContents(),['A','B']);
   await host.focus();assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     for(let i=0;i<15;i++)await book.press(i%2?1:2);
     await book.want('phase',2);await book.want('moves',14);await proof('actual-route-budget-loss');
    }else if(activeTimeout){
     await book.firstA();assert.equal(await saved(),null);await book.wrongShort();await proof('actual-wrong-desk-with-book');
    }else if(browseOnly){await book.firstA();await proof('actual-pickup-without-delivery');}
    await book.want('done',0);assert.equal(await saved(),null);
   }else{
    await book.firstA();assert.equal(await saved(),null,'carrying is not delivering');
    if(wins&&touch){
     await book.press(16);await book.want('denied',1);await book.want('cargo',1);assert.equal(await saved(),null);
    }
    await book.deliverShortA();await reach(async()=>!!(await saved()),'actual matching desk unlocks the library');
    await proof('genuine-matching-book');
    if(wins){await book.secondDesk();await book.press(16);await book.want('phase',1);await book.want('done',3);}
    else if(activeTimeout){await book.secondDesk();await book.want('done',1);await proof('at-correct-desk-without-A');}
   }
   assert.equal(await bookRecord(),null,'short book delivery never writes the independent full record');
  }else if(mode.type==='putt'){
   await putt.want('scene','green');await putt.want('phase',0);await putt.want('trial',1);await putt.want('limit',840);
   await host.focus();
   assert.deepEqual(await host.locator('[data-putt-control="16"],[data-putt-control="32"]').allTextContents(),['A','B']);
   assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     for(let q=0;q<7;q++)await putt.retee();
     await putt.want('phase',2);await putt.want('strokes',7);await proof('real-stroke-limit');
    }else if(activeTimeout){
     await putt.putt(4,3);await putt.want('strokes',1);await proof('actual-missed-cup');
    }else if(browseOnly){
     await putt.retee();await putt.want('strokes',1);await proof('real-retee-only');
    }
    await putt.want('cups',0);assert.equal(await saved(),null);
   }else{
    await putt.putt(0,3);await putt.want('cups',1);
    await reach(async()=>!!(await saved()),'a real slow ball in the first cup discovers Mini-Putt');
    await putt.want('hole',1);await proof('actual-first-cup');
    if(wins){await putt.putt(14,3);await putt.want('cups',2);await putt.want('phase',1);}
    else if(activeTimeout){
     await putt.putt(0,3);await putt.want('cups',1);await putt.want('strokes',2);
     await proof('second-hole-missed');
    }
   }
   assert.equal(await puttRecord(),null,'a trial cannot write or change the full Mini-Putt save');
  }else if(mode.type==='lantern'){
   await lantern.want('scene','map');await lantern.want('phase',0);await lantern.want('goal',2);await host.focus();
   assert.equal(await saved(),null);assert.equal(await lanternRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     await lantern.run(lanternShort.slice(0,2));await lantern.want('beacon',0);
    }else if(activeTimeout){
     await lantern.press(32);await lantern.want('reason',3);await lantern.want('node',0);
    }else if(browseOnly){
     await lantern.run(lanternShort.slice(0,1));await lantern.want('solar',2);
    }
    await lantern.want('done',0);assert.equal(await saved(),null);
   }else{
    await lantern.run(lanternShort.slice(0,3));
    await reach(async()=>!!(await saved()),'the first delivered lighthouse actually discovers the cabinet');
    if(wins){await lantern.run(lanternShort.slice(3));await lantern.want('phase',1);await lantern.want('done',3);}
    else if(activeTimeout){await lantern.run(lanternShort.slice(3,4));await lantern.want('beacon',1);await lantern.want('done',1);}
   }
   assert.equal(await lanternRecord(),null,'short mode never writes a full route save');
  }else if(mode.type==='lens'){
   await lens.want('scene','bench');await lens.want('phase',0);await lens.want('goal',2);await host.focus();
   assert.equal(await saved(),null);assert.equal(await lensRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     await lens.setHeight(await lens.n('mark-height'));
     const release=await lens.heldAt(await lens.n('mark-reach'));
     try{await lens.press(32);await lens.want('reason',4);await lens.want('reach',0);await lens.want('faults',0);}
     finally{await release();}
     await p.clock.runFor(230);await lens.want('faults',0);
    }else if(activeTimeout){
     await lens.setHeight(0);await lens.releaseAt(18);await lens.want('reason',2);
     await lens.setHeight(3);await lens.press(2);await lens.releaseAt(36);await lens.want('reason',1);
     await lens.releaseAt(2);await lens.want('phase',2);await lens.want('faults',3);
    }else if(browseOnly){
     await lens.setHeight(await lens.n('mark-height'));
     const release=await lens.heldAt(await lens.n('mark-reach'));
     try{await proof('aligned-held-without-release');const elapsed=await p.evaluate(()=>performance.now())-playAt;await p.clock.runFor(Math.max(0,22_150-elapsed));await lens.want('phase',3);}
     finally{await release();}
    }
    await lens.want('done',0);assert.equal(await saved(),null);
   }else{
    await lens.observe(!touch,async()=>{assert.equal(await saved(),null,'two-axis match while held is not discovery');await proof('alignment-before-release');});
    await reach(async()=>!!(await saved()),'a genuine observation after correctly aligned A release discovers this cabinet');
    if(wins){await lens.observe(touch);await lens.want('phase',1);await lens.want('done',2);}
    else if(activeTimeout){await lens.setHeight(await lens.n('mark-height'));await lens.press(2);await lens.releaseAt(44);await lens.want('reason',1);await lens.want('done',1);}
   }
   assert.equal(await lensRecord(),null,'short mode never writes a full observatory save');
  }else if(mode.type==='frost'){
   await frost.want('scene','board');await frost.want('phase',0);await frost.want('budget',12);await host.focus();
   assert.equal(await saved(),null);assert.equal(await frostRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     await frost.drive([[0,1,20,'brake'],[0,2,4,'edge']]);await frost.want('a',4);await frost.want('goal-b',4);await frost.want('docked',0);
    }else if(activeTimeout){
     await frost.drive(frostShort.slice(0,2));
     for(let i=0;i<10;i++)await frost.drive([[0,i%2?1:0,i%2?7:0,'edge']]);
     await frost.want('phase',2);await frost.want('used',12);await frost.want('docked',0);
    }else if(browseOnly){
     await frost.drive(frostShort.slice(0,1));await frost.start(0,1);await frost.want('a',5);
     await frost.want('moving',2);await frost.want('docked',0);assert.equal(await saved(),null,'passing through the matching round dock is not enough');
     await proof('crossed-own-dock-without-docking');await frost.want('moving',0);await frost.want('a',7);
     await frost.press(16);await frost.want('a',2);await frost.want('used',2);await frost.want('undo',0);
    }
    await frost.want('verified',0);assert.equal(await saved(),null);
   }else{
    await frost.drive(frostShort.slice(0,2));await frost.want('docked',0);assert.equal(await saved(),null);
    await frost.drive(frostShort.slice(2,4));await frost.want('docked',2);
    await reach(async()=>!!(await saved()),'a specimen actually rests on its own dock and discovery persists');
    if(wins){await frost.drive(frostShort.slice(4));await frost.want('phase',1);await frost.want('docked',3);}
    else if(activeTimeout){await frost.drive([[1,1,6,'other']]);await frost.want('docked',0);await frost.want('verified',1);}
   }
   assert.equal(await frostRecord(),null,'short mode cannot overwrite full Frostglass progress');
  }else if(inBatch){
   await playBatch89Short(batchArgs);
  }else if(inLater){
   await playBatch93Short(batchArgs);
  }else if(inNewest){
   await playBatch97Short(batchArgs);
  }else if(inCentury){
   await playBatch101Short(batchArgs);
  }else if(inNewWave){
   await playBatch105Short(batchArgs);
  }else if(inFinalWave){
   await playBatch109Short(batchArgs);
  }else if(inBatch113){
   await playBatch113Short(batchArgs);
  }else if(inBatch117){
   await playBatch117Short(batchArgs);
  }else if(inBatch121){
   await playBatch121Short(batchArgs);
  }else if(inBatch201){
   await playBatch201Short(batchArgs);
  }else if(inBatch205){
   await playBatch205Short(batchArgs);
  }else if(inBatch209){
   await playBatch209Short(batchArgs);
  }else if(inBatch213){
   await playBatch213Short(batchArgs);
  }else if(inBatch217){
   await playBatch217Short(batchArgs);
  }else if(inBatch197){
   await playBatch197Short(batchArgs);
  }else if(inBatch193){
   await playBatch193Short(batchArgs);
  }else if(inBatch189){
   await playBatch189Short(batchArgs);
  }else if(inBatch185){
   await playBatch185Short(batchArgs);
  }else if(inBatch181){
   await playBatch181Short(batchArgs);
  }else if(inBatch177){
   await playBatch177Short(batchArgs);
  }else if(inBatch173){
   await playBatch173Short(batchArgs);
  }else if(inBatch169){
   await playBatch169Short(batchArgs);
  }else if(inBatch165){
   await playBatch165Short(batchArgs);
  }else if(inBatch161){
   await playBatch161Short(batchArgs);
  }else if(inBatch157){
   await playBatch157Short(batchArgs);
  }else if(inBatch153){
   await playBatch153Short(batchArgs);
  }else if(inBatch149){
   await playBatch149Short(batchArgs);
  }else if(inBatch145){
   await playBatch145Short(batchArgs);
  }else if(inBatch141){
   await playBatch141Short(batchArgs);
  }else if(inBatch137){
   await playBatch137Short(batchArgs);
  }else if(inBatch133){
   await playBatch133Short(batchArgs);
  }else if(inBatch129){
   await playBatch129Short(batchArgs);
  }else if(inBatch125){
   await playBatch125Short(batchArgs);
  }else if(mode.type==='starlitparcel'){
   await parcel.want('scene','field');await parcel.want('phase',0);await host.focus();
   const course=parcelCourses[8];assert.equal(await saved(),null);assert.equal(await parcelRecord(),null);
   if(wins){
    await parcel.drive(course);await parcel.want('phase',1);await parcel.want('cargo',3);
    await reach(async()=>!!(await saved()),'both packages really reach the receiving dock before discovery');
   }else if(parcelCase==='dock-only'){
    await parcel.drive({...course,bays:[17,17]});await parcel.want('x',116);await parcel.want('y',34);await parcel.want('cargo',0);await parcel.want('phase',0);
    await proof('actual-exit-without-packages');
   }else if(parcelCase==='collision'){await parcel.impact(course);await parcel.want('phase',2);}
   else if(parcelCase==='brake'){const before=await parcel.n('ticks');await parcel.steps(2|32,12);await parcel.want('x',8);assert.equal(await parcel.n('ticks'),before+12);}
   else if(parcelCase==='first-parcel'){await parcel.drive(course,true);await parcel.want('x',47);await parcel.want('cargo',1);assert.equal(await saved(),null);}
   else if(parcelCase==='host-clock'){
    const elapsed=await p.evaluate(()=>performance.now())-playAt;
    await p.clock.runFor(Math.max(0,11_000-elapsed));await parcel.want('phase',0);
    assert.equal((await state()).tag,'play','the one real host clock leaves the cabinet interactive at 11s');
    await parcel.steps(2,6);await parcel.want('x',14);
   }
   assert.equal(await parcelRecord(),null,'short parcel play never writes a full-route save');
  }else if(mode.type==='glassbracket'){
   await bracket.want('scene','field');await bracket.want('phase',0);await host.focus();
   assert.equal(await saved(),null);assert.equal(await bracketRecord(),null);
   if(wins||bracketCase==='partial'||bracketCase==='undo'){
    await bracket.place(15);await bracket.want('dark',1);assert.equal(await saved(),null,'one illuminated pane cannot unlock');
    if(bracketCase==='solve-undo'||bracketCase==='undo'){
     await bracket.press(32);await bracket.want('moves',0);await bracket.want('dark',2);assert.equal(await saved(),null);
     if(wins){await bracket.place(15);await bracket.want('dark',1);}
    }
    if(wins){
     await proof('exact-partial-panel');await bracket.place(29);await bracket.want('phase',1);await bracket.want('dark',0);
     await reach(async()=>!!(await saved()),'both marks really light before archive discovery');
    }
   }else if(bracketCase==='bad-budget'){
    await bracket.place(4);await bracket.want('dark',2);
    await bracket.place(15);await bracket.want('phase',2);await bracket.want('dark',1);
   }else if(bracketCase==='host-clock'){
    const elapsed=await p.evaluate(()=>performance.now())-playAt;
    await p.clock.runFor(Math.max(0,11_000-elapsed));await bracket.want('phase',0);
    assert.equal((await state()).tag,'play','at 11s there is no duplicate cabinet timeout');
    await bracket.place(15);await bracket.want('dark',1);assert.equal(await saved(),null);
   }else if(bracketCase==='occupied'){
    await bracket.aim(16);await bracket.press(16,300);await bracket.want('moves',0);await bracket.want('dark',2);
   }
   assert.equal(await bracketRecord(),null,'short bracket play never writes the full save');
  }else if(mode.type==='wordwindow'){
   await word.want('scene','field');await word.want('phase',0);await host.focus();const f=wordRiddles[8];
   const [a,b,c]=f.answer;await word.want('tickets',4);assert.equal(await saved(),null);assert.equal(await wordRecord(),null);
   if(wins){
    await word.guess(a,async()=>{assert.equal(await saved(),null);await proof('kana-preview-not-an-answer');});await word.want('revealed',9);
    if(touch){await word.press(32);await word.want('tickets',3);await word.want('hint',1);await word.want('revealed',9);}
    await word.guess(b);await word.want('revealed',11);assert.equal(await saved(),null,'three filled windows are not the complete word');
    await word.guess(c);await word.want('phase',1);await word.want('revealed',15);
    await reach(async()=>!!(await saved()),'only the actual complete word discovers the library card');
   }else{
    if(wordCase==='hint-preview'){await word.aim(a);await word.press(32);await word.want('hint',1);await word.want('chosen',0);}
    else if(wordCase==='near-word'){await word.guess(a);await word.want('revealed',9);await word.guess(b);await word.want('revealed',11);}
    else if(wordCase==='wrong-budget'){for(const k of [0,2,3,4])await word.guess(k);await word.want('phase',2);await word.want('wrong',4);}
    else if(wordCase==='duplicate-miss'){await word.guess(0);await word.guess(0);await word.want('wrong',1);await word.want('tickets',3);await word.want('signal',3);}
    else if(wordCase==='held-A'){await word.guess(a,undefined,730);await word.want('revealed',9);await word.want('correct',1);await word.want('tickets',4);}
    assert((await word.n('revealed'))<15);assert.equal(await saved(),null);
   }
   assert.equal(await wordRecord(),null,'short Word Window does not modify full save');
  }else if(mode.type==='skybook'){
   await sky.want('scene','board');await sky.want('phase',0);await sky.want('goal',2);await host.focus();
   assert.equal(await saved(),null);assert.equal(await skyRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     await sky.sketch(0,0);
     for(let k=0;k<20&&await sky.n('retreats')===0;k++)await sky.press(k%2?1:2);
     await sky.want('retreats',1);await sky.want('action',6);await sky.want('carry',0);
     for(let k=0;k<2;k++){await sky.travel([4]);await sky.press(32);}
     await sky.want('phase',3);
    }else if(activeTimeout){
     await sky.press(2);await sky.want('action',3);await sky.want('pos',5);
     for(let k=0;k<3;k++){await sky.sketch(0,0);await sky.press(32);await sky.want('retreats',k+1);await sky.want('carry',0);}
     await sky.want('phase',3);
    }else if(browseOnly){
     await sky.sketch(0,0);await sky.comeBack(0,0);await proof('unfiled-sketch-at-base');
    }
    await sky.want('logged',0);assert.equal(await saved(),null);
   }else{
    await sky.file(0,0,async()=>{assert.equal(await saved(),null,'no discovery until the sketch is actually filed');await proof('back-without-filing');});
    await reach(async()=>!!(await saved()),'a genuinely filed sketch discovers the Explore cabinet');
    if(wins){await sky.file(0,2);await sky.want('phase',1);}
    else if(activeTimeout){for(let k=0;k<3;k++){await sky.travel([4]);await sky.press(32);}await sky.want('phase',3);}
   }
   assert.equal(await skyRecord(),null,'short Cloud Notebook cannot write full save');
  }else if(mode.type==='ribbon'){
   await duet.want('scene','board');await duet.want('phase',0);await duet.want('goal',2);await host.focus();
   assert.equal(await saved(),null);assert.equal(await duetRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly)await duet.act(0,'early');
    else if(activeTimeout)await duet.act(0,'wrong');
    else if(browseOnly)await duet.act(0,'look',async()=>await proof('lap-preview-without-input'));
    await duet.want('stamps',0);assert.equal(await saved(),null);
   }else{
    await duet.act(0,'sync',async()=>{assert.equal(await saved(),null,'a real windup without contact is still undiscovered');await proof('windup-not-discovery');});
    await reach(async()=>!!(await saved()),'first real ribbon sync discovers the Sports cabinet');
    if(wins){await duet.act(1);await duet.act(2);await duet.want('phase',1);}
    else if(activeTimeout)await duet.act(1,'wrong');
   }
   assert.equal(await duetRecord(),null,'short Ribbon Duet never writes full progress');
  }else if(mode.type==='shadow'){
   await shadow.want('scene','field');await shadow.want('phase',0);await host.focus();
   const {route,start,art}=shadowLayouts[8];await shadow.want('ink',start);await shadow.want('goal',art);assert.equal(await saved(),null);
   if(wins){
    for(let i=0;i<3;i++)await shadow.place(route[i],async()=>{
      assert.equal(await saved(),null,'Shadow Press never discovers from preview or a nearly matching image');
      if(i===2)await proof('last-stencil-preview-only');
    });
    await shadow.want('phase',1);await shadow.want('matched',20);await shadow.want('used',3);
    await reach(async()=>!!(await saved()),'only an actual perfect print discovers this cabinet');
   }else{
    if(shadowCase==='preview'){await shadow.aim(2,2,1);await shadow.want('ink',start);await shadow.want('moves',0);}
    else if(shadowCase==='two-marks'){for(const move of route.slice(0,2))await shadow.place(move);await shadow.want('moves',2);}
    else if(shadowCase==='wrong-budget'){for(let i=0;i<4;i++)await shadow.place([0,0,0]);await shadow.want('phase',2);}
    else if(shadowCase==='one-brush'){for(const [x,y] of [...route,[2,1,0]])await shadow.place([x,y,0]);await shadow.want('used',1);await shadow.want('phase',2);}
    else if(shadowCase==='held-A'){await shadow.aim(...route[0]);await shadow.press(16,630);await shadow.want('moves',1);}
    assert((await shadow.n('matched'))<20,'only a real exact silhouette can unlock');assert.equal(await saved(),null);
   }
   assert.equal(await shadowRecord(),null,'short Shadow Press never writes the full save');
  }else if(mode.type==='acorn'){
   await acorn.want('scene','field');await acorn.want('phase',0);await host.focus();assert.equal(await saved(),null);assert.equal(await acornRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly)await acorn.take('away');
    else if(activeTimeout){await acorn.take('wrong');await acorn.take('wrong');await acorn.want('phase',2);}
    else if(browseOnly){await acorn.take('closed');await proof('aligned-shape-closed');}
    await acorn.want('caught',0);assert.equal(await saved(),null);
   }else{
    await acorn.take('correct',async()=>{assert.equal(await saved(),null,'before real contact no discovery');await proof('open-matching-before-contact');});
    await acorn.want('wrapped',1);await reach(async()=>!!(await saved()),'first true Acorn catch unlocks the library');
    if(wins){await acorn.take();await acorn.take();await acorn.want('phase',1);}
    else if(activeTimeout){await acorn.take('wrong');await acorn.take('wrong');await acorn.want('phase',2);}
   }
   assert.equal(await acornRecord(),null,'short Acorn never writes the full save');
  }else if(mode.type==='ledger'){
   await ledger.want('scene','board');await ledger.want('phase',0);await ledger.want('low-max',2);await ledger.want('high-max',3);await host.focus();
   assert.equal(await saved(),null);assert.equal(await ledgerRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){await ledger.route([[1,5],[]]);await ledger.want('low',13);await ledger.want('phase',3);}
    else if(activeTimeout){
     await ledger.place(0,0);await ledger.want('low',9);await ledger.place(0,1);await ledger.want('last',3);await ledger.want('last-sum',16);await ledger.want('placed',1);
    }else if(browseOnly){
     await ledger.place(0,1);await ledger.want('low',7);await ledger.select(3);await ledger.want('selected-value',8);await ledger.want('placed',1);
    }
    await ledger.want('mark',0);assert.equal(await saved(),null);
   }else{
    await ledger.place(0,1);await ledger.want('low',7);await ledger.want('mark',0);assert.equal(await saved(),null,'a real partial total is not a seal');
    await ledger.select(3);await ledger.want('selected-value',8);assert.equal(await saved(),null,'a correct looking num tile does not Discover before A');
    await ledger.press(16);await ledger.want('low',15);await ledger.want('seals',1);await ledger.want('mark',1);
    await reach(async()=>!!(await saved()),'first actual 15-point ledger discovers the game');
    if(wins){await ledger.route([[],[0,2,4]]);await ledger.want('phase',1);}
    else if(activeTimeout){await ledger.route([[],[0,5,2]]);await ledger.want('high',27);await ledger.want('phase',3);}
   }
   assert.equal(await ledgerRecord(),null,'short Ledger never writes the full save');
  }else if(mode.type==='tailwind'){
   await tailwind.want('scene','board');await tailwind.want('phase',0);await tailwind.want('required',3);
   await tailwind.want('station',0);await tailwind.want('wind',2);await tailwind.want('partner',5);await host.focus();
   assert.equal(await saved(),null);assert.equal(await tailwindRecord(),null);
   if(unqualified){
    if(activeTimeout){
     const n=browseOnly?0:2,gap=browseOnly?-2:5;
     await tailwind.select(n);await tailwind.want('gap',gap);assert.equal(await saved(),null);
     await tailwind.press(16);await tailwind.want('phase',3);await tailwind.want('last-gap',gap);await tailwind.want('last',2);
    }else if(browseOnly){
     await tailwind.press(32);await tailwind.want('refill',0);await tailwind.select(1);await tailwind.want('gap',1);await tailwind.want('station',0);
    }
    await tailwind.want('pass',0);assert.equal(await saved(),null);
   }else{
    await tailwind.select(1);await tailwind.want('gap',1);assert.equal(await saved(),null,'a fitting preview alone does not discover Tailwind');
    await tailwind.press(16);await tailwind.want('pass',1);await tailwind.want('last-gap',1);
    await reach(async()=>!!(await saved()),'the first genuinely matched handoff discovers Tailwind');
    if(wins){await tailwind.steps('02');await tailwind.want('phase',1);}
    else if(activeTimeout){await tailwind.send(1);await tailwind.want('phase',3);await tailwind.want('pass',1);}
   }
   assert.equal(await tailwindRecord(),null,'short mode does not write full Tailwind progress');
  }else if(mode.type==='canal'){
   await canal.want('scene','board');await canal.want('phase',0);await canal.want('goal',30);await canal.want('wet',3);await host.focus();
   assert.equal(await saved(),null);assert.equal(await canalRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){await canal.sequence('303030');await canal.want('phase',3);await canal.want('wet',3);}
    else if(activeTimeout){
     await canal.press(16);await canal.want('used',0);await canal.dye(3);await canal.want('wet',3);await canal.dye(1);await canal.want('wet',7);
    }else if(browseOnly){
     await canal.dye(1);await canal.want('wet',7);await canal.select(2);await canal.want('dye',1);
    }
    await canal.want('port',0);await canal.want('intake-wet',0);assert.equal(await saved(),null);
   }else{
    await canal.dye(1);await canal.want('wet',7);assert.equal(await saved(),null,'unmarked expansion is not discovery');
    await canal.select(2);assert.equal(await saved(),null,'preview does not discover');
    await canal.press(16);await canal.want('wet',15);await canal.want('intake-wet',1);await canal.want('port',1);
    await reach(async()=>!!(await saved()),'water physically reached the marked intake');
    if(wins){await canal.sequence('103');await canal.want('phase',1);}
    else if(activeTimeout){await canal.sequence('1212');await canal.want('phase',3);await canal.want('port',1);}
   }
   assert.equal(await canalRecord(),null,'Rush cannot write the full Canal save');
  }else if(mode.type==='prism'){
   await prism.want('scene','board');await prism.want('phase',0);await prism.want('goal',2);await host.focus();
   assert.equal(await saved(),null);assert.equal(await prismRecord(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){await prism.path('RL'.repeat(6)+'R');await prism.want('phase',3);}
    else if(activeTimeout){
     await prism.path('URRD');assert.equal(await prism.n('square'),await prism.n('target'));
     assert.notDeepEqual([await prism.n('top'),await prism.n('north')],[await prism.n('want-top'),await prism.n('want-north')]);
     await prism.press(16);await prism.want('sealed',0);
    }else if(browseOnly){
     await prism.path('RR');assert.equal(await prism.n('square'),await prism.n('target'));
     assert.deepEqual([await prism.n('top'),await prism.n('north')],[await prism.n('want-top'),await prism.n('want-north')]);await prism.want('sealed',0);
    }
    assert.equal(await saved(),null);
   }else{
    await prism.stamp('RR',1);await reach(async()=>!!(await saved()),'real matched stamp discovers Prism');
    if(wins){await prism.stamp('DR',2);await prism.want('phase',1);}
    else if(activeTimeout){await prism.path('RL'.repeat(5)+'R');await prism.want('phase',3);await prism.want('sealed',1);}
   }
   assert.equal(await prismRecord(),null,'Rush cannot write full Prism table save');
  }else if(mode.type==='dawn'){
   await dawn.want('scene','road');await dawn.want('phase',0);await dawn.want('trial',1);await dawn.want('auto',0);
   await dawn.want('limit',720);await dawn.want('goal',2);await host.focus();
   const screen=await host.locator('canvas').boundingBox();assert(screen&&Math.abs(screen.width/screen.height-2)<.04,'actual Dawn LCD preserves 2:1 with or without bezel');
   assert.deepEqual(await host.locator('[data-dawn-control="16"],[data-dawn-control="32"]').allTextContents(),['A','B']);
   assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout){
     await dawn.enter(browseOnly?{badLane:true}:{badGear:true});
     await proof(browseOnly?'true-wrong-lane':'true-wrong-gear');
    }else if(browseOnly){
     await dawn.aim();await dawn.want('lane',0);await dawn.want('gear',2);
     await dawn.press(16|32,360,50);
     await dawn.want('speed',0);await dawn.want('distance',0);await proof('actual-shift-and-held-brake');
    }
    await dawn.want('good',0);assert.equal(await saved(),null);
   }else{
    await dawn.aim();assert.equal(await saved(),null,'matching lane and gear without driving never qualifies');
    await dawn.enter();await dawn.want('good',1);
    await reach(async()=>!!(await saved()),'real correct gear and lane checkpoint lands in the Rush save');
    await proof('genuine-first-delivery');
    if(wins){await dawn.enter();await dawn.want('phase',1);await dawn.want('good',2);}
    else if(activeTimeout){await dawn.enter({badLane:true});await dawn.want('phase',2);await dawn.want('good',1);}
    else {await dawn.press(32,490,46);await dawn.want('speed',0);await dawn.want('good',1);}
   }
   assert.equal(await dawnRecord(),null,'Rush discovery and route result cannot touch the independent Dawn save');
  }else if(mode.type==='memory-post'){
   await memoryPost.want('scene','map');await memoryPost.want('trial',1);
   assert.equal(await saved(),null);assert.equal(await memoryPostRecord(),null);
   assert.deepEqual(await host.locator('[data-smp-control="16"],[data-smp-control="32"]').allTextContents(),['A','B']);
   const screen=await host.locator('canvas').boundingBox();assert(screen&&Math.abs(screen.width/screen.height-2)<.03,'true 2:1 native LCD');
   await host.focus();await memoryPost.ready();
   if(unqualified){
    if(activeTimeout){
     for(let n=1;n<=(browseOnly?4:2);n++){await memoryPost.press(1);await memoryPost.want('misses',n);}
     await memoryPost.want('mode',browseOnly?5:1);await proof(browseOnly?'genuine-miss-limit':'two-wrong-turns');
    }else if(browseOnly){
     await memoryPost.walk(memoryPost.first.slice(0,3));await memoryPost.want('cursor',3);await memoryPost.want('deliveries',0);
     await memoryPost.press(32);await memoryPost.want('replays',1);await memoryPost.want('cursor',0);await proof('real-partial-and-hint-no-delivery');
    }
    assert.equal(await saved(),null,'recall, hint, or misses do not unlock');
   }else{
    await memoryPost.walk(memoryPost.first.slice(0,-1));await memoryPost.want('cursor',8);await memoryPost.want('deliveries',0);
    assert.equal(await saved(),null,'no discovery after stepping to the tile short of the mailbox');
    await memoryPost.walk(memoryPost.first.slice(-1),8);await memoryPost.want('deliveries',1);await memoryPost.want('mode',2);
    await reach(async()=>!!(await saved()),'genuine first letter delivery discovers TnTank');await proof('actual-first-letter-delivered');
    if(wins||activeTimeout){await memoryPost.want('stage',1);await memoryPost.ready();}
    if(wins){await memoryPost.walk(memoryPost.second);await memoryPost.want('deliveries',2);await memoryPost.want('mode',3);}
    else if(activeTimeout){
     await memoryPost.walk(memoryPost.second.slice(0,4));await memoryPost.want('cursor',4);
     await memoryPost.press(32);await memoryPost.want('replays',1);await memoryPost.want('deliveries',1);await proof('partial-second-and-real-hint');
    }
   }
   assert.equal(await memoryPostRecord(),null,'the short trial cannot write the full-route save');
  }else if(mode.type==='phase-rail'){
   await phaseRail.want('scene','rails');await phaseRail.want('phase',0);await host.focus();
   await phaseRail.want('trial',1);await phaseRail.want('limit',720);
   assert.equal(await saved(),null);assert.equal(await phaseRailRecord(),null);
   assert.deepEqual(await host.locator('[data-ph-control="16"],[data-ph-control="32"]').allTextContents(),['A','B']);
   const screen=await host.locator('canvas').boundingBox();assert(screen&&Math.abs(screen.width/screen.height-2)<.03,'true 2:1 bridge LCD');
   if(unqualified){
    if(activeTimeout&&browseOnly){
     for(let n=0;n<3;n++)await phaseRail.fallOnce();
     await phaseRail.want('phase',2);await phaseRail.want('falls',3);await proof('real-three-falls');
    }else if(activeTimeout){
     await phaseRail.press(32);await phaseRail.want('denied',1);await phaseRail.want('toggles',0);
     await phaseRail.press(16);await phaseRail.want('jumps',1);await phaseRail.waitGround();
     await proof('dry-switch-and-jump');
    }else if(browseOnly){
     await phaseRail.switchAt(0);await phaseRail.want('toggles',1);await phaseRail.want('flags',1);await proof('actual-switch-without-crossing');
    }
    await phaseRail.want('crossed',0);assert.equal(await saved(),null);
   }else{
    await phaseRail.switchAt(0);await phaseRail.want('crossed',0);assert.equal(await saved(),null,'standing at an activated switch is not discovery');
    await phaseRail.press(32);await phaseRail.want('flags',0);
    await phaseRail.one();await phaseRail.want('crossed',1);
    await reach(async()=>!!(await saved()),'a grounded crossing discovers Poitto');await proof('genuine-bridge-crossing');
    if(wins){await phaseRail.finish();await phaseRail.want('crossed',3);await phaseRail.want('phase',1);}
    else if(activeTimeout){await phaseRail.lip(0);await phaseRail.switchAt(1);await phaseRail.want('flags',3);await phaseRail.want('crossed',1);await proof('second-switch-is-not-a-crossing');}
   }
   assert.equal(await phaseRailRecord(),null,'Rush never writes the full-route save');
  }else if(mode.type==='sunbeam'){
   await sun.want('scene','room');await sun.want('phase',0);await host.focus();
   await sun.want('trial',1);await sun.want('goal',3);await sun.want('op',0);await sun.want('max',570);
   assert.equal(await saved(),null);
   assert.deepEqual(await host.locator('[data-sun-control="16"],[data-sun-control="32"]').allTextContents(),['A','B']);
   const screen=await host.locator('canvas').boundingBox();assert(screen&&Math.abs(screen.width/screen.height-2)<.03,'actual native 2:1 LCD, excluding its bezel');
   if(unqualified){
    if(activeTimeout){
     for(let i=0;i<(browseOnly?3:1);i++){await sun.answer(false);assert.equal(await saved(),null);}
     await proof('real-wrong-answers');
    }else if(browseOnly){
     await sun.moveTo(2);await sun.want('choice',2);await sun.moveTo(4);
     await proof('real-move-only');
    }
    await sun.want('correct',0);assert.equal(await saved(),null);
   }else{
    if(activeTimeout)await sun.advance(12_000);
    else await sun.advance(400);
    const refill=await sun.answer();if(activeTimeout)assert.equal(refill.gain,135,'late accepted answer restores the full 4.5 seconds');
    await sun.want('correct',1);await reach(async()=>!!(await saved()),'one genuinely correct answer discovers');
    await proof('real-bounded-recovery');
    if(wins){await sun.answer();await sun.answer();await sun.want('phase',1);await sun.want('correct',3);}
   }
   assert.equal(await sunRecord(),null,'Rush discovery does not write or change the full arithmetic rooms save');
  }else if(mode.type==='windward'){
   await wind.want('scene','air');await wind.want('phase',0);await host.focus();
   assert.deepEqual(await host.locator('[data-wind-control="16"],[data-wind-control="32"]').allTextContents(),['A','B']);
   await wind.want('trial',1);await wind.want('limit',750);await wind.want('goal',2);await wind.want('ga',15);
   assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     for(let i=0;i<6&&await wind.n('phase')===0;i++)await wind.press(32,1250,55);
     await wind.want('phase',2);await wind.want('errors',4);await proof('wrong-heading-loss');
    }else if(activeTimeout){
     await wind.aim();for(let i=0;i<24&&await wind.n('errors')===0;i++)await wind.press(32|8,115,42);
     await wind.want('errors',1);await wind.want('event',6);await proof('actual-wrong-height');
    }else if(browseOnly){
     await wind.press(16,44,42);await wind.press(16,44,205);await wind.want('turns',8);await wind.want('boosts',0);
     await proof('two-real-quarter-turns-no-takeoff');
    }
    await wind.want('passed',0);assert.equal(await saved(),null);
   }else{
    await wind.aim();assert.equal(await saved(),null,'matching the arrow while stationary does not qualify');
    await wind.ring();await wind.want('passed',1);
    await reach(async()=>!!(await saved()),'real matched flight qualifies');await proof('valid-live-gate');
    if(wins){await wind.ring();await wind.want('phase',1);await wind.want('passed',2);}
    else if(activeTimeout){await wind.aim();await wind.want('passed',1);await proof('second-arrow-aligned-without-crossing');}
   }
   assert.equal(await windRecord(),null,'native Rush never changes independent flight saves');
  }else if(mode.type==='snowline'){
   await snow.want('scene','yard');await snow.want('phase',0);await host.focus();
   assert.deepEqual(await host.locator('[data-snow-control="16"],[data-snow-control="32"]').allTextContents(),['A','B']);
   await snow.want('trial',1);await snow.want('limit',780);await snow.want('goal',2);
   assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     await snow.warmAndSlip();await snow.want('protected',1);await proof('actual-frost-loss');
    }else if(activeTimeout){
     await snow.collect('r',1);await snow.open('G');await snow.refuse(1);
     await snow.want('tools',2);await proof('actual-wrong-part');
    }else if(browseOnly){
     await snow.collect('g',0);await snow.want('tools',1);await proof('actual-collection-only');
    }
    await snow.want('repairs',0);assert.equal(await saved(),null);
   }else{
    await snow.collect('g',0);assert.equal(await saved(),null,'collecting is not repairing');
    if(wins&&touch){
     await snow.open('G');await snow.refuse(1);assert.equal(await saved(),null);
     await snow.press(32);await snow.want('bench',0);
    }
    await snow.fix('G',0);await reach(async()=>!!(await saved()),'actual first repair discovers workshop');
    await proof('genuine-workshop-one');
    if(wins){await snow.collect('r',1);await snow.fix('R',1);await snow.want('phase',1);}
    else if(activeTimeout){await snow.collect('r',1);await snow.open('R');await snow.want('repairs',1);await proof('at-matching-bench-with-no-A');}
   }
   assert.equal(await snowRecord(),null,'short repair never writes the independent full record');
  }else if(mode.type==='klondike'){
   await klon.want('phase',2);await klon.want('trial',1);await klon.want('home',46);await host.focus();
   assert.deepEqual(await host.locator('[data-kc-control="16"],[data-kc-control="32"]').allTextContents(),['A','B']);
   const [a,b]=await klon.coords();assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout){await klon.move(a,b,{legal:false});await proof('actual-illegal-tableau');}
    if(activeTimeout&&browseOnly){await klon.cursor(0);await klon.pulse(16);await klon.want('event',6);await proof('actual-empty-stock');}
    else if(browseOnly){await klon.cursor(a);await klon.pulse(16);await klon.want('picked',a);await klon.cursor(a+1);await klon.pulse(32);await klon.want('picked',-1);await proof('inspected-legal-destination-only');}
    await klon.want('moves',0);await klon.want('revealed',0);assert.equal(await klon.attr('qualification'),null);assert.equal(await saved(),null);
   }else{
    if(wins&&touch)await klon.move(a,b,{legal:false});
    await klon.move(a,a+1,{selected:async()=>{assert.equal(await saved(),null,'touching a legal destination is not accepted placement');}});
    await klon.want('revealed',1);await klon.want('qualification',true);await klon.want('home',46);
    await reach(async()=>!!(await saved()),'real tableau move reveals a hidden card and unlocks Klondike');
    await proof('actual-reveal');
    if(activeTimeout||wins){await klon.file(a,47);await proof('actual-foundation');}
    if(wins){
     await klon.move(b,b+1);await klon.want('revealed',2);await klon.file(b,48);await klon.file(b+1,49);
     await klon.file(a+1,50);await klon.file(a+1,51);await klon.file(b+1,52);
     await klon.want('phase',4);await klon.want('moves',8);
    }
   }
   assert.equal(await klon.record(),null,'short trial never writes progress of a 52-card deck');
  }else if(mode.type==='letterpress'){
   await post.want('scene','gallery');await post.want('phase',0);await host.focus();
   assert.deepEqual(await host.locator('[data-post-control="16"],[data-post-control="32"]').allTextContents(),['A','B']);
   await post.want('trial',1);await post.want('limit',840);await post.want('goal',2);await post.want('gloves',3);
   assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout||browseOnly){await post.pickup();assert.equal(await saved(),null);}
    if(activeTimeout&&browseOnly){await post.fall({loaded:true});await proof('real-three-loaded-slips');}
    else if(activeTimeout){await post.heavyRefusal();await proof('no-loaded-vault');}
    else if(browseOnly){await post.travel();assert.equal(await saved(),null);await post.closed();await proof('real-intake-refusal');}
    await post.want('letters',0);assert.equal(await saved(),null);
   }else{
    await post.pickup();await post.travel();assert.equal(await saved(),null,'actual arrival with cargo does not grant discovery');
    await proof('arrived-with-live-cargo');await post.print();await post.want('letters',1);
    await reach(async()=>!!(await saved()),'real typed delivery grants discovery');
    if(wins){await post.back(()=>proof('actual-empty-vault'));await post.pickup();await post.travel();await post.print();await post.want('phase',1);await post.want('letters',2);}
    else if(activeTimeout){await post.fall({loaded:false});await proof('qualified-then-real-slips');}
   }
   assert.equal(await postRecord(),null,'short never writes full print shop progress');
  }else if(mode.type==='rook'){
   await rook.want('phase',2);await rook.want('trial',1);await host.focus();
   rookTrialBoard=await rook.attr('cells');assert.equal(rookTrialBoard.length,64);
   await rook.want('goal',0);await rook.want('target',28);
   assert.equal(await saved(),null);assert.equal(await rook.attr('qualified'),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     for(let i=0;i<4;i++)await rook.action('e1','d1','wrong');
     await rook.want('phase',7);await rook.want('tries',0);
    }else if(activeTimeout){
     await rook.action('e2','f2','reject');await rook.want('reject',1);
     assert.equal(await rook.attr('cells'),rookTrialBoard,'a pinned rook cannot expose its king');
    }else if(browseOnly){
     await rook.select('e2');await rook.cursor('e5');await rook.pulse(32);await rook.want('selected',-1);
    }
    await rook.want('done',0);assert.equal(await rook.attr('qualified'),null);assert.equal(await saved(),null);
   }else{
    if(wins&&touch){await rook.action('e2','f2','reject');assert.equal(await saved(),null);}
    await rook.action('e2','e5','solve',async()=>{
     assert.equal(await saved(),null,'choosing a legal destination is not the move itself');
     await proof('rook-pinned-legal-choice');
    });
    await rook.want('stage',1);await rook.want('goal',3);
    await reach(async()=>!!await saved(),'actual goal-solving capture grants Little Rook discovery');
    assert.deepEqual(await saved(),{best:0});
    if(activeTimeout){await rook.action('e6','e8','wrong');await rook.want('foe-checked',1);await rook.want('done',1);}
    if(wins){await rook.action('e6','h6','solve');await rook.want('phase',4);await rook.want('done',2);}
   }
   assert.equal(await rook.record(),null,'separate Rush positions never write full bench progress');
  }else if(mode.type==='bangi'){
   await bangi.want('phase',2);await bangi.want('trial',1);await host.focus();
   bangiTrialLanes=await bangi.read();assert.equal(bangiTrialLanes.length,2);
   assert.equal(await saved(),null);assert.equal(await bangi.attr('qualified'),null);
   if(unqualified){
    if(activeTimeout&&browseOnly){
     for(let i=0;i<4;i++)await bangi.one(false);
     await bangi.want('phase',7);await bangi.want('tries',0);
    }else if(activeTimeout){
     await bangi.one(false,{distance:true});await bangi.want('misses',1);
    }else if(browseOnly){
     await bangi.pulse(8);await bangi.want('row',1);
     await bangi.pulse(2);await bangi.want('socket',2);
     await bangi.pulse(32);await bangi.want('flip',1);await bangi.want('shots',0);
    }
    await bangi.want('lit',0);assert.equal(await bangi.attr('qualified'),null);assert.equal(await saved(),null);
   }else{
    if(activeTimeout){
     await bangi.one(false);await bangi.want('misses',1);assert.equal(await saved(),null);
     await bangi.want('remaining',0);await bangi.pulse(8);await bangi.want('row',1);
    }
    await bangi.one(true,{inFlight:async()=>{
     assert.equal(await saved(),null,'two moving pieces alone are not a successful seed pair');
     await proof('real-split-motion');
    }});
    await bangi.want('qualified',true);await bangi.want('lit',activeTimeout?2:1);
    await reach(async()=>!!await saved(),'the first shape-and-time matched pair grants genuine Bangi discovery');
    assert.deepEqual(await saved(),{best:0});
    if(wins){await bangi.one(true);await bangi.want('phase',4);await bangi.want('lit',3);}
   }
   assert.equal(await bangi.record(),null,'the independently authored short trial never writes full bench progress');
  }else if(mode.type==='spark'){
   await spark.want('ready',true);await spark.want('scene','play');await host.focus();
   assert.equal(await spark.num('mode'),1);assert.equal(await spark.num('length'),3);
   assert.equal(await spark.num('wide'),0, 'Rush always gives the same solo trial');
   assert.equal(await saved(),null);
   if(wins){
    for(let i=0;i<3;i++){await spark.nextQuestion(i);await spark.answer(1,(i*2+1)%3);}
   }else if(!unqualified){
    await spark.answer(1,activeTimeout?1:0);
   }else if(activeTimeout&&!browseOnly){
    const release=await hold(1);await spark.want('phase',1);
    await p.clock.runFor(270);assert.equal(await spark.num('owner'),-1,'an early held buzzer does not claim a new question');
    await release();
   }else if(browseOnly){
    await spark.claim(1);
    if(activeTimeout){await spark.pulse(1|4);assert.equal(await spark.num('submits'),0,'ambiguous simultaneous answers are refused');}
    assert.equal(await saved(),null,'a valid buzz without a submitted answer is not discovery');
   }
   // An untouched CPU round uses its real thinking/feedback time. Observe the
   // terminal phase over the full host window, then assert it actually ended within it.
   await spark.want('phase',wins?5:6,900);
   assert.equal(await spark.num('submits'),wins?3:unqualified?0:1);
   assert.equal(await spark.num('p1'),wins?3:!unqualified&&activeTimeout?1:0);
   assert.equal(await spark.num('qualified'),unqualified?0:1);
   assert.equal(await spark.record(),null,'the solo trial never writes the full records');
   if(!unqualified){await reach(async()=>!!await saved(),'actual completed seat answer qualifies');assert.deepEqual(await saved(),{best:0});}
  }else if(mode.type==='breeze'){
   await breeze.want('scene','gallery');await breeze.want('phase',0);
   const controls=host.locator('[data-breeze-control="16"],[data-breeze-control="32"]');
   assert.deepEqual(await controls.allTextContents(),['A','B']);
   assert.equal(await breeze.num('trial'),1);assert.equal(await breeze.num('limit'),450);
   assert.equal(await breeze.num('wanted'),3);assert.equal(await saved(),null);
   assert.deepEqual((await breeze.marks()).map(m=>m[1]),[1,2,3,1,2,1]);
   if(unqualified){
    if(activeTimeout){
     await breeze.hitButton(32);assert.equal(await breeze.num('jumps'),1);
     await breeze.when(32);await breeze.hitButton(16);assert.equal(await breeze.num('ducks'),1);
    }else if(browseOnly){
     await breeze.dodge(0,{wrong:true});await breeze.dodge(1,{wrong:true});
    }
    assert.equal(await breeze.num('dodges'),0);assert.equal(await saved(),null);
   }else{
    const route=wins?(activeTimeout?[3,4,5]:[0,1,3,4,5]):activeTimeout?[1,4]:[0];
    for(const [i,hurdle] of route.entries()){
     await breeze.dodge(hurdle,{onPose:i===0?async()=>{
      assert.equal(await breeze.num('dodges'),0);assert.equal(await saved(),null,'mere pose or wind-token recovery cannot discover Shadow Runner');
      await proof('real-first-dodge');
     }:undefined});
     if(i===0)await reach(async()=>!!await saved(),'first complete true obstacle dodge discovers Shadow Runner');
    }
    assert.equal(await breeze.num('dodges'),route.length);
    if(wins){
     await breeze.when(450);assert.equal(await breeze.num('phase'),1);
     assert.equal(await breeze.num('refills'),1);assert.equal(await breeze.num('life'),128);
     assert.equal((await breeze.num('hits'))>0,Boolean(activeTimeout));
    }
   }
   assert.equal(await breezeRecord(),null,'Rush never edits the separately saved full routes');
  }else if(mode.type==='starlamp'){
   await beat.expect('ready',true);await beat.expect('scene','stage');await host.focus();
   assert.equal(await beat.number('mode'),1);assert.equal(await beat.number('count'),8);
   assert.equal(await beat.number('goal'),6);assert.equal(await saved(),null);
   const [[first,lane]]=await beat.visible();assert.equal(first,92);assert.equal(lane,1);
   if(unqualified&&activeTimeout&&browseOnly){
    await beat.at(first-24);const release=await hold(lane);
    await beat.at(first+12);await release();await beat.tick(42);
   }else if(unqualified&&activeTimeout){
    await beat.at(first-24);await tap(lane,45);
   }else if(unqualified&&browseOnly){
    await beat.at(first-1);await tap(32,45);
   }else if(!unqualified&&wins){
    await beat.fullChart();assert.equal(await beat.number('hit'),8);
    // The final note precedes a short musical tail; advance the real native
    // cadence before waiting for the shell under the paused browser clock.
    await beat.expect('phase',1);
   }else if(!unqualified){
    if(activeTimeout){
     await beat.at(first+12);
     for(let i=0;i<3;i++)await beat.one();
    }else await beat.one();
   }
   if(unqualified){
    assert.equal(await beat.number('hit'),0,'idle, early, held-early, and wrong lanes cannot count hits');
    await beat.expect('qualified',0);assert.equal(await saved(),null);
   }else{
    await beat.expect('qualified',1);
    await reach(async()=>!!await saved(),'the first timely physical note discovers the rhythm game');
    assert.deepEqual(await saved(),{best:0});
   }
   assert.equal(await beat.record(),null,'the rhythm Rush trial does not touch full track scores or unlocks');
  }else if(mode.type==='hashi'){
   await hsExpect('phase',2);await hsExpect('trial',1);await host.focus();
   assert.equal((await hsState()).islands.length,4);assert.equal((await hsState()).bridges.length,4);
   assert.equal(await saved(),null);assert.equal(await attr('qualified'),null);
   if(unqualified){
    if(browseOnly){
     await hsPress(2);await hsExpect('cursor',1);await hsPress(32);await hsExpect('event',5);await hsExpect('refused',1);
     await hsExpect('moves',0);
    }else if(activeTimeout){
     await hsPress(16);await hsExpect('marks',1);await hsExpect('filled',0);assert.equal(await saved(),null);
     await hsPress(32);await hsExpect('moves',2);await hsExpect('event',2);
    }
    await hsExpect('marks',0);assert.equal(await saved(),null);assert.equal(await attr('qualified'),null);
   }else{
    await hsPress(16);await hsExpect('marks',1);await hsExpect('filled',0);
    assert.equal(await attr('qualified'),null);assert.equal(await saved(),null,'one incomplete island is not a discovery');
    await hsPlay(status=>status.qualified);
    await hsExpect('qualified',true);await hsExpect('filled',1);await hsExpect('marks',3);await hsExpect('phase',2);
    await reach(async()=>!!(await saved()),'a genuinely completed island unlocks the Waterway');
    assert.deepEqual(await saved(),{best:0});
    await proof('rush-completed-island-kana');
    if(wins){
     await hsPlay();await hsExpect('phase',4);await hsExpect('filled',4);await hsExpect('connected',1);await hsExpect('degree-ok',1);
    }else if(activeTimeout){
     const before=(await hsState()).bridges;
     await hsPress(16);await hsExpect('event',3);await hsExpect('refused',1);
     assert.deepEqual((await hsState()).bridges,before,'capacity rejection cannot change the board');
    }else{
     await hsPress(32);await hsExpect('marks',2);await hsExpect('filled',0);
     assert.deepEqual(await saved(),{best:0},'earned island discovery survives an intentional removal');
    }
   }
   assert.equal(await hashiSaved(),null,'short Waterway does not advance its separately-authored full save');
  }else if(mode.type==='catacomb'){
   await fossil.expect('scene','gallery');await fossil.expect('phase',0);await host.focus();
   assert.equal(await fossil.num('trial'),1);assert.equal(await fossil.num('wanted'),2);assert.equal(await fossil.num('taken'),0);assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout){await fossil.dry();await fossil.expect('misses',1);}
    else if(browseOnly){await fossil.survey();await fossil.walk([3,1]);assert.equal(await fossil.num('attempts'),0);}
    assert.equal(await fossil.num('taken'),0);assert.equal(await saved(),null);
   }else{
    if(wins&&touch)await fossil.survey();
    await fossil.dig();await fossil.expect('taken',1);
    await reach(async()=>!!(await saved()),'actual excavation earns Catacomb discovery');
    assert.deepEqual(await saved(),{best:0});
    if(wins){await fossil.win();await fossil.expect('taken',2);}
    else if(browseOnly){await fossil.walk(fossil.end);await fossil.expect('phase',0);await fossil.expect('blocked',1);}
   }
   assert.equal(await fossilRecord(),null,'short archive never writes the full edition save');
  }else if(mode.type==='rift'){
   await rift.expect('scene','gallery');await rift.expect('phase',0);await host.focus();
   assert.equal(await rift.get('trial'),1);assert.equal(await rift.get('needed'),2);assert.equal(await rift.get('lit'),0);assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout){const angle=await rift.get('angle');await rift.point((angle+64)%128);await rift.step(16,8);await rift.expect('misses',1);await rift.expect('pulses',1);}
    else if(browseOnly){await rift.demonstrate();assert.equal(await rift.get('pulses'),0);}
    assert.equal(await rift.get('lit'),0);assert.equal(await saved(),null);
   }else{
    if(wins&&touch)await rift.demonstrate();
    await rift.lamp(0);await rift.expect('lit',1);
    await reach(async()=>!!(await saved()),'a real aimed/glowing relay unlocks Rift, no credit for empty scan');
    assert.deepEqual(await saved(),{best:0});
    if(wins){await rift.win(1);await rift.expect('lit',2);}
    else if(browseOnly){
     await rift.exit();await rift.expect('phase',0);assert.equal(await rift.get('lit'),1);
     assert(Math.abs((await rift.get('x'))-((await rift.get('exit-x'))*256+128))<70,'at real exit still blocked by unscanned relay');
    }
   }
   assert.equal(await riftRecord(),null,'short route never updates full gallery save');
  }else if(mode.type==='sirene'){
   await tide.expect('scene','dive');await tide.expect('phase',0);await host.focus();
   assert.equal(await tide.get('trial'),1);assert.equal(await tide.get('qualified'),0);assert.equal(await saved(),null);
   if(unqualified){
    if(activeTimeout)await tide.oxygen();
    else if(browseOnly){await tide.lineup(0);await tide.release(1,true);await tide.release(0);await reach(async()=>await tide.get('misses')===1,'short undercharged wave bounces');}
    assert.equal(await tide.get('open'),0);assert.equal(await tide.get('qualified'),0);assert.equal(await saved(),null);
   }else{
    await tide.lamp(0);await tide.expect('qualified',1);
    await reach(async()=>!!(await saved()),'aligned held-and-released first lamp, not movement, discovers Sirène');
    assert.deepEqual(await saved(),{best:0});
    if(wins){await tide.win(1);assert.equal(await tide.get('hits'),2);}
    else if(!activeTimeout)await tide.oxygen();
   }
   assert.equal(await tideRecord(),null,'short dive does not modify full progress');
  }else if(mode.type==='escaper'){
   await archiveExpect('phase',2);await archiveExpect('width',11);await host.focus();
   assert.equal(await attr('qualified'),null);assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     await archiveWalk('round');await archiveExpect('ordinary',1);
     assert.equal(await saved(),null);await tap(16);await archiveExpect('inspection',1);
     const before=await v('frame');await tap(32);await archiveExpect('restarts',1);
     assert((await v('frame'))>before,'reset does not buy another trial window');
     await archiveExpect('ordinary',0);
    }else if(activeTimeout)await archiveWrongDoor();
    await archiveExpect('ordinary-opened',0);await archiveExpect('exit-opened',0);
    assert.equal(await attr('qualified'),null);assert.equal(await saved(),null);
   }else{
    if(width===568){await archiveWrongDoor();await tap(32);await archiveExpect('restarts',1);}
    await archiveWalk('round');await archiveExpect('ordinary',1);assert.equal(await saved(),null);
    await archiveWalk('door');await archiveExpect('ordinary-opened',1);await archiveExpect('ordinary',0);await archiveExpect('qualified',true);
    await reach(async()=>!!(await saved()),'correct matched door awards the first real discovery');
    assert.deepEqual(await saved(),{best:0});
    if(wins){
     await archiveWalk();await archiveExpect('phase',4);await archiveExpect('exit-opened',1);await archiveExpect('exit-key',0);
    }else if(browseOnly){
     const before=await v('frame');await tap(32);await archiveExpect('restarts',1);await archiveExpect('ordinary-opened',0);
     assert((await v('frame'))>before);await archiveExpect('qualified',true);
     assert.deepEqual(await saved(),{best:0},'real door discovery persists through restart');
    }
   }
   assert.equal(await archiveMemory(),null,'short archive never stores full rooms');
  }else if(mode.type==='fourlights'){
   await reach(async()=>await attr('scene')==='board'&&await attr('phase')==='0','loaded playable short card table');
   await host.focus();lightsTrialHand=await attr('hand');
   assert.equal(await v('rounds'),4);assert.equal(await v('goal'),3);assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     await tap(2);await lights.expect('cursor',1);
     await tap(32);await lights.expect('info',1);
     await tap(1);await tap(4);await lights.expect('info',0);
    }
    assert.equal(await v('picks'),0);assert.equal(await v('round'),0);assert.equal(await v('used'),0);assert.equal(await saved(),null);
   }else if(activeTimeout){
    await lights.step(2,true);
    assert.equal(await v('picks'),1);assert.equal(await v('used'),4);
    await reach(async()=>!!await saved(),'the first legal submitted card discovers the game');
    assert.deepEqual(await saved(),{best:0});
   }else{
    const proved=await lights.play(wins);
    assert.equal(await v('picks'),4);assert.equal(await v('used'),15);
    if(wins){assert.equal(proved.max,3);assert.equal(await v('ties-won'),1);assert.equal(await v('wins'),3);}
    else{assert.equal(proved.min,1);assert.equal(await v('wins'),1);}
    await reach(async()=>!!await saved(),'genuine card submissions discover the game');
   }
   assert.equal(await lightsRecord(),null,'short cards do not unlock full stages');
  }else if(mode.type==='banana'){
   await reach(async()=>await attr('scene')==='work'&&await attr('phase')==='0','the real short balance bench');
   await host.focus();assert.equal(await v('goal'),24);assert.equal(await v('arc-goal'),8);assert.equal(await v('period'),22);assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){await tap(16);await reach(async()=>await v('played')===1,'a real lean activates the bench');
     assert.equal(await v('qualified'),0);await tap(4,450);
    }else if(activeTimeout){await tap(8,350);assert.equal(await v('played'),0);}
    else await banana.tick(20);
    assert.equal(await v('scoring-arcs'),0);assert.equal(await v('qualified'),0);assert.equal(await saved(),null);
   }else if(activeTimeout){
    await banana.drive({oneArc:true});await reach(async()=>!!await saved(),'the first completed scoring arc discovers the game');
    assert.deepEqual(await saved(),{best:0});
    await tap(4,800);await reach(async()=>await v('phase')===0,'the real brake stops movement');
   }else{
    await banana.drive({win:wins});await reach(async()=>!!await saved(),'an actual scoring arc qualifies');
    assert.deepEqual(await saved(),{best:0});
   }
   assert.equal(await bananaRecord(),null,'short balance never writes full records');
  }else if(mode.type==='starvault'){
   await reach(async()=>await attr('scene')==='arena'&&await attr('phase')==='0','real short Starvault loaded');
   await host.focus();starTrialMap=await attr('tiles');
   assert.equal(await v('rooms'),3);assert.equal(await v('joins-h'),1);assert.equal(await v('joins-l'),1);
   assert.equal(await v('played'),0);assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){await tap(16);await reach(async()=>await v('slashes')>0,'real empty swing');}
    else await star.ticks(20);
    assert.equal(await v('played'),0);assert.equal(await v('hits'),0);assert.equal(await v('steps'),0);assert.equal(await saved(),null);
   }else if(activeTimeout){
    await tap(32);await reach(async()=>await v('steps')===2,'real B dash in the first room');
    assert.equal(await v('played'),1);assert.equal(await v('runes'),0);assert.deepEqual(await saved(),{best:0});
   }else{
    await star.solve(wins);
    assert.deepEqual(await saved(),{best:0});
   }
   assert.equal(await starvaultRecord(),null,'short dungeon never writes full vault saves');
  }else if(mode.type==='buck'){
    await host.focus();await buck.wait();
    assert.equal(await saved(),null);
    assert.deepEqual(await buck.record(),activeTimeout?clockworkPacing:null);
    assert.equal(await buck.value('goal'),8);
    if(unqualified){
     if(browseOnly)await buck.heldBefore();
     else{await buck.first();assert.equal(await buck.value('qualified'),0);}
     assert.equal(await saved(),null);
    }else{
     await buck.first();assert.equal(await buck.value('window'),activeTimeout?3050:1300);
     if(activeTimeout){
      await buck.answers(7,true);
      assert.deepEqual(await buck.record(),clockworkPacing);
     }else if(wins)await buck.answers(8);
     else await buck.wrong();
     assert.deepEqual(await saved(),{best:0});
    }
    assert.deepEqual(await buck.record(),activeTimeout?clockworkPacing:null,'a short session never writes a full stage or score');
  }else if(mode.type==='microtd'){
   await microPhase(1,'real Garden Lab starter grid');await host.focus();
   assert.equal(await v('waves'),2);assert.equal(await v('funds'),10);
   assert.equal(await v('qualified'),0);assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     await microPress([16,16]);
     assert.equal(await v('plants'),1);assert.equal(await v('spent'),4);
     assert.equal(await v('launched'),0);assert.equal(await v('tagged'),0);
    }else if(activeTimeout){
     await microPress(microRelease);await microPhase(3,'released an actual wave without planting');
     assert.equal(await v('launched'),1);assert.equal(await v('plants'),0);
    }
    assert.equal(await v('qualified'),0);assert.equal(await saved(),null);
   }else{
    await microPress(microOpen);
    assert.equal(await v('plants'),2);assert.equal(await v('spent'),8);
    assert.equal(await saved(),null,'paying for sigils alone cannot qualify');
    await microPress(microRelease);await microPhase(3,'manual ink wave begins');
    assert.equal(await v('launched'),1);
    await reach(async()=>await v('tagged')>=1,'a genuine placed sigil catches an ink mote',200);
    assert.equal(await v('qualified'),1);assert.deepEqual(await saved(),{best:0});
    await microPhase(1,'first real wave resolves');
    if(wins){
     await microPress(microPrepareSecond);
     assert.equal(await v('spent'),11);
     await microPress(microRelease);
     await reach(async()=>await v('tagged')>=10,'actual second wave of ink is gathered',450);
     await reach(async()=>(await state()).outcome==='clear','microTD native second wave fully resolves before the paused test awaits feedback',450);
    }
   }
   assert.equal(await microRecord(),null,'Rush must not write full garden progress, pace, or high score');
  }else if(mode.type==='trolly'){
   await trollyExpect('phase',2);await host.focus();
   assert.equal(await v('goal'),4);assert.equal(await v('chain-goal'),4);
   assert.equal(await v('hits'),0);assert.equal(await attr('qualified'),null);assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     const before=await v('y');await trollyTap(4,26,19);
     assert(await v('y')<before,'the real up control moves the courier');
     await tap(32);await trollyExpect('powers',1);
     assert(Number((await attr('timers')).split(',')[0])>0,'real Still ability is active');
    }
    assert.equal(await v('hits'),0);assert.equal(await attr('qualified'),null);assert.equal(await saved(),null);
   }else{
    if(width===568){await tap(32);await trollyExpect('powers',1);assert.equal(await saved(),null);}
    await collectCourier(async()=>await v('hits')===1);
    await trollyExpect('hits',1);await trollyExpect('chain',1);await trollyExpect('qualified',true);
    await reach(async()=>!!(await saved()),'the first real parcel discovers the full courier');
    if(wins){
     await collectCourier(()=>false);await trollyExpect('phase',4);await trollyExpect('chain-best',4);
     if(width===568)await trollyExpect('expired',1);
    }else{
     assert(activeTimeout,'this remains a live host-clock case rather than an invented failure');
     if(browseOnly){
      await restCourier();await trollyExpect('misses',1);await trollyExpect('chain',0);
      await trollyExpect('chain-best',1);assert.equal(await v('hits'),1);
     }
     assert.equal(await v('phase'),2);
    }
   }
   assert.equal(await trollyMemory(),null,'Rush never changes the full route selector');
  }else if(mode.type==='downdraft'){
   await shaft.expect('phase',1);await host.focus();
   assert.equal(await shaft.v('goal'),2);assert.equal(await shaft.v('lives'),2);
   assert.equal(await shaft.v('pace'),browseOnly?1:0);
   assert.equal(await shaft.v('qualified'),0);assert.equal(await saved(),null);
   assert.deepEqual(await shaft.record(),browseOnly?shaftSettings:null);
   if(unqualified){
    if(browseOnly)await shaft.tryWithoutSmashing();
    assert.equal(await shaft.v('breaks'),0);assert.equal(await shaft.v('qualified'),0);assert.equal(await saved(),null);
   }else{
    await shaft.short(wins);
    await reach(async()=>!!(await saved()),'real broken ledge unlock');
    assert.deepEqual(await saved(),{best:0});
   }
   assert.deepEqual(await shaft.record(),browseOnly?shaftSettings:null,'Rush does not modify previous full scores, speed, or progress');
  }else if(mode.type==='pixelportal'){
   await archExpect('phase',2);await host.focus();assert.equal(await saved(),null);
   pixelTrialFeature=await v('feature');
   if(unqualified){
    if(browseOnly){
     const x=await v('x');await tap(2,90);assert(await v('x')>x,'real ordinary movement stays unqualified');
     await tap(16);await archExpect('jumps',1);
     const time=await v('frame');await tap(32);await archExpect('resets',1);
     assert(await v('frame')>time,'restart must not buy another host window');
    }
    assert.equal(await v('crosses'),0);assert.equal(await attr('qualified'),null);
    assert.equal(await saved(),null,'idle, ordinary move, jump and reset never award an encounter');
   }else{
    await crossArch({end:wins?'clear':activeTimeout?'wait':'drop'});
    await reach(async()=>!!(await saved()),'the gate handoff genuinely discovers the game');
    if(activeTimeout){await p.clock.runFor(400);await archExpect('phase',2);assert.equal(await attr('chip'),'true');}
    else if(!wins)await archExpect('phase',5);
   }
   assert.equal(await portalMemory(),null,'short trial never writes the full room selector');
  }else if(mode.type==='jelliboi'){
   await jellyExpect('phase',2);await jellyExpect('form',2);assert.equal(await v('target'),1);
   await host.focus();assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     const x=await v('x');await tap(2,112);
     assert(await v('x')>x,'the real current still moves a bud without a pulse');
     await jellyExpect('form',3);await jellyDive();
    }
    await jellyExpect('form',3);
    assert.equal(await attr('qualified'),null);assert.equal(await saved(),null,'ordinary motion, dive and passive growth never discover the game');
   }else{
    const x=await v('x');await tap(2|32);
    await jellyExpect('pulses',1);await jellyExpect('qualified',true);
    assert(await v('x')>x,'the first real burst moved beyond passive motion');
    await reach(async()=>!!(await saved()),'a genuinely effective B pulse awards discovery');
    if(wins)await swimTide();
   }
   assert.equal(await jellyMemory(),null,'Rush never writes full course memory');
  }else if(mode.type==='octet'){
   await oct.expect('phase',2,'actual native 22-second trial');
   octetTrialTiles=await attr('tiles');
   await host.focus();assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     await tap(32);assert.equal(await attr('qualified'),null,'B on ordinary path is not planting');
     await tap(2);await tap(2);await oct.expect('x',3,'real move off the starting square');
     await tap(32);assert.equal(await attr('qualified'),null,'only a usable bed can qualify');
    }
    assert.equal(await saved(),null,'idle or movement and empty actions never award discovery');
   }else{
    await oct.firstSeed();await reach(async()=>!!(await saved()),'a real sowing qualifies');
    if(wins)await oct.solve({first:true});
   }
   assert.equal(await octetMemory(),null,'short trial never writes full gardens');
  }else if(mode.type==='lagunita'){
   await reach(async()=>await lake.attr('phase')==='2','actual 26-second Lakeshore trial');
   await host.focus();assert.equal(await saved(),null);
   if(unqualified){
    if(browseOnly){
     await tap(32);await reach(async()=>await lake.n('panel')===2,'B opens authentic report without playing');
     await tap(32);await reach(async()=>await lake.n('panel')===3,'original B cycles to the second report page');
     await lake.dismiss();
    }else if(activeTimeout){
     const x0=await lake.n('x');
     await tap(2);await reach(async()=>await lake.n('x')!==x0,'panning over actual town plots');
     await tap(4);await reach(async()=>await lake.n('chosen')===7,'real initial building selection changes');
    }
    assert.equal(await lake.n('ready'),0);
    assert.equal(await saved(),null,'idle, B report and panning alone do not count');
   }else if(wins){
    await lake.build(1);await reach(async()=>!!(await saved()),'a real paid construction qualifies');
    await lake.solve({first:true});assert.deepEqual(await saved(),{best:0});
   }else{
    await lake.build(1);await reach(async()=>!!(await saved()),'paid placement qualifies even if the Rush deadline expires');
   }
   assert.deepEqual(await lakeshoreMemory(),[null,null],'Rush never writes either full Lakeshore record');
  }else if(mode.type==='undertow'){
   await reach(async()=>await attr('scene')==='board'&&await attr('phase')==='0','loaded tactical trial board');
   await host.focus();assert.equal(await v('limit'),3);assert.equal(await saved(),null);
   if(unqualified){
    const units=await attr('units');
    if(browseOnly){
     await runUndertow([5,2]);await reach(async()=>await attr('phase')==='1'&&await attr('x')==='2','real highlighted terrain without committing a move');
     const costs=(await attr('cost')).split(',').map(Number);
     assert.equal(costs[3*9+2],1);assert.equal(costs[3*9+4],127,'enemy-occupied bridge is unreachable');
     assert.equal(costs[2*9+4],127,'water cannot be crossed');
     await runUndertow([6,6]);await reach(async()=>await attr('phase')==='0'&&await attr('x')==='1','cancel reach preview and refocus the ally');
    }
    assert.equal(await v('turn'),1);assert.equal(await v('played'),0);assert.equal(await attr('units'),units);
    assert.equal(await saved(),null);
   }else if(wins){
    await runUndertow(undertowShort.tape);
    await reach(async()=>await attr('phase')==='5'&&await attr('mask')==='1','lighting the beacon ends the real trial');
    assert.equal(await v('turn'),undertowShort.turn);assert.equal(await v('steps'),undertowShort.moves);assert.equal(await v('score'),undertowShort.score);
   }else if(activeTimeout){
    await runUndertow([5,2,5,5]);await reach(async()=>await attr('phase')==='0'&&await attr('played')==='1','actual ally move and committed action');
    assert.equal(await v('turn'),1);assert.equal(await v('steps'),1);assert.equal(await v('acted'),1);
   }else{
    await runUndertow(undertowDusk);
    assert.equal(await v('phase'),6);assert.equal(await v('turn'),3);assert.equal(await v('played'),1);
   }
   assert.equal(await undertowState(),null,'Rush never writes full canal unlocks');
  }else if(mode.type==='tackle'){
   await reach(async()=>await attr('phase')==='1','short trial starts at the native fishing dock');
   assert.equal(await saved(),null);
   if(!unqualified||browseOnly){
    await castTackle();
    assert.equal(await attr('qualified'),null,'casting and a bite alone cannot unlock a game');
    assert.equal(await saved(),null);
    if(!unqualified){
     await tap(16);await reach(async()=>await attr('qualified')==='true','fresh A reeled a hooked fish');
     assert(await v('meter')>64,'reel input must move the native gauge');
     assert.deepEqual(await saved(),{best:0});
     if(wins)await reelTackle();
     else await reach(async()=>await attr('phase')==='6','a line left slack genuinely loses the fish',470);
    }
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),tackleSave),null,'short fishing never writes the full journal');
  }else if(mode.type==='jumpboy'){
   await reach(async()=>await attr('scene')==='jump'&&await attr('phase')==='0','loaded active Moon-Spring Hall');
   await host.focus();assert.equal(await saved(),null,'automatic bounce is not discovery');
   if(unqualified){
    if(browseOnly){
     const release=await hold(4);await jumpTicks(20);await release();
     assert.equal(await attr('played'),'0','vertical direction does not count as movement');
    }
    assert.equal(await saved(),null);
   }else{
    const idle=await v('ticks'),route=wins?winJump(jumpRules,0,true,idle):loseJump(jumpRules,true,idle);
    await playJump(route);
    await reach(async()=>await attr('phase')===(wins?'2':'3'),wins?'actual moon key collection':'actual missing-spring fall');
    if(wins){assert.equal(await v('runes'),3);assert.equal(await v('score'),route.score);assert(await v('bounces')>0);assert(await v('shots')>0);}
    assert.deepEqual(await saved(),{best:0},'real steering and shooting qualify');
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),jumpSave),null,'short Moon-Spring does not write full course progress');
  }else if(mode.type==='dazzle'){
   await reach(async()=>await v('phase')===2,'Dazzle short original circuit is live');
   await host.focus();assert.equal(await saved(),null,'Dazzle does not qualify at READY');
   if(unqualified){
    if(browseOnly){
     await tap(32);await reach(async()=>await v('phase')===3,'real B pause with no qualification');
     assert.equal(await saved(),null);
     await tap(32);await reach(async()=>await v('phase')===2,'real B resume without playing');
    }
    assert.equal(await saved(),null,'Dazzle idle or pause-only does not qualify');
   }else if(wins){
    await clearDazzle(false);
    assert.deepEqual(await saved(),{best:0},'Dazzle Rush discovery stores no full record');
   }else if(activeTimeout){
    await runDazzle(55);
    await reach(async()=>!!(await saved()),'Dazzle first actual movement qualifies');
   }else{
    const r=await hold(2);
    await reach(async()=>await v('phase')===5,'running off the gap ends the native trial');
    await r();assert.deepEqual(await saved(),{best:0},'native loss still unlocks after real movement');
   }
   assert.deepEqual(await dazzleMemory(),[null,null],'natural Rush never writes the full Dazzle campaign or records');
  }else if(mode.type==='peg'){
   await reach(async()=>await v('phase')===2,'actual short star board');
   const board=await attr('board');
   assert.equal(await saved(),null,'booting the cabinet does not count');
   await tap(16);await tap(32);
   assert.equal(await saved(),null,'empty A and B do not count');
   if(!unqualified){
    await pegCursor(17);await tap(16);await reach(async()=>await v('selected')===17,'first peg selected');
    assert.equal(await saved(),null,'selection and navigation do not qualify');
    await pegCursor(16);await tap(16);
    assert.equal(await v('moves'),0);assert.equal(await attr('board'),board);assert.equal(await saved(),null);
    await pegCursor(31);await tap(16);await reach(async()=>await v('moves')===1,'first genuine orthogonal jump');
    await reach(async()=>!!(await saved()),'actual successful jump qualifies');
    await tap(32);await reach(async()=>await v('moves')===0&&await v('cursor')===17,'authentic undo restores the first peg');
    assert.equal(await attr('board'),board);assert.deepEqual(await saved(),{best:0});
    if(wins){await pegJump(17,31,1);await pegJump(38,24,2);await reach(async()=>await v('phase')===3&&await v('pegs')===1,'last peg in the center');}
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),pegKey),null,'Rush never writes the full Star Lanterns playhead');
  }else if(mode.type==='specimen'){
   await reach(async()=>await v('phase')===1,'actual specimen trial board');
   const board=await attr('board');
   assert.equal(await saved(),null,'entry alone is not a legal slide');
   if(!unqualified){
    await tap(16);await tap(32);assert.equal(await attr('board'),board);assert.equal(await saved(),null,'idle undo and reset do not qualify');
    await tap(1);await reach(async()=>await v('moves')===1,'actual first shared slide');
    await reach(async()=>!!(await saved()),'legal slide qualifies the edition');
    const left=await attr('board');await tap(1);assert.equal(await attr('board'),left,'a wall blocks the repeated direction');
    await tap(16);await reach(async()=>await v('moves')===0,'A restores the grid');assert.equal(await attr('board'),board);
    await tap(16);assert.equal(await attr('board'),board,'A never rewinds farther or redoes');
    if(wins){
     for(const [i,dir] of [1,4,2,8].entries()){await tap(dir);await reach(async()=>await v('moves')===i+1,'specimen trial movement '+i);}
     await reach(async()=>await v('phase')===2&&await v('docks')===3,'genuine full docking on short board');
    }
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),specimenKey),null,'the Rush trial never writes full lab progress');
  }else if(mode.type==='incher'){
   await reach(async()=>await attr('scene')==='board'&&await v('phase')===0,'actual greenhouse short board');
   assert.equal(await saved(),null,'merely loading the greenhouse does not count');
   assert.equal(await v('lives'),1);
   if(!unqualified){
    if(wins)await walkIncher(incherShort,300);
    else if(activeTimeout){await tap(4);await reach(async()=>await v('turns')===1&&await v('phase')===0,'real partial progress before host timeout');}
    else{await tap(2);await reach(async()=>await v('phase')===4,'real thorn collision');assert.equal(await v('lives'),0);}
    assert.deepEqual(await saved(),{best:0},'one genuine movement, success, or collision qualifies the cabinet');
   }else{
    await tap(16);
    await p.clock.runFor(200);
    assert.equal(await v('turns'),0,'an action button that does not move the worm must not qualify');
    assert.equal(await saved(),null);
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),incherKey),null,'the Rush trial never writes full greenhouse progress');
  }else if(mode.type==='stellar'){
   await reach(async()=>await attr('page')==='flight'&&await v('phase')===0,'actual Stellar rescue LCD');
   assert.equal(await saved(),null,'an untouched Stellar flight is not discovery');
   if(!unqualified){
    if(wins){await flyStellar(true);}
    else{const stopTime=await hold(16);await stellarTicks(1);await stopTime();assert.equal(await v('frozen'),1);}
    assert.deepEqual(await saved(),{best:0},'real steering or Time Stop qualifies Stellar');
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),stellarKey),null,'Stellar trial never writes full edition progress');
  }else if(mode.type==='packer'){
   await reach(async()=>await attr('page')==='level'&&await v('phase')===0,'Packer sees the selectable parcels');
   assert.equal(await saved(),null,'an untouched Packer board is not qualified');
   if(!unqualified){
    await packerStart();assert.deepEqual(await saved(),{best:0},'actual pick marks discovery');
    await tap(16);await reach(async()=>await v('notice')===1,'real overlap is denied');
    assert.equal(await v('filled'),3);assert.equal(await v('left'),2);
    if(wins)await packerFinish();
   }
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),packerKey),null,'Packer trial does not write full progress');
  }else if(mode.type==='hockey'){
   await reach(async()=>await attr('page')==='match'&&await v('phase')===0,'game ready before serve');
   assert.equal(await saved(),null,'the loaded faceoff is not discovery yet');
   await hockeyFaceoff(wins);
   await reach(async()=>await v(wins?'goals':'rival')===1,wins?'authentic right-corner goal':'authentic left-corner loss');
   assert.equal(await v(wins?'rival':'goals'),0);
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:reverse-mermaid-hockey:v1')),null,'Rush leaves the full-edition stage progress unchanged');
  }else if(mode.type==='knight'){
   await reach(async()=>await v('phase')===2,'Knight Move first-board preview');
   assert.equal(await saved(),null,'Knight preview does not count as discovery');
   await reach(async()=>await v('phase')===3,'native automatic jump');
   assert.equal(await v('tx'),3);assert.equal(await v('ty'),2);
   await tap(32);await reach(async()=>await v('beacons')===1,'the first diamond');
   await reach(async()=>await v('wait')===0,'the landing-direction window');
   await tap(2);await reach(async()=>await v('tx')===2&&await v('ty')===0,'second diamond selected');
   if(!wins){await tap(2);await reach(async()=>await v('tx')===4&&await v('ty')===0,'hole selected for the natural loss');}
   await tap(32);
   await reach(async()=>await v('outcome')===(wins?1:-1),wins?'actual two-diamond finish':'real hole fall');
   if(wins)assert.equal(await v('beacons'),2);
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:knight-move:v1')),null,'Rush does not alter full-edition stage progress');
  }else if(mode.type==='floor'){
   await reach(async()=>await v('phase')===2,'actual FloorFall trial LCD');
   assert.equal(await v('total'),2);
   await tap(2);await reach(async()=>await v('lit')===1,'step on first switch');
   await tap(2);await reach(async()=>await v('moves')===2,'on one-use floor');
   assert.equal((await attr('board')).split(',')[12],'1','arrival does not spend the floor');
   if(wins){
    await tap(2);await reach(async()=>await v('phase')===3&&await v('lit')===2,'native both-lamps clear');
   }else{
    await tap(1);await reach(async()=>await v('lit')===0,'revisiting toggles the first switch off');
    assert.equal((await attr('board')).split(',')[12],'0','departure spends the floor');
    await tap(2);await reach(async()=>await v('phase')===4,'actual fall into broken floor');
   }
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:floor-fall:v1')),null,'Rush does not write full expedition progress');
  }else if(mode.type==='ring'){
   await reach(async()=>await v('phase')===2,'actual ring trial LCD');
   assert.equal(await v('side'),3);
   const ringStart=await attr('board'),releaseB=await hold(32);
   await reach(async()=>await v('mode')===2,'hold B shows the ordered goal');
   assert.equal(await attr('board'),ringStart,'preview must not solve or alter the board');
   await releaseB();await reach(async()=>await v('mode')===0,'preview ends when B is released');
   if(wins){
    await tap(2);await reach(async()=>await v('x')===1,'middle column selected');
    await ringTurn(4);
    await tap(1);await reach(async()=>await v('x')===0,'return to the top-left cursor');
    await ringTurn(1);
    await reach(async()=>await v('phase')===3&&await v('outcome')===1,'authentic two-turn solve');
    assert.equal(await attr('board'),'0,1,2,3,4,5,6,7,8');
   }
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:ring-puzzle:v1')),null,'Rush never writes the full-edition stage save');
  }else{
   await reach(async()=>await v('phase')===2,'independent live native board');
   if(wins){
    assert.equal(await v('cursor'),4);
    const releaseA=await hold(16);await p.clock.runFor(35);
    if(cdp){
     const points=[];
     for(const id of [16,1]){
      const b=await host.locator('[data-logix-button="'+id+'"]').boundingBox();
      points.push({id,x:b.x+b.width/2,y:b.y+b.height/2});
     }
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    }else await p.keyboard.down('ArrowLeft');
    await p.clock.runFor(35);await reach(async()=>await v('pending')===1,'true held wiring selection');
    await releaseA();if(!cdp)await p.keyboard.up('ArrowLeft');
    await p.clock.runFor(38);await reach(async()=>await v('wired')===1,'actual wire installed on A release');
    for(const target of [7,10,12]){await tap(2);await reach(async()=>await v('cursor')===target,'menu cursor '+target);}
    await tap(16);await reach(async()=>await v('phase')===3,'native test menu');
    await tap(16);await reach(async()=>await v('complete')===1,'real 4-combination native circuit test');assert.equal(await v('matched'),4);
   }
  }
  const verdict=p.locator(wins?'.asr-verdict[data-outcome="clear"]':'.asr-verdict:is([data-outcome="mistake"],[data-outcome="time"])');
  if(!wins)await reach(()=>verdict.isVisible(),'ordinary time-limit failure',2600);
  await verdict.waitFor();
  if(mode.type==='floor'&&!wins)assert.equal(await verdict.getAttribute('data-outcome'),'mistake','a native fall is not an artificial timeout');
  if(mode.type==='incher'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified||activeTimeout){
    assert.equal(outcome,'time');assert(dt>=25_500&&dt<=27_000,'user gets the full 26-second window: '+dt);
   }else{assert.equal(outcome,'mistake','touching a thorn is a native short loss');assert(dt<3000);}
  }
  if(mode.type==='stellar'&&!wins){
   assert.equal(await verdict.getAttribute('data-outcome'),'mistake','Stellar must report its native 14-second rescue loss before the host time limit');
   assert.equal(await v('phase'),3);assert((await v('ticks'))<=840);
  }
  if(mode.type==='mosaic'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified){
    assert.equal(await verdict.getAttribute('data-outcome'),'time');
    assert(dt>=21_750&&dt<=23_000,'the full 22-second Tiles window must be playable: '+dt);
   }else{
    assert.equal(await verdict.getAttribute('data-outcome'),'mistake');
    assert(dt<3000,'a real fourth refill must end the trial rather than waiting: '+dt);
   }
  }
  if(mode.type==='lunar'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(await verdict.getAttribute('data-outcome'),'mistake','reaching the flag with incomplete survey is a real native miss');
   assert(dt<16_200,'incomplete native survey resolves before the 22-second Rush deadline: '+dt);
   await lunarExpect('phase',5);assert((await v('progress'))>=1750);
   assert.equal(await attr('qualified'),unqualified?null:'true');
   if(unqualified){assert.equal(await v('samples'),0);assert.equal(await v('bridged'),0);}
   else if(browseOnly){assert.equal(await v('samples'),0);assert.equal(await v('bridged'),1);}
   else assert.equal(await v('samples'),1);
  }
  if(mode.type==='fast'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(await verdict.getAttribute('data-outcome'),'mistake','an actual Aurora crash or unmet finish is a native loss');
   assert(dt<12_600,'native flight ends comfortably before the host deadline: '+dt);
   await fastExpect('phase',5);await fastExpect('powers',0);await fastExpect('charged',0);
   assert.equal(await attr('qualified'),unqualified?null:'true');
   if(!unqualified)assert((await v('passed'))>=1,'at least one restricted gate was real before the miss');
  }
  if(mode.type==='canopy'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt,outcome=await verdict.getAttribute('data-outcome');
   if(unqualified?!activeTimeout:activeTimeout){
    assert.equal(outcome,'time');assert(dt>=21_500&&dt<=23_000,'Canopy uses the full authorized host deadline: '+dt);
    assert.equal(await v('ground'),1);
   }else{
    assert.equal(outcome,'mistake');assert.equal(await v('phase'),5);assert.equal(await v('falls'),1);
    assert(dt<6_000,'the gap is a real native loss before the host timer: '+dt);
   }
   assert.equal(await attr('qualified'),unqualified?null:'true');assert.equal(await v('caught'),unqualified?0:1);
  }
  if(mode.type==='whist'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified||activeTimeout){assert.equal(outcome,'time');assert(dt>=25_400&&dt<=27_200,'full 26-second read/play window: '+dt);}
   else{assert.equal(outcome,'mistake');assert.equal(await v('phase'),3);assert(dt<9500,'normal five-trick defeat: '+dt);}
   assert.equal(await v('qualified'),unqualified?0:1);
  }
  if(mode.type==='farkle'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified||activeTimeout){
    assert.equal(outcome,'time','only the shared clock classifies elapsed time');
    assert(dt>=17_600&&dt<=19_000,'the full 18-second shared time is available: '+dt);
   }else{
    assert.equal(outcome,'mistake');assert.equal(await dice.get('score'),200);
    assert(dt<8500,'two real low-scoring records resolve before the clock: '+dt);
   }
   assert.equal(await dice.get('qualified'),unqualified?0:1);
  }
  if(mode.type==='puddle'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(await verdict.getAttribute('data-outcome'),'mistake','overflow is a real native loss, not host timeout');
   assert.equal(await park.get('phase'),2);assert((await park.get('pending'))>=7);
   assert(dt>=5000&&dt<10_000,'native loss must occur inside the coherent 10-second host watchdog: '+dt);
   assert.equal(await park.get('qualified'),unqualified?0:1);
  }
  if(mode.type==='rain'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(outcome,'clear');await rain.want('phase',1);await rain.want('delivered',2);assert(dt<12_000,'actual two-bed finish fits short run');}
   else {assert.equal(outcome,'time');await rain.want('phase',2);await rain.want('tick',750);
    await rain.want('delivered',unqualified?0:1);assert(dt>=25_500&&dt<=27_000,'25-second native greenhouse with host cushion: '+dt);}
   assert.equal(await rainRecord(),null);
  }
  if(mode.type==='relay'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(outcome,'clear');await relay.want('phase',1);await relay.want('done',2);assert(dt<10_000,'real quick prototype 2-relay finish: '+dt);}
   else{assert.equal(outcome,'time');await relay.want('phase',2);await relay.want('tick',750);
    await relay.want('done',unqualified?0:1);assert(dt>=25_500&&dt<=27_000,'a full 26-second host window: '+dt);}
   if(unqualified&&(activeTimeout||browseOnly))assert(await relay.number('tick')===750);
  }
  if(mode.type==='arc'){
   const actual=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(actual,'clear');await arc.want('phase',1);await arc.want('got',2);assert(dt<12_000,'two genuine airborne samples finish early: '+dt);}
   else{
    assert.equal(actual,'time');await arc.want('phase',3);await arc.want('tick',660);
    await arc.want('got',unqualified?0:1);assert(dt>=22_500&&dt<=24_000,'22 native seconds and the 23-second host watchdog: '+dt);
   }
   const caption=host.locator('figcaption');
   const resultText=wins?/^(かけらを2つ集めました！|かけらを 2つ あつめた！)$/:/^(時間切れ。|じかんぎれ。)$/;
   await reach(async()=>resultText.test((await caption.innerText()).trim()),'Rush result only states the outcome, without full-cabinet commands',12);
   assert.equal(await arcRecord(),null);
  }
  if(mode.type==='book-relay'){
   const out=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const budget=unqualified&&activeTimeout&&browseOnly;
   if(wins){assert.equal(out,'clear');await book.want('phase',1);await book.want('done',3);assert(dt<12_000);}
   else if(budget){assert.equal(out,'mistake');await book.want('phase',2);await book.want('steps',0);assert(dt<10_000);}
   else {assert.equal(out,'time');await book.want('phase',3);await book.want('tick',750);
    await book.want('done',unqualified?0:1);assert(dt>=25_500&&dt<=27_000,'26-second host deadline '+dt);}
   const status=wins?['2冊とも返却しました！','2さつとも かえしたよ！']:budget?['歩数を使い切りました。','もう あるけないよ。']:['時間切れです。','じかんぎれ。'];
   await reach(async()=>status.includes((await host.locator('figcaption').innerText()).trim()),'embedded result reports the outcome without unavailable buttons');
   assert.equal(await bookRecord(),null);
  }
  if(mode.type==='putt'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const spent=unqualified&&activeTimeout&&browseOnly;
   if(wins){assert.equal(outcome,'clear');await putt.want('phase',1);await putt.want('cups',2);assert(dt<22_000);}
   else if(spent){assert.equal(outcome,'mistake');await putt.want('phase',2);await putt.want('strokes',7);assert(dt<12_000);}
   else{assert.equal(outcome,'time');await putt.want('phase',3);await putt.want('tick',840);
    await putt.want('cups',unqualified?0:1);assert(dt>=28_500&&dt<=30_000,'29-second Rush deadline: '+dt);}
   const clean=wins?['2つのカップに入りました！','2つの カップに はいったよ！']:
    spent?['このホールの打数を使い切りました。','この ホールの だすうを つかいきったよ。']:['時間切れです。','じかんぎれ。'];
   await reach(async()=>clean.includes((await host.locator('figcaption').innerText()).trim()),'Mini-Putt shows the real short outcome without nonfunctional A/B advice');
   assert.equal(await puttRecord(),null);
  }
  if(mode.type==='lantern'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(outcome,'clear');await lantern.want('phase',1);await lantern.want('done',3);assert(dt<12_000);}
   else{
    assert.equal(outcome,'time');await lantern.want('phase',3);await lantern.want('ticks',0);
    await lantern.want('host-cut',1);await lantern.want('done',unqualified?0:1);
    assert(dt>=25_500&&dt<=27_000,'the real 26-second host deadline: '+dt);
   }
   const captions=wins?['灯台がともった！','とうだいが ともった！']:['時間切れ','じかんぎれ'];
   await reach(async()=>captions.includes((await host.locator('figcaption').innerText()).trim()),'truthful embedded lighthouse outcome without unusable controls');
   assert.equal(await lanternRecord(),null);
  }
  if(mode.type==='lens'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const spent=unqualified&&activeTimeout&&!browseOnly;
   if(wins){assert.equal(outcome,'clear');await lens.want('phase',1);await lens.want('done',2);assert(dt<13_000);}
   else if(spent){assert.equal(outcome,'mistake');await lens.want('phase',2);await lens.want('faults',3);assert(dt<13_000);}
   else{
    assert.equal(outcome,'time');await lens.want('phase',3);await lens.want('ticks',0);await lens.want('host-cut',1);
    assert(dt>=22_500&&dt<=24_000,'actual 23-second optical host deadline: '+dt);
   }
   await lens.want('done',unqualified?0:wins?2:1);
   const captions=wins?['観測成功！','かんそく せいこう！']:spent?['3回失敗','3かい しっぱい']:['時間切れ','じかんぎれ'];
   await reach(async()=>captions.includes((await host.locator('figcaption').innerText()).trim()),'truthful short observatory caption, no unavailable controls');
   assert.equal(await lensRecord(),null);
  }
  if(mode.type==='frost'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt,spent=unqualified&&activeTimeout&&!browseOnly;
   if(wins){assert.equal(outcome,'clear');await frost.want('phase',1);await frost.want('docked',3);assert(dt<13_000);}
   else if(spent){assert.equal(outcome,'mistake');await frost.want('phase',2);await frost.want('used',12);assert(dt<16_000);}
   else {assert.equal(outcome,'time');await frost.want('phase',3);await frost.want('ticks',0);await frost.want('host-cut',1);assert(dt>=22_500&&dt<=24_000,'actual 23-second docking deadline: '+dt);}
   await frost.want('verified',unqualified?0:1);
   const words=wins?['2つともそろった！','2つとも そろった！']:spent?['手数切れ','てかずぎれ']:['時間切れ','じかんぎれ'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'truthful Frostglass short result without unavailable buttons');
   assert.equal(await frostRecord(),null);
  }
  if(inBatch)await assertBatch89Verdict({...batchArgs,verdict});
  if(inLater)await assertBatch93Verdict({...batchArgs,verdict});
  if(inNewest)await assertBatch97Verdict({...batchArgs,verdict});
  if(inCentury)await assertBatch101Verdict({...batchArgs,verdict});
  if(inNewWave)await assertBatch105Verdict({...batchArgs,verdict});
  if(inFinalWave)await assertBatch109Verdict({...batchArgs,verdict});
  if(inBatch113)await assertBatch113Verdict({...batchArgs,verdict});
  if(inBatch117)await assertBatch117Verdict({...batchArgs,verdict});
  if(inBatch121)await assertBatch121Verdict({...batchArgs,verdict});
  if(inBatch125)await assertBatch125Verdict({...batchArgs,verdict});
  if(inBatch129)await assertBatch129Verdict({...batchArgs,verdict});
  if(inBatch133)await assertBatch133Verdict({...batchArgs,verdict});
  if(inBatch137)await assertBatch137Verdict({...batchArgs,verdict});
  if(inBatch145)await assertBatch145Verdict({...batchArgs,verdict});
  if(inBatch149)await assertBatch149Verdict({...batchArgs,verdict});
  if(inBatch153)await assertBatch153Verdict({...batchArgs,verdict});
  if(inBatch157)await assertBatch157Verdict({...batchArgs,verdict});
  if(inBatch161)await assertBatch161Verdict({...batchArgs,verdict});
  if(inBatch173)await assertBatch173Verdict({...batchArgs,verdict});
  if(inBatch177)await assertBatch177Verdict({...batchArgs,verdict});
  if(inBatch181)await assertBatch181Verdict({...batchArgs,verdict});
  if(inBatch185)await assertBatch185Verdict({...batchArgs,verdict});
  if(inBatch189)await assertBatch189Verdict({...batchArgs,verdict});
  if(inBatch193)await assertBatch193Verdict({...batchArgs,verdict});
  if(inBatch197)await assertBatch197Verdict({...batchArgs,verdict});
  if(inBatch201)await assertBatch201Verdict({...batchArgs,verdict});
  if(inBatch205)await assertBatch205Verdict({...batchArgs,verdict});
  if(inBatch209)await assertBatch209Verdict({...batchArgs,verdict});
  if(inBatch213)await assertBatch213Verdict({...batchArgs,verdict});
  if(inBatch217)await assertBatch217Verdict({...batchArgs,verdict});
  if(inBatch169)await assertBatch169Verdict({...batchArgs,verdict});
  if(inBatch165)await assertBatch165Verdict({...batchArgs,verdict});
  if(inBatch141)await assertBatch141Verdict({...batchArgs,verdict});
  if(mode.type==='starlitparcel'){
   const hit=parcelCase==='collision',outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(outcome,wins?'clear':hit?'mistake':'time');await parcel.want('phase',wins?1:hit?2:3);
   if(wins||hit)assert(dt<10_000,'real shipping outcome precedes the host clock');
   else{assert(dt>=11_500&&dt<=15_000,'only the real host 12-second expiry decides '+dt);await parcel.want('cut',1);}
   if(!wins)assert.equal(await saved(),null);
   const caption=wins?['荷物2つを届けた！','にもつ ふたつが とどいた！']:hit?['運搬車にぶつかった','うんぱんしゃに ぶつかった']:['時間切れ','じかんぎれ'];
   await reach(async()=>caption.includes((await host.locator('figcaption').innerText()).trim()),'literal short shipping outcome caption with no retry promise');
   assert.equal(await parcelRecord(),null);
  }
  if(mode.type==='glassbracket'){
   const spent=bracketCase==='bad-budget',outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(outcome,wins?'clear':spent?'mistake':'time');await bracket.want('phase',wins?1:spent?2:3);
   if(wins||spent)assert(dt<9000,'real input decides this outcome before the deadline');
   else{assert(dt>=11_500&&dt<=15_000,'real twelve-second host deadline '+dt);await bracket.want('host-cut',1);}
   if(!wins)assert.equal(await saved(),null);
   const caption=wins?['全部の印が光った！','ぜんぶの しるしが ひかった！']:spent?['置ける回数を使い切った','おける かずを つかいきった']:['時間切れ','じかんぎれ'];
   await reach(async()=>caption.includes((await host.locator('figcaption').innerText()).trim()),'native trial shows the exact outcome without nonexistent retry');
   assert.equal(await bracketRecord(),null);
  }
  if(mode.type==='wordwindow'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt,spent=wordCase==='wrong-budget';
   if(wins){assert.equal(outcome,'clear');await word.want('phase',1);await word.want('revealed',15);assert(dt<13_000);}
   else if(spent){assert.equal(outcome,'mistake');await word.want('phase',2);await word.want('tickets',0);assert(dt<13_000);}
   else{assert.equal(outcome,'time');await word.want('phase',3);await word.want('host-cut',1);assert(dt>=24_500&&dt<=26_000,'true 25 second host deadline '+dt);}
   if(!wins)assert((await word.n('revealed'))<15);
   const words=wins?['言葉がそろった！','ことばが そろった！']:spent?['インクを使い切った','インクを つかいきった']:['時間切れ','じかんぎれ'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'short kana caption reports real outcome without absent retry controls');
   assert.equal(await wordRecord(),null);
  }
  if(mode.type==='skybook'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(outcome,wins?'clear':activeTimeout?'mistake':'time');await sky.want('phase',wins?1:activeTimeout?3:2);
   await sky.want('logged',unqualified?0:wins?2:1);
   if(!wins&&!activeTimeout)assert(dt>=20_500&&dt<=22_000,'real 21-second host cutoff: '+dt);
   if(activeTimeout)await sky.want('retreats',3);
   const words=wins?['観測完了！','かんそく かんりょう！']:activeTimeout?['観測はここまで。','かんそくは ここまで。']:['時間切れ。','じかんぎれ。'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'short Cloud Notebook result says only the actual verdict');
   assert.equal(await skyRecord(),null);
  }
  if(mode.type==='ribbon'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(outcome,wins?'clear':'mistake');await duet.want('phase',wins?1:3);
   await duet.want('stamps',unqualified?0:wins?3:1);assert(dt>=5900&&dt<9000,'the genuine short chart finishes before the host cutoff: '+dt);
   const words=wins?['デュエット成功！','デュエット せいこう！']:['もう少しで成功！','もうすこしで せいこう！'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'short Ribbon result does not advertise unavailable controls');
   assert.equal(await duetRecord(),null);
  }
  if(mode.type==='shadow'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const exhausted=shadowCase==='wrong-budget'||shadowCase==='one-brush';
   if(wins){assert.equal(outcome,'clear');await shadow.want('phase',1);await shadow.want('moves',3);assert(dt<12_500);}
   else if(exhausted){assert.equal(outcome,'mistake');await shadow.want('phase',2);await shadow.want('moves',4);assert(dt<12_500);}
   else{assert.equal(outcome,'time');await shadow.want('phase',3);await shadow.want('host-cut',1);assert(dt>=25_500&&dt<=27_000,'real 26-second host deadline '+dt);}
   const words=wins?['見本と同じ影絵ができた！','おてほんと おなじ かげえ！']:exhausted?['刷れる回数を使い切った','すれる かずを つかいきった']:['時間切れ','じかんぎれ'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'truthful short Shadow Press caption');
   assert.equal(await shadowRecord(),null);
  }
  if(mode.type==='acorn'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt,wrong=activeTimeout&&!browseOnly;
   if(wins){assert.equal(outcome,'clear');await acorn.want('phase',1);assert(dt<14_500,'three real falls '+dt);}
   else if(wrong){assert.equal(outcome,'mistake');await acorn.want('phase',2);await acorn.want('wrong',2);assert(dt<14_500);}
   else{assert.equal(outcome,'time');await acorn.want('phase',3);await acorn.want('host-cut',1);assert(dt>=22_500&&dt<=24_000,'23 second host deadline '+dt);}
   await acorn.want('caught',unqualified?0:wins?3:1);
   const words=wins?['木の実をキャッチ！','きのみ キャッチ！']:wrong?['キャッチが足りない','キャッチが たりない']:['時間切れ','じかんぎれ'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'short Acorn caption never advertises absent controls');
   assert.equal(await acornRecord(),null);
  }
  if(mode.type==='ledger'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const spent=activeTimeout&&(!unqualified||browseOnly);
   if(wins){assert.equal(outcome,'clear');await ledger.want('phase',1);await ledger.want('seals',3);await ledger.want('high',31);assert(dt<12_000);}
   else if(spent){assert.equal(outcome,'mistake');await ledger.want('phase',3);assert(dt<15_000);}
   else{assert.equal(outcome,'time');await ledger.want('phase',2);await ledger.want('time',0);assert(dt>=20_500&&dt<=22_000,'actual 21-second Orbit Ledger host deadline: '+dt);}
   await ledger.want('mark',unqualified?0:wins?3:1);
   const words=wins?['仕分け成功！','しわけ せいこう！']:spent?['ぴったりに仕分けできなかった。','ぴったりに できなかった。']:['時間切れ。','じかんぎれ。'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'short Ledger result never advertises unavailable controls');
   assert.equal(await ledgerRecord(),null);
  }
  if(mode.type==='tailwind'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(outcome,'clear');await tailwind.want('phase',1);await tailwind.want('pass',3);assert(dt<12_000);}
   else if(activeTimeout){assert.equal(outcome,'mistake');await tailwind.want('phase',3);await tailwind.want('last',2);assert(dt<15_000);}
   else{assert.equal(outcome,'time');await tailwind.want('phase',2);await tailwind.want('time',0);assert(dt>=19_500&&dt<=21_000,'actual 20-second Tailwind host deadline: '+dt);}
   await tailwind.want('pass',unqualified?0:wins?3:1);
   const words=wins?['リレー成功！','リレー せいこう！']:activeTimeout?['バトンが届かなかった。','バトンが とどかなかった。']:['時間切れ。','じかんぎれ。'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'Tailwind short result never advertises disabled controls');
   assert.equal(await tailwindRecord(),null);
  }
  if(mode.type==='canal'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const spent=activeTimeout&&(!unqualified||browseOnly);
   if(wins){assert.equal(outcome,'clear');await canal.want('phase',1);await canal.want('wet',30);assert(dt<12_000);}
   else if(spent){assert.equal(outcome,'mistake');await canal.want('phase',3);await canal.want('budget',6);await canal.want('used',6);assert(dt<15_000);}
   else{assert.equal(outcome,'time');await canal.want('phase',2);await canal.want('time',0);assert(dt>=22_500&&dt<=24_000,'actual Canal host 23-second deadline: '+dt);}
   await canal.want('port',unqualified?0:1);
   const words=wins?['水路を満たしました！','すいろを みたしたよ！']:spent?['手数を使い切った。','てかずが なくなった。']:['時間切れ。','じかんぎれ。'];
   await reach(async()=>words.includes((await host.locator('figcaption').innerText()).trim()),'Canal short result has no unusable commands');
   assert.equal(await canalRecord(),null);
  }
  if(mode.type==='prism'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const spent=activeTimeout&&(!unqualified||browseOnly);
   if(wins){assert.equal(outcome,'clear');await prism.want('phase',1);await prism.want('sealed',2);assert(dt<12_000);}
   else if(spent){assert.equal(outcome,'mistake');await prism.want('phase',3);await prism.want('budget',12);await prism.want('used',12);assert(dt<15_000);}
   else{assert.equal(outcome,'time');await prism.want('phase',2);await prism.want('time',0);assert(dt>=22_500&&dt<=24_000,'real 23-second host deadline: '+dt);}
   await prism.want('sealed',unqualified?0:wins?2:1);
   const captions=wins?['印がそろった！','いんが そろった！']:spent?['手数がなくなった。','てかずが なくなった。']:['時間切れ。','じかんぎれ。'];
   await reach(async()=>captions.includes((await host.locator('figcaption').innerText()).trim()),'Prism short result gives true status, no unusable controls');
   assert.equal(await prismRecord(),null);
  }
  if(mode.type==='dawn'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const wrong=activeTimeout,wrongLane=!unqualified||browseOnly;
   if(wins){assert.equal(outcome,'clear');await dawn.want('phase',1);await dawn.want('good',2);assert(dt<14_000);}
   else if(wrong){assert.equal(outcome,'mistake');await dawn.want('phase',2);await dawn.want('good',unqualified?0:1);
    assert.equal((await dawn.n('mistake'))&(wrongLane?1:2),wrongLane?1:2);assert(dt<15_000);}
   else{assert.equal(outcome,'time');await dawn.want('phase',3);await dawn.want('tick',720);await dawn.want('host-cut',1);
    await dawn.want('good',unqualified?0:1);assert(dt>=24_500&&dt<=26_000,'25-second Rush time cap: '+dt);}
   const captions=wins?['2か所に届けました！','2かしょに とどいた！']:wrong?
     (wrongLane?['車線が合いませんでした。','しゃせんが ちがった。']:['ギアが合いませんでした。','ギアが ちがった。']):['時間切れです。','じかんぎれ。'];
   await reach(async()=>captions.includes((await host.locator('figcaption').innerText()).trim()),'truthful Dawn result: no unused A/B controls advertised');
   assert.equal(await dawnRecord(),null);
  }
  if(mode.type==='memory-post'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const actualMiss=unqualified&&activeTimeout&&browseOnly;
   if(wins){assert.equal(outcome,'clear');await memoryPost.want('mode',3);await memoryPost.want('deliveries',2);assert(dt<15_000);}
   else if(actualMiss){assert.equal(outcome,'mistake');await memoryPost.want('mode',5);await memoryPost.want('misses',4);assert(dt<9_000);}
   else{assert.equal(outcome,'time');await memoryPost.want('mode',4);await memoryPost.want('tick',810);assert(dt>=27_400&&dt<=29_200,'28-second Rush window: '+dt);}
   const caption=wins?['2通の手紙を届けました！','2つの てがみが とどいたよ！']:actualMiss?['4回道を外れたので終了です。','4かい みちを はずれたので おしまい。']:['時間切れです。','じかんぎれ。'];
   await reach(async()=>caption.includes((await host.locator('figcaption').innerText()).trim()),'actual short result with no unusable navigation suggestions');
   await memoryPost.want('deliveries',unqualified?0:wins?2:1);assert.equal(await memoryPostRecord(),null);
  }
  if(mode.type==='phase-rail'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const actualFall=unqualified&&activeTimeout&&browseOnly;
   if(wins){assert.equal(outcome,'clear');await phaseRail.want('phase',1);await phaseRail.want('crossed',3);assert(dt<14_000);}
   else if(actualFall){assert.equal(outcome,'mistake');await phaseRail.want('phase',2);await phaseRail.want('falls',3);assert(dt<9_000);}
   else{assert.equal(outcome,'time');await phaseRail.want('phase',3);await phaseRail.want('tick',720);assert(dt>=24_500&&dt<=26_000,'25-second Rush deadline: '+dt);}
   const caption=wins?['ふたつの橋を渡りました！','ふたつの はしを わたったよ！']:actualFall?['足場から落ちました。','あしばから おちたよ。']:['時間切れです。','じかんぎれ。'];
   await reach(async()=>caption.includes((await host.locator('figcaption').innerText()).trim()),'truthful short caption with no unavailable controls');
   await phaseRail.want('crossed',unqualified?0:wins?3:1);assert.equal(await phaseRailRecord(),null);
  }
  if(mode.type==='sunbeam'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(outcome,'clear');await sun.want('phase',1);await sun.want('correct',3);assert(dt<7_000);}
   else{
    assert.equal(outcome,'time');await sun.want('host-cut',1);await sun.want('correct',unqualified?0:1);
    if(!unqualified&&activeTimeout){await sun.want('phase',0);assert(await sun.n('time')>0,'20s host ends a properly recharged still-active native game');}
    else {await sun.want('phase',2);await sun.want('time',0);}
    assert(dt>=19_500&&dt<=21_000,'20s Rush hard deadline: '+dt);
   }
   const caption=wins?['3問正解！','3もん せいかい！']:['時間切れ。','じかんぎれ。'];
   await reach(async()=>caption.includes((await host.locator('figcaption').innerText()).trim()),'short caption is truthful and never suggests unused A/B');
   assert.equal(await sunRecord(),null);
  }
  if(mode.type==='windward'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt,wrong=unqualified&&activeTimeout&&browseOnly;
   if(wins){assert.equal(outcome,'clear');await wind.want('phase',1);await wind.want('passed',2);assert(dt<15_000);}
   else if(wrong){assert.equal(outcome,'mistake');await wind.want('phase',2);await wind.want('errors',4);assert(dt<25_000);}
   else{assert.equal(outcome,'time');await wind.want('phase',3);await wind.want('tick',750);await wind.want('passed',unqualified?0:1);assert(dt>=25_500&&dt<=27_000);}
   const text=wins?['2つの輪を通過しました！','わを 2つ とおったよ！']:wrong?['向きや高さが合わず、帰還しました。','むきや たかさが あわず、きかんしたよ。']:['時間切れです。','じかんぎれ。'];
   await reach(async()=>text.includes((await host.locator('figcaption').innerText()).trim()),'short capsule shows the actual outcome, no full controls');
   assert.equal(await windRecord(),null);
  }
  if(mode.type==='snowline'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   const slips=unqualified&&activeTimeout&&browseOnly;
   if(wins){assert.equal(outcome,'clear');await snow.want('phase',1);await snow.want('repairs',2);assert(dt<26_000);}
   else if(slips){assert.equal(outcome,'mistake');await snow.want('phase',2);await snow.want('slips',3);assert(dt<26_000);}
   else{assert.equal(outcome,'time');await snow.want('phase',3);await snow.want('tick',780);
    await snow.want('repairs',unqualified?0:1);assert(dt>=26_500&&dt<=28_000,'27-second Rush deadline: '+dt);}
   const status=wins?['工房を2か所直しました！','こうぼうを 2かしょ なおしたよ！']:slips?['氷ですべって、手袋がなくなりました。','こおりで すべって、てぶくろが なくなった。']:['時間切れです。','じかんぎれ。'];
   await reach(async()=>status.includes((await host.locator('figcaption').innerText()).trim()),'Snowline trial shows actual outcome only');
   assert.equal(await snowRecord(),null);
  }
  if(mode.type==='klondike'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(outcome,'clear');await klon.want('phase',4);await klon.want('home',52);assert(dt<12_000,'eight true moves before host deadline: '+dt);}
   else{
    assert.equal(outcome,'time');await klon.want('phase',5);await klon.want('home',unqualified||!activeTimeout?46:47);
    assert(dt>=29_500&&dt<=31_000,'real 30-second host watchdog: '+dt);
   }
   const status=wins?['台札がそろいました！','だいふだが そろった！']:['時間切れ。','じかんぎれ。'];
   await reach(async()=>status.includes((await host.locator('figcaption').innerText()).trim()),'Klondike short result caption describes the actual result only',12);
   assert.equal(await klon.record(),null);
  }
  if(mode.type==='letterpress'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){
    assert.equal(outcome,'clear');await post.want('phase',1);await post.want('letters',2);assert(dt<28_000,'real print route finishes inside native clock: '+dt);
   }else if(activeTimeout&&(!unqualified||browseOnly)){
    assert.equal(outcome,'mistake');await post.want('phase',2);await post.want('falls',3);
    assert(dt<28_000,'three actual slips end game before clock: '+dt);
   }else{
    assert.equal(outcome,'time');await post.want('phase',3);await post.want('tick',840);
    await post.want('letters',unqualified?0:1);assert(dt>=28_500&&dt<=30_000,'real 29-second host timeout: '+dt);
   }
   const shortStatus=outcome==='clear'?['活字を2つ印刷しました！','かつじを 2つ すったよ！']:outcome==='mistake'?['足場でつまずき、手袋がなくなりました。','あしばで つまずいて、てぶくろが なくなった。']:['時間切れです。','じかんぎれ。'];
   await reach(async()=>shortStatus.includes(await host.locator('figcaption').innerText()),'embedded outcome-only caption, never advertises practice controls');
   assert.equal(await postRecord(),null);
  }
  if(mode.type==='rook'){
   const result=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(result,'clear');assert(dt<10_000,'two legal solved trial moves finish before the host clock: '+dt);}
   else if(unqualified&&activeTimeout&&browseOnly){
    assert.equal(result,'mistake');await rook.want('phase',7);assert(dt<10_000,'four legal but off-goal moves really exhaust the puzzle');
   }else{
    assert.equal(result,'time');assert(dt>=29_500&&dt<=31_000,'real 30-second host-owned deadline: '+dt);
    await rook.want('phase',2);await rook.want('done',unqualified?0:1);
   }
  }
  if(mode.type==='bangi'){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(wins){assert.equal(outcome,'clear');assert(dt<6000,'both genuine trial matches finish before their shared deadline: '+dt);}
   else if(unqualified&&activeTimeout&&browseOnly){
    assert.equal(outcome,'mistake');await bangi.want('phase',7);assert(dt<9000,'four genuine bad matches exhaust the bench: '+dt);
   }else{
    assert.equal(outcome,'time');assert(dt>=25_500&&dt<=27_000,'actual 26-second Rush deadline: '+dt);
    await bangi.want('phase',2);await bangi.want('lit',unqualified?0:activeTimeout?2:1);
   }
  }
  if(mode.type==='spark'){
   assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':'mistake');
   const tm=await p.evaluate(()=>performance.now())-playAt;
   assert(tm>=4300&&tm<20_000,'all three real buzzer rounds finish inside the load watchdog: '+tm);
  }
  if(mode.type==='breeze'){
   assert.equal(await breeze.num('tick'),450);assert.equal(await breeze.num('phase'),wins?1:3);
   assert.equal(await breeze.num('dodges'),wins?(activeTimeout?3:5):unqualified?0:activeTimeout?2:1);
   assert.equal(await breeze.num('refills'),1,'catching a real wind sign alone cannot grant discovery');
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':'time');
   assert(dt>=14_650&&dt<=17_000,'real courier course resolves within native 15s + host completion margin: '+dt);
  }
  if(mode.type==='starlamp'){
   assert.equal(await beat.number('phase'),wins?1:2);
   assert.equal(await beat.number('hit'),wins?8:unqualified?0:activeTimeout?3:1);
   assert.equal(await beat.number('qualified'),unqualified?0:1);
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert(dt>=7000&&dt<9000,'the full native chart resolves before the shared 9-second watchdog: '+dt);
   assert.equal(await verdict.getAttribute('data-outcome'),wins?'clear':'mistake','native verdict comes from the real eight notes');
  }
  if(mode.type==='hashi'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(outcome,'time');assert(dt>=25_500&&dt<=27_000,'real 26-second waterway clock: '+dt);
   await hsExpect('phase',2);assert.equal(await attr('qualified'),unqualified?null:'true');
   assert.equal(await v('marks'),unqualified?0:activeTimeout?3:2);
  }
  if(mode.type==='catacomb'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(outcome,'time');assert(dt>=25_500&&dt<=27_000,'26-second archive host deadline: '+dt);
   assert.equal(await fossil.num('taken'),unqualified?0:1);
  }
  if(mode.type==='rift'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(outcome,'time');assert(dt>=21_500&&dt<=23_000,'whole 22-second host viewing/route time: '+dt);
   assert.equal(await rift.get('lit'),unqualified?0:1);
  }
  if(mode.type==='sirene'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(activeTimeout===unqualified){assert.equal(outcome,'mistake');assert.equal(await tide.get('hp'),0);assert(dt<12_000,'actual urchin defeat: '+dt);}
   else{assert.equal(outcome,'time');assert(dt>=17_500&&dt<=19_000,'true 18-second host clock: '+dt);}
   assert.equal(await tide.get('qualified'),unqualified?0:1);
  }
  if(mode.type==='escaper'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(await verdict.getAttribute('data-outcome'),'time','unfinished rooms belong to the real host deadline');
   assert(dt>=21_500&&dt<=23_000,'archive preserves the whole 22-second trial: '+dt);
   assert.equal(await attr('qualified'),unqualified?null:'true');
   if(unqualified&&activeTimeout){assert.equal(await v('exit-key'),1);assert.equal(await v('blocked'),2);}
   if(!unqualified&&browseOnly){assert.equal(await v('ordinary-opened'),0);assert.equal(await v('restarts'),1);}
  }
  if(mode.type==='fourlights'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified||activeTimeout){
    assert.equal(outcome,'time');assert(dt>=21_500&&dt<=23_000,'the complete 22-second window is available for card decisions: '+dt);
   }else{
    assert.equal(outcome,'mistake','submitting the last losing card is a native defeat rather than timeout');
    assert(dt<9_000,'the losing four-card deck resolves well before the host clock');assert.equal(await v('phase'),3);
   }
  }
  if(mode.type==='banana'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified||activeTimeout){
    assert.equal(outcome,'time');assert(dt>=21_500&&dt<=23_000,'the real 22-second balance window stays playable: '+dt);
   }else{
    assert.equal(outcome,'mistake','passing the actual tilt threshold is a native loss');
    assert(dt<7_000,'the fall took place ages before the Rush deadline');assert.equal(await v('phase'),4);
   }
  }
  if(mode.type==='starvault'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified||activeTimeout){
    assert.equal(outcome,'time');assert(dt>=21_500&&dt<=23_000,'the complete 22-second Starvault window remains playable: '+dt);
   }else{
    assert.equal(outcome,'mistake','keeper damage is a real native loss rather than a timeout');
    assert(dt<8_000,'all three damage events happen before the host timer');assert.equal(await v('hp'),0);
   }
  }
  if(mode.type==='buck'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   assert.equal(outcome,activeTimeout?'time':'mistake');
   assert.equal(await buck.value('qualified'),unqualified?0:1);
   if(activeTimeout){assert(dt>=25_500&&dt<=27_000,'full 26 second trial at relaxed pace: '+dt);assert.equal(await buck.value('hits'),7);}
   else{assert(dt<6500,'three native mistakes happen before the host deadline: '+dt);assert.equal(await buck.value('strikes'),3);}
  }
  if(mode.type==='microtd'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt,outcome=await verdict.getAttribute('data-outcome');
   assert.equal(await v('qualified'),unqualified?0:1);
   if(unqualified&&activeTimeout&&!browseOnly){
    assert.equal(outcome,'mistake','an actual undefended wave removes all lives before the timer');
    assert(dt<10_000);assert.equal(await v('lives'),0);assert.equal(await v('tagged'),0);
   }else{
    assert.equal(outcome,'time');assert(dt>=25_500&&dt<=27_000,'preserves the actual 26-second Rush deadline: '+dt);
   }
  }
  if(mode.type==='trolly'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt,outcome=await verdict.getAttribute('data-outcome');
   assert.equal(outcome,'time','a safe, unfinished courier uses the real Rush deadline');
   assert(dt>=21_500&&dt<=23_000,'courier has the full 22-second window: '+dt);
   assert.equal(await attr('qualified'),unqualified?null:'true');
   if(unqualified){assert.equal(await v('hits'),0);if(browseOnly)assert.equal(await v('expired'),1);}
   else if(browseOnly){assert.equal(await v('hits'),1);assert.equal(await v('chain'),0);assert.equal(await v('chain-best'),1);}
  }
  if(mode.type==='downdraft'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt,outcome=await verdict.getAttribute('data-outcome');
   assert.equal(outcome,'mistake','falling off without any lives is a real native loss, not timeout');
   assert(dt<7000,'native descent resolves before the 28-second host window');
   assert.equal(await shaft.v('lives'),0);assert.equal(await shaft.v('qualified'),unqualified?0:1);
  }
  if(mode.type==='pixelportal'&&!wins){
   const dt=await p.evaluate(()=>performance.now())-playAt,outcome=await verdict.getAttribute('data-outcome');
   if(unqualified||activeTimeout){
    assert.equal(outcome,'time');assert(dt>=21_500&&dt<=23_000,'22 seconds at the real host deadline: '+dt);
   }else{
    assert.equal(outcome,'mistake');assert(dt<7000,'actual trench fall resolves well before the host deadline');
   }
  }
  if(mode.type==='jelliboi'&&!wins){
   assert.equal(await verdict.getAttribute('data-outcome'),'time');
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert(dt>=21_500&&dt<=23_000,'full 22 seconds before actual Rush timeout: '+dt);
  }
  if(mode.type==='octet'&&!wins){
   assert.equal(await verdict.getAttribute('data-outcome'),'time','unfinished Octet Night uses the genuine Rush deadline');
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert(dt>=21_500&&dt<=23_000,'Octet Night must preserve all 22 seconds: '+dt);
  }
  if(mode.type==='lagunita'&&!wins){
   assert.equal(await verdict.getAttribute('data-outcome'),'time','unfinished Lakeshore is host time, never an invented failure');
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert(dt>=25_500&&dt<=27_000,'Lakeshore has an actual 26-second Rush window: '+dt);
  }
  if(mode.type==='undertow'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified||activeTimeout){
    assert.equal(outcome,'time');assert(dt>=31_500&&dt<=33_000,'Undertow preserves the full 32-second host window: '+dt);
   }else{
    assert.equal(outcome,'mistake','three actual enemy turns end the trial rather than a wall clock');
    assert(dt<10_000,'native dusk occurs long before the host timer');
   }
  }
  if(mode.type==='tackle'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified&&!browseOnly){
    assert.equal(outcome,'time');
    assert(dt>=21_500&&dt<=23_000,'untouched dock uses the full 22-second host timer: '+dt);
   }else{
    assert.equal(outcome,'mistake','a hooked fish can escape naturally instead of the host timing out');
    assert(dt<12_000,'slack loss must occur earlier than the host timer: '+dt);
   }
  }
  if(mode.type==='jumpboy'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(!unqualified){
    assert.equal(outcome,'mistake');assert(dt<12_000,'real active floor gap falls before host timeout');
   }else if(jumpIdle.phase===3&&jumpIdle.time<476){
    assert.equal(outcome,'mistake','the untouched native floor collapse is not an artificial timeout');
    assert.equal(await v('ticks'),jumpIdle.time);
   }else{
    assert.equal(outcome,'time');assert(dt>=15_750&&dt<=17_000,'unqualified attempt retains the real 16-second deadline: '+dt);
   }
  }
  if(mode.type==='dazzle'&&!wins){
   const outcome=await verdict.getAttribute('data-outcome'),dt=await p.evaluate(()=>performance.now())-playAt;
   if(unqualified||activeTimeout){
    assert.equal(outcome,'time');assert(dt>=25_500&&dt<=27_000,'Dazzle uses genuine 26-second host timeout: '+dt);
   }else{
    assert.equal(outcome,'mistake');assert(dt<5000,'fall is immediate, not time: '+dt);
   }
  }
  if(mode.type==='peg'&&!wins){
   assert.equal(await verdict.getAttribute('data-outcome'),'time','a timed-out board must not be mislabelled as a bad jump');
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert(dt>=28_500&&dt<=30_500,'the native 29-second window must be playable: '+dt);
  }
  if(mode.type==='specimen'&&!wins){
   assert.equal(await verdict.getAttribute('data-outcome'),'time','Specimen Lab has no fake native loss');
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert(dt>=23_500&&dt<=25_000,'Specimen Lab uses the full 24-second trial clock: '+dt);
  }
  if(mode.type==='packer'&&!wins){
   assert.equal(await verdict.getAttribute('data-outcome'),'time','an unfinished Packer loses only to the Rush time limit');
   const dt=await p.evaluate(()=>performance.now())-playAt;
   assert(dt>=20_000&&dt<=23_000,'the actual short trial is 22 seconds: '+dt);
  }
  if(unqualified){
   assert.equal(await saved(),null);
   assert.deepEqual(await p.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem(k)||'{}').entries??{}),save),[cloud]);
   await proof('rush-unqualified');
   await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.count(),0,'the locked title stays anonymous after a real loss and browser reload');
   assert.deepEqual(errors,[]);await cdp?.detach();await p.close();
   const idleProof=hasBatchFixture?batchTest+' remains locked after a real loss and browser reload':mode.type==='starlitparcel'?parcelCase+' did not deliver both packages and remains locked after reload':mode.type==='glassbracket'?bracketCase+' did not light both marked panes and remains locked after reload':mode.type==='wordwindow'?wordCase+' never completed the actual word and stayed locked after reload':mode.type==='skybook'?(activeTimeout?(browseOnly?'forced whiteout erased a real sketch':'three voluntary retreats with real unsaved sketches'):(browseOnly?'returned with a sketch without filing':'idle'))+' stayed locked after reload':mode.type==='shadow'?shadowCase+' passed without false discovery and stayed locked after reload':mode.type==='ribbon'?(activeTimeout?(browseOnly?'held early through the genuine cue':'wrong fresh form during a genuine cue'):(browseOnly?'actual highlighted cue without fresh input':'idle'))+' stayed locked after reload':mode.type==='acorn'?(activeTimeout?(browseOnly?'opened at the wrong location':'two real wrong shapes'):(browseOnly?'matching location and shape but closed':'untouched'))+' stayed locked after reload':mode.type==='ledger'?(activeTimeout?(browseOnly?'a real wrong filled bay':'a real overflow refused'):(browseOnly?'partial real total and preview':'untouched'))+' stayed locked after reload':mode.type==='frost'?(activeTimeout?(browseOnly?'wrong-shaped stop':'real slide budget exhausted'):(browseOnly?'passing the right dock and undo':'untouched'))+' stayed locked after reload':mode.type==='tailwind'?(activeTimeout?(browseOnly?'a real too-slow handoff':'a real too-fast handoff'):(browseOnly?'matching preview without A':'untouched'))+' stayed locked after reload':mode.type==='lens'?(activeTimeout?(browseOnly?'aligned but manually cancelled':'wrong height and wrong range remained unqualified'):(browseOnly?'held alignment never released before deadline':'untouched'))+' stayed locked after reload':mode.type==='canal'?(activeTimeout?(browseOnly?'real exhausted move budget':'real wrong dye and unmarked growth'):(browseOnly?'unmarked expansion and a preview':'untouched'))+' stayed locked after reload':mode.type==='lantern'?(activeTimeout?(browseOnly?'physically arrived without transmission':'wrong port rejected'):(browseOnly?'one-time recharge alone':'untouched'))+' stayed locked after reload':mode.type==='prism'?(activeTimeout?(browseOnly?'actual move exhaustion':'real mismatched faces refused'):(browseOnly?'actually aligned without A':'untouched'))+' stayed locked after reload':mode.type==='dawn'?(activeTimeout?(browseOnly?'actual wrong lane':'actual wrong gear'):(browseOnly?'actual shift and brake, no delivery':'no movement before deadline'))+' stayed locked after reload':mode.type==='memory-post'?(activeTimeout?(browseOnly?'four real wrong turns':'two real wrong turns'):(browseOnly?'three real path steps, then B hint':'no input'))+' stayed locked after reload':mode.type==='phase-rail'?(activeTimeout?(browseOnly?'three genuine falls':'real dry B and jump'):(browseOnly?'an actual switch but no crossing':'no input'))+' stayed locked after reload':mode.type==='sunbeam'?(activeTimeout?(browseOnly?'three genuine incorrect choices':'one genuine incorrect choice'):(browseOnly?'actual cursor moves only':'untouched timer'))+' stayed locked after reload':mode.type==='windward'?(activeTimeout?(browseOnly?'four real wrong-direction contacts':'correct nose but too low'):(browseOnly?'two queued turns with no crossing':'untouched route'))+' stayed locked':mode.type==='book-relay'?(activeTimeout?(browseOnly?'real step exhaustion':'wrong desk rejected without losing book'):(browseOnly?'pickup without delivery':'idle'))+' stayed locked':mode.type==='snowline'?(activeTimeout?(browseOnly?'three real cold slips':'wrong part rejected'):(browseOnly?'collected but no repair':'idle route'))+' stayed locked':mode.type==='klondike'?(activeTimeout?(browseOnly?'illegal placement then empty stock':'actually illegal color/rank move'):(browseOnly?'legal destination only, no placement':'untouched deck'))+' stayed locked':mode.type==='arc'?(activeTimeout?(browseOnly?'real in-air brake beneath the first sample':'real dry jump and brake'):(browseOnly?'actual walk under the sample without jumping':'untouched lab'))+' timed out without discovery':mode.type==='letterpress'?(activeTimeout?(browseOnly?'three real loaded slips lost early':'actual heavy vault refused, no print and timeout'):(browseOnly?'delivered cargo but real closed intake refused print':'untouched 29-second clock'))+' stayed locked':mode.type==='rook'?(activeTimeout?(browseOnly?'four legal off-goal moves exhausted the puzzle':'pinned rook would expose its king'):(browseOnly?'inspection and valid cursor movement without final move':'untouched board'))+' stayed locked':mode.type==='rain'?(activeTimeout?(browseOnly?'actual retained water rejected by a closed bed':'dry A at an actually ready bed'):(browseOnly?'genuine collection but no accepted water':'untouched greenhouse'))+' expired without opening the library':mode.type==='relay'?(activeTimeout?(browseOnly?'actual docking under a wrong formation':'real motion, form switch and dry A'):(browseOnly?'both docks genuinely stable without A':'untouched corridor'))+' expired and stayed locked':mode.type==='bangi'?(activeTimeout?(browseOnly?'four true mismatches exhausted the bench':'seeds arrived out of sync'):(browseOnly?'moved and swapped without splitting':'untouched seeds'))+' stayed locked':mode.type==='spark'?(activeTimeout&&browseOnly?'real claim with an ambiguous two-answer chord':activeTimeout?'held before the ring':browseOnly?'real claim without an answer':'untouched quiz')+' finished without discovery':mode.type==='breeze'?(activeTimeout?'real early jump and crouch':browseOnly?'real mismatched poses at obstacles':'untouched running')+' and a real refill stayed locked':mode.type==='starlamp'?(activeTimeout&&browseOnly?'held early through the correct window':activeTimeout?'released the actual lane too early':browseOnly?'wrong lane within the actual window':'untouched rhythm')+' finished without discovery':mode.type==='hashi'?(activeTimeout?'actual partial bridge then undo':browseOnly?'actual empty removal after cursor selection':'untouched canals')+' timed out and left Waterway locked':mode.type==='farkle'?(activeTimeout?'real invalid selected faces':browseOnly?'real valid preview and score table without committing':'untouched notebook')+' expired on time and stayed locked':mode.type==='puddle'?(activeTimeout?'real movement to far edge, no pickup':browseOnly?'real instructions and steering without pickup':'untouched park')+' reached a native loss and stayed locked':mode.type==='catacomb'?(activeTimeout?'actual empty-floor excavation':browseOnly?'survey map and real movement only':'untouched archive')+' timed out and stayed locked':mode.type==='rift'?(activeTimeout?'actual wrong-facing scan':browseOnly?'B-strafe and ordinary turn only':'untouched route')+' timed out and stayed locked':mode.type==='canopy'?(activeTimeout?'a real jump without B falls':browseOnly?'held ground-only B uses no air and times out':'idle at the starting terrace times out')+' and the library remains locked':mode.type==='fast'?(browseOnly?'dry B press':activeTimeout?'real brake only':'idle')+' missed the native course and stayed locked':mode.type==='whist'?(activeTimeout?'two genuine draft tricks, no scored submission':browseOnly?'selection, rules and discarded submit only':'untouched cards')+' timed out and stayed locked':mode.type==='sirene'?(activeTimeout?'real hazard deficit before lighting; locked':browseOnly?'actual held cancel and weak flash hit no lamp; timed out and locked':'untouched dive timed out and locked'):mode.type==='escaper'?(browseOnly?'real key only, inspection and room restart':activeTimeout?'mismatched diamond key refused':'idle')+' timed out and remained locked':mode.type==='fourlights'?(browseOnly?'selection and score comparison only':'untouched')+' timed out and stayed locked':mode.type==='microtd'?(browseOnly?'paid placement only':activeTimeout?'launched wave without sigils':'untouched')+' remained locked':mode.type==='lunar'?(browseOnly?'real accelerate, blank scan and dry hop':'idle')+' missed the native survey and remained locked':mode.type==='banana'?(browseOnly?'first lean only':activeTimeout?'brake only':'untouched')+' timeout stays locked':mode.type==='trolly'?(browseOnly?'actual move and finite ability without cargo':'idle')+' timed out and remained locked':mode.type==='downdraft'?(browseOnly?'real steering/hop/plunge without a smash':'idle')+' lost and remained locked':mode.type==='pixelportal'?(browseOnly?'walk, jump and reset without transfer':'idle')+' timed out and remained locked':mode.type==='buck'?(browseOnly?'pre-held matching key never qualifies':'untouched inputs never qualify')+'; native misses stay locked':mode.type==='jelliboi'?(browseOnly?'steer and dive without effective pulse':'idle evolution')+' timed out and remained locked':mode.type==='lagunita'?(browseOnly?'B report-only':activeTimeout?'pan and selection-only':'untouched')+' timeout stays locked':'untouched short timeout never qualifies before or after reload';
   console.log('PASS',mode.type,idleProof,width,height);continue;
  }
  assert.deepEqual(await saved(),{best:0});
  assert.deepEqual(await p.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem(k)||'{}').entries??{}),save),[cloud,mode.id]);
  await proof(wins?'rush-kana':'rush-miss-kana');
  await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
  const discoveredName=await card.innerText();assert(discoveredName.includes(mode.titleName)&&discoveredName.includes(mode.author),'authentic author and origin are disclosed only after entitlement');
  await act(card);
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  await reach(async()=>await p.locator(mode.title).count()>0,'unlocked full title');
  if(mode.type==='montana'){
   await tap(16);await reach(async()=>await attr('mode')==='select','full deck selection');
   await tap(16);await reach(async()=>await attr('mode')==='play','full playable Montana board');
  }else if(mode.type==='pet'){
   await tap(32,72);await reach(async()=>await v('phase')===1,'full pet home');
  }else if(mode.type==='ski'){
   await tap(16);await reach(async()=>await attr('mode')==='course','full ski stage selection');
   await tap(16);await reach(async()=>await attr('mode')==='play','full live piste',300);
  }else if(mode.type==='mosaic'){
   await tap(16);await reach(async()=>await attr('scene')==='select','full workshop course selection');
   await tap(16);await reach(async()=>await attr('scene')==='board'&&await v('goal')===1,'full workshop starts its independently authored first course');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),mosaicKey),null);
   if(wins){
    const board=await attr('cells');
    await tap(16);await reach(async()=>await v('phase')===1,'held workshop piece');
    await tap(16);await reach(async()=>await v('invalid')===1&&await v('phase')===0,'overlap goes back to tray');
    assert.equal(await attr('cells'),board,'overlap must not change full workshop cells');
    await tilesPlay(mosaicFull,false);
    assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),mosaicKey),{unlocked:2,best:mosaicFull.score});
    assert.deepEqual(await saved(),{best:mosaicFull.score});
    await tap(16);await reach(async()=>await v('stage')===1&&await v('phase')===0,'full second mosaic is unlocked');
   }
  }else if(mode.type==='lunar'){
   assert.equal(await lunarMemory(),null,'short relay left full route progression isolated');
   await host.focus();await tap(16);await lunarExpect('phase',1);
   await tap(16);await lunarExpect('phase',2);await lunarExpect('stage',0);
   assert.equal(await v('finish'),2350);assert.equal(await v('goal'),4);
   if(wins){
    await lunarDrive();await lunarExpect('phase',4);assert.equal(await lunarMemory(),'2');
    await reach(async()=>(await saved()).best>0,'the first valid full course records a score');
    const best=(await saved()).best;
    await tap(16);await lunarExpect('stage',1);await lunarExpect('phase',2);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await lunarExpect('phase',0);
     await host.focus();await tap(16);await lunarExpect('phase',1);await lunarExpect('unlocked',2);
     await tap(2);await lunarExpect('selected',1);await tap(16);await lunarExpect('stage',1);
     assert.equal((await saved()).best,best);
    }
   }
  }else if(mode.type==='fast'){
   assert.equal(await auroraMemory(),null,'independent full route is not advanced by a short result');
   await host.focus();await tap(16);await fastExpect('phase',1);await tap(16);await fastExpect('phase',2);
   await fastExpect('stage',0);await fastExpect('finish',2900);await fastExpect('goal',4);
   if(wins){
    await drive();await fastExpect('phase',4);await fastExpect('powers',1);
    assert.equal(await auroraMemory(),'2');await reach(async()=>(await saved()).best>100,'native full course records score');
    const best=(await saved()).best;
    await tap(16);await fastExpect('phase',2);await fastExpect('stage',1);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await fastExpect('phase',0);
     await host.focus();await tap(16);await fastExpect('phase',1);await fastExpect('unlocked',2);
     await tap(2);await fastExpect('selected',1);await tap(16);await fastExpect('stage',1);
     assert.equal((await saved()).best,best);
    }
   }
  }else if(mode.type==='canopy'){
   assert.equal(await canopyMemory(),null);
   assert.equal(await host.locator('header button').count(),0,'only shared cabinet has a Return button');
   assert.equal(await host.locator('a[href$="SOURCE.txt"]').count(),1);
   await host.focus();await tap(16,52);await canopyExpect('phase',1);await tap(16,52);await canopyExpect('phase',2);
   await canopyExpect('stage',0);await canopyExpect('exit',215);
   if(wins){
    await glide({});await canopySet(0);await canopyExpect('phase',4);await canopyExpect('caught',2);
    assert.equal(await canopyMemory(),'2');
    await reach(async()=>(await saved()).best>200,'full terrace win records earned score');
    const before=(await saved()).best;
    await tap(16,52);await canopyExpect('stage',1);await canopyExpect('phase',2);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await canopyExpect('phase',0);
     await canopyExpect('unlocked',2);await host.focus();await tap(16,52);await canopyExpect('phase',1);await tap(2);await canopyExpect('selected',1);
     await tap(16,52);await canopyExpect('stage',1);
     assert.equal((await saved()).best,before);
    }
   }
  }else if(mode.type==='whist'){
   assert.equal(await whistRecord(),null);
   const nav=p.locator('[data-asr-library-back]');assert.equal(await nav.count(),1);
   assert.equal(await host.locator('header button').count(),0,'Return lives in the shared wrapper, not native title');
   assert.equal(await host.locator('a[href$="BUILD.txt"]').count(),1);
   await host.focus();await whistInput(16);await whistWant('scene','select');await whistInput(16);await whistWant('scene','table');
   assert.equal(await v('stock'),26);assert.equal(await v('cards'),13);
   if(wins){
    const path=[12,7,5,4,2,10,4,4,11,0,2,4,9,8,5,5,0,1,6,2,2,2,2,2,0,0];
    for(const i of path)await whistPlay(i);
    await whistWant('phase',2);assert.equal(await v('player'),8);assert.equal(await v('rival'),5);
    assert.deepEqual(await whistRecord(),{unlocked:2});await reach(async()=>(await saved())?.best===826,'full authored victory records best');
    await whistInput(16);await whistWant('scene','select');await whistInput(2);await whistWant('stage',1);
    await whistInput(16);await whistWant('lead',1);assert.equal(await v('stock'),26);
   }
   await act(nav);await card.waitFor();
   await reach(()=>card.evaluate(el=>el===document.activeElement),'return focus restored to German Whist catalogue entry');
   await act(card);await whistWant('scene','cover');
   if(wins)await whistWant('unlocked',2);
  }else if(mode.type==='farkle'){
   assert.equal(await diceRecord(),null);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   assert.equal(await host.locator('a[href$="COPYING.txt"]').count(),1);
   assert.equal(await host.locator('a[href$="SOURCE.txt"]').count(),1);
   assert.equal(await host.locator('a[href$="BUILD.txt"]').count(),1);
   await host.focus();await dice.press(16);await dice.want('scene','select');await dice.press(16);await dice.want('scene','board');await dice.want('phase',1);
   await dice.want('brief',0);await dice.want('turns',3);await dice.want('goal',550);
   if(wins){
    for(const args of [[[0,2,4],200],[[1,2,3,5],400],[[0,1],150]])await dice.record(...args);
    await dice.want('phase',4);await dice.want('score',750);
    assert.deepEqual(await diceRecord(),{unlocked:2,best:750});
    await reach(async()=>(await saved()).best===750,'only a real full notebook clear updates the library best');
    await dice.press(16);await dice.want('level',1);await dice.want('phase',1);
    assert.equal(await dice.attr('faces'),'2,4,2,6,2,6');
    await act(back);await card.waitFor();
    await reach(()=>card.evaluate(el=>el===document.activeElement),'Farkle shared return restores the originating card focus');
    await act(card);await dice.want('scene','cover');await dice.want('unlocked',2);
   }
  }else if(mode.type==='puddle'){
   assert.equal(await parkRecord(),null,'trial never advanced the full cleanup park');
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   assert.equal(await host.locator('a[href$="BUILD.txt"]').count(),1);
   await host.focus();await park.pulse(16,70);await park.want('scene','select');
   await park.pulse(16,70);await park.want('scene','yard');await park.want('brief',0);
   assert.equal(await park.get('limit'),840);assert.equal(await park.get('goal'),10);
   if(wins){
    const end=await park.win();assert(end.clean>=10);assert.equal(end.tick,840);
    const score=await park.get('score');assert(score>0);
    assert.deepEqual(await parkRecord(),{best:score,unlocked:2});
    await reach(async()=>((await saved())?.best??0)===score,'full park clean score persisted');
    await park.pulse(16,72);await park.want('level',1);await park.want('limit',900);
    await act(back);await card.waitFor();
    await reach(()=>card.evaluate(el=>el===document.activeElement),'genuine full return focuses this park card');
    await act(card);await park.want('scene','cover');await park.want('unlocked',2);
   }
  }else if(mode.type==='rain'){
   assert.equal(await rainRecord(),null);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   for(const path of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+path+'"]').count(),1);
   await back.focus();await p.clock.runFor(140);assert(await back.evaluate(e=>e===document.activeElement),'cabinet does not steal shared Return focus');
   await host.focus();await rain.press(16);await rain.want('scene','select');
   await rain.press(16);await rain.want('scene','bed');await rain.want('phase',0);
   await rain.want('limit',1320);await rain.want('trial',0);await rain.want('need-west',2);await rain.want('need-east',2);
   if(wins){
    await rain.full();await rain.want('phase',1);await rain.want('score',44);await proof('full-bloom');
    assert.deepEqual(await rainRecord(),{best:44,unlocked:2});
    await reach(async()=>(await saved())?.best===44,'real full greenhouse score in encyclopedia');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return focuses this greenhouse card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    assert.deepEqual(await rainRecord(),{best:44,unlocked:2});
    await act(card);await rain.want('scene','cover');await rain.want('unlocked',2);
    await host.focus();await rain.press(16);await rain.want('scene','select');await rain.press(2);await rain.want('selection',1);
    await rain.press(16);await rain.want('scene','bed');await rain.want('phase',0);await rain.want('stage',1);
    await rain.want('need-west',3);assert.deepEqual(await saved(),{best:44});
   }
  }else if(mode.type==='relay'){
   assert.equal(await relayRecord(),null);
   for(const path of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+path+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await host.focus();await tap(16,70);await relay.want('scene','select');
   await tap(16,70);await relay.want('scene','gallery');await relay.want('phase',0);
   await relay.want('limit',0);await relay.want('trial',0);await relay.want('goal',3);
   assert.deepEqual((await relay.observe()).nodes,[[42,24,1],[78,12,2],[104,34,0]]);
   if(wins){
    for(let i=0;i<3;i++){await relay.align();if(i===0)await proof('full-actual-aligned');await relay.lock();}
    await relay.want('phase',1);const best=await relay.number('score');assert(best>0);
    assert.deepEqual(await relayRecord(),{best,unlocked:2});
    await reach(async()=>(await saved())?.best===best,'full satellite links save the real score');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return focuses this satellite card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    assert.deepEqual(await relayRecord(),{best,unlocked:2});
    await act(card);await relay.want('scene','cover');await relay.want('unlocked',2);
    await host.focus();await tap(16,70);await relay.want('scene','select');await tap(2,70);await relay.want('stage',1);
    await tap(16,70);await relay.want('scene','gallery');await relay.want('phase',0);await relay.want('level',2);
    assert.deepEqual((await relay.observe()).nodes,[[30,12,0],[62,34,2],[100,18,1]]);
   }
  }else if(mode.type==='arc'){
   assert.equal(await arcRecord(),null);
   for(const path of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+path+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await arc.want('scene','cover');await host.focus();await arc.poke(16);await arc.want('scene','select');
   await arc.poke(16);await arc.want('scene','course');await arc.want('phase',0);
   await arc.want('trial',0);await arc.want('limit',1470);await arc.want('goal',3);await arc.want('gx',32);
   if(wins){
    for(let i=1;i<=3;i++)await arc.sample(i);
    await arc.want('phase',1);const best=await arc.num('score');assert(best>=35);
    assert.deepEqual(await arcRecord(),{best,unlocked:2});
    await reach(async()=>(await saved())?.best===best,'true full lab clear stores its measured full score');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return focuses the originating lab card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    assert.deepEqual(await arcRecord(),{best,unlocked:2});
    await act(card);await arc.want('scene','cover');await arc.want('unlocked',2);await host.focus();
    await arc.poke(16);await arc.want('scene','select');await arc.poke(2);await arc.want('selection',1);
    await arc.poke(16);await arc.want('scene','course');await arc.want('phase',0);await arc.want('stage',1);await arc.want('gx',93);
    await proof('independent-full-lab-two');
   }
  }else if(mode.type==='letterpress'){
   assert.equal(await postRecord(),null);
   for(const path of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+path+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await post.want('scene','cover');await host.focus();await post.press(16);await post.want('scene','select');
   await post.press(16);await post.want('scene','gallery');await post.want('phase',0);await post.want('trial',0);await post.want('limit',0);await post.want('level',1);
   if(wins){
    await post.pickup();await post.travel();await post.print();await post.back();
    await post.pickup();await post.travel();await post.print();await post.want('phase',1);
    await reach(async()=>['印刷できました。Aで次へ、Bで選び直す。','いんさつ できた。Aで つぎへ、Bで えらぶ。'].includes(await host.locator('figcaption').innerText()),'full edition retains working A/B controls in its caption');
    const best=await post.n('score');assert(best>0);
    assert.deepEqual(await postRecord(),{best,unlocked:2});
    await reach(async()=>(await saved())?.best===best,'full print shop stores real full score');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared cabinet Return refocuses its card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    assert.deepEqual(await postRecord(),{best,unlocked:2});
    await act(card);await post.want('scene','cover');await post.want('unlocked',2);await host.focus();
    await post.press(16);await post.want('scene','select');await post.press(2);await post.want('stage',1);
    await post.press(16);await post.want('scene','gallery');await post.want('phase',0);await post.want('level',2);
    await post.want('cross',36);await proof('independent-full-workshop-two');
   }
  }else if(mode.type==='book-relay'){
   assert.equal(await bookRecord(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await host.focus();await book.press(16);await book.want('scene','select');await book.press(16);await book.want('scene','aisles');
   await book.want('trial',0);await book.want('limit',0);await book.want('goal',3);
   if(wins||activeTimeout){
    const firstRoom=await book.attr('tiles');await book.finish();await book.want('done',3);
    const best=await book.num('score');assert(best>0);assert.deepEqual(await bookRecord(),{best,unlocked:2});
    await reach(async()=>(await saved())?.best===best,'actual full matching deliveries record full score');
    await reach(async()=>['配達完了。Aで次の部屋、Bで部屋を選ぶ。','はいそう かんりょう。Aで つぎの へや、Bで へやを えらぶ。'].includes((await host.locator('figcaption').innerText()).trim()),'full outcome retains real A/B options');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Back restores Forest Trader card focus');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await book.want('scene','cover');await book.want('unlocked',2);await host.focus();
    await book.press(16);await book.want('scene','select');await book.press(2);await book.want('stage',1);
    await book.press(16);await book.want('scene','aisles');await book.want('capacity',1);assert.notEqual(await book.attr('tiles'),firstRoom);
    assert.deepEqual(await bookRecord(),{best,unlocked:2});await proof('independent-full-book-room-two');
   }
  }else if(mode.type==='putt'){
   assert.equal(await puttRecord(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await putt.want('scene','title');await host.focus();await putt.press(16);await putt.want('scene','select');
   const releaseConfirm=await hold(16);
   await putt.want('scene','green');await p.clock.runFor(420);await putt.want('charge',0);
   await releaseConfirm();await p.clock.runFor(96);
   await putt.want('strokes',0);await putt.want('rolling',0);
   await putt.want('trial',0);await putt.want('limit',0);await putt.want('hole',0);
   await putt.want('tee-y',28); // differs from the dedicated short practice green
   if(wins||activeTimeout){
    await putt.putt(0,3);await putt.want('phase',1);await putt.want('cups',1);await putt.want('strokes',1);
    const expected={unlocked:2,best:[1,0,0,0,0,0,0,0]};
    assert.deepEqual(await puttRecord(),expected);
    await reach(async()=>['カップイン！ Aで次へ、Bでホール選択。','カップイン！ Aで つぎへ、Bで ホールを えらぶ。'].includes((await host.locator('figcaption').innerText()).trim()),'working full A/B prompts retained');
    const points=await putt.n('score');assert(points>0);
    await reach(async()=>(await saved())?.best===points,'real full score recorded');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return refocuses Mini-Putt card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await putt.want('scene','title');await putt.want('unlocked',2);await host.focus();
    await putt.press(16);await putt.want('scene','select');await putt.press(2);await putt.want('stage',1);
    await putt.press(16);await putt.want('scene','green');await putt.want('hole',1);
    await putt.want('cup-x',58);assert.deepEqual(await puttRecord(),expected);
    await proof('independent-full-hole-two');
   }
  }else if(mode.type==='lantern'){
   assert.equal(await lanternRecord(),null);
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const lcdBox=await host.locator('canvas').boundingBox();assert(lcdBox&&Math.abs(lcdBox.width/lcdBox.height-2)<.04,'full lighthouse LCD is 2:1');
   if(width>height)assert(Math.abs(lcdBox.x+lcdBox.width/2-width/2)<1.5,'full lighthouse LCD centered in landscape');
   await host.focus();await lantern.press(16);await lantern.want('scene','select');
   await lantern.press(16,460);await lantern.want('scene','map');await lantern.want('node',0);await lantern.want('moves',0);
   if(wins||activeTimeout){
    await lantern.run(lanternFull);await lantern.want('phase',1);await lantern.want('done',7);
    const points=await lantern.n('score'),record={unlocked:2,best:points};
    assert(points>390);assert.deepEqual(await lanternRecord(),record);
    await reach(async()=>(await saved())?.best===points,'three actual lighthouse deliveries record the full score');
    await reach(async()=>/次へ|つぎへ/.test(await host.locator('figcaption').innerText()),'only full game shows its real next control');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back refocuses lighthouse library card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await lantern.want('scene','title');await lantern.want('unlocked',2);await host.focus();
    await lantern.press(16);await lantern.want('scene','select');await lantern.press(2);await lantern.want('selection',1);
    await lantern.press(16);await lantern.want('scene','map');await lantern.want('stage',1);await lantern.want('gate0',3);
    assert.deepEqual(await lanternRecord(),record);await proof('reloaded-full-second-lighthouse-route');
   }
  }else if(mode.type==='lens'){
   assert.equal(await lensRecord(),null);
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt','NOTICE.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const lcdBox=await host.locator('canvas').boundingBox();assert(lcdBox&&Math.abs(lcdBox.width/lcdBox.height-2)<.04,'full observatory LCD 2:1');
   if(width>height)assert(Math.abs(lcdBox.x+lcdBox.width/2-width/2)<1.5,'full observatory landscape LCD centered');
   await host.focus();await lens.press(16);await lens.want('scene','select');
   await lens.press(16,460);await lens.want('scene','bench');await lens.want('reach',0);await lens.want('faults',0);
   if(wins||activeTimeout){
    await lens.observe(true);await lens.observe();await lens.observe();await lens.want('phase',1);await lens.want('done',3);
    const points=await lens.n('score'),expected={unlocked:2,best:points};assert(points>375);assert.deepEqual(await lensRecord(),expected);
    await reach(async()=>(await saved())?.best===points,'three actual full observations are scored in the library');
    await reach(async()=>/次へ|つぎへ/.test(await host.locator('figcaption').innerText()),'full result keeps only valid next-route controls');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back refocuses observatory card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await lens.want('scene','title');await lens.want('unlocked',2);await host.focus();await lens.press(16);await lens.want('scene','select');
    await lens.press(2);await lens.want('selection',1);await lens.press(16);await lens.want('scene','bench');
    await lens.want('stage',1);await lens.want('mark-reach',20);assert.deepEqual(await lensRecord(),expected);
    await proof('reloaded-full-second-observatory');
   }
  }else if(mode.type==='frost'){
   assert.equal(await frostRecord(),null);
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const box=await host.locator('canvas').boundingBox();assert(box&&Math.abs(box.width/box.height-2)<.04,'full Frostglass LCD is 2:1');
   if(width>height)assert(Math.abs(box.x+box.width/2-width/2)<1.5,'full Frostglass landscape LCD is centered');
   await host.focus();await frost.press(16);await frost.want('scene','select');await frost.press(16,450);
   await frost.want('scene','board');await frost.want('used',0);await frost.want('undo',0);await frost.want('ticks',0);
   if(wins||activeTimeout){
    await frost.drive(frostFull);await frost.want('phase',1);await frost.want('docked',3);
    const points=await frost.n('score'),expected={unlocked:2,best:points};assert(points>300);assert.deepEqual(await frostRecord(),expected);
    await reach(async()=>(await saved())?.best===points,'actual full double dock scores on the library card');
    await reach(async()=>/次の|つぎ/.test(await host.locator('figcaption').innerText()),'only in the full version, actual next-room control');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Back restores the Frostglass card focus');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await frost.want('scene','title');await frost.want('unlocked',2);await host.focus();await frost.press(16);
    await frost.want('scene','select');await frost.press(2);await frost.want('selection',1);
    await frost.press(16);await frost.want('scene','board');await frost.want('stage',1);await frost.want('a',9);
    assert.deepEqual(await frostRecord(),expected);await proof('reloaded-full-second-frostglass-room');
   }
  }else if(inBatch){
   await playBatch89Full(batchArgs);
  }else if(inLater){
   await playBatch93Full(batchArgs);
  }else if(inNewest){
   await playBatch97Full(batchArgs);
  }else if(inCentury){
   await playBatch101Full(batchArgs);
  }else if(inNewWave){
   await playBatch105Full(batchArgs);
  }else if(inFinalWave){
   await playBatch109Full(batchArgs);
  }else if(inBatch113){
   await playBatch113Full(batchArgs);
  }else if(inBatch117){
   await playBatch117Full(batchArgs);
  }else if(inBatch121){
   await playBatch121Full(batchArgs);
  }else if(inBatch201){
   if(wins)await playBatch201Full(batchArgs);
  }else if(inBatch205){
   if(wins)await playBatch205Full(batchArgs);
  }else if(inBatch209){
   if(wins)await playBatch209Full(batchArgs);
  }else if(inBatch213){
   if(wins)await playBatch213Full(batchArgs);
  }else if(inBatch217){
   if(wins)await playBatch217Full(batchArgs);
  }else if(inBatch197){
   if(wins)await playBatch197Full(batchArgs);
  }else if(inBatch193){
   if(wins)await playBatch193Full(batchArgs);
  }else if(inBatch189){
   if(wins)await playBatch189Full(batchArgs);
  }else if(inBatch185){
   if(wins)await playBatch185Full(batchArgs);
  }else if(inBatch181){
   if(wins)await playBatch181Full(batchArgs);
  }else if(inBatch177){
   if(wins)await playBatch177Full(batchArgs);
  }else if(inBatch173){
   if(wins)await playBatch173Full(batchArgs);
  }else if(inBatch169){
   if(wins)await playBatch169Full(batchArgs);
  }else if(inBatch165){
   if(wins)await playBatch165Full(batchArgs);
  }else if(inBatch161){
   if(wins)await playBatch161Full(batchArgs);
  }else if(inBatch157){
   if(wins)await playBatch157Full(batchArgs);
   else {assert(mode.discoverOnReady||mode.qualifiedTests.includes(batchTest));assert.equal(await batchArgs.record(),null);}
  }else if(inBatch153){
   if(wins)await playBatch153Full(batchArgs);
   else {assert(mode.discoverOnReady||(mode.discoverOnFirst&&batchTest==='first-cross-only'));assert.equal(await batchArgs.record(),null);}
  }else if(inBatch149){
   if(wins)await playBatch149Full(batchArgs);
   else {assert(mode.discoverOnReady);assert.equal(await batchArgs.record(),null);}
  }else if(inBatch145){
   if(wins)await playBatch145Full(batchArgs);
   else {assert(mode.discoverOnReady);assert.equal(await batchArgs.record(),null);}
  }else if(inBatch141){
   if(wins)await playBatch141Full(batchArgs);
   else {assert(mode.discoverOnReady);assert.equal(await batchArgs.record(),null);}
  }else if(inBatch137){
   if(wins)await playBatch137Full(batchArgs);
   else {
    assert(mode.discoverOnReady,'only a verified readiness encounter may remain available');
    assert.equal(await batchArgs.record(),null,'incomplete trial and archive landing cannot write any full progress');
    console.log('PASS',mode.type,batchTest,'actual loss gave no score; encountered cabinet still opens after reload',width,height);
   }
  }else if(inBatch133){
   if(wins)await playBatch133Full(batchArgs);
   else {
    assert(mode.discoverOnReady,'only a verified readiness encounter may remain available');
    assert.equal(await batchArgs.record(),null,'incomplete trial and archive landing cannot write any full progress');
    console.log('PASS',mode.type,batchTest,'actual loss gave no score; encountered cabinet still opens after reload',width,height);
   }
  }else if(inBatch129){
   await playBatch129Full(batchArgs);
  }else if(inBatch125){
   await playBatch125Full(batchArgs);
  }else if(mode.type==='starlitparcel'){
    assert.equal(await parcelRecord(),null);
    const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
    for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
    const screen=await host.locator('canvas').boundingBox();assert(screen&&Math.abs(screen.width/screen.height-2)<.04);
    if(width>height)assert(Math.abs(screen.x+screen.width/2-width/2)<1.5);
    await host.focus();await parcel.press(16);await parcel.want('scene','routes');await parcel.press(16);await parcel.want('scene','field');
    await parcel.want('stage',0);await parcel.drive(parcelCourses[0]);await parcel.want('phase',1);
    const points=await parcel.n('score');assert(points>240);
    assert.deepEqual(await parcelRecord(),{open:2,best:points});
    await reach(async()=>(await saved())?.best===points,'the full shipping score persists on its new archive card');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Return restores focus to shipping card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await parcel.want('scene','title');await parcel.want('open',2);await host.focus();await parcel.press(16);await parcel.want('scene','routes');await parcel.want('stage',1);
    await parcel.press(16);await parcel.want('scene','field');await parcel.want('stage',1);
    assert.deepEqual(await parcelRecord(),{open:2,best:points});await proof('genuine-saved-shipping-route-two');
  }else if(mode.type==='glassbracket'){
    assert.equal(await bracketRecord(),null);
    const back=p.locator('[data-asr-library-back]');
    assert.equal(await back.count(),1);
    for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
    const screen=await host.locator('canvas').boundingBox();assert(screen&&Math.abs(screen.width/screen.height-2)<.04);
    if(width>height)assert(Math.abs(screen.x+screen.width/2-width/2)<1.5);
    await host.focus();await bracket.press(16);await bracket.want('scene','levels');await bracket.press(16);await bracket.want('scene','field');
    await bracket.want('room',0);await bracket.place(15);await bracket.want('phase',1);
    const points=await bracket.n('score');assert.equal(points,110);
    assert.deepEqual(await bracketRecord(),{open:2,best:points});
    await reach(async()=>(await saved())?.best===points,'the true full score persists to this archive card');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Return restores focus to the bracket card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await bracket.want('scene','title');await bracket.want('open',2);await host.focus();
    await bracket.press(16);await bracket.want('scene','levels');await bracket.want('room',1);
    await bracket.press(16);await bracket.want('scene','field');await bracket.want('room',1);
    assert.deepEqual(await bracketRecord(),{open:2,best:points});
    await proof('genuine-saved-bracket-room-two');
  }else if(mode.type==='wordwindow'){
    assert.equal(await wordRecord(),null);
    const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
    for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
    const box=await host.locator('canvas').boundingBox();assert(box&&Math.abs(box.width/box.height-2)<.04);
    if(width>height)assert(Math.abs(box.x+box.width/2-width/2)<1.5);
    await host.focus();await word.press(16);await word.want('scene','select');await word.press(16,420);
    await word.want('scene','field');await word.want('revealed',0);await word.want('chosen',0);await word.want('tickets',5);
    const [a,b,c]=wordRiddles[0].answer;await word.guess(b);await word.want('revealed',10);
    await word.guess(a);await word.want('revealed',11);await word.guess(c);await word.want('phase',1);await word.want('revealed',15);
    const points=await word.n('score'),expected={unlocked:2,best:points};assert(points>300);assert.deepEqual(await wordRecord(),expected);
    await reach(async()=>(await saved())?.best===points,'full Word Window score persists to the card');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores Word Window card focus');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await word.want('scene','title');await word.want('unlocked',2);
    await host.focus();await word.press(16);await word.want('scene','select');await word.press(2);await word.want('selection',1);await word.press(16);
    await word.want('scene','field');await word.want('stage',1);await word.want('revealed',0);assert.deepEqual(await wordRecord(),expected);
    await proof('actual-saved-second-kana-page');
   }else if(mode.type==='skybook'){
    assert.equal(await skyRecord(),null);
   for(const file of ['COPYING.txt','BUILD.txt','SOURCE.txt'])assert.equal(await host.locator('a[href$="'+file+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
   if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,'Cloud LCD centered in landscape');
   await host.focus();await sky.press(16);await sky.want('scene','choose');await sky.press(16,435);await sky.want('scene','board');await sky.want('pos',5);await sky.want('action',0);
   if(wins||activeTimeout){
    for(let k=0;k<3;k++)await sky.file(1,k);await sky.want('phase',1);await sky.want('logged',3);
    const points=await sky.n('score'),expected={unlocked:2,best:points};assert.equal(points,340);assert.deepEqual(await skyRecord(),expected);
    await reach(async()=>(await saved())?.best===points,'real full Cloud score saves on its library card');
    await reach(async()=>/Aで つぎ|Aで次/.test(await host.locator('figcaption').innerText()),'only full Cloud exposes the next study area controls');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return refocuses Cloud Notebook');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await sky.want('scene','title');await sky.want('open',2);await host.focus();await sky.press(16);await sky.want('scene','choose');
    await sky.press(2);await sky.want('stage',1);await sky.press(16);await sky.want('scene','board');await sky.want('cap',18);
    assert.deepEqual(await skyRecord(),expected);await proof('saved-next-cloud-study');
   }
  }else if(mode.type==='ribbon'){
   assert.equal(await duetRecord(),null);
   for(const file of ['COPYING.txt','BUILD.txt','SOURCE.txt'])assert.equal(await host.locator('a[href$="'+file+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04);
   if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,'Ribbon LCD centered in landscape');
   await host.focus();await duet.press(16);await duet.want('scene','choose');await duet.press(16);await duet.want('scene','board');await duet.want('event',0);
   if(wins||activeTimeout){
    for(let cue=0;cue<5;cue++)await duet.act(cue);
    await duet.want('phase',1);await duet.want('stamps',5);
    const points=await duet.n('score'),expected={unlocked:2,best:points};assert(points>=650);assert.deepEqual(await duetRecord(),expected);
    await reach(async()=>(await saved())?.best===points,'full Ribbon score persists on the library card');
    await reach(async()=>/Aで つぎ|Aで次/.test(await host.locator('figcaption').innerText()),'only full Ribbon shows the next court control');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return refocuses the licensed Ribbon card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await duet.want('scene','title');await duet.want('open',2);await host.focus();await duet.press(16);await duet.want('scene','choose');
    await duet.press(2);await duet.want('stage',1);await duet.press(16);await duet.want('scene','board');await duet.want('form',1);
    assert.deepEqual(await duetRecord(),expected);await proof('saved-next-ribbon-court');
   }
  }else if(mode.type==='shadow'){
    assert.equal(await shadowRecord(),null);
    const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
    for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
    const box=await host.locator('canvas').boundingBox();assert(box&&Math.abs(box.width/box.height-2)<.04);
    if(width>height)assert(Math.abs(box.x+box.width/2-width/2)<1.5);
    await host.focus();await shadow.press(16);await shadow.want('scene','select');await shadow.press(16,420);
    await shadow.want('scene','field');await shadow.want('moves',0);await shadow.want('ink',shadowLayouts[0].start);
    for(const route of shadowLayouts[0].route)await shadow.place(route);
    await shadow.want('phase',1);await shadow.want('matched',20);
    const points=await shadow.n('score'),expected={unlocked:2,best:points};assert(points>315);assert.deepEqual(await shadowRecord(),expected);
    await reach(async()=>(await saved())?.best===points,'full Shadow Press score saves to the card');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Back restores Shadow Press card focus');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await shadow.want('scene','title');await shadow.want('unlocked',2);await host.focus();await shadow.press(16);await shadow.want('scene','select');
    await shadow.press(2);await shadow.want('selection',1);await shadow.press(16);await shadow.want('scene','field');await shadow.want('stage',1);
    await shadow.want('ink',shadowLayouts[1].start);assert.deepEqual(await shadowRecord(),expected);await proof('reloaded-second-shadow-stencil');
   }else if(mode.type==='acorn'){
    assert.equal(await acornRecord(),null);
    const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
    const box=await host.locator('canvas').boundingBox();assert(box&&Math.abs(box.width/box.height-2)<.04);
    if(width>height)assert(Math.abs(box.x+box.width/2-width/2)<1.5);
    await host.focus();await acorn.press(16);await acorn.want('scene','select');await acorn.press(16,420);
    await acorn.want('scene','field');await acorn.want('open',0);await acorn.want('power',10);
    if(wins){
     await acorn.take('correct',async()=>await proof('full-basket-before-contact'));
     for(let i=0;i<4;i++)await acorn.take();await acorn.want('phase',1);
     const points=await acorn.n('score'),expected={unlocked:2,best:points};assert(points>550);assert.deepEqual(await acornRecord(),expected);
     await reach(async()=>(await saved())?.best===points,'full Acorn score saves on card');
     await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back restores Acorn card');
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await acorn.want('scene','title');await acorn.want('unlocked',2);await host.focus();await acorn.press(16);await acorn.want('scene','select');
     await acorn.press(2);await acorn.want('selection',1);await acorn.press(16);await acorn.want('scene','field');await acorn.want('stage',1);await acorn.want('drop-lane',1);
     assert.deepEqual(await acornRecord(),expected);await proof('reloaded-garden-two');
    }
   }else if(mode.type==='ledger'){
    assert.equal(await ledgerRecord(),null);
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt']) assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04,'full Ledger LCD is 2:1');
   if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,'full landscape Ledger LCD is centered');
   await host.focus();await ledger.press(16);await ledger.want('scene','choose');
   await ledger.press(16,435);await ledger.want('scene','board');await ledger.want('low',3);await ledger.want('placed',0);
   if(wins||activeTimeout){
    await ledger.route([[0,2],[1,3,4]]);await ledger.want('phase',1);await ledger.want('seals',3);
    const expected={unlocked:2,best:345};assert.deepEqual(await ledgerRecord(),expected);
    await reach(async()=>(await saved())?.best>=345,'full Ledger score saves on the card');
    await reach(async()=>/Aで つぎ|Aで次の台/.test(await host.locator('figcaption').innerText()),'only full Ledger tells players to go next');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'Back refocuses the correct Orbit Ledger card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await ledger.want('scene','title');await ledger.want('open',2);await host.focus();
    await ledger.press(16);await ledger.want('scene','choose');await ledger.press(2);await ledger.want('stage',1);
    await ledger.press(16);await ledger.want('scene','board');await ledger.want('low',1);
    assert.deepEqual(await ledgerRecord(),expected);await proof('reloaded-full-ledger-two');
   }
  }else if(mode.type==='tailwind'){
   assert.equal(await tailwindRecord(),null);
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt']) assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04,'full Tailwind LCD is 2:1');
   if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,'full landscape Tailwind LCD is centered');
   await host.focus();await tailwind.press(16);await tailwind.want('scene','choose');
   await tailwind.press(16,435);await tailwind.want('scene','board');await tailwind.want('station',0);await tailwind.want('pass',0);
   if(wins||activeTimeout){
    await tailwind.steps('11B201');await tailwind.want('phase',1);await tailwind.want('pass',5);await tailwind.want('refill',1);
    const expected={unlocked:2,best:512};assert.deepEqual(await tailwindRecord(),expected);
    await reach(async()=>(await saved())?.best>=512,'full Tailwind score stores on its shared card');
    await reach(async()=>/Aで つぎ|Aで次のコース/.test(await host.locator('figcaption').innerText()),'Next appears in full Tailwind only');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'Back returns focus to its exact Tailwind card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await tailwind.want('scene','title');await tailwind.want('open',2);await host.focus();
    await tailwind.press(16);await tailwind.want('scene','choose');await tailwind.press(2);await tailwind.want('stage',1);
    await tailwind.press(16);await tailwind.want('scene','board');await tailwind.want('partner',3);
    assert.deepEqual(await tailwindRecord(),expected);await proof('reloaded-full-tailwind-two');
   }
  }else if(mode.type==='canal'){
   assert.equal(await canalRecord(),null);
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt']) assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const lcd=await host.locator('canvas').boundingBox();assert(lcd&&Math.abs(lcd.width/lcd.height-2)<.04,'full Canal LCD is 2:1');
   if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,'full landscape Canal LCD is centered');
   await host.focus();await canal.press(16);await canal.want('scene','choose');
   await canal.press(16,435);await canal.want('scene','board');await canal.want('used',0);await canal.want('wet',8);
   if(wins||activeTimeout){
    await canal.sequence('1023');await canal.want('phase',1);await canal.want('wet',32);
    const expected={unlocked:2,best:350};assert.deepEqual(await canalRecord(),expected);
    await reach(async()=>(await saved())?.best>=350,'full Canal score stores on its shared card');
    await reach(async()=>/Aで つぎ|Aで次の水路/.test(await host.locator('figcaption').innerText()),'Next appears only for full natural Canal');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'Back returns focus to its exact Canal card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await canal.want('scene','title');await canal.want('open',2);await host.focus();
    await canal.press(16);await canal.want('scene','choose');await canal.press(2);await canal.want('stage',1);
    await canal.press(16);await canal.want('scene','board');await canal.want('source',16);
    assert.deepEqual(await canalRecord(),expected);await proof('reloaded-full-canal-two');
   }
  }else if(mode.type==='prism'){
   assert.equal(await prismRecord(),null);
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const lcdBox=await host.locator('canvas').boundingBox();assert(lcdBox&&Math.abs(lcdBox.width/lcdBox.height-2)<.04,'full Prism LCD is 2:1');
   if(width>height)assert(Math.abs(lcdBox.x+lcdBox.width/2-width/2)<1.5,'Prism full landscape LCD centered');
   await host.focus();await prism.press(16);await prism.want('scene','choose');
   await prism.press(16,435);await prism.want('scene','board');await prism.want('used',0);await prism.want('sealed',0);
   if(wins||activeTimeout){
    await prism.stamp('RR',1);await prism.stamp('DRR',2);await prism.want('phase',1);
    const expected={unlocked:2,best:240};assert.deepEqual(await prismRecord(),expected);
    await reach(async()=>(await saved())?.best>=240,'full Prism score records on the shared card');
    await reach(async()=>/Aで つぎ|Aで次の台/.test(await host.locator('figcaption').innerText()),'only the full Prism game exposes Next');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back returns focus to the real Prism card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await prism.want('scene','title');await prism.want('open',2);await host.focus();
    await prism.press(16);await prism.want('scene','choose');await prism.press(2);await prism.want('stage',1);
    await prism.press(16);await prism.want('scene','board');await prism.want('square',12);
    assert.deepEqual(await prismRecord(),expected);await proof('reloaded-full-prism-table-two');
   }
  }else if(mode.type==='dawn'){
   assert.equal(await dawnRecord(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const left=await back.boundingBox(),lcdBox=await host.locator('canvas').boundingBox();
   assert(left&&left.x<width/2,'Back remains on the shared left edge');
   assert(lcdBox&&Math.abs(lcdBox.width/lcdBox.height-2)<.04,'shared full LCD preserves 2:1');
   if(width>height)assert(Math.abs(lcdBox.x+lcdBox.width/2-width/2)<1.5,'full landscape Dawn LCD stays centered');
   await host.focus();await dawn.press(16);await dawn.want('scene','select');await dawn.press(16);
   await dawn.want('scene','road');await dawn.want('goal',3);await dawn.want('trial',0);await dawn.want('gear',1);
   if(wins||activeTimeout){
    await dawn.enter();await dawn.enter();await dawn.enter();await dawn.want('phase',1);
    const expected={unlocked:2,best:300,auto:false};
    assert.deepEqual(await dawnRecord(),expected);
    await reach(async()=>(await saved())?.best===300,'three actual full deliveries become the shared score');
    await reach(async()=>['配達完了！ Aで次の配達、Bで配達先を選ぶ。','とどいた！ Aで つぎへ、Bで はいそうさきを えらぶ。'].includes((await host.locator('figcaption').innerText()).trim()),'full Dawn and working result instructions');
    if(!touch){
     const release=await hold(16);
     try{await p.clock.runFor(82);await dawn.want('stage',1);await act(back);await card.waitFor();}finally{await release();}
    }else {await act(back);await card.waitFor();}
    await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Back leaves focus on the real Dawn card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await dawn.want('scene','cover');await dawn.want('unlocked',2);await host.focus();
    await p.clock.runFor(300);await dawn.want('scene','cover');
    await dawn.press(16);await dawn.want('scene','select');await dawn.press(2);await dawn.want('selection',1);
    await dawn.press(16);await dawn.want('scene','road');await dawn.want('stage',1);await dawn.want('speed',0);
    assert.deepEqual(await dawnRecord(),expected);await proof('reloaded-full-next-delivery');
   }
  }else if(mode.type==='memory-post'){
   assert.equal(await memoryPostRecord(),null);
   for(const name of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   assert.equal(await host.locator('header button').count(),0,'no redundant cabinet return button');
   const fullLcd=await host.locator('canvas').boundingBox();assert(fullLcd&&Math.abs(fullLcd.width/fullLcd.height-2)<.03);
   if(width>height)assert(Math.abs(fullLcd.x+fullLcd.width/2-width/2)<=1.5,'full horizontal memory LCD centered');
   await host.focus();await memoryPost.press(16);await memoryPost.want('scene','select');
   const release=await hold(16);
   try{await p.clock.runFor(480);await memoryPost.want('scene','map');await memoryPost.want('cursor',0);}
   finally{await release();}
   await p.clock.runFor(99);await memoryPost.want('trial',0);await memoryPost.want('stage',0);await memoryPost.ready();
   if(wins||activeTimeout){
    await memoryPost.walk(memoryPost.fullOne);await memoryPost.want('mode',2);await memoryPost.want('deliveries',1);
    const expected={unlocked:2,best:[await memoryPost.n('score'),...Array(9).fill(0)]};
    await reach(async()=>JSON.stringify(await memoryPostRecord())===JSON.stringify(expected),'full-only route score and next course saved');
    await reach(async()=>((await saved())?.best??0)===expected.best[0],'actual full Memory Post high score updates the encyclopedia');
    await reach(async()=>['配達完了。Aで次の道、Bで道を選ぶ。','はいだつ かんりょう。Aで つぎの みち、Bで みちを えらぶ。'].includes((await host.locator('figcaption').innerText()).trim()),'actual full caption with time-independent controls');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Return restores the Memory Post card focus');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await memoryPost.want('scene','title');await memoryPost.want('unlocked',2);
    await host.focus();await memoryPost.press(16);await memoryPost.want('scene','select');await memoryPost.press(2);await memoryPost.want('active',1);
    await memoryPost.press(16);await memoryPost.want('scene','map');await memoryPost.want('stage',1);
    assert.deepEqual(await memoryPostRecord(),expected);await proof('reloaded-independent-full-route-two');
   }
  }else if(mode.type==='phase-rail'){
   assert.equal(await phaseRailRecord(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   assert.equal(await host.locator('header button').count(),0,'no duplicate game-internal Return');
   const fullLcd=await host.locator('canvas').boundingBox();assert(fullLcd&&Math.abs(fullLcd.width/fullLcd.height-2)<.03);
   if(width>height)assert(Math.abs(fullLcd.x+fullLcd.width/2-width/2)<=1.5,'full horizontal LCD centered');
   await host.focus();await phaseRail.press(16);await phaseRail.want('scene','select');
   const releaseA=await hold(16);
   try{await p.clock.runFor(545);await phaseRail.want('scene','rails');await phaseRail.want('x',32);await phaseRail.want('jumps',0);}
   finally{await releaseA();}
   await p.clock.runFor(99);await phaseRail.want('trial',0);await phaseRail.want('limit',0);await phaseRail.want('room',1);
   if(wins||activeTimeout){
    await phaseRail.finish();await phaseRail.want('phase',1);await phaseRail.want('crossed',3);
    const best=await phaseRail.num('score');assert(best>0);assert.deepEqual(await phaseRailRecord(),{best,unlocked:2});
    await reach(async()=>(await saved())?.best===best,'actual full bridge score recorded');
    await reach(async()=>['橋を渡り切りました。Aで次へ、Bで区間選択。','はしを わたりきったよ。Aで つぎへ、Bで くかんを えらぶ。'].includes((await host.locator('figcaption').innerText()).trim()),'full caption describes implemented A/B');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Return refocuses original bridge card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await phaseRail.want('scene','cover');await phaseRail.want('unlocked',2);
    await host.focus();await phaseRail.press(16);await phaseRail.want('scene','select');await phaseRail.press(2);await phaseRail.want('stage',1);
    await phaseRail.press(16);await phaseRail.want('scene','rails');await phaseRail.want('room',2);
    assert.deepEqual(await phaseRailRecord(),{best,unlocked:2});await proof('reloaded-distinct-full-bridge');
   }
  }else if(mode.type==='sunbeam'){
   assert.equal(await sunRecord(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   const backBox=await back.boundingBox(),fullLcdBox=await host.locator('canvas').boundingBox();
   assert(backBox&&fullLcdBox&&backBox.x<width/2,'shared return remains on the screen left');
   assert(Math.abs(fullLcdBox.width/fullLcdBox.height-2)<.03,'full edition shares the native 2:1 shell');
   if(width>height)assert(Math.abs(fullLcdBox.x+fullLcdBox.width/2-width/2)<=1.5,'full horizontal LCD centered');
   await host.focus();await tap(16);await sun.want('scene','library');await tap(16);
   await sun.want('scene','room');await sun.want('trial',0);await sun.want('goal',4);await sun.want('op',0);
   if(wins||activeTimeout){
    for(let i=0;i<4;i++)await sun.answer();
    await sun.want('phase',1);assert.deepEqual(await sunRecord(),{unlocked:2,best:400});
    await reach(async()=>(await saved())?.best===400,'real full arithmetic score reaches shared record');
    await reach(async()=>['目標の数を正解！ Aで次の部屋、Bで部屋を選ぶ。','もくひょうの かずを せいかい！ Aで つぎ、Bで へやを えらぶ。'].includes((await host.locator('figcaption').innerText()).trim()),'full captions describe working A/B');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return keeps Sunbeam card focus');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await sun.want('scene','title');await sun.want('open',2);await host.focus();
    await tap(16);await sun.want('scene','library');await tap(2);await sun.want('selection',1);await tap(16);
    await sun.want('scene','room');await sun.want('stage',1);await sun.want('op',1);
    assert.deepEqual(await sunRecord(),{unlocked:2,best:400});await proof('reloaded-real-subtraction-room');
   }
  }else if(mode.type==='windward'){
   assert.equal(await windRecord(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await host.focus();await wind.press(16);await wind.want('scene','select');await wind.press(16,435,90);
   await wind.want('scene','air');await wind.want('goal',3);await wind.want('trial',0);await wind.want('turns',0);await wind.want('boosts',0);
   if(wins||activeTimeout){
    const firstGate=await wind.n('gx');await wind.ring();await wind.ring();await wind.ring();await wind.want('phase',1);
    const best=await wind.n('score');assert(best>0);assert.deepEqual(await windRecord(),{unlocked:2,best});
    await reach(async()=>(await saved())?.best===best,'native full route result lands in the library record');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Return re-focuses original flight card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await wind.want('scene','cover');await wind.want('unlocked',2);
    await host.focus();await wind.press(16);await wind.want('scene','select');await wind.press(2);await wind.want('stage',1);
    await wind.press(16);await wind.want('scene','air');await wind.want('phase',0);assert.notEqual(await wind.n('gx'),firstGate);
    assert.deepEqual(await windRecord(),{unlocked:2,best});await proof('reloaded-real-second-flight-path');
   }
  }else if(mode.type==='snowline'){
   assert.equal(await snowRecord(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt','NOTICE.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await host.focus();await snow.press(16);await snow.want('scene','select');await snow.press(16);
   await snow.want('scene','yard');await snow.want('trial',0);await snow.want('goal',3);await snow.want('level',1);
   if(wins||activeTimeout){
    const firstDistrict=await snow.tileString();
    await snow.collect('g',0);await snow.fix('G',0);await snow.collect('r',1);await snow.fix('R',1);await snow.collect('f',2);await snow.fix('F',2);
    await snow.want('phase',1);await reach(async()=>['修理できました。Aで次へ、Bで選び直す。','しゅうり できた。Aで つぎへ、Bで えらぶ。'].includes((await host.locator('figcaption').innerText()).trim()),'full finish retains working controls');
    const best=await snow.n('score');assert(best>0);assert.deepEqual(await snowRecord(),{best,unlocked:2});
    await reach(async()=>(await saved())?.best===best,'record actual full repair score');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return restores the right card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await snow.want('scene','cover');await snow.want('unlocked',2);await host.focus();
    await snow.press(16);await snow.want('scene','select');await snow.press(2);await snow.want('stage',1);
    await snow.press(16);await snow.want('scene','yard');await snow.want('level',2);
    assert.notEqual(await snow.tileString(),firstDistrict);assert.deepEqual(await snowRecord(),{best,unlocked:2});
    await proof('independent-full-second-district');
   }
  }else if(mode.type==='klondike'){
   assert.equal(await klon.record(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await host.focus();await klon.pulse(16);await klon.want('phase',1);
   await klon.pulse(16);await klon.want('phase',2);await klon.want('trial',0);await klon.want('home',0);
   const fullKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
   const mover=touch?klon:klonRushDriver({page:p,host,tap:bit=>p.keyboard.press(fullKeys[bit]),reach});
   const plan=klon.dealScript(),steps=5;
   if(wins||activeTimeout){
    for(const x of plan.slice(0,steps))await mover.step(x);
    await mover.want('moves',steps);const held=await klon.record(),turns=await klon.num('turns'),home=await klon.num('home');
    assert(held?.startsWith('4b01')&&held.length===204,'real full state persisted in separate save');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return focuses original Solitaire card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await klon.want('phase',2);await klon.want('moves',steps);await klon.want('turns',turns);await klon.want('home',home);assert.equal(await klon.record(),held);
    await host.focus();await proof('full-real-deal-restored');
    if(wins&&!touch){
     for(const x of plan.slice(steps))await mover.step(x);
     await klon.want('phase',4);await klon.want('home',52);
     const best=Math.max(300,1100-2*await klon.num('turns'));
     await reach(async()=>((await saved())?.best??0)===best,'all 52 stored cards earn the measured full score');
     await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return after 52-card victory');
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await klon.want('phase',4);await host.focus();
     await klon.pulse(16);await klon.want('deal',1);await klon.want('phase',2);await klon.want('home',0);assert.deepEqual(await saved(),{best});
     await proof('full-next-independent-deal');
    }
   }
  }else if(mode.type==='rook'){
   assert.equal(await rook.record(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await host.focus();await rook.pulse(16);await rook.want('phase',1);
   await rook.pulse(16);await rook.want('phase',2);await rook.want('trial',0);
   assert.notEqual(await rook.attr('cells'),rookTrialBoard,'full authored position is independent of trial');
   if(wins){
    await rook.action('a1','a7','solve');await rook.want('phase',4);assert.equal(await rook.record(),'2');
    await reach(async()=>((await saved())?.best??0)===360,'only the full true capture records the measured cabinet score');
    assert.deepEqual(await saved(),{best:360});
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'shared Return focuses the original Little Rook card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await rook.want('phase',0);await rook.want('open',2);assert.equal(await rook.record(),'2');await host.focus();
    await rook.pulse(16);await rook.want('phase',1);await rook.pulse(2);await rook.want('choice',1);
    await rook.pulse(16);await rook.want('stage',1);await rook.want('phase',2);await rook.want('goal',2);
    assert.deepEqual(await saved(),{best:360});
   }
  }else if(mode.type==='bangi'){
   assert.equal(await bangi.record(),null);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+f+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await host.focus();await bangi.pulse(16);await bangi.want('phase',1);
   await bangi.pulse(16);await bangi.want('phase',2);await bangi.want('trial',0);
   assert.notDeepEqual(await bangi.read(),bangiTrialLanes,'full uses independent boards, not a replay of the trial');
   if(wins){
    await bangi.fullStage();
    assert.equal(await bangi.record(),'2');
    await reach(async()=>((await saved())?.best??0)===520,'the full game alone persists the measured clear score');
    assert.deepEqual(await saved(),{best:520});
    await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'shared Return focuses the originating Bangi card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    await act(card);await bangi.want('phase',0);assert.equal(await bangi.record(),'2');await bangi.want('open',2);
    await host.focus();await bangi.pulse(16);await bangi.want('phase',1);
    await bangi.pulse(2);await bangi.want('selected',1);await bangi.pulse(16);await bangi.want('stage',1);await bangi.want('phase',2);
    assert.deepEqual(await saved(),{best:520});
   }
  }else if(mode.type==='spark'){
   assert.equal(await spark.record(),null);
   for(const path of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+path+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await spark.want('ready',true);await host.focus();await spark.pulse(16);await spark.want('scene','select');
   if(wins&&touch){await spark.pulse(4);await spark.want('local',1);}
   await spark.pulse(16);await spark.want('scene','play');await spark.want('mode',wins&&touch?2:0);
   await spark.want('length',8);
   if(wins&&touch){
    await spark.want('phase',1);
    await spark.pulse(1|32);await spark.want('event',4);assert.equal(await spark.num('owner'),-1);
    await spark.answer(2,0);assert.equal(await spark.num('p2'),1);assert.equal(await spark.num('p1'),0);
    assert.equal(await spark.record(),null,'local game never uses solo records');
   }else if(wins){
    for(let i=0;i<8;i++){await spark.nextQuestion(i);await spark.answer(1,i*2%3);}
    await spark.want('phase',5);assert.equal(await spark.num('p1'),8);
    await reach(async()=>((await saved())?.best??0)===800,'a full solo performance is the only saved library score');
    assert.deepEqual(await spark.record(),[8,0,0,0,0,0]);
    await act(back);await card.waitFor();await reach(()=>card.evaluate(e=>e===document.activeElement),'common full Return focuses the originating quiz card');
    await act(card);await spark.want('scene','cover');assert.deepEqual(await spark.record(),[8,0,0,0,0,0]);
   }
  }else if(mode.type==='breeze'){
   assert.equal(await breezeRecord(),null);
   for(const path of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+path+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await host.focus();await tap(16,70);await breeze.want('scene','select');
   await tap(16,70);await breeze.want('scene','gallery');await breeze.want('phase',0);
   assert.equal(await breeze.num('trial'),0);assert.equal(await breeze.num('limit'),550);assert.equal(await breeze.num('wanted'),5);
   if(wins){
    for(const [i,hurdle] of [0,1,3,4,5,6,8].entries())await breeze.dodge(hurdle,{onPose:i===0?()=>proof('full-active-dodge'):undefined});
    await breeze.when(550);await breeze.want('phase',1);
    assert.equal(await breeze.num('dodges'),7);assert.equal(await breeze.num('refills'),2);
    const best=await breeze.num('score');assert(best>0);
    assert.deepEqual(await breezeRecord(),{best,unlocked:2});
    await reach(async()=>(await saved())?.best===best,'completed full course saves its true score');
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'courier cabinet returns focus to its actual card');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    assert.deepEqual(await breezeRecord(),{best,unlocked:2});
    await act(card);await breeze.want('scene','cover');await breeze.want('unlocked',2);
    await host.focus();await tap(16,70);await breeze.want('scene','select');
    await tap(2,70);await breeze.want('stage',1);await tap(16,70);await breeze.want('scene','gallery');
    await breeze.want('phase',0);await breeze.want('level',2);assert.equal(await breeze.num('limit'),595);
   }
  }else if(mode.type==='starlamp'){
   assert.equal(await beat.record(),null);
   assert.equal(await host.locator('footer a').count(),3);
   for(const path of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+path+'"]').count(),1);
   const back=p.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
   await beat.expect('ready',true);await host.focus();await tap(16,55);await beat.expect('scene','select');
   if(wins&&!touch){
    await tap(32,55);await beat.expect('mode',2);
    await beat.fullChart();await beat.expect('phase',1);
    assert.equal(await beat.number('hit'),12);await beat.expect('qualified',0);
    assert.deepEqual(await saved(),{best:0});assert.equal(await beat.record(),null,'practice changes no tracked score or unlock');
    await tap(32,55);await beat.expect('scene','select');
   }
   await tap(16,55);await beat.expect('scene','stage');await beat.expect('mode',0);
   assert.equal(await beat.number('count'),24);assert.equal(await beat.number('goal'),16);
   if(wins){
    await beat.fullChart();await beat.expect('phase',1);
    const score=await beat.number('score');assert(score>0);assert.equal(await beat.number('hit'),24);
    await reach(async()=>((await saved())?.best??0)===score,'full genuine rhythm notes record their own best');
    assert.deepEqual(await beat.record(),{unlocked:2,best:score});
    await tap(16,55);await beat.expect('level',1);await beat.expect('phase',0);
    await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'rhythm cabinet uses shared focus return');
    await act(card);await beat.expect('scene','cover');await beat.expect('unlocked',2);
   }
  }else if(mode.type==='hashi'){
   assert.equal(await hashiSaved(),null);
   assert.equal(await host.locator('header button').count(),0,'only the shared wrapper has a Return button');
   assert.equal(await host.locator('a[href$="SOURCE.txt"]').count(),1);
   await host.focus();await hsPress(16);await hsExpect('phase',1);await hsPress(16);await hsExpect('phase',2);await hsExpect('trial',0);
   await hsExpect('stage',0);assert.equal((await hsState()).islands.length,6);assert.equal((await hsState()).bridges.length,7);
   if(wins){
    await hsPlay();await hsExpect('phase',4);await hsExpect('filled',6);await hsExpect('connected',1);await hsExpect('degree-ok',1);
    assert.equal(await hashiSaved(),'2');await reach(async()=>(await saved()).best===361,'playing the full board records its own real best');
    await hsPress(16);await hsExpect('stage',1);await hsExpect('phase',2);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await hsExpect('phase',0);await hsExpect('open',2);
     await host.focus();await hsPress(16);await hsExpect('phase',1);await hsPress(2);await hsExpect('selected',1);
     await hsPress(16);await hsExpect('stage',1);await hsPlay();await hsExpect('phase',4);assert.equal(await hashiSaved(),'3');
     await hsPress(16);await hsExpect('stage',2);await hsPress(8);await hsExpect('cursor',3);await hsPress(16);await hsExpect('moves',1);
     await hsPress(2);await hsPress(2);await hsExpect('cursor',5);await hsPress(16);await hsExpect('event',4);
     assert.equal(await v('moves'),1);assert.equal(await v('refused'),1);assert.equal((await hsState()).bridges[5][2],0);
     assert.equal(await attr('qualified'),null,'a crossed attempt never qualifies an incomplete playable board');
     await proof('full-crossing-rejected-kana');await hsPress(1);await hsPress(1);await hsPress(32);await hsExpect('marks',0);
    }
   }
  }else if(mode.type==='catacomb'){
   assert.equal(await fossilRecord(),null,'full archive save has not been written');
   await host.focus();await tap(16,65);await fossil.expect('scene','select');await tap(16,65);await fossil.expect('scene','gallery');await fossil.expect('phase',0);
   assert.equal(await fossil.num('trial'),0);assert.equal(await fossil.num('level'),1);assert.equal(await fossil.num('wanted'),3);
   if(wins){
    await fossil.win();const best=await fossil.num('score');assert(best>0);assert.deepEqual(await fossilRecord(),{best,unlocked:2});
    await reach(async()=>((await saved())?.best??0)===best,'legitimate full archive scores update the best');
    await tap(16,65);await fossil.expect('level',2);await fossil.expect('phase',0);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await fossil.expect('scene','cover');await fossil.expect('unlocked',2);
     await host.focus();await tap(16,65);await fossil.expect('scene','select');await tap(2,65);await fossil.expect('stage',1);await tap(16,65);await fossil.expect('level',2);
    }
   }
  }else if(mode.type==='rift'){
   assert.equal(await riftRecord(),null,'full world save has not been written');
   await host.focus();await tap(16);await rift.expect('scene','select');await tap(16);await rift.expect('scene','gallery');await rift.expect('phase',0);
   assert.equal(await rift.get('trial'),0);assert.equal(await rift.get('level'),1);assert.equal(await rift.get('needed'),3);
   if(wins){
    await rift.win();const best=await rift.get('score');assert(best>0);assert.deepEqual(await riftRecord(),{best,unlocked:2});
    await reach(async()=>((await saved())?.best??0)===best,'fully cleared rift records the best');
    await tap(16);await rift.expect('level',2);await rift.expect('phase',0);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await rift.expect('scene','cover');await rift.expect('unlocked',2);
     await host.focus();await tap(16);await rift.expect('scene','select');await tap(2);await rift.expect('stage',1);await tap(16);await rift.expect('level',2);
    }
   }
  }else if(mode.type==='sirene'){
   assert.equal(await tideRecord(),null,'short does not save the full dive list');
   await host.focus();await tap(16);await tide.expect('scene','select');await tap(16);await tide.expect('scene','dive');await tide.expect('phase',0);
   assert.equal(await tide.get('trial'),0);assert.equal(await tide.get('level'),1);
   if(wins){
    await tide.win();const best=await tide.get('score');assert(best>0);assert.deepEqual(await tideRecord(),{best,unlocked:2});
    await reach(async()=>((await saved())?.best??0)===best,'scored bell clear stores full best');
    await tap(16);await tide.expect('level',2);await tide.expect('phase',0);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await tide.expect('scene','cover');await tide.expect('unlocked',2);
     await host.focus();await tap(16);await tide.expect('scene','select');await tap(2);await tide.expect('stage',1);await tap(16);await tide.expect('level',2);
    }
   }
  }else if(mode.type==='escaper'){
   assert.equal(await archiveMemory(),null,'trial never sets the full workshop shelf');
   await host.focus();await tap(16);await archiveExpect('phase',1);
   await tap(16);await archiveExpect('phase',2);await archiveExpect('stage',0);await archiveExpect('width',13);
   if(wins){
    await archiveWalk();await archiveExpect('phase',4);await archiveExpect('ordinary-opened',1);await archiveExpect('exit-opened',1);
    assert.equal(await archiveMemory(),'2');await reach(async()=>(await saved()).best>0,'real full-room clear records a score');
    const best=(await saved()).best;
    await tap(16);await archiveExpect('stage',1);await archiveExpect('phase',2);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await archiveExpect('phase',0);
     await host.focus();await tap(16);await archiveExpect('phase',1);await archiveExpect('unlocked',2);
     await tap(2);await archiveExpect('selected',1);await tap(16);await archiveExpect('stage',1);
     assert.equal((await saved()).best,best);
    }
   }
  }else if(mode.type==='fourlights'){
   assert.equal(await lightsRecord(),null,'short play never unlocks a full board');
   await host.focus();await tap(16);await reach(async()=>await attr('scene')==='select','full rune workshop list');
   await tap(16);await reach(async()=>await attr('scene')==='board'&&await attr('phase')==='0'&&await attr('rounds')==='5','actual five-round full workshop');
   assert.notEqual(await attr('hand'),lightsTrialHand,'first full workshop is distinct from short table');
   if(wins){
    await lights.play(true);const best=await v('score');assert(best>=300);assert.deepEqual(await saved(),{best});assert.deepEqual(await lightsRecord(),{best,unlocked:2});
    await tap(16);await reach(async()=>await attr('stage')==='1'&&await attr('phase')==='0','second independent full workshop unlocked');
    await proof('full-second-rune-workshop-kana');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    await act(card);await reach(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','unlocked second workshop persisted');
    await host.focus();await tap(16);await reach(async()=>await attr('scene')==='select','workshop list after reload');
    await tap(2);await tap(16);await reach(async()=>await attr('scene')==='board'&&await attr('stage')==='1'&&await attr('phase')==='0','persisted second full board reopens');
   }
  }else if(mode.type==='banana'){
   assert.equal(await bananaRecord(),null,'short balance has not written full progress');
   await host.focus();await tap(16);await reach(async()=>await attr('scene')==='select','full balance bench select');
   await tap(16);await reach(async()=>await attr('scene')==='work'&&await attr('phase')==='0'&&await attr('period')==='24','independent first full bench');
   assert.equal(await v('goal'),28);assert.equal(await v('arc-goal'),9);
   if(wins){
    await banana.drive({win:true});const best=await v('score');assert(best>=28);
    assert.deepEqual(await saved(),{best});assert.deepEqual(await bananaRecord(),{best,unlocked:2});
    await tap(16);await reach(async()=>await attr('stage')==='1'&&await attr('phase')==='0'&&await attr('period')==='22','next original bench opened');
    await proof('full-second-bench-kana');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    await act(card);await reach(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','persisted bench unlock');
    await host.focus();await tap(16);await reach(async()=>await attr('scene')==='select','full selection survives reload');
    await tap(2);await tap(16);await reach(async()=>await attr('scene')==='work'&&await attr('stage')==='1'&&await attr('phase')==='0','actual second bench reopens');
   }
  }else if(mode.type==='starvault'){
   assert.equal(await starvaultRecord(),null,'the short academy session did not write any full vault progression');
   await host.focus();await tap(16);await reach(async()=>await attr('scene')==='select','full vaulted menu');
   await tap(16);await reach(async()=>await attr('scene')==='arena'&&await attr('phase')==='0'&&await attr('rooms')==='6','six-room full dungeon loaded');
   assert.notEqual(await attr('tiles'),starTrialMap);
   assert.equal(await v('need'),3);assert.equal(await v('hp'),5);
   if(wins){
    await star.solve(true);const score=await v('score');assert.deepEqual(await saved(),{best:score});
    assert.deepEqual(await starvaultRecord(),{best:score,unlocked:2});
    await tap(16);await reach(async()=>await attr('stage')==='1'&&await attr('phase')==='0','second full vault opened');
    await proof('full-second-vault-kana');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    await act(card);await reach(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','full second vault unlock is persistent');
    await host.focus();await tap(16);await reach(async()=>await attr('scene')==='select','full selection after reload');
    await tap(2);await tap(16);await reach(async()=>await attr('scene')==='arena'&&await attr('stage')==='1'&&await attr('phase')==='0','saved second vault reopens');
   }
  }else if(mode.type==='buck'){
   assert.deepEqual(await buck.record(),activeTimeout?clockworkPacing:null);
   await host.focus();await tap(16);
   await reach(async()=>await buck.value('phase')===1,'first full clockwork shift starts');
   assert.equal(await buck.value('goal'),10,'first full shift has its own ten-signal goal');
   if(wins){
    await buck.answers(10);
    await reach(async()=>await buck.value('phase')===3,'actual full first shift clear');
    const score=await buck.value('score'),memory=await buck.record();
    assert.equal(memory.progress,1);assert.equal(memory.best[0],score);assert.deepEqual(await saved(),{best:score});
    await tap(16);
    await reach(async()=>await buck.value('stage')===1,'second clockwork shift starts');
    assert.equal(await buck.value('goal'),12);
    await proof('full-shift-two-kana');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await reach(async()=>await buck.value('phase')===0&&await buck.value('stage')===1,'full shift saved after reopening');
    assert.equal((await buck.record()).best[0],score);
   }
  }else if(mode.type==='microtd'){
   assert.equal(await microRecord(),null);
   await host.focus();await tap(16);await microPhase(1,'separate full Garden Lab layout');
   assert.equal(await v('stage'),0);assert.equal(await v('waves'),3);assert.equal(await v('funds'),12);
   if(wins){
    await microPress([16,16,2,2,2,2,8,8,16,16,2,2,2,2,16,16]);
    assert.equal(await v('plants'),3);
    await microPress(microRelease);
    for(let wave=1;wave<=3;wave++){
     await microPhase(wave===3?4:1,'complete independent garden wave '+wave);
     if(wave===1)await microPress([8,16,2,2,16]);
     if(wave===2)await microPress([4,4,4,1,16,16]);
     if(wave<3)await microPress(microRelease);
    }
    const score=await v('score'),data=JSON.parse(await microRecord());
    assert.equal(data.progress,1);assert.equal(data.best[0],score);assert.deepEqual(await saved(),{best:score});
    await tap(16);await microPhase(1,'next garden plays');
    assert.equal(await v('stage'),1);await proof('full-second-garden-kana');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await microPhase(0,'full garden cover after reload');assert.equal(await v('progress'),1);
    await host.focus();await tap(2);await tap(16);await microPhase(1,'reopened saved second garden');
    assert.equal(await v('stage'),1);
   }
  }else if(mode.type==='trolly'){
   assert.equal(await trollyMemory(),null);
   await host.focus();await tap(16);await trollyExpect('phase',1);
   await tap(16);await trollyExpect('phase',2);await trollyExpect('stage',0);
   assert.equal(await v('goal'),5);assert.equal(await v('chain-goal'),3,'full first route has independent delivery rules');
   if(wins){
    await collectCourier(()=>false);await trollyExpect('phase',4);
    assert.equal(await trollyMemory(),'2');
    await reach(async()=>(await saved()).best>0,'only full play records a score');
    const best=(await saved()).best;
    await tap(16);await trollyExpect('phase',2);await trollyExpect('stage',1);
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await trollyExpect('phase',0);
     await host.focus();await tap(16);await trollyExpect('phase',1);await trollyExpect('unlocked',2);
     await tap(2);await trollyExpect('selected',1);await tap(16);await trollyExpect('stage',1);
     assert.equal((await saved()).best,best);
    }
   }
  }else if(mode.type==='downdraft'){
   assert.equal(await shaft.record(),null);
   await host.focus();
   await shaft.launch();
   await shaft.expect('stage',0);await shaft.expect('lives',3);
   if(wins){
    await shaft.fullFirst();
    const score=await shaft.v('score'),record=await shaft.record();
    assert.equal(record.progress,1);assert.equal(record.best[0],score);
    assert.deepEqual(await saved(),{best:score},'only finishing the full shaft stores score in the encyclopedia');
    await shaft.launch();await shaft.expect('stage',1);await shaft.expect('lives',3);
    await proof('full-second-shaft-kana');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
    await shaft.expect('phase',0);await shaft.expect('progress',1);
    assert.equal((await shaft.record()).best[0],score);
    await host.focus();await shaft.tap(2);await shaft.expect('stage',1);
    await shaft.launch();await shaft.expect('stage',1);await shaft.expect('phase',1);
   }
  }else if(mode.type==='pixelportal'){
   assert.equal(await portalMemory(),null);
   await host.focus();await tap(16);await archExpect('phase',1);
   await tap(16);await archExpect('phase',2);await archExpect('stage',0);
   assert.notEqual(await v('feature'),pixelTrialFeature,'the full first lab and short have separate authored geometries');
   if(wins){
    await crossArch();assert.equal(await portalMemory(),'2');
    assert((await saved()).best>0,'only the full experience writes score');
    await tap(16);await archExpect('stage',1);await archExpect('phase',2);
    if(!touch){
     await crossArch({inverted:false});assert.equal(await portalMemory(),'3','real normal-gate laboratory unlocked the third room');
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
     await archExpect('phase',0);await host.focus();await tap(16);await archExpect('phase',1);await archExpect('unlocked',3);
     await tap(2);await tap(2);await archExpect('selected',2);await tap(16);await archExpect('stage',2);
    }
   }
  }else if(mode.type==='jelliboi'){
   assert.equal(await jellyMemory(),null,'short keeps the full current records untouched');
   assert.equal(await host.getAttribute('data-jl-embedded'),null,'archive mounts the independent full cabinet');
   await host.focus();await tap(16);await jellyExpect('phase',1);
   await tap(16);await jellyExpect('phase',2);await jellyExpect('course',0);await jellyExpect('form',0);
   if(wins){
    const develop=async(budAge,initialDive)=>{
     await jellyExpect('form',1);await jellyExpect('form',2);
     await reach(async()=>await v('age')>=budAge,'actual young bud develops the ability to pulse');
     await tap(2|32);await jellyExpect('qualified',true);await jellyExpect('form',3);
     const beforeDive=await v('y');await tap(16,initialDive);assert(await v('y')>beforeDive,'real dive on full approach');
    };
    await develop(36,64);
    if(!await swimTide(true,true)){
     assert.equal(await jellyMemory(),null,'an actual failed swim must not unlock another course');
     await tap(16);await jellyExpect('phase',2);await jellyExpect('form',0);
     await develop(48,50);await swimTide(false,true);
    }
    await jellyExpect('phase',4);assert.equal(await jellyMemory(),'2');assert((await saved()).best>0);
    if(touch){
     // Finish first, then intentionally request the native shelf using the real
     // touch button. Returning to the shelf never redefines a clear.
     await tap(32);await jellyExpect('phase',1);await jellyExpect('unlocked',2);
     assert.equal(await jellyMemory(),'2');await tap(2);await jellyExpect('selected',1);
    }
    await tap(16);await jellyExpect('phase',2);await jellyExpect('course',1);await jellyExpect('form',0);
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);await jellyExpect('phase',0);
    await host.focus();await tap(16);await jellyExpect('phase',1);await jellyExpect('unlocked',2);
    await tap(2);await jellyExpect('selected',1);await tap(16);await jellyExpect('phase',2);await jellyExpect('course',1);
   }
  }else if(mode.type==='octet'){
   assert.equal(await octetMemory(),null,'no inherited short-trial seed or garden state');
   await host.focus();await tap(16);await oct.expect('phase',1,'full garden shelf');
   await tap(16);await oct.expect('phase',2,'authored first full day/night field');
   assert.equal(await v('stage'),0);
   assert.notEqual(await attr('tiles'),octetTrialTiles,'first full field is not copied from the distinct short map');
   if(wins){
    await oct.solve();assert.equal(await octetMemory(),'2');assert((await saved()).best>0,'genuine full delivery records a best');
    await tap(16);await oct.expect('phase',2);await oct.expect('stage',1,'actual second full field');
    if(!touch){
     await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
     await oct.expect('phase',0,'full title after reopening');await host.focus();await tap(16);await oct.expect('phase',1);
     await oct.expect('unlocked',2,'second field saved across reload');
     await tap(2);await oct.expect('selected',1);await tap(16);await oct.expect('phase',2);await oct.expect('stage',1);
    }
   }
  }else if(mode.type==='lagunita'){
   assert.deepEqual(await lakeshoreMemory(),[null,null]);
   await host.focus();await tap(16);
   await reach(async()=>await lake.attr('phase')==='2'&&await lake.n('stage')===0,'first full Lakeshore district');
   assert.equal(await lake.n('goal'),8,'first full district differs from the six-resident Rush goal');
   await lake.solve();
   const [written,record]=await lakeshoreMemory();
   assert.equal(written,'1');assert(JSON.parse(record)['0']>0,'first full district retains its genuine time');
   assert((await saved()).best>0,'only full play sets encyclopedia best');
   await reach(async()=>await lake.attr('phase')==='2'&&await lake.n('stage')===1,'actual second full district');
   await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
   await reach(async()=>await lake.attr('phase')==='0','actual loaded Lakeshore full cover after reload');
   await host.focus();await tap(16);
   await reach(async()=>await lake.attr('phase')==='2'&&await lake.n('stage')===1,'resume of district two after full reload');
  }else if(mode.type==='undertow'){
   await host.focus();await tap(16);await reach(async()=>await attr('scene')==='select','full canal selection');
   await tap(16);await reach(async()=>await attr('scene')==='board'&&await attr('phase')==='0'&&await attr('limit')==='13','new first full canal board');
   assert.equal(await undertowState(),null);
   if(wins){
    // A real provisional move can be undone without leaving the changed unit position in the board.
    const units=await attr('units');await runUndertow([5,2,5]);
    await reach(async()=>await attr('phase')==='2','full canal action menu');
    assert.notEqual(await attr('units'),units);await runUndertow([6,6]);
    assert.equal(await attr('phase'),'0');assert.equal(await attr('units'),units);
    await runUndertow(undertowFull.tape);
    await reach(async()=>await attr('phase')==='5'&&await attr('unlocked')==='2','full first canal solved and second unlocked');
    assert.deepEqual(await undertowState(),{unlocked:2,best:undertowFull.score});
    assert.deepEqual(await saved(),{best:undertowFull.score});
    await tap(16);await reach(async()=>await attr('stage')==='1'&&await attr('phase')==='0','second independent full canal');
    await proof('full-second-canal-kana');
    await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
    await act(card);await reach(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','second canal still unlocked on reload');
    await host.focus();await tap(16);await reach(async()=>await attr('scene')==='select','persisted canal selection');
    await tap(2);assert.equal(await v('stage'),1);
    await tap(16);await reach(async()=>await attr('scene')==='board'&&await attr('stage')==='1'&&await attr('phase')==='0','saved second canyon opens');
   }
  }else if(mode.type==='tackle'){
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),tackleSave),null,'the independent full fishing journal has no trial captures');
   await host.focus();await tap(16);await castTackle();await reelTackle();
   assert.equal(await v('mask'),1);assert.equal(await v('unlocked'),2);
   const state=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),tackleSave);
   assert.equal(state.unlocked,2);assert.equal(state.mask,1);assert.equal(state.records.filter(Boolean).length,1);assert(state.records[0]>0);
   assert((await saved()).best>0,'full fishing score is distinct from the short trial discovery');
   await tap(16);await reach(async()=>await attr('phase')==='1','return from a full catch to the dock');
   await tap(2);await reach(async()=>await v('water')===1,'the newly unlocked second full fishing location');
  }else if(mode.type==='jumpboy'){
   await reach(async()=>await attr('scene')==='cover','fully loaded full Jump Boy title');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),jumpSave),null);
   await host.focus();
   await tap(16);await reach(async()=>await attr('scene')==='select','full Moon-Spring course selection');
   await tap(16);await reach(async()=>await attr('scene')==='jump'&&await attr('phase')==='0','full first Moon-Spring course');
   assert.equal(await attr('lives'),'3','full circuit has authentic three-life retry path');
   if(wins){
    const route=winJump(jumpRules,0,false,await v('ticks'));
    await playJump(route);
    await reach(async()=>await attr('phase')==='2','full Moon-Spring actual key won');
    assert.equal(await attr('runes'),'10');
    assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),jumpSave),{unlocked:2,best:route.score,cleared:false});
    assert.deepEqual(await saved(),{best:route.score});
    // The last solved frame can still contain a held shot; acknowledge the physical
    // release on two 30 Hz frames before treating A as a separate menu press.
    await p.clock.runFor(80);
    await tap(16);await reach(async()=>await attr('stage')==='1'&&await attr('phase')==='0','the actual second Moon-Spring course unlock');
   }
  }else if(mode.type==='dazzle'){
   assert.deepEqual(await dazzleMemory(),[null,null]);
   await host.focus();await tap(16);await reach(async()=>await v('phase')===2&&await v('stage')===0,'full Dazzle first original route');
   await clearDazzle(true);
   const [fullSaved,records]=await dazzleMemory();
   assert.equal(fullSaved,'1');assert(JSON.parse(records)['0']>0,'full run has a separate genuine record');
   assert((await saved()).best>0,'only full play updates the encyclopedia best score');
   await reach(async()=>await v('phase')===2&&await v('stage')===1,'full Dazzle second course');
   await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);await act(card);
   await reach(async()=>await attr('phase')==='0','return to the real loaded full Dazzle title');
   await host.focus();await tap(16);await reach(async()=>await v('phase')===2&&await v('stage')===1,'full Dazzle resumes after a page reload');
  }else if(mode.type==='peg'){
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),pegKey),null);
   await tap(16);await reach(async()=>await v('phase')===1,'read the original A instructions');
   await tap(32);await reach(async()=>await v('phase')===2&&await v('stage')===0,'full first original layout');
   assert.equal(await v('pegs'),4,'full board is distinct from the three-peg trial');
   await pegJump(26,24,1);await pegJump(17,31,2);
   await tap(32);await reach(async()=>await v('moves')===1&&await v('cursor')===17,'undo from full board depth two');
   await pegJump(17,31,2);await pegJump(38,24,3);
   await reach(async()=>await v('phase')===3&&await v('pegs')===1,'full board one peg remains in center');
   assert((await saved()).best>0,'full board score is separate from trial eligibility');
   await reach(async()=>await v('phase')===2&&await v('stage')===1,'full second board automatically opens');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),pegKey),'1');
  }else if(mode.type==='specimen'){
   const trialVersion=await p.evaluate(k=>localStorage.getItem(k),specimenKey);assert.equal(trialVersion,null);
   await tap(16);await reach(async()=>await v('phase')===1,'full first Specimen Lab board');
   for(const [i,dir] of [1,8,2,4].entries()){await tap(dir);await reach(async()=>await v('moves')===i+1,'full specimen movement '+i);}
   await reach(async()=>await v('phase')===2&&await v('docks')===3,'true full board clear');
   assert((await saved()).best>0,'full score is independent of a trial');
   await reach(async()=>await v('phase')===1&&await v('stage')===1,'second full board automatically opens');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),specimenKey),'1');
  }else if(mode.type==='incher'){
   await tap(16);await reach(async()=>await attr('scene')==='select','full greenhouse floor selection');
   await tap(16);await reach(async()=>await attr('scene')==='board'&&await v('phase')===0,'full first greenhouse board');
   assert.equal(await v('lives'),3,'full cabinet uses the independently running three-worm edition');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),incherKey),null);
   if(wins){
    const score=await walkIncher(incherFull,0);
    const greenhouse=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),incherKey);
    assert.deepEqual(greenhouse,{unlocked:2,best:score});assert.deepEqual(await saved(),{best:score});
    await tap(16);await reach(async()=>await v('floor')===1&&await v('phase')===0,'full second independently authored greenhouse floor unlocked');
   }
  }else if(mode.type==='stellar'){
   await tap(16);await reach(async()=>await attr('page')==='dock','full Stellar dock and four sector selection');
   await tap(16);await reach(async()=>await attr('page')==='flight'&&await v('phase')===0,'full first Stellar flight');
   if(!touch){
    const score=await flyStellar(false);
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),stellarKey),'2');assert.deepEqual(await saved(),{best:score});
    await tap(16);await reach(async()=>await v('sector')===1&&await v('phase')===0,'second Stellar sector is really unlocked');
   }else{
    const freeze=await hold(16);await stellarTicks(1);await freeze();await reach(async()=>await v('frozen')===1,'real Time Stop in full Stellar');
    const world=await v('world'),x=await v('x'),go=await hold(2);await stellarTicks(9);await go();
    assert.equal(await v('world'),world,'full world stays frozen');assert.equal(await v('x'),x+9,'full ship keeps moving');
   }
  }else if(mode.type==='packer'){
   await tap(16);await reach(async()=>await attr('page')==='route','full sleigh route list');
   await tap(16);await reach(async()=>await attr('page')==='level'&&await v('phase')===0,'full first Packer board');
   await packerStart();await packerFinish();
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),packerKey),'2');assert.deepEqual(await saved(),{best:1});
   await tap(16);await reach(async()=>await v('stage')===1&&await v('phase')===0,'second independent full board unlocked');
  }else if(mode.type==='hockey'){
   await tap(16);await reach(async()=>await attr('page')==='courts','full four-court selection');
   await tap(16);await hockeyFaceoff(true);
   await reach(async()=>await v('goals')===1,'full standalone first bank shot');
   assert.equal(await v('phase'),0,'one goal does not finish a four-point match');
  }else if(mode.type==='knight'){
   await tap(16);await reach(async()=>await v('phase')===1,'full Knight Move route select');
   await tap(16);await reach(async()=>await v('phase')===2,'full first Knight Move route');
   await reach(async()=>await v('phase')===3,'full edition live jump');
   await tap(32);await reach(async()=>await v('beacons')===1,'full edition first landing');
   await reach(async()=>await v('wait')===0,'full edition landing ready');
   await tap(2);await reach(async()=>await v('tx')===2&&await v('ty')===0,'full edition second diamond selected');
   await tap(32);await reach(async()=>await v('phase')===5&&await v('outcome')===1,'full edition actual clear');
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:knight-move:v1')),'2');
   assert.deepEqual(await saved(),{best:1});
   await tap(16);await reach(async()=>await v('stage')===1&&await v('phase')===2,'next original route unlocked');
  }else if(mode.type==='floor'){
   await tap(16);await reach(async()=>await v('phase')===1,'full FloorFall shelf');
   await tap(16);await reach(async()=>await v('phase')===2,'full original first board');
   assert.equal(await v('x'),1,'independent full board');
   for(const [i,dir] of [2,2,2,8,1].entries()){await tap(dir);await reach(async()=>await v('moves')===i+1,'full board movement '+i);}
   await reach(async()=>await v('phase')===3&&await v('lit')===2,'first original board solved');
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:floor-fall:v1')),'2');
   assert((await saved()).best>0,'full score is written independently of Rush discovery');
   await tap(16);await reach(async()=>await v('stage')===1&&await v('phase')===2,'next full board unlocked');
  }else if(mode.type==='ring'){
   await tap(16);await reach(async()=>await v('phase')===1,'full Ring Puzzle selection');
   await tap(16);await reach(async()=>await v('phase')===2&&await v('side')===4,'full 4×4 rather than the Rush 3×3');
   await ringTurn(1);
   await reach(async()=>await v('phase')===3&&await v('outcome')===1,'actual full first-stage solve');
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:ring-puzzle:v1')),'2');
   assert((await saved()).best>0,'full-edition score is recorded separately from trial discovery');
   await tap(16);await reach(async()=>await v('stage')===1&&await v('phase')===2,'full second stage unlocked');
  }else{
   await tap(16);await reach(async()=>await v('phase')===1,'full native circuit select');
   await tap(16);await reach(async()=>await v('phase')===2,'full live circuit');
  }
  await proof('full-kana');
  await act(p.locator('[data-asr-library-back]'));await card.waitFor();assert.equal(await card.isDisabled(),false);
  assert.deepEqual(errors,[]);
  await cdp?.detach();await p.close();
  console.log('PASS',mode.type,width,height,wins?'natural Rush win, reload, persistent discovery, full native path':'natural Rush miss, reload, persistent discovery, full native path');
 }
}finally{
 await browser?.close();await vite?.close();if(wroteFixture)await rm(fixture,{force:true});
}
