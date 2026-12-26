import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {notebookDriver,notebookSave} from './fixtures/forked-field-notebook-driver.mjs';
import {begin,act,fields,vector,plan,fullSeeds,L,R,A,B} from './fixtures/forked-field-notebook-reference.mjs';
const proof=process.env.NOTEBOOK_PROOF,engine=process.env.NOTEBOOK_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'field-notebook-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/forked-field-notebook/';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {ForkedFieldNotebook} from './src/mini-games/after-school-rush/pocket/forked-field-notebook/ForkedFieldNotebook';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.notebookProof={found:0,ends:[],scores:[],audio:0};",
 "const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.notebookProof.audio++;return old.apply(this,a);};",
 "if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.notebookProof.audio++;return osc.apply(this,a);};}",
 "function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState('pocket'),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type='button' id='ink' onClick={()=>I(ink==='pocket'?'original':ink==='original'?'mono':'pocket')}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<ForkedFieldNotebook embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={!q.has('native-clock')} untimedTrial={q.has('untimed')} trialVariant={Number(q.get('seed')??0)} getSfxLevel={()=>1}",
 "onPlayable={()=>window.notebookProof.found++} onTrialEnd={short?n=>window.notebookProof.ends.push(n):undefined} onScore={n=>window.notebookProof.scores.push(n)}/></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/forked-field-notebook/'+n,[(n.endsWith('wasm')&&process.env.NOTEBOOK_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#1b2030;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=files.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+server.address().port+sub;
 async function harness(w,h,flags='',touch=w<=930){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('actual UI error:',e.message);});
  const now=new Date('2026-12-26T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(url+flags);
  const root=page.locator('.forked-field-notebook'),lcd=root.locator('canvas');
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name,delta=24)=>{for(let i=0;i<170;i++){if(await f())return;assert.deepEqual(errors,[],'page error at '+name);await advance(delta);}throw Error(name+' missing');};
  await reach(()=>root.locator('[data-notebook-control="16"]:enabled').count(),'core ready',30);
  await root.evaluate(e=>e.focus());
  const tapControl=touch?async k=>{const b=root.locator('[data-notebook-control="'+k+'"]'),box=await b.boundingBox();assert.ok(box&&await b.isVisible()&&await b.isEnabled(),'visible enabled '+k);await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);}:undefined;
  const d=notebookDriver({host:root,advance,hold,reach,tapControl});
  return {page,root,lcd,d,advance,hold,reach,errors,tapControl,w,h};
 }
 const callback=p=>p.evaluate(()=>window.notebookProof),raw=async lcd=>Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
 async function setButton(v,id){await v.page.locator('#'+id).evaluate(b=>b.click());await v.advance(24);}
 async function scene(v,s){await v.reach(async()=>await v.root.getAttribute('data-notebook-scene')===s,'scene '+s);}
 async function geometry(v){
  const g=await v.lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD '+v.w);
  assert.equal(await v.lcd.getAttribute('width'),'128');assert.equal(await v.lcd.getAttribute('height'),'64');
  for(const k of [1,2,4,8,16,32]){
   const b=await v.root.locator('[data-notebook-control="'+k+'"]').boundingBox();
   assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+v.w+' '+k);
   assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=v.w+1&&b.y+b.height<=v.h+1,'in viewport '+v.w+' '+k+' '+JSON.stringify(b));
  }
 }
 async function assertWin(v,s){
  assert.equal(s.phase,5);assert.equal(s.records,s.regions);assert.equal(s.crossings,s.regions);assert.ok(s.supplies>0&&s.growth>=1);
  assert.deepEqual(await callback(v.page),{found:1,ends:[true],scores:[s.score],audio:0});
  assert.equal(await v.page.evaluate(k=>localStorage.getItem(k),notebookSave),null);assert.deepEqual(v.errors,[]);
 }
 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 // Full-library cabinet also fits all five dimensions. In each, a person
 // actually enters the independent game, changes language and moves.
 for(let i=0;i<sizes.length;i++){
  const [w,h]=sizes[i],v=await harness(w,h);
  await scene(v,'title');await geometry(v);
  const kana=await raw(v.lcd);assert.match(await v.root.locator('figcaption').innerText(),/^ちいきを しらべ/);await setButton(v,'lang');const en=await raw(v.lcd);assert.match(await v.root.locator('figcaption').innerText(),/^Explore regions,/);
  await setButton(v,'lang');const ja=await raw(v.lcd);assert.match(await v.root.locator('figcaption').innerText(),/^地域を調べ/);assert.notDeepEqual(kana,en);assert.notDeepEqual(en,ja);
  await v.d.press(B);await scene(v,'info');await v.d.press(A);await scene(v,'levels');await v.d.press(A);await scene(v,'field');
  await geometry(v);
  const menu=await v.root.locator('[data-notebook-control="64"]').boundingBox();assert.ok(menu&&menu.width>=43.9&&menu.height>=43.9&&menu.x>=-1&&menu.y>=-1&&menu.x+menu.width<=w+1&&menu.y+menu.height<=h+1,'full MENU in viewport '+w+' '+JSON.stringify(menu));
  const s=begin(0,false,fullSeeds[0]);await v.d.apply(s,[R,L,A,A]);
  assert.ok(await v.d.n('accepted')>=2);
  await setButton(v,'ink');await setButton(v,'ink');assert.deepEqual(v.errors,[]);await v.page.close();
  console.log('full library actual controls',w,h);
 }
 // An English full short route covers every native stage and a genuine
 // retry; other ordinary proofs separately cover kana and Japanese.
 {
  const v=await harness(844,390,'?short&seed=0');
  assert.match(await v.root.locator('figcaption').innerText(),/^ふたつの ちいきを/);
  await setButton(v,'lang');assert.equal(await v.lcd.getAttribute('data-notebook-lang'),'1');assert.match(await v.root.locator('figcaption').innerText(),/^Explore two regions/);
  await setButton(v,'lang');assert.match(await v.root.locator('figcaption').innerText(),/^二つの地域を調査/);
  await setButton(v,'lang');await setButton(v,'lang');assert.equal(await v.lcd.getAttribute('data-notebook-lang'),'1');
  await v.d.win(0,true,0).then(s=>assertWin(v,s));await v.page.close();
 }

 for(let j=0;j<sizes.length;j++){
  const [w,h]=sizes[j],seed=j===3?0:j;
  const v=await harness(w,h,'?short&seed='+seed+(j===2?'&untimed':'')),{d,page,lcd,advance}=v;
  await geometry(v);assert.equal(await lcd.getAttribute('data-notebook-lang'),'2');
  const s=begin(0,true,seed);
  await advance(1200);assert.equal((await callback(page)).found,0);assert.equal(await d.n('phase'),0);
  await d.press(R);await d.want('choice',1);assert.equal((await callback(page)).found,0);await d.press(L);await d.want('choice',0);
  if(j===2){await advance(51000);assert.ok(await d.n('age')>=510);await setButton(v,'cut');assert.equal(await d.n('cut'),0);}
  if(j===3){
   const e=plan(0,true,0,3,{erased:x=>x>0}),prefix=e.moves.slice(0,-1);
   await d.apply(s,prefix);const actual=await d.read();
   assert.equal(actual.phase,2);assert.equal(actual.region,1);assert.equal(actual.rank,3);assert.equal(actual.count,3);assert.ok(actual.provisional>=3&&actual.canrisk===1);
   const png=await raw(lcd),{data:pixels,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.deepEqual([info.width,info.height,info.channels],[128,64,4]);
   const doubled=Buffer.alloc(256*128*4);
   for(let y=0;y<64;y++)for(let x=0;x<128;x++)for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)pixels.copy(doubled,((y*2+dy)*256+x*2+dx)*4,(y*128+x)*4,(y*128+x)*4+4);
   const webp=await sharp(doubled,{raw:{width:256,height:128,channels:4}}).webp({lossless:true}).toBuffer();
   const roundtrip=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([roundtrip.info.width,roundtrip.info.height,roundtrip.info.channels],[256,128,4]);assert.deepEqual(roundtrip.data,doubled);
   if(proof){await writeFile(join(proof,'lab--pocket-forked-field-notebook.webp'),webp);await writeFile(join(proof,'notebook-lcd-'+engine+'.png'),png);await writeFile(join(proof,'witness-'+engine+'.json'),JSON.stringify({...actual,lang:2,palette:'pocket',prefix},null,2));await page.screenshot({path:join(proof,'notebook-real-'+engine+'.png')});}
   // Same actual state: inspect all 3 localized LCDs, then bank the real
   // measurement rather than risking it; no fake state or screenshot.
   await setButton(v,'lang');assert.equal(await lcd.getAttribute('data-notebook-lang'),'1');const en=await raw(lcd);assert.notDeepEqual(en,png);
   await setButton(v,'lang');assert.equal(await lcd.getAttribute('data-notebook-lang'),'0');const ja=await raw(lcd);assert.notDeepEqual(ja,en);assert.notDeepEqual(ja,png);
   await setButton(v,'ink');await setButton(v,'ink');const mono=await raw(lcd);assert.notDeepEqual(mono,ja);
   await d.apply(s,[B,A]);await assertWin(v,await d.read());
  }else{
   await d.apply(s,plan(0,true,seed,5).moves);await assertWin(v,await d.read());
  }
  await page.close();console.log('ordinary size',w,h,'seed',seed,'genuine win');
 }
 for(let seed=0;seed<8;seed++){
  const v=await harness(844,390,'?short&seed='+seed);
  await v.d.win(0,true,seed).then(s=>assertWin(v,s));await v.page.close();
 }
 for(const type of ['shortage','erase','quit','cut','native-clock']){
  const v=await harness(844,390,'?short&seed=0'+(type==='native-clock'?'&native-clock':''));
  const {d,page}=v,s=begin(0,true,0);
  if(type==='shortage'){
   const p=plan(0,true,0,6,{reason:2});
   const got=await d.apply(s,p.moves);assert.equal(got.reason,2);assert.ok(got.records>=1);assert.deepEqual((await callback(page)).ends,[false]);
  }else if(type==='erase'){
   const p=plan(0,true,0,3,{erased:x=>x>0});
   const got=await d.apply(s,p.moves);assert.equal(got.provisional,0);assert.equal(got.riskvalue,0);assert.equal(got.erased,1);assert.equal(got.phase,3);
   await d.apply(s,[B]);assert.deepEqual((await callback(page)).ends,[false]);
  }else if(type==='quit'){
   await d.apply(s,plan(0,true,0,3).moves);await d.apply(s,[B]);assert.equal(await d.n('reason'),4);assert.deepEqual((await callback(page)).ends,[false]);
  }else if(type==='cut'){
   await d.apply(s,[A,A]);const pre=await d.read();await setButton(v,'pause');await v.advance(500);assert.equal(await d.n('age'),pre.age);await setButton(v,'pause');
   await setButton(v,'cut');assert.equal(await d.n('cut'),1);assert.equal(await d.n('phase'),7);assert.deepEqual((await callback(page)).ends,[]);
   const before=await d.n('accepted');await v.advance(800);assert.equal(await d.n('accepted'),before);
  }else{
   await v.advance(47000);assert.equal(await d.n('phase'),6);assert.equal(await d.n('reason'),5);assert.deepEqual((await callback(page)).ends,[false]);assert.equal((await callback(page)).found,0);
  }
  assert.deepEqual(v.errors,[]);await page.close();console.log('genuine case',type);
 }
 // Full course entry, ordinary actual UI controls, persistent in-progress
 // history restored by native action replay, all eight courses won and saved.
 {
  let v=await harness(844,390);await scene(v,'title');await geometry(v);
  await v.d.press(B);await scene(v,'info');await setButton(v,'lang');await setButton(v,'lang');await v.d.press(A);await scene(v,'levels');await v.d.press(A);await scene(v,'field');
  const s=begin(0,false,fullSeeds[0]);await v.d.apply(s,[R,L,A,A]);const snap=await v.d.read();
  const stored=await v.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),notebookSave);assert.deepEqual(stored.active,{stage:0,history:[A,A]});
  await v.page.reload();await v.reach(()=>v.root.locator('[data-notebook-control="16"]:enabled').count(),'reload');await scene(v,'title');assert.equal(await v.d.n('resumable'),1);
  await v.root.evaluate(e=>e.focus());await v.d.press(A);await scene(v,'field');await v.d.exact(s);
  const restored=await v.d.read();for(let f of fields)if(f!=='age')assert.equal(restored[f],snap[f]);
  // Starting state prefix matches this deterministic course's real winner.
  const winner=plan(0,false,fullSeeds[0],5).moves;assert.deepEqual(winner.slice(0,2),[A,A]);await v.d.apply(s,winner.slice(2));assert.equal(await v.d.n('phase'),5);
  for(let stage=1;stage<8;stage++){await v.d.press(A);await scene(v,'field');await v.d.win(stage,false);assert.equal(await v.d.n('phase'),5);}
  await v.d.press(A);await scene(v,'complete');
  const final=await v.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),notebookSave);
  assert.equal(final.open,8);assert.equal(final.active,null);assert.equal(final.best,Math.max(...final.scores));assert.equal(final.scores.length,8);assert.ok(final.scores.every(n=>n>0));
  assert.equal((await callback(v.page)).audio,0);assert.deepEqual(v.errors,[]);
  await v.page.reload();await v.reach(()=>v.root.locator('[data-notebook-control="16"]:enabled').count(),'record reload');await scene(v,'title');assert.equal(await v.d.n('open'),8);assert.equal(await v.d.n('best'),final.best);
  await v.page.close();console.log('full 8 + exact save and replay',JSON.stringify(final));
 }
 console.log(engine+' all 5 screen sizes, all eight seeds, JA EN kana LCD, mono, real touch/keyboard, late and terminal checks PASS');
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
