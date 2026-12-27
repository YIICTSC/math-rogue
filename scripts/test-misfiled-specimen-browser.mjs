import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {specimenDriver,specimenSave} from './fixtures/misfiled-specimen-driver.mjs';
import {begin,act,state,winPlan,recoveryPlan,faultPlan,budgetPlan,takePlan,seek,clone,canonical,L,R,U,D,A,B} from './fixtures/misfiled-specimen-reference.mjs';
const proof=process.env.SPECIMEN_PROOF,engine=process.env.SPECIMEN_ENGINE??'chromium';
const work=await mkdtemp(join(tmpdir(),'specimen-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/misfiled-specimen-recovery/';
const src=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {MisfiledSpecimenRecovery} from './src/mini-games/after-school-rush/pocket/misfiled-specimen-recovery/MisfiledSpecimenRecovery';",
 "const q=new URLSearchParams(location.search),short=q.has('short');",
 "window.specimenProof={found:0,ends:[],scores:[],audio:0};",
 "const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.specimenProof.audio++;return old.apply(this,a);};",
 "if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.specimenProof.audio++;return osc.apply(this,a);};}",
 "function App(){const b=useRef(null),[lang,L]=useState('HIRAGANA'),[ink,I]=useState('pocket'),[cut,C]=useState(false),[pause,P]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>L(lang==='HIRAGANA'?'ENGLISH':lang==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button type='button' id='ink' onClick={()=>I(ink==='pocket'?'original':ink==='original'?'mono':'pocket')}>INK</button><button type='button' id='pause' onClick={()=>P(!pause)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!short&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<MisfiledSpecimenRecovery embedded={short} palette={ink} languageMode={lang} paused={pause} hostTimedOut={cut} hostOwnsDeadline={!q.has('native-clock')} untimedTrial={q.has('untimed')} trialVariant={Number(q.get('seed')??0)} getSfxLevel={()=>1}",
 "onPlayable={()=>window.specimenProof.found++} onTrialEnd={short?n=>window.specimenProof.ends.push(n):undefined} onScore={n=>window.specimenProof.scores.push(n)}/></div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:src,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[sub+'arcade/misfiled-specimen-recovery/'+n,[(n.endsWith('wasm')&&process.env.SPECIMEN_TEMP_WASM)||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.misfiled-specimen-recovery'),lcd=root.locator('canvas');
  const advance=ms=>page.clock.runFor(ms),hold=async key=>{await page.keyboard.down(key);return()=>page.keyboard.up(key);};
  const reach=async(f,name,delta=24)=>{for(let i=0;i<170;i++){if(await f())return;assert.deepEqual(errors,[],'page error at '+name);await advance(delta);}throw Error(name+' missing');};
  await reach(()=>root.locator('[data-specimen-control="16"]:enabled').count(),'core ready',30);await root.evaluate(e=>e.focus());
  const tapControl=touch?async k=>{const b=root.locator('[data-specimen-control="'+k+'"]'),box=await b.boundingBox();assert.ok(box&&await b.isVisible()&&await b.isEnabled(),'visible enabled '+k);await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);}:undefined;
  const d=specimenDriver({host:root,advance,hold,reach,tapControl});
  return {page,root,lcd,d,advance,hold,reach,errors,w,h};
 }
 const callback=p=>p.evaluate(()=>window.specimenProof),raw=async lcd=>Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
 async function setButton(v,id){await v.page.locator('#'+id).evaluate(b=>b.click());await v.advance(25);}
 async function scene(v,s){await v.reach(async()=>await v.root.getAttribute('data-specimen-scene')===s,'scene '+s);}
 async function geometry(v,menu=false){
  const g=await v.lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06,'2:1 LCD '+v.w);
  assert.equal(await v.lcd.getAttribute('width'),'128');assert.equal(await v.lcd.getAttribute('height'),'64');
  assert.ok(g.x>=-1&&g.y>=-1&&g.x+g.width<=v.w+1&&g.y+g.height<=v.h+1,'LCD visible '+v.w);
  for(const k of [1,2,4,8,16,32,...menu?[64]:[]]){
   const b=await v.root.locator('[data-specimen-control="'+k+'"]').boundingBox();
   assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+v.w+' '+k);
   assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=v.w+1&&b.y+b.height<=v.h+1,'in viewport '+v.w+' '+k+' '+JSON.stringify(b));
  }
 }
 async function assertWin(v,s,recovered=false){
  assert.equal(s.phase,1);assert.equal(s.filed,3);assert.equal(s.pos,s.desk);assert.equal(s.loc0,-3);assert.equal(s.loc1,-3);
  if(recovered){assert.ok(s.recoveredmask&1);assert.ok(s.relocations>=1);assert.ok(s.recoveries>=1);}
  assert.deepEqual(await callback(v.page),{found:1,ends:[true],scores:[s.score],audio:0});assert.equal(await v.page.evaluate(k=>localStorage.getItem(k),specimenSave),null);assert.deepEqual(v.errors,[]);
 }
 const sizes=[[320,568],[568,320],[390,844],[844,390],[1280,800]];
 for(const [w,h] of sizes){
  const v=await harness(w,h);await scene(v,'title');await geometry(v);
  const kana=await raw(v.lcd);await setButton(v,'lang');const en=await raw(v.lcd);await setButton(v,'lang');const ja=await raw(v.lcd);
  assert.notDeepEqual(kana,en);assert.notDeepEqual(en,ja);assert.notDeepEqual(kana,ja);
  await v.d.press(B);await scene(v,'info');await v.d.press(A);await scene(v,'levels');await v.d.press(A);await scene(v,'field');await geometry(v,true);
  const s=begin(0,false,0);await v.d.apply(s,[R,R,R,U,A]);assert.equal(await v.d.n('held'),1);await setButton(v,'ink');await setButton(v,'ink');await setButton(v,'lang');
  assert.deepEqual(v.errors,[]);assert.equal((await callback(v.page)).audio,0);await v.page.close();
  console.log('full cabinet real controls and language',w,h);
 }
 for(let j=0;j<sizes.length;j++){
  const [w,h]=sizes[j],seed=j===3?0:j,v=await harness(w,h,'?short&seed='+seed+(j===2?'&untimed':''));
  const {d,page,lcd,advance}=v,s=begin(0,true,seed);await geometry(v);await advance(1000);
  assert.equal((await callback(page)).found,0);await d.apply(s,[A],false);assert.equal((await callback(page)).found,0);assert.equal(await d.n('turn'),0);
  if(j!==3){await d.apply(s,[B]);assert.equal((await callback(page)).found,0);assert.equal(await d.n('turn'),1);}
  // Every test path is computed from actual independently tracked game state.
  const plan=recoveryPlan(s);
  if(j===2){await d.apply(s,plan.moves.slice(0,plan.taken));assert.equal(await d.n('cartheld'),1);
   const before=await d.read();await advance(62000);assert.ok(await d.n('age')>=620);await setButton(v,'cut');assert.equal(await d.n('cut'),0);await d.exact(s);assert.equal(await d.n('cart'),before.cart);
   await assertWin(v,await d.apply(s,plan.moves.slice(plan.taken)),true);
  }else if(j===3){
   const cap=canonical(),start=plan.moves.slice(0,plan.taken);assert.deepEqual(cap.slice(0,start.length),start);
   await d.apply(s,cap);const wit=await d.read();assert.equal(wit.phase,0);assert.equal(wit.loc0,-2);assert.equal(wit.cartheld,1);assert.equal(wit.held,0);assert.ok(wit.cartsteps>=1);
   const png=await raw(lcd),{data:pixels,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.deepEqual([info.width,info.height,info.channels],[128,64,4]);const doubled=Buffer.alloc(256*128*4);
   for(let y=0;y<64;y++)for(let x=0;x<128;x++)for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)pixels.copy(doubled,((y*2+dy)*256+x*2+dx)*4,(y*128+x)*4,(y*128+x)*4+4);
   const webp=await sharp(doubled,{raw:{width:256,height:128,channels:4}}).webp({lossless:true}).toBuffer();
   const roundtrip=await sharp(webp).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([roundtrip.info.width,roundtrip.info.height,roundtrip.info.channels],[256,128,4]);assert.deepEqual(roundtrip.data,doubled);
   if(proof){await writeFile(join(proof,'yard--pocket-misfiled-specimen-recovery.webp'),webp);await writeFile(join(proof,'specimen-lcd-'+engine+'.png'),png);await writeFile(join(proof,'witness-'+engine+'.json'),JSON.stringify({...wit,lang:2,palette:'pocket',commands:cap},null,2));await page.screenshot({path:join(proof,'specimen-real-'+engine+'.png')});}
   await setButton(v,'lang');const en=await raw(lcd);await setButton(v,'lang');const ja=await raw(lcd);assert.notDeepEqual(png,en);assert.notDeepEqual(en,ja);assert.notDeepEqual(png,ja);
   await setButton(v,'ink');await setButton(v,'ink');await assertWin(v,await d.apply(s,plan.moves.slice(cap.length)),true);
  }else await assertWin(v,await d.apply(s,plan.moves),true);
  await page.close();console.log('actual short recovered specimen',w,h,'seed',seed,j===2?'late Jikkuri':'');
 }
 for(let seed=0;seed<8;seed++){
  const v=await harness(1280,800,'?short&seed='+seed,false),s=begin(0,true,seed);const result=await v.d.apply(s,winPlan(s).moves);assert.equal(result.faults,0);await assertWin(v,result);await v.page.close();
  const a=await harness(844,390,'?short&seed='+seed,true),b=begin(0,true,seed);await assertWin(a,await a.d.apply(b,recoveryPlan(b).moves),true);await a.page.close();
  console.log('both independent actual short routes',seed);
 }
 for(const reason of [1,2]){
  const v=await harness(390,844,'?short&seed=0&untimed');await v.advance(62000);const s=begin(0,true,0),plan=reason===1?faultPlan(s):budgetPlan(s);
  const r=await v.d.apply(s,plan.moves);assert.equal(r.phase,2);assert.equal(r.reason,reason);if(reason===1){assert.equal(r.thefts,3);assert.equal(r.relocations,2);assert.equal(r.recoveries,2);}
  assert.deepEqual(await callback(v.page),{found:1,ends:[false],scores:[],audio:0});await v.d.press(A);assert.deepEqual(await callback(v.page),{found:1,ends:[false],scores:[],audio:0});assert.deepEqual(v.errors,[]);await v.page.close();
 }
 {
  const v=await harness(1280,800,'?short&native-clock',false);await v.advance(56000);assert.equal(await v.d.n('phase'),2);assert.equal(await v.d.n('reason'),3);assert.deepEqual(await callback(v.page),{found:0,ends:[false],scores:[],audio:0});await v.page.close();
 }
 {
  const v=await harness(1280,800,'?short',false),s=begin(0,true,0);await setButton(v,'pause');assert.ok(await v.root.locator('[data-specimen-control="16"]').isDisabled());
  await v.page.keyboard.press('ArrowRight');await v.advance(1000);assert.equal(await v.d.n('turn'),0);
  await setButton(v,'pause');await v.d.apply(s,[R]);const release=await v.hold('ArrowRight');await v.advance(1200);await release();assert.equal(await v.d.n('turn'),2);act(s,R);await v.d.exact(s);
  await setButton(v,'cut');assert.equal(await v.d.n('cut'),1);assert.ok(await v.root.locator('[data-specimen-control="16"]').isDisabled());await v.advance(1000);assert.equal(await v.d.n('turn'),2);assert.equal((await callback(v.page)).ends.length,0);await v.page.close();
 }
 {
  // Actual obsolete source shelf cannot be picked, after genuine relocation.
  const v=await harness(844,390,'?short',true),s=begin(0,true,0),a=takePlan(s);await v.d.apply(s,a.moves);
  while(state(s).cartheld)await v.d.apply(s,[B]);
  const moved=state(s);assert.notEqual(moved.loc0,moved.old0);
  const route=seek(s,x=>x.player===moved.old0,x=>!x.phase&&x.faults===1,[L,R,U,D,B]);await v.d.apply(s,route.moves);await v.d.apply(s,[A],false);assert.equal(await v.d.n('loc0'),moved.loc0);assert.equal(await v.d.n('held'),0);assert.equal(await v.d.n('recoveries'),0);await v.page.close();
 }
 {
  // Save and reload when the cart is physically carrying the player's record.
  const v=await harness(1280,800,'',false);await v.d.press(A);await scene(v,'levels');await v.d.press(A);await scene(v,'field');
  const s=begin(0,false,0),p=recoveryPlan(s),partial=p.moves.slice(0,p.taken+1);
  await v.d.apply(s,partial);const before=await v.d.read();assert.equal(before.loc0,-2);assert.equal(before.cartheld,1);assert.ok(before.cartsteps>=1);assert.equal(before.held,0);
  const save=await v.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),specimenSave);assert.deepEqual(save.active,{stage:0,history:partial});
  await v.d.press(64);assert.equal(await v.d.n('pause'),1);await v.d.press(A);assert.equal(await v.d.n('pause'),0);
  await v.page.reload();await v.reach(()=>v.root.locator('[data-specimen-control="16"]:enabled').count(),'reload ready',30);await scene(v,'title');assert.equal(await v.d.n('resumable'),1);await v.root.evaluate(e=>e.focus());await v.d.press(A);await scene(v,'field');
  await v.d.exact(s);assert.equal(await v.d.n('cartheld'),1);assert.equal(await v.d.n('cartsteps'),before.cartsteps);assert.equal(await v.d.n('cart'),before.cart);const result=await v.d.apply(s,p.moves.slice(partial.length));assert.equal(result.phase,1);assert.equal(result.recoveries,1);
  const scores=[result.score],turns=[result.turn];
  for(let stage=1;stage<8;stage++){
   await v.d.press(A);await scene(v,'field');assert.equal(await v.d.n('stage'),stage);
   const b=begin(stage,false,0);const q=await v.d.apply(b,(stage%2?recoveryPlan(b):winPlan(b)).moves);assert.equal(q.phase,1);scores.push(q.score);turns.push(q.turn);console.log('actual full round',stage+1,q.score,q.turn,q.recoveries);
  }
  await v.d.press(A);await scene(v,'complete');const saved=await v.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),specimenSave);
  assert.deepEqual(saved,{v:1,open:8,best:Math.max(...scores),scores,turns,active:null});assert.equal((await callback(v.page)).audio,0);assert.deepEqual(v.errors,[]);console.log('full saved exact',JSON.stringify(saved));await v.page.close();
 }
 {
  const v=await harness(844,390,'',true);await v.d.press(A);await scene(v,'levels');await v.d.press(A);await scene(v,'field');const b=begin(0,false,0),s=await v.d.apply(b,faultPlan(b).moves);
  assert.equal(s.phase,2);assert.equal(s.thefts,3);assert.equal(await v.d.n('open'),1);const saved=await v.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),specimenSave);assert.equal(saved.active,null);assert.deepEqual(saved.scores,Array(8).fill(0));await v.d.press(A);await scene(v,'field');assert.equal(await v.d.n('turn'),0);await v.page.close();
 }
 console.log('Misfiled Specimen Recovery browser proof PASS',engine,'five sizes both modes, real touch, 16 short routes, late, actual custody restoration, fault/budget loss, native timer, pause, exact save and true pixels; silent');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
