import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {unpackLabAttrs,oracleLab,assertLab,winningPlan,losingPlan,tyingPlan,restoreOracle,CHOOSE,REPORT,A,B} from './fixtures/two-stage-lab-contest-driver.mjs';
const engine=process.env.LAB_ENGINE??'chromium',proof=process.env.LAB_PROOF;
const work=await mkdtemp(join(tmpdir(),'lab-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/two-stage-lab-contest/',SAVE='learning-rogue:two-stage-lab-contest:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {TwoStageLabContest} from './src/mini-games/after-school-rush/pocket/two-stage-lab-contest/TwoStageLabContest';
const q=new URLSearchParams(location.search),short=q.has('short');
window.labProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.labProof.audio++;return old.apply(this,a)};
if(window.AudioContext){for(const n of ['createOscillator','createBufferSource']){const old=AudioContext.prototype[n];AudioContext.prototype[n]=function(...a){window.labProof.audio++;return old.apply(this,a)};}}
function App(){
 const back=useRef(null),[language,L]=useState(q.has('en')?'ENGLISH':'HIRAGANA'),[mono,M]=useState(!q.has('color')),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <TwoStageLabContest embedded={short} languageMode={language} palette={mono?'pocket':'original'} trialSeed={Number(q.get('seed')||0)} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.labProof.found++} onTrialEnd={short?n=>window.labProof.ends.push(n):undefined} onScore={n=>window.labProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/two-stage-lab-contest/'+n,[(n.endsWith('.wasm')&&process.env.LAB_TEMP_WASM)||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===sub){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#202936;color:white;font-family:sans-serif}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;right:0;top:0;z-index:3}#back{position:absolute;left:0;top:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,mime]=files.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 const base='http://127.0.0.1:'+server.address().port+sub;
 const map={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
 async function harness(w,h,flags='',touch=w<=930){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const now=new Date('2026-12-26T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(base+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.two-stage-lab-contest'),lcd=root.locator('canvas');
  const val=async k=>await root.getAttribute('data-lab-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const waitReady=()=>root.locator('[data-lab-control="16"]:enabled').waitFor({timeout:12000});
  await waitReady();
  const state=async()=>unpackLabAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('lab')).map(([k,v])=>[k.slice(3).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<90;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-lab-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
   else{await root.evaluate(e=>e.focus());await page.keyboard.press(map[key]);}
  };
  const advanceTo=async goal=>{
   for(let guard=0;guard<1600;guard++){
    const s=await state(),t=s.ticks;if(t===goal)return;
    assert(t<goal,'deterministic frame exceeded '+goal+'/'+t);assert.equal(s.phase,0,'not terminal before requested frame');
    await page.clock.runFor(Math.max(17,Math.min(2000,100*(goal-t-1))));
   }throw Error('No deterministic clock progress '+goal);
  };
  const checked=async(key=0,count=1)=>{
   if(!count)return state();
   const start=await state();assert.equal(start.phase,0);let expected=start;
   for(let i=0;i<count;i++)expected=oracleLab(expected,i===0?key:0);
   await send(key);await advanceTo(expected.ticks);
   const after=await state();assert.deepEqual(after,expected,'actual input '+key+' count '+count+' / tick '+start.ticks);assertLab(after,assert);return after;
  };
  return {page,root,lcd,val,n,want,send,state,checked,waitReady,errors};
 }
 const qa=p=>p.evaluate(()=>window.labProof);
 async function report(a,key,wait=0){
  const s=await a.state();assert.equal(s.step,CHOOSE);if(wait)await a.checked(0,wait);
  let t=await a.checked(key);assert.equal(t.step,1);assert.equal(t.cfirst,0);assert.equal(t.hguard,+(key===B));
  t=await a.checked(0,8);assert.equal(t.step,2);assert(t.cfirst>0);assert.equal(t.csecond,0);
  return a.checked(0,8);
 }
 async function play(a,plan,delay=0){let s=await a.state();while(!s.phase){assert.equal(s.step,CHOOSE);s=await report(a,(plan.history>>s.round)&1?B:A,delay);assert.equal(s.result,plan.reports[s.round].result);s=await a.checked(0,18);}assert.equal(s.phase,plan.phase);assert.equal(s.hseals,plan.hseals);assert.equal(s.cseals,plan.cseals);return s;}
 async function capture(a,label){if(proof)await a.page.screenshot({path:join(proof,label+'.png')});}
 async function thumb(a,s){
  assert.equal(s.level,0);assert.equal(s.round,1);assert.equal(s.step,REPORT);assert.equal(s.result,5);assert.equal(s.hseals,1);assert.equal(s.cseals,0);assert.equal(s.cguard,1);assert.equal(s.csecond,0);assert(s.hvalue>s.cvalue);
  const shot=await a.root.evaluate(root=>({attrs:Object.fromEntries(Object.entries(root.dataset).filter(([k])=>k.startsWith('lab')).map(([k,v])=>[k.slice(3).toLowerCase(),v])),png:root.querySelector('canvas').toDataURL().split(',')[1]}));
  assert.deepEqual(unpackLabAttrs(shot.attrs),s);assert(proof);
  const png=Buffer.from(shot.png,'base64'),original=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),d=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([original.info.width,original.info.height,original.info.channels],[128,64,4]);assert.deepEqual([d.info.width,d.info.height,d.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,b=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(d.data.subarray(k,k+4).equals(original.data.subarray(b,b+4)));}
  await writeFile(join(proof,'lab--pocket-two-stage-lab-contest.webp'),img);await writeFile(join(proof,'lab-thumb-state.json'),JSON.stringify(s,null,2));await capture(a,'actual-rival-guard');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&host'+(w===844?'&en&color':'')),{page,root,lcd,errors}=a;console.log(engine,w,h);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-lab-lang'),w===844?'1':'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-lab-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=-.5&&b.y>=-.5&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'control fits '+k+'/'+w+'/'+JSON.stringify(b));}
  assert.equal((await qa(page)).found,0);
  if(w===844){
   let s=await report(a,A);assert.equal(s.result,1);await a.checked(0,18);s=await report(a,A);assert.equal(s.result,5);
   if(proof)await thumb(a,s);await a.checked(0,18);s=await play(a,winningPlan(0,true));assert.equal(s.phase,1);
  }else await play(a,winningPlan(0,true,true));
  const q=await qa(page);assert.deepEqual(q.ends,[true]);assert.equal(q.found,1);assert.equal(q.scores.length,1);assert.equal(q.audio,0);assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE),null);assert.deepEqual(errors,[]);await capture(a,'short-'+w+'x'+h);await page.close();
 }
 // Same seed A/B yields independently identical rival and truly different seal.
 let unguarded;
 for(const key of [A,B]){
  const a=await harness(844,390,'?short&host&seed=3&en&color');
  const initial=await a.state();await a.checked(0,100);assert.equal((await qa(a.page)).found,0);
  const s=await report(a,key);assert.equal(s.hfirst,initial.hfirst);
  if(key===A){unguarded=s;assert.equal(s.result,2);assert.equal(s.cseals,1);}
  else{assert.equal(s.henergy,initial.henergy-1);assert.equal(s.hsecond,0);assert.equal(s.cfirst,unguarded.cfirst);assert.equal(s.csecond,unguarded.csecond);assert.equal(s.cvalue,unguarded.cvalue);assert.equal(s.result,4);assert.equal(s.cseals,0);}
  assert.equal((await qa(a.page)).found,1);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // All short seeds, true CPU victory and ties, real loss never earns a score.
 for(let seed=0;seed<8;seed++)for(const mode of ['win','lose','tie']){
  const a=await harness(844,390,'?short&host&seed='+seed+'&en',false);
  const plan=mode==='win'?winningPlan(seed,true,true):mode==='lose'?losingPlan(seed,true):tyingPlan(seed,true);
  const s=await play(a,plan);assert.equal(s.phase,mode==='win'?1:2);if(mode==='lose')assert(s.cseals>s.hseals);if(mode==='tie')assert.equal(s.hseals,s.cseals);
  const q=await qa(a.page);assert.deepEqual(q.ends,[mode==='win']);assert.equal(q.found,1);assert.equal(q.scores.length,mode==='win'?1:0);assert.equal(q.audio,0);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Four consecutive guards deplete energy, zero guard is rejected without changing the round.
 {
  const a=await harness(390,844,'?short&host&seed=3');let s=await a.state();
  while(s.henergy>0){s=await report(a,B);s=await a.checked(0,18);assert.equal(s.phase,0);}
  const before=s,bad=await a.checked(B);assert.equal(bad.event,7);assert.equal(bad.henergy,0);assert.equal(bad.step,CHOOSE);assert.equal(bad.committed,before.committed);assert.equal(bad.hfirst,before.hfirst);assert.equal(bad.history,before.history);
  s=await report(a,A);assert(s.hsecond>0);assert.equal((await qa(a.page)).audio,0);await a.page.close();
 }
 // Jikkuri naturally wins and loses after the ordinary deadline, not merely a mock clock.
 for(const win of [true,false]){
  const a=await harness(844,390,'?short&host&untimed&seed=6&en',false);const before=await a.state();
  await a.page.locator('#pause').click();await a.page.clock.runFor(2000);assert.deepEqual(await a.state(),before);await a.page.locator('#pause').click();
  await a.page.locator('#cut').click();assert.equal(await a.n('cut'),0);
  const s=await play(a,win?winningPlan(6,true,true):losingPlan(6,true),138);assert(s.ticks>650);assert.equal(s.phase,win?1:2);assert.deepEqual((await qa(a.page)).ends,[win]);await capture(a,win?'late-jikkuri-win':'late-jikkuri-loss');assert.deepEqual(a.errors,[]);await a.page.close();
 }
 {
  const a=await harness(844,390,'?short&host');await a.checked(A);
  await a.page.locator('#cut').click();await a.want('cut',1);const ticks=await a.n('ticks');await a.page.clock.runFor(5000);assert.equal(await a.n('ticks'),ticks);assert.deepEqual((await qa(a.page)).ends,[]);assert.equal(await a.n('phase'),3);await a.page.close();
 }
 {
  const a=await harness(390,844,'?short');await a.checked(0,650);assert.equal(await a.n('phase'),3);assert.equal((await qa(a.page)).found,0);assert.deepEqual((await qa(a.page)).ends,[false]);await a.page.close();
 }
 // Actual full 8-stage save/restore from confirmed reports, pause and locales.
 {
  const a=await harness(1280,800,'?en&color',false),{page,state,send,want,waitReady}=a;
  await want('scene','title');await send(B);await want('scene','guide');await send(A);await want('scene','levels');await send(A);await want('scene','field');
  for(let stage=0;stage<8;stage++){
   let s=await state();assert.equal(s.level,stage);assert.equal(s.length,8);const plan=winningPlan(stage,false,true);
   while(!s.phase){
    s=await report(a,(plan.history>>s.round)&1?B:A);s=await a.checked(0,18);
    if(stage===0&&s.committed===2&&s.step===0){
     const saved=s,save=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.deepEqual(save.resume,{stage:0,completed:2,history:s.history});
     await a.checked(A);await a.checked(0,2);await page.reload();await waitReady();await want('scene','title');await send(A);await want('scene','levels');await send(A);await want('scene','field');s=await state();
     assert.deepEqual(s,restoreOracle(0,2,saved.history));assert.equal(s.hseals,saved.hseals);assert.equal(s.cseals,saved.cseals);
     await send(64);await a.want('paused',1);await page.clock.runFor(1000);assert.deepEqual(await state(),s);await send(A);await a.want('paused',0);
    }
    if(stage===1&&s.committed===1){
     const en=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').click();assert.equal(await a.lcd.getAttribute('data-lab-lang'),'0');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),en);
     const ja=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').click();assert.equal(await a.lcd.getAttribute('data-lab-lang'),'2');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),ja);
     const colour=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#palette').click();assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),colour);
    }
   }
   assert.equal(s.phase,1);assert.equal(s.hseals,plan.hseals);assert.equal(s.cseals,plan.cseals);const save=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.equal(save.open,Math.min(8,stage+2));assert(save.records[stage]>0);assert.equal(save.resume,null);
   console.log(engine,'real full contest',stage+1);await send(A);if(stage<7){await want('scene','field');await want('level',stage+1);}
  }
  await want('scene','complete');const saved=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert(saved.records.every(n=>n>0));assert.equal(saved.open,8);assert.equal((await qa(page)).audio,0);assert.deepEqual(a.errors,[]);await capture(a,'full-all-eight');await page.close();
 }
 console.log(engine,'5 sizes, 24 seeded true short outcomes, independent measurements and guard, late outcomes, zero energy, cut, full8, save, three locales, monochrome, exact 2x LCD and zero audio passed');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
