import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {batch141Modes} from './fixtures/rush-141-batch.mjs';
import {EXPECTED_RUSH_SHELVES} from './fixtures/pocket-native-expectations.mjs';

const expectedGoals={
  "skybridge": [
    "荷札を2つ読み取り、76点で完走しよう。",
    "Scan both parcel tags and finish with 76 points.",
    "にふだを 2つ よんで、76てんで かんそうしよう。"
  ],
  "wordspecimens": [
    "ちがう長さのことばを2つ作ろう。",
    "Make two words of different lengths.",
    "ちがう ながさの ことばを ふたつ つくろう。"
  ],
  "komorebiclinic": [
    "必要なケアをして、みんなを休憩所へ送り出そう。",
    "Help each guest get some rest.",
    "あった てあてで、みんなを やすませよう。"
  ],
  "gearrescue": [
    "修復光を2回届けよう。",
    "Land two repair pulses.",
    "しゅうりの ひかりを 2かい とどけよう。"
  ]
};
const only=process.env.POCKET_NATURAL_ONLY;
const modes=only?batch141Modes.filter(m=>m.type===only):batch141Modes;
assert(modes.length>0,'the independent new mode fixture must be present');
const laterKeys=new Set(["yard/pocket-windtunnel-weather-courier","gym/pocket-wall-glow-skating","lab/pocket-display-shelf","lab/pocket-waterlab-pulse-line","lab/pocket-microcheckers-crown-path","yard/pocket-single-ennead-starcard","yard/pocket-love-rush-heart-courier","lab/pocket-cyber-symbol-grid","lab/pocket-tres-number-tile-merge","yard/pocket-obs-pulse-reversal","yard/pocket-bridge-builder-skyway","yard/pocket-keykat-it-uptime-desk","lab/pocket-leword-vocabulary","lab/pocket-tictaccurly-star-lines","yard/pocket-bounce-gravity-observatory","lab/pocket-crate-terrace-workshop","lab/pocket-pipes-starlight-conduit","gym/pocket-lift-pulse-relay","lab/pocket-nightlight-inspection","lab/pocket-crystal-drift","lab/pocket-prism-ball-lab","lab/pocket-newblocks-atelier-rows","yard/pocket-seed-train-observatory","lab/pocket-keyway-archive","yard/pocket-dewdrop-colony","lab/pocket-microcity-campus-grid","yard/pocket-lantern-shelter","lab/pocket-seed-bounce-rescue","roof/pocket-jumping-jack-windgate","lab/pocket-prism-cargo-path","yard/pocket-sky-harvest","yard/pocket-tri-form-relay","yard/pocket-banana-reaper-orchard-bell","yard/pocket-radical-gear-workshop","lab/pocket-alignment-twinstone","lab/pocket-shape-rotation-atelier","lab/pocket-star-sigil-atelier","lab/pocket-size-matters-area-studio","roof/pocket-observatory-balloon","lab/pocket-panfish-observation-tank","yard/pocket-elastic-wheel-lab","roof/pocket-pin-climb-rotary-anchor","lab/pocket-dot-count-mosaic","roof/pocket-swing-cloud-relay","yard/pocket-klein-corridor-trail","lab/pocket-timed-signal-junction","lab/pocket-knight-caravan-crossing","lab/pocket-symmetry-ring-workshop","lab/pocket-dividing-pond-lab","yard/pocket-five-path-blockade","lab/pocket-stair-carry-workshop","yard/pocket-wind-sway-tower-lab","yard/pocket-bit-signal-survey","lab/pocket-dice-stack-archive","yard/pocket-specimen-hoist-workshop","yard/pocket-star-assembly-survey","lab/pocket-soil-link-survey","yard/pocket-restoring-floor-courier","yard/pocket-foliage-observation-album","yard/pocket-trolley-brake-trial","yard/pocket-stack-leap-relay","lab/pocket-hidden-glimmer-survey","lab/pocket-quick-buzz-quiz-meet","lab/pocket-forked-field-notebook","gym/pocket-air-tag-relay","yard/pocket-wall-latch-survey","lab/pocket-two-stage-lab-contest","lab/pocket-perimeter-envelope-archive","lab/pocket-instruction-sorting-desk","yard/pocket-drifting-footbridge-relay","lab/pocket-reopening-corridor-survey","yard/pocket-misfiled-specimen-recovery","lab/pocket-three-line-marker-court","lab/pocket-falling-twin-cluster-lab","lab/pocket-linked-notch-record-race","lab/pocket-hidden-shape-match"]);
const known=Object.values(EXPECTED_RUSH_SHELVES).flat().filter(k=>!laterKeys.has(k));
const newKeys=new Set(batch141Modes.map(m=>m.id));
const prior=known.filter(k=>!newKeys.has(k));
assert.equal(prior.length,137,'preserve every old entry in a configured archive');
const capture=process.env.QA_OUTPUT;if(capture)await mkdir(capture,{recursive:true});
const P='/rush-jikkuri-141-proof',cache=await mkdtemp(join(tmpdir(),'rush-jikkuri-141-'));
const saveKey='learning-rogue:licensed-pocket-wave:v1';
const vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:cache,logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 define:{'import.meta.env.BASE_URL':JSON.stringify('/')},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'exact-current-rush',configureServer(server){server.middlewares.use(P,async(_req,res)=>{
  res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml(P,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/after-school-rush.tsx"></script>'));
 });}}]});
let browser;
try{
 await vite.listen();const base='http://127.0.0.1:'+vite.httpServer.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const spireSource=await readFile(new URL('../src/mini-games/after-school-rush/pocket/spire/spireEntry.ts',import.meta.url),'utf8');
 const spireKey=spireSource.match(/learning-rogue:[a-z-]+:v1/)?.[0];assert(spireKey);
 for(const mode of modes)for(const win of [true,false]){
  // Seed only previous archive visits so exactly the target remains locked.
  const touch=win,width=touch?390:1280,height=touch?844:800;
  const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch});
  const page=await context.newPage(),errors=[],pulls=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{const u=new URL(r.url());if(u.pathname.endsWith('.wasm'))pulls.push(u.pathname+u.search);});
  await page.addInitScript(({ids,id,saveKey,spireKey,prior})=>{
   if(!sessionStorage.getItem('rush-proof-seeded')){
    localStorage.setItem(saveKey,JSON.stringify({v:1,entries:Object.fromEntries(ids.filter(k=>k!==id&&k!=='roof/hopper-spire-pilot').map((k,i)=>[k,{best:prior.includes(k)?(11+i):0}]))}));
    localStorage.setItem(spireKey,JSON.stringify({encountered:true,best:73,v:1}));sessionStorage.setItem('rush-proof-seeded','1');
   }
  },{ids:Object.values(EXPECTED_RUSH_SHELVES).flat(),id:mode.id,saveKey,spireKey,prior});
  await page.clock.install({time:new Date('2026-12-02T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-02T00:00:02Z'));
  await page.goto(base+P+'?lang='+(win?'HIRAGANA':'JAPANESE'),{waitUntil:'domcontentloaded',timeout:90_000});
  const tap=async loc=>touch?loc.tap():loc.click();
  await tap(page.locator('[data-asr-open-start]'));
  await tap(page.locator('[data-asr-mode-choice="jikkuri"]'));
  assert.equal(await page.locator('[data-asr-unseen]').getAttribute('data-asr-unseen'),'1');
  await tap(page.locator('[data-asr-start-mode="jikkuri"]'));
  const advance=ms=>page.clock.runFor(ms);
  const reach=async(fn,msg)=>{for(let t=0;t<150;t++){if(await fn())return;await advance(26);}throw Error(mode.type+' missing '+msg);};
  const has=loc=>loc.count().then(Boolean);
  await reach(()=>has(page.locator('[data-asr-screen="play"][data-asr-mode="jikkuri"]')),'ordinary setup selected genuine Jikkuri play');
  assert.equal(await page.locator('[data-asr-entry]').getAttribute('data-asr-entry'),mode.id);
  assert.equal(await page.locator('[data-asr-clock]').count(),0);await page.locator('[data-asr-untimed]').waitFor();
  const host=page.locator(mode.shell);await host.waitFor();
  const expected=expectedGoals[mode.type][win?2:0];
  assert.equal(await page.locator('[data-asr-objective="'+mode.id+'"]').textContent(),expected);
  const takeLegacy=()=>page.evaluate(([saveKey,spireKey,keys])=>{const b=JSON.parse(localStorage.getItem(saveKey));return {cabinet:Object.fromEntries(keys.map(k=>[k,b.entries[k]])),hopper:JSON.parse(localStorage.getItem(spireKey))};},[saveKey,spireKey,prior.filter(k=>k!=='roof/hopper-spire-pilot')]);
  const legacy=await takeLegacy();
  const cdp=touch?await context.newCDPSession(page):null;
  const hold=async mask=>{
   const masks=Object.keys(mode.keys).map(Number).filter(n=>mask&n);
   if(!touch){await host.focus();for(const k of masks)await page.keyboard.down(mode.keys[k]);return async()=>{for(const k of [...masks].reverse())await page.keyboard.up(mode.keys[k]);};}
   const points=[];
   for(const k of masks){
    const button=host.locator('['+mode.control+'="'+(mode.controlValues?.[k]??k)+'"]'),box=await button.boundingBox();
    assert(box&&box.width>=44&&box.height>=44,'actual accessible physical key '+mode.type+':'+k);
    assert(await button.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:k});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const g=mode.driver({host,hold,reach,advance,page,touch});
  await g.want('scene','field');await mode.ready(g);await mode.quiet(g);
  const nativeFile='/arcade/'+mode.id.split('/pocket-')[1]+'/'+(mode.core??'core.wasm');
  assert(pulls.includes(nativeFile),'fresh title gets its new clock-compatible native URL without a legacy alias');
  const record=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),mode.save);
  const discovered=()=>page.evaluate(([k,id])=>JSON.parse(localStorage.getItem(k)).entries[id]??null,[saveKey,mode.id]);
  const playAt=await page.evaluate(()=>performance.now()),past=Math.max(17_100,(mode.shortMs??12_000)+4_100);
  assert.equal(await record(),null);assert.equal(await discovered(),null);
  if(win){
   if(mode.lateHold)await mode.lateHold(g);else await advance(mode.lateMs??43_000);
   await g.want('phase',0);await mode.quiet(g);
   assert.equal(await page.locator('[data-asr-clock]').count(),0);
   assert(await has(page.locator('[data-asr-untimed]')));
   assert.equal(await discovered(),null);assert.equal(await record(),null);
   if(capture)await page.screenshot({path:join(capture,mode.type+'-actual-untimed-cabinet.png')});
   if(mode.lateWin)await mode.lateWin(g);else await mode.play(g,8);
  }else await mode.fail(g);
  await reach(()=>has(page.locator('[data-outcome="'+(win?'clear':'mistake')+'"]')),'genuine '+(win?'clear':'native loss')+' shown by the Jikkuri host');
  await g.want('phase',win?1:2);if(mode.cut)await g.want(mode.cut,0);
  if(win){
   const ms=await page.evaluate(()=>performance.now())-playAt;
   assert(ms>past);await reach(async()=>Number.isFinite((await discovered())?.best),'genuine play discovered the full game');
  }else assert.equal(await discovered(),null);
  assert.equal(await record(),null,'Jikkuri does not change complete-cabinet progress');
  assert.deepEqual(await takeLegacy(),legacy,'all previous 137 records retain their scores and membership');
  assert.deepEqual(errors,[]);
  if(capture)await page.screenshot({path:join(capture,mode.type+(win?'-actual-delayed-clear.png':'-real-native-failure.png'))});
  console.log('PASS '+mode.titleDisplay+' '+(win?'actual no-clock touch clear past its ordinary deadline; game discovered':'true intrinsic keyboard loss, no false discovery'));
  await context.close();
 }
}finally{await browser?.close();await vite.close();await rm(cache,{recursive:true,force:true});}
