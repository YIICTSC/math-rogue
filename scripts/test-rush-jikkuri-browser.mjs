import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {glazeDriver,glazeKeys} from './fixtures/glaze-stamp-guild-rush-driver.mjs';
import {marbleDriver,marbleKeys} from './fixtures/sunbeam-marble-works-rush-driver.mjs';
const P='/rush-jikkuri-proof',cache=await mkdtemp(join(tmpdir(),'rush-jikkuri-'));
const save='learning-rogue:licensed-pocket-wave:v1',legacy='learning-rogue:after-school-rush:best:v1';
const rally='yard/pocket-research-rally',spire='roof/hopper-spire-pilot',marble='lab/pocket-sunbeam-marble-works',glaze='lab/pocket-glaze-stamp-guild',word='lab/pocket-word-window-archive';
const capture=process.env.QA_OUTPUT;
const pulls=new WeakMap(),abiQuery='?rush-core=jikkuri-abi-2-v1';
if(capture)await mkdir(capture,{recursive:true});
const vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},cacheDir:cache,logLevel:'error',
 define:{'import.meta.env.BASE_URL':JSON.stringify('/')},server:{host:'127.0.0.1',port:0},
 plugins:[{name:'real-rush-screen',configureServer(server){server.middlewares.use(P,async(_req,res)=>{
  res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml(P,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/after-school-rush.tsx"></script>'));
 });}}]});
let browser;
try{
 await vite.listen();const addr=vite.httpServer.address(),base='http://127.0.0.1:'+addr.port;
 browser=await chromium.launch({args:['--no-sandbox']});
 const dial=await browser.newPage();
 await dial.goto(base+P);
 const options=await dial.evaluate(async()=>{const m=await import('/src/mini-games/after-school-rush/pocket/genreCatalog.ts');
   return {ids:m.pocketList().map(x=>x.key),wordSeed:Array.from({length:500},(_,i)=>i).find(i=>m.pocketRound(i,1,'puzzle').key==='lab/pocket-word-window-archive')};
 });
 assert(options.ids.length>=117);assert.equal(typeof options.wordSeed,'number');
 const spireKey=await dial.evaluate(async()=>{const m=await fetch('/src/mini-games/after-school-rush/pocket/spire/spireEntry.ts').then(r=>r.text());return m.match(/learning-rogue:[a-z-]+:v1/)?.[0];});
 assert(spireKey);
 await dial.close();
 async function visit(missing,compact=false,lang='JAPANESE'){
  const phone=compact?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}};
  const p=await browser.newPage(phone);
  await p.addInitScript(({ids,missing,save,legacy,spire,spireKey,wordSeed})=>{
   if(!sessionStorage.getItem('rush-jikkuri-test-seeded')){
    localStorage.setItem(save,JSON.stringify({v:1,entries:Object.fromEntries(ids.filter(id=>id!==spire&&!missing.includes(id)).map(id=>[id,{best:0}]))}));
    if(!missing.includes(spire))localStorage.setItem(spireKey,JSON.stringify({encountered:true,best:0,v:1}));
    localStorage.setItem(legacy,'789');
    sessionStorage.setItem('rush-jikkuri-test-seeded','1');
   }
   Math.random=()=>wordSeed/4294967296;
  },{ids:options.ids,missing,save,legacy,spire,spireKey,wordSeed:options.wordSeed});
  pulls.set(p,[]);
  p.on('request',req=>{const url=new URL(req.url());if(url.pathname.endsWith('/core.wasm'))pulls.get(p).push(url.pathname+url.search);});
  if(!compact)p.on('pageerror',err=>console.error(err.message));
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  await p.goto(base+P+'?lang='+lang,{waitUntil:'domcontentloaded'});
  await p.locator('[data-asr-open-start]').waitFor();
  return p;
 }
 const status=p=>p.locator('main.asr-root');
 const race=p=>p.locator('[data-asr-clock]');
 const runMode=async(p,mode,genre)=>{
  await p.locator('[data-asr-open-start]').click();
  await p.locator('[data-asr-mode-choice="'+mode+'"]').click();
  const target=genre?p.locator('[data-pocket-stage="'+genre+'"]'):p.locator('[data-asr-start-mode="'+mode+'"]');
  await target.click();
  await p.clock.runFor(1850);
  await status(p).and(p.locator('[data-asr-screen="play"]')).waitFor();
 };
 const entry=p=>p.locator('[data-asr-entry]').getAttribute('data-asr-entry');
 const stored=(p,id)=>p.evaluate(([key,id])=>JSON.parse(localStorage.getItem(key)).entries[id]??null,[save,id]);
 const reach=async(p,condition,msg)=>{
  for(let i=0;i<100;i++){if(await condition())return;await p.clock.runFor(40);}
  assert(await condition(),msg);
 };
 async function shots(p,name){if(capture)await p.screenshot({path:join(capture,name+'.png')});}
 function controller(p,id,touch){
  const isMarble=id===marble,attr=isMarble?'marble':'glaze',keys=isMarble?marbleKeys:glazeKeys;
  const host=p.locator(isMarble?'.sunbeam-marble-works':'.glaze-stamp-guild');
  const advance=ms=>p.clock.runFor(ms),hold=async k=>{
   if(touch){
    await host.locator('[data-'+attr+'-control="'+k+'"]').tap();return async()=>{};
   }
   await host.focus();await p.keyboard.down(keys[k]);return ()=>p.keyboard.up(keys[k]);
  };
  return (isMarble?marbleDriver:glazeDriver)({host,hold,reach:(cond,msg)=>reach(p,cond,msg),advance});
 }
 {
  const p=await visit([],false);await runMode(p,'rush','puzzle');
  assert.equal(await entry(p),word);await race(p).waitFor();
  const remaining=Number(await race(p).locator('meter').getAttribute('value'));
  assert(Number.isFinite(remaining)&&remaining>0,'real ordinary Rush deadline is counting down');
  if(remaining>200)await p.clock.runFor(Math.floor(remaining)-200);
  await reach(p,async()=>Boolean(await p.locator('[data-asr-outcome="time"]').count()),'ordinary Rush must show time-up without skipping the brief feedback phase');
  assert(pulls.get(p).includes('/arcade/word-window-archive/core.wasm'),'ordinary Rush must not use the Jikkuri-only cache URL');
  assert(!pulls.get(p).some(path=>path.includes(abiQuery)));
  console.log('Ordinary Rush timeout verified on the same real launcher');
  await shots(p,'03-ordinary-rush-timeout');
  await p.close();
 }
 for(const compact of [false,true]){
  const p=await visit([marble,glaze],compact);
  await runMode(p,'jikkuri');assert.equal(await status(p).getAttribute('data-asr-mode'),'jikkuri');
  assert.equal(await race(p).count(),0);await p.locator('[data-asr-untimed]').waitFor();
  const first=await entry(p);assert([marble,glaze].includes(first));
  assert.equal(await stored(p,first),null,'opening an untouched game does not unlock it');
  // Time acceleration is isolated to Playwright. It intentionally crosses the documented
  // Rush deadline by far while native physics still uses the same clock.
  await p.clock.runFor(41000);
  assert.equal(await status(p).getAttribute('data-asr-screen'),'play');
  assert.equal(await p.locator('.asr-lives [data-lost="true"]').count(),0);
  await shots(p,'01-jikkuri-'+(compact?'portrait':'desktop'));
  const firstCabinet=controller(p,first,compact);await firstCabinet.want('ticks',-1);
  await firstCabinet.solve();
  await p.locator('[data-asr-outcome="clear"]').waitFor();
  assert.deepEqual(await stored(p,first),{best:0});
  await p.clock.runFor(1850);
  await status(p).and(p.locator('[data-asr-screen="play"]')).waitFor();
  const second=await entry(p);assert.notEqual(second,first);assert([marble,glaze].includes(second));assert.equal(await stored(p,second),null);
  await controller(p,second,compact).solve();
  await p.clock.runFor(1100);await status(p).and(p.locator('[data-asr-screen="results"]')).waitFor();
  assert.match(await p.locator('.asr-results h1').innerText(),/コンプリート/);
  assert.equal(await p.locator('[data-asr-quiz]').count(),0,'completion is not game over');
  await p.getByRole('button',{name:'図鑑へ'}).click();
  const row=p.locator('[data-asr-library-entry="'+marble+'"]');assert.equal(await row.isDisabled(),false);await row.click();
  await p.clock.runFor(650);const cabinet=controller(p,marble,compact);await cabinet.want('scene','title');
  await cabinet.press(16);await cabinet.want('scene','levels');await cabinet.press(16);await cabinet.want('scene','field');await cabinet.solve(0);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:sunbeam-marble-works:v1'))),{open:2,best:178});
  await shots(p,'02-library-full-'+(compact?'portrait':'desktop'));
  console.log('Jikkuri '+(compact?'portrait touch':'desktop keyboard')+' genuine short/unseen/full-save proof');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacy),'789');
  await p.close();
 }
 {
  const p=await visit([marble,word],false);await runMode(p,'jikkuri','puzzle');
  const first=await entry(p);assert([marble,word].includes(first));
  if(first===marble){
   const d=controller(p,marble,false);
   for(let i=0;i<3;i++){await d.press(16);await d.settle();}
   await p.locator('[data-asr-outcome="mistake"]').waitFor();
   assert.equal(await p.locator('.asr-lives [data-lost="true"]').count(),1);
   await p.clock.runFor(1850);await status(p).and(p.locator('[data-asr-screen="play"]')).waitFor();
  }
  assert.equal(await entry(p),word);
  await reach(p,async()=>pulls.get(p).includes('/arcade/word-window-archive/core.wasm'+abiQuery),'Word Window must request the versioned mode-2 program');
  // Older Word Window uses a 720-frame local trial by default; wait past it.
  await p.clock.runFor(31000);assert.equal(await status(p).getAttribute('data-asr-screen'),'play');
  await p.keyboard.press('Escape');await p.locator('[data-asr-concede]').click();
  await p.locator('[data-asr-confirm-concede]').click();
  await p.locator('[data-asr-outcome="mistake"]').waitFor();
  assert.equal(await stored(p,word),null);
  if(first===word){
   await p.clock.runFor(1850);await status(p).and(p.locator('[data-asr-screen="play"]')).waitFor();
   assert.equal(await entry(p),marble);
   const d=controller(p,marble,false);
   for(let i=0;i<3;i++){await d.press(16);await d.settle();}
   await p.locator('[data-asr-outcome="mistake"]').waitFor();
  }
  assert.equal(await stored(p,marble),null);
  await p.clock.runFor(1300);await status(p).and(p.locator('[data-asr-screen="results"]')).waitFor();
  assert.match(await p.locator('.asr-results-summary').innerText(),/再挑戦/);
  await p.getByRole('button',{name:'もう一度'}).click();await p.clock.runFor(1850);
  assert([marble,word].includes(await entry(p)));
  await p.keyboard.press('Escape');await p.getByRole('button',{name:'タイトルへ'}).click();
  assert.equal(await status(p).getAttribute('data-asr-screen'),'lobby');
  assert.equal(await stored(p,word),null);assert.equal(await stored(p,marble),null);
  console.log('Authentic three-marble resource loss and explicit concession did not discover a title');
  await p.close();
 }
 for(const [id,code,marker] of [
  ['lab/pocket-hashi-star-waterway','hs','cursor'],['lab/pocket-little-rook-studio','lr','cursor'],
  ['lab/pocket-bangi-star-seeds','bg','socket'],['lab/pocket-klondike-workshop','kc','x'],
 ]){
  const p=await visit([id],false);await runMode(p,'jikkuri','puzzle');assert.equal(await entry(p),id);
  const game=p.locator('[data-'+code+'-phase]'),point='data-'+code+'-'+marker;
  await reach(p,async()=>await game.count()>0&&await game.getAttribute(point)!==null,id+' native state loaded');
  assert.equal(await game.getAttribute('data-'+code+'-phase'),'2');
  await p.clock.runFor(41000);
  assert.equal(await status(p).getAttribute('data-asr-screen'),'play');
  assert.equal(await game.getAttribute('data-'+code+'-phase'),'2');
  const before=await game.getAttribute(point);
  await game.locator('[data-'+code+'-control="2"]').click();await p.clock.runFor(120);
  if(await game.getAttribute(point)===before){await game.locator('[data-'+code+'-control="1"]').click();await p.clock.runFor(120);}
  assert.notEqual(await game.getAttribute(point),before,id+' game accepts actual input long after former JS limit');
  console.log(id+' accepted real input beyond 41 seconds');
  assert.equal(await stored(p,id),null);
  await p.close();
 }
 {
  const p=await visit([rally],false);await runMode(p,'jikkuri','race');
  assert.equal(await entry(p),rally);
  await reach(p,async()=>pulls.get(p).includes('/arcade/ardu-racer/core.wasm'+abiQuery),'Rally must request the versioned mode-2 program');
  const game=p.locator('.ar-pilot');await reach(p,()=>game.getAttribute('data-ar-mode').then(x=>x==='intro'),'real Rally intro');
  await game.getByRole('button',{name:/^A /}).click();
  await p.clock.runFor(4000);await reach(p,()=>game.getAttribute('data-ar-mode').then(x=>x==='drive'),'real Rally course');
  assert.equal(await stored(p,rally),null,'older cabinet onPlayable cannot unlock Jikkuri');
  for(let i=0;i<7;i++)await p.clock.runFor(18500);
  assert.equal(await status(p).getAttribute('data-asr-screen'),'play');
  assert.equal(await game.getAttribute('data-ar-mode'),'drive');
  assert(+await game.getAttribute('data-ar-ms')>=120000,'old native 120-second deadline passed without a freeze');
  assert.equal(await race(p).count(),0);assert.equal(await stored(p,rally),null);
  console.log('Rally native clock passes 120 seconds without blocking play or unlocking');
  await p.close();
 }

 console.log('Real title, native controls, remote-independent clock/physics, puzzle loss, recurrence, full cabinet and old save checks passed.');
}finally{await browser?.close();await vite.close();await rm(cache,{force:true,recursive:true});}
