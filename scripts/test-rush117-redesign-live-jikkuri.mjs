import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {root,label,receipt,approvedSite,collect,confirmSeen,thumbnail} from './rush117-redesign-live-shared.mjs';
import {openRushLauncher,chooseRushProblems} from './fixtures/rush-title-navigation.mjs';
import {wordDriver,wordKeys,wordSave} from './fixtures/word-window-archive-rush-driver.mjs';
import {wordRiddles} from './fixtures/word-window-riddles.mjs';
import {marbleDriver,marbleKeys} from './fixtures/sunbeam-marble-works-rush-driver.mjs';
const wave='learning-rogue:licensed-pocket-wave:v1',legacy='learning-rogue:after-school-rush:best:v1',spire='roof/hopper-spire-pilot',spireKey='learning-rogue:hopper-spire:v1',word='lab/pocket-word-window-archive',marble='lab/pocket-sunbeam-marble-works',old='gym/pocket-breakout-v',removed='yard/pocket-dusk-span-relay',bad='lab/pocket-glaze-stamp-guild';
const output=process.env.QA_OUTPUT;await mkdir(output,{recursive:true});
const approved=await approvedSite(),pkg=await build({stdin:{contents:"export {pocketList,pocketRound} from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {pocketList,pocketRound}=await import('data:text/javascript;base64,'+Buffer.from(pkg.outputFiles[0].text).toString('base64'));
const ids=pocketList().map(r=>r.key).sort();assert.equal(ids.length,117);assert.equal(new Set(ids).size,117);assert.deepEqual(ids,Object.keys(receipt.thumbs).sort());assert(!ids.includes(removed));assert(ids.every(k=>!/hd[-_]?2d/i.test(k)));
const wordSeed=Array.from({length:500},(_,i)=>i).find(i=>pocketRound(i,1,'puzzle').key===word);assert(Number.isInteger(wordSeed),'real seeded opening of old timed Rush');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
const details={site:label,root:root.href,roster:ids.length,title:[],gallery:null,ready:[],jikkuri:{},ordinary:{},loss:{}};
const touch=label==='branded';
const hostSel='.asr-native-cabinet',frameSel='main.asr-root';
async function make(discoverable,dirty=false){
 const context=await browser.newContext({viewport:touch?{width:844,height:390}:{width:1280,height:800},isMobile:touch,hasTouch:touch,locale:'ja-JP',reducedMotion:'reduce',serviceWorkers:'block'});
 await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===root.origin?route.continue():route.abort());
 const previous=Object.fromEntries(ids.filter(k=>k!==spire&&!discoverable.includes(k)).map(k=>[k,{best:7}]));
 if(dirty){previous[old]={best:7,legacyMetadata:true};previous[bad]={best:"invalid"};previous[removed]={best:321};}
 await context.addInitScript(({wave,legacy,spireKey,previous})=>{
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   if(!localStorage.getItem(wave))localStorage.setItem(wave,JSON.stringify({v:1,entries:previous}));
   if(!localStorage.getItem(legacy))localStorage.setItem(legacy,'789');
   if(!localStorage.getItem(spireKey))localStorage.setItem(spireKey,JSON.stringify({v:1,best:7,encountered:true}));
 },{wave,legacy,spireKey,previous});
 const page=await context.newPage(),seen=collect(page,approved),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const cdp=touch?await context.newCDPSession(page):null,act=l=>touch?l.tap():l.click();
 page.setDefaultTimeout(22_000);
 const snap=name=>page.screenshot({path:join(output,label+'-'+name+'.png'),animations:'disabled',timeout:15_000});
 const launch=async()=>{
  const link=new URL(root);link.searchParams.set('_proof',receipt.release.slice(0,12));
  await page.goto(link.href,{waitUntil:'domcontentloaded',timeout:90000});
  await page.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
  await openRushLauncher(page,act);await act(page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]'));await chooseRushProblems(page,act);
  await page.locator('.asr-rush-home').waitFor();
 };
 const clock=ms=>page.clock.runFor(ms);
 const reach=async(fn,which,cap=240)=>{for(let i=0;i<cap;i++){if(await fn())return;await clock(24);if(i%10===0)await sleep(16);}throw Error('Never reached '+which+' ('+root.href+')');};
 const start=async(mode,seed)=>{
  await act(page.locator('[data-asr-open-start]'));
  assert.equal(await page.locator('[data-asr-mode-choice]').count(),2);
  await act(page.locator('[data-asr-mode-choice="'+mode+'"]'));
  assert.equal(await page.locator('[data-asr-mode-choice="'+mode+'"]').getAttribute('aria-pressed'),'true');
  if(typeof seed==='number')await page.evaluate(seed=>{window.__restoreQA=Math.random;Math.random=()=>seed/2**32;},seed);
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await act(page.locator('[data-pocket-stage="puzzle"]'));
  if(typeof seed==='number')await page.evaluate(()=>{Math.random=window.__restoreQA;delete window.__restoreQA;});
  const r=page.locator(hostSel),active=await r.getAttribute('data-asr-entry');
  assert.equal(await r.getAttribute('data-asr-phase'),'ready');
  assert.equal(await page.locator(frameSel).getAttribute('data-asr-mode'),mode);
  const proof=await thumbnail(r.locator('.asr-round-showcase img.asr-game-thumb'),active);details.ready.push({mode,...proof});
  await snap('ready-'+mode+(mode==='jikkuri'?'-'+active.split('/').at(-1):''));
  await reach(async()=>await r.getAttribute('data-asr-phase')==='play','real play');
  return active;
 };
 const hold=async(host,attr,keys,mask)=>{
  const bits=Object.keys(keys).map(Number).filter(n=>mask&n);
  if(!cdp){for(const n of bits)await page.keyboard.down(keys[n]);return async()=>{for(const n of bits.toReversed())await page.keyboard.up(keys[n]);};}
  const points=[];
  for(const n of bits){const node=host.locator('[data-'+attr+'-control="'+n+'"]'),b=await node.boundingBox();
   assert(b&&b.width>=43.95&&b.height>=43.95,'real cabinet hit area');
   assert(await node.evaluate(el=>{const b=el.getBoundingClientRect();return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}));
   points.push({id:n,x:b.x+b.width/2,y:b.y+b.height/2});
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 const playWord=()=>{const host=page.locator('.word-window-archive');return {host,d:wordDriver({host,hold:m=>hold(host,'word',wordKeys,m),reach,advance:clock})};};
 const playMarble=()=>{const host=page.locator('.sunbeam-marble-works');return {host,d:marbleDriver({host,hold:m=>hold(host,'marble',marbleKeys,m),reach,advance:clock})};};
 const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'{}'),wave);
 const best=()=>page.evaluate(key=>localStorage.getItem(key),legacy);
 const rawWordSave=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),wordSave);
 const lib=()=>act(page.getByRole('button',{name:'図鑑',exact:true}));
 const close=async()=>{assert.deepEqual(errors,[]);await cdp?.detach();await context.close();};
 return {page,seen,act,snap,launch,clock,reach,start,playWord,playMarble,read,best,rawWordSave,lib,close};
}
try{
 {
  const c=await make([word],true),{page,act,snap,launch,read,lib}=c;
  let selections=[];
  async function observedTitle(){
   const row=page.locator('[data-rush-title-shot]'),a=await row.evaluateAll(els=>els.map(el=>el.getAttribute('data-rush-title-shot')));
   assert.equal(a.length,32);assert.equal(new Set(a).size,32);assert(a.every(k=>ids.includes(k)));
   const first=row.first();await first.scrollIntoViewIfNeeded();const key=await first.getAttribute('data-rush-title-shot');
   return {a,sample:await thumbnail(first.locator('img'),key)};
  }
  await launch();
  const home=await observedTitle();details.title.push(home);selections.push(home.a);await snap('title-fresh-a');
  await launch();const fresh=await observedTitle();details.title.push(fresh);selections.push(fresh.a);await snap('title-fresh-b');
  assert.notDeepEqual(selections[0],selections[1],'remounting title draws fresh real games');
  await lib();
  const roster=await page.locator('[data-asr-library-entry]').evaluateAll(ns=>ns.map(el=>el.getAttribute('data-asr-library-entry')).sort());assert.deepEqual(roster,ids);
  const tile=page.locator('[data-asr-library-entry="'+old+'"]');await tile.scrollIntoViewIfNeeded();assert(await tile.isEnabled());
  details.gallery=await thumbnail(tile.locator('img.asr-game-thumb'),old);
  assert(await page.locator('[data-asr-library-entry="'+word+'"]').isDisabled());
  const stored=await read();assert.equal(stored.entries[old].legacyMetadata,true,'screen reads old score but does not write automatically');
  await snap('actual-gallery');await c.close();
 }
 {
  // Real untouched ordinary game keeps the deadline and uses the standard kernel URL.
  const c=await make([word]);await c.launch();assert.equal(await c.start('rush',wordSeed),word);
  const timer=c.page.locator('[data-asr-clock]'),meter=timer.locator('meter');
  assert(await timer.isVisible());let before=+await meter.getAttribute('value');assert(before>0);
  await c.clock(350);let next=+await meter.getAttribute('value');assert(next<before&&next>0);
  await c.reach(()=>c.page.locator('.word-window-archive canvas').isVisible(),'ordinary core');
  await c.clock(Math.max(0,Math.floor(+await meter.getAttribute('value'))-270));
  await c.reach(()=>c.page.locator('.asr-verdict[data-outcome=time]').isVisible(),'ordinary actual countdown expires',110);
  assert.equal((await c.read()).entries[word],undefined);
  const seen=await confirmSeen(c.seen,approved,/\/arcade\/word-window-archive\/core\.wasm$/);
  assert(Object.keys(seen).every(k=>!k.includes('?rush-core=')));
  details.ordinary={before,next,outcome:'time',seen};await c.snap('ordinary-real-timeout');await c.close();
 }
 {
  // All other valid puzzle saves plus an invalid pre-existing save: the only true missing
  // entries are Word and Glaze. Leave Glaze marked valid for gameplay; use invalid known
  // action save to show normalization without altering puzzle targeting.
  const c=await make([word],false),{page,act,launch,reach,clock,snap,read,rawWordSave}=c;
  await launch();
  await page.evaluate(({wave,old,removed})=>{
   const v=JSON.parse(localStorage.getItem(wave));
   v.entries[old]={best:7,legacyMetadata:true};v.entries[removed]={best:901};
   v.entries['gym/pocket-arcane-panel-bowl']={best:'invalid'};localStorage.setItem(wave,JSON.stringify(v));
  },{wave,old,removed});
  await launch();assert.equal(await c.start('jikkuri'),word,'already discovered puzzle cabinets were not drawn');
  const {host,d}=c.playWord();await host.focus();await d.want('phase',0);await d.want('left',0);
  await clock(31_000);await d.want('phase',0);await d.want('left',0);
  assert.equal(await page.locator(frameSel).getAttribute('data-asr-screen'),'play');
  assert.equal(await page.locator('[data-asr-clock]').count(),0);assert(await page.locator('[data-asr-untimed]').isVisible());
  assert.equal((await read()).entries[word],undefined);await snap('jikkuri-still-active-after-31s');
  const guess=wordRiddles[8].answer;await d.guess(guess[0]);await d.want('revealed',9);await d.guess(guess[1]);await d.want('revealed',11);assert.equal((await read()).entries[word],undefined);
  await d.guess(guess[2]);await reach(()=>page.locator('.asr-verdict[data-outcome=clear]').isVisible(),'real complete answer after no limit');
  assert.deepEqual((await read()).entries[word],{best:0});assert.equal(await rawWordSave(),null);
  assert.deepEqual((await read()).entries[old],{best:7});assert.equal((await read()).entries[removed],undefined);
  assert.equal((await read()).entries['gym/pocket-arcane-panel-bowl'],undefined);
  assert.equal(await c.best(),'789');
  const timed=await confirmSeen(c.seen,approved,/\/arcade\/word-window-archive\/core\.wasm$/);
  assert(Object.keys(timed).some(k=>k.includes('?rush-core=jikkuri-abi-2-v1')));
  await snap('jikkuri-clear-and-legacy-normalized');
  await reach(()=>page.locator('.asr-results').isVisible(),'all unseen puzzles finished');
  assert.match(await page.locator('.asr-results h1').innerText(),/コンプリート/);assert.equal(await page.locator('[data-asr-quiz]').count(),0);
  await page.clock.resume();
  await act(page.getByRole('button',{name:'図鑑へ'}));
  const card=page.locator('[data-asr-library-entry="'+word+'"]');assert(await card.isEnabled());await card.scrollIntoViewIfNeeded();
  details.ready.push({mode:'gallery after discovery',...await thumbnail(card.locator('img.asr-game-thumb'),word)});
  await act(card);
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+350));
  await d.want('scene','title');await host.focus();await d.press(16);await d.want('scene','select');await d.press(16);await d.want('scene','field');
  for(const id of new Set(wordRiddles[0].answer))await d.guess(id);
  await d.want('phase',1);const stored=await rawWordSave();assert.equal(stored?.unlocked,2);assert(stored.best>0);
  await reach(async()=>(await read()).entries[word].best>0,'actual full score reaches gallery');await snap('full-saved-word');
  await act(page.locator('[data-asr-library-back]'));
  await reach(()=>card.evaluate(el=>el===document.activeElement),'restore archive focus',100);
  await page.clock.resume();await launch();await c.lib();await act(card);
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+350));
  await d.want('scene','title');await d.want('unlocked',2);await host.focus();await d.press(16);await d.want('scene','select');await d.press(2);await d.want('selection',1);await d.press(16);await d.want('scene','field');await d.want('selection',1);
  assert.deepEqual(await rawWordSave(),stored);assert.equal(await c.best(),'789');await snap('full-stage-two-after-reload');
  const shellBytes=await confirmSeen(c.seen,approved);
  details.jikkuri={afterSeconds:31,realClear:true,legacyNormalized:true,fullSaved:stored,stage2:true,versioned:timed,shellBytes};
  await c.close();
 }
 {
  const c=await make([marble]);await c.launch();assert.equal(await c.start('jikkuri'),marble);
  const {host,d}=c.playMarble();await host.focus();await d.want('ticks',-1);
  for(let i=0;i<3;i++){await d.press(16);await d.settle();}
  await c.reach(()=>c.page.locator('.asr-verdict[data-outcome=mistake]').isVisible(),'real marble depleted');
  assert.equal((await c.read()).entries[marble],undefined);
  await c.snap('jikkuri-real-loss-no-discovery');
  await c.reach(()=>c.page.locator('.asr-results').isVisible(),'normal failure settles');
  await c.act(c.page.getByRole('button',{name:'もう一度'}));await c.reach(()=>c.page.locator(hostSel).count(),'failed game remains eligible');
  assert.equal(await c.page.locator(hostSel).getAttribute('data-asr-entry'),marble);
  assert.equal((await c.read()).entries[marble],undefined);
  details.loss={actualThreeMarbles:true,unseenAfterLoss:true,eligibleForRetry:true};await c.close();
 }
 console.log('PASS independent released redesign',JSON.stringify(details));
}finally{
 await browser.close();await writeFile(join(output,label+'-release-report.json'),JSON.stringify(details,null,2)+'\n');
}
