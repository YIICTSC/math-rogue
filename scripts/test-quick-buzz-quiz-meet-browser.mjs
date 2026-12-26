import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {questions,unpackBuzzAttrs,oracleBuzz,assertBuzz,READ,RACE,ANSWER,RESULT,A,B,U,D} from './fixtures/quick-buzz-quiz-meet-driver.mjs';
const engine=process.env.BUZZ_ENGINE??'chromium',proof=process.env.BUZZ_PROOF;
const work=await mkdtemp(join(tmpdir(),'buzz-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/quick-buzz-quiz-meet/',SAVE='learning-rogue:quick-buzz-quiz-meet:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {QuickBuzzQuizMeet} from './src/mini-games/after-school-rush/pocket/quick-buzz-quiz-meet/QuickBuzzQuizMeet';
const q=new URLSearchParams(location.search),short=q.has('short');
window.buzzProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.buzzProof.audio++;return old.apply(this,a)};
if(window.AudioContext){for(const n of ['createOscillator','createBufferSource']){const old=AudioContext.prototype[n];AudioContext.prototype[n]=function(...a){window.buzzProof.audio++;return old.apply(this,a)};}}
function App(){
 const back=useRef(null),[language,L]=useState(q.has('en')?'ENGLISH':'HIRAGANA'),[mono,M]=useState(!q.has('color')),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <QuickBuzzQuizMeet embedded={short} languageMode={language} palette={mono?'pocket':'original'} trialSeed={Number(q.get('seed')||0)} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.buzzProof.found++} onTrialEnd={short?n=>window.buzzProof.ends.push(n):undefined} onScore={n=>window.buzzProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/quick-buzz-quiz-meet/'+n,[(n.endsWith('.wasm')&&process.env.BUZZ_TEMP_WASM)||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.quick-buzz-quiz-meet'),lcd=root.locator('canvas');
  const val=async k=>await root.getAttribute('data-buzz-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const waitReady=()=>root.locator('[data-buzz-control="16"]:enabled').waitFor({timeout:12000});
  await waitReady();
  const state=async()=>unpackBuzzAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('buzz')).map(([k,v])=>[k.slice(4).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<90;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-buzz-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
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
   for(let i=0;i<count;i++)expected=oracleBuzz(expected,i===0?key:0);
   await send(key);await advanceTo(expected.ticks);
   const after=await state();assert.deepEqual(after,expected,'actual input '+key+' count '+count+' / tick '+start.ticks);assertBuzz(after,assert);return after;
  };
  return {page,root,lcd,val,n,want,send,state,checked,waitReady,errors};
 }
 const qa=p=>p.evaluate(()=>window.buzzProof);
 const answer=async(a,wait=0,wrong=false)=>{
  let s=await a.state();assert.equal(s.step,2);assert.equal(s.owner,1);
  const target=wrong?(s.correct+1)%3:s.correct;
  while(s.selection!==target)s=await a.checked((s.selection+1)%3===target?D:U);
  if(s.age<wait)s=await a.checked(0,wait-s.age);
  s=await a.checked(B);assert.equal(s.result,wrong?4:3);return s;
 };
 const next=async(a,s)=>{assert.equal(s.step,3);return a.checked(0,RESULT-s.age);};
 const playerRound=async(a,wait=0)=>{
  let s=await a.state();if(s.step===0)s=await a.checked(0,READ-s.age);assert.equal(s.step,1);
  s=await a.checked(A);assert.equal(s.owner,1);return next(a,await answer(a,wait));
 };
 const rivalRound=async a=>{
  let s=await a.state();if(s.step===0)s=await a.checked(0,READ-s.age);assert.equal(s.step,1);
  if(s.cpubuzz<0)s=await a.checked(0,RACE-s.age);
  else{s=await a.checked(0,s.cpubuzz-s.age);assert.equal(s.owner,2);s=await a.checked(0,s.cpudelay-s.age);}
  return next(a,s);
 };
 async function finish(a,wait=0){let s=await a.state();while(!s.phase)s=await playerRound(a,wait);assert.equal(s.phase,1);assert(s.player>0&&s.player>s.cpu&&s.committed===s.length);return s;}
 async function capture(a,label){if(proof)await a.page.screenshot({path:join(proof,label+'.png')});}
 async function thumbnail(a,s){
  assert.equal(s.level,0);assert.equal(s.question,2);assert.equal(s.step,2);assert.equal(s.owner,1);assert.equal(s.player,2);assert.equal(s.cpu,2);assert.equal(s.humancorrect,1);assert.equal(s.cpucorrect,1);assert.equal(s.selection,s.correct);
  // Atomic native vector and canvas are observed while the virtual clock is paused.
  const shot=await a.root.evaluate(root=>({attrs:Object.fromEntries(Object.entries(root.dataset).filter(([k])=>k.startsWith('buzz')).map(([k,v])=>[k.slice(4).toLowerCase(),v])),png:root.querySelector('canvas').toDataURL().split(',')[1]}));
  assert.deepEqual(unpackBuzzAttrs(shot.attrs),s);assert(proof);
  const png=Buffer.from(shot.png,'base64'),original=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([original.info.width,original.info.height,original.info.channels],[128,64,4]);
  const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),decoded=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([decoded.info.width,decoded.info.height,decoded.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,b=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(decoded.data.subarray(k,k+4).equals(original.data.subarray(b,b+4)));}
  await writeFile(join(proof,'lab--pocket-quick-buzz-quiz-meet.webp'),img);await writeFile(join(proof,'buzz-thumb-state.json'),JSON.stringify(s,null,2));await capture(a,'real-buzz-possession');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&host'+(w===844?'&en&color':'')),{page,root,lcd,state,checked,errors}=a;console.log(engine,w,h);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-buzz-lang'),w===844?'1':'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-buzz-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=-.5&&b.y>=-.5&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'control fits '+k+'/'+w+'/'+JSON.stringify(b));}
  assert.equal((await qa(page)).found,0);
  if(w===844){
   // CPU actual question 1, human actual question 2, human claims question 3.
   let s=await rivalRound(a);assert.equal(s.cpu,2);assert.equal((await qa(page)).found,0);
   s=await playerRound(a);assert.equal(s.player,2);s=await checked(0,READ);s=await checked(A);while(s.selection!==s.correct)s=await checked((s.selection+1)%3===s.correct?D:U);
   if(proof)await thumbnail(a,s);
   s=await next(a,await answer(a));assert.equal(s.humancorrect,2);await finish(a);
  }else await finish(a);
  const q=await qa(page);assert.deepEqual(q.ends,[true]);assert.equal(q.found,1);assert.equal(q.scores.length,1);assert.equal(q.audio,0);assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE),null);assert.deepEqual(errors,[]);await capture(a,'short-'+w+'x'+h);await page.close();
 }
 // Actual incorrect attempts outside possession, CPU wins, mutual penalty,
 // same-tick CPU has right and late A/B cannot steal.
 {
  const a=await harness(844,390,'?short&host&color&en');let s=await a.checked(A,READ);assert.equal(s.started,0);assert.equal(s.owner,0);
  s=await a.checked(B,s.cpubuzz-1);assert.equal(s.owner,0);s=await a.checked(A);assert.equal(s.owner,2);s=await a.checked(B,s.cpudelay);assert.equal(s.result,6);assert.equal(s.cpu,2);assert.equal(s.player,0);assert.equal((await qa(a.page)).found,0);s=await next(a,s);
  s=await a.checked(0,READ+RACE);assert.equal(s.result,8);assert.equal(s.player,-1);assert.equal(s.cpu,1);s=await next(a,s);
  while(!s.phase)s=await rivalRound(a);assert.equal(s.phase,2);assert(s.cpucorrect>0&&s.cpu>s.player);assert.deepEqual((await qa(a.page)).ends,[false]);assert.equal((await qa(a.page)).found,0);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // A score-valence loss must not falsely say that the CPU outscored the
 // human. With seed 1 and neither human claim nor points, real P=-1/C=-2.
 {
  const a=await harness(844,390,'?short&host&seed=1&en&color');let s=await a.state();
  while(!s.phase)s=await rivalRound(a);
  assert.equal(s.phase,2);assert.equal(s.player,-1);assert.equal(s.cpu,-2);assert.equal(s.started,0);
  assert.equal((await a.root.locator('figcaption').innerText()).trim(),'Score too low. A positive score is required.');
  const en=await a.lcd.evaluate(c=>c.toDataURL());await a.page.locator('#lang').click();assert.equal((await a.root.locator('figcaption').innerText()).trim(),'得点不足。正の得点が必要。');
  const ja=await a.lcd.evaluate(c=>c.toDataURL());assert.notEqual(ja,en);await a.page.locator('#lang').click();assert.equal((await a.root.locator('figcaption').innerText()).trim(),'てんが たりない。ゼロより おおくしよう。');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),ja);
  assert.deepEqual((await qa(a.page)).ends,[false]);assert.equal((await qa(a.page)).found,0);assert.equal((await qa(a.page)).audio,0);
  assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Actual tie is not a win. Intentional wrong response and independent
 // answer deadline for the first-right holder.
 for(const mode of ['tie','wrong','timeout']){
  const a=await harness(390,844,'?short&host');let s=await a.state();
  while(!s.phase){
   if(mode==='tie'){s=[2,4].includes(s.question)?await playerRound(a):await rivalRound(a);}
   else {s=await a.checked(0,READ);s=await a.checked(A);s=mode==='wrong'?await answer(a,0,true):await a.checked(0,ANSWER);s=await next(a,s);}
  }
  assert.equal(s.phase,2);assert.deepEqual((await qa(a.page)).ends,[false]);assert.equal((await qa(a.page)).found,1);if(mode==='tie'){assert.equal(s.player,s.cpu);assert(s.humancorrect>0&&s.cpucorrect>0);}
  else if(mode==='wrong')assert.equal(s.humanwrong,5);else assert.equal(s.timeouts,5);
  assert.equal((await qa(a.page)).audio,0);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 {
  const a=await harness(844,390,'?short&host&untimed&seed=6&en');let before=await a.state();
  await a.page.locator('#pause').click();await a.page.clock.runFor(2000);assert.deepEqual(await a.state(),before);await a.page.locator('#pause').click();
  await a.page.locator('#cut').click();assert.equal(await a.n('cut'),0);
  const s=await finish(a,77);assert(s.ticks>450&&s.level===6);assert.deepEqual((await qa(a.page)).ends,[true]);assert.equal((await qa(a.page)).audio,0);await capture(a,'late-jikkuri');assert.deepEqual(a.errors,[]);await a.page.close();
 }
 {
  const a=await harness(844,390,'?short&host');await a.checked(0,READ);await a.checked(A);
  await a.page.locator('#cut').click();await a.want('cut',1);const ticks=await a.n('ticks');await a.page.clock.runFor(5000);assert.equal(await a.n('ticks'),ticks);assert.deepEqual((await qa(a.page)).ends,[]);assert.equal(await a.n('phase'),3);await a.page.close();
 }
 // Full eight distinct 15-question rounds via the real cabinet. Save at
 // settled question boundaries; reload during a pending question and resume
 // precisely the last committed scores. No hidden state or transient right.
 {
  const a=await harness(1280,800,'?en&color',false),{page,root,state,send,want,waitReady}=a;
  await want('scene','title');await send(A);await want('scene','levels');await send(A);await want('scene','field');
  for(let stage=0;stage<8;stage++){
   let s=await state();assert.equal(s.level,stage);assert.equal(s.length,15);
   while(!s.phase){
    s=await playerRound(a);
    if(stage===0&&s.committed===2&&s.step===0){
     const save=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.equal(save.resume.completed,2);assert.equal(save.resume.humanright,2);assert.equal(save.resume.humancorrect,2);
     await a.checked(0,READ);await a.checked(A);await page.reload();await waitReady();await want('scene','title');await send(A);await want('scene','levels');await send(A);await want('scene','field');s=await state();
     assert.equal(s.question,2);assert.equal(s.step,0);assert.equal(s.owner,0);assert.equal(s.humanright,2);assert.equal(s.player,4);assert.equal(s.cpuright,0);
    }
    if(stage===1&&s.committed===1){
     const original=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').click();await a.lcd.getAttribute('data-buzz-lang');assert.equal(await a.lcd.getAttribute('data-buzz-lang'),'0');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),original);
     const ja=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').click();assert.equal(await a.lcd.getAttribute('data-buzz-lang'),'2');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),ja);assert((await a.lcd.getAttribute('aria-label')).includes(questions[15+s.question].q[2]));
     const colour=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#palette').click();assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),colour);
    }
   }
   assert.equal(s.phase,1);assert.equal(s.humancorrect,15);assert.equal(s.player,30);const save=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.equal(save.open,Math.min(8,stage+2));assert(save.records[stage]>0);assert.equal(save.resume,null);
   console.log(engine,'full',stage+1,'15 independent quiz questions');
   await send(A);if(stage<7){await want('scene','field');await want('level',stage+1);}
  }
  await want('scene','complete');const save=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.equal(save.open,8);assert(save.records.every(n=>n>0));assert.equal((await qa(page)).audio,0);assert.deepEqual(a.errors,[]);await capture(a,'all-8-complete');await page.close();
 }
 console.log(engine,'actual five sizes, first-right, real CPU score, tie/wrong/timeout/mutual, late Jikkuri, cut, full 8, save/reopen, three languages, palettes, zero audio passed');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
