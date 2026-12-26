import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {unpackFoldAttrs,oracleFold,assertFold,passable,pathFold,restored,L,R,U,D,A,B} from './fixtures/reopening-corridor-survey-driver.mjs';
const engine=process.env.FOLD_ENGINE??'chromium',proof=process.env.FOLD_PROOF;
const work=await mkdtemp(join(tmpdir(),'fold-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/reopening-corridor-survey/',SAVE='learning-rogue:reopening-corridor-survey:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ReopeningCorridorSurvey} from './src/mini-games/after-school-rush/pocket/reopening-corridor-survey/ReopeningCorridorSurvey';
const q=new URLSearchParams(location.search),short=q.has('short');
window.foldProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.foldProof.audio++;return old.apply(this,a)};
if(window.AudioContext){for(const n of ['createOscillator','createBufferSource']){const old=AudioContext.prototype[n];AudioContext.prototype[n]=function(...a){window.foldProof.audio++;return old.apply(this,a)};}}
function App(){
 const back=useRef(null),[language,L]=useState(q.has('en')?'ENGLISH':'HIRAGANA'),[mono,M]=useState(!q.has('color')),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <ReopeningCorridorSurvey embedded={short} languageMode={language} palette={mono?'pocket':'original'} trialSeed={Number(q.get('seed')||0)} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.foldProof.found++} onTrialEnd={short?n=>window.foldProof.ends.push(n):undefined} onScore={n=>window.foldProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/reopening-corridor-survey/'+n,[(n.endsWith('.wasm')&&process.env.FOLD_TEMP_WASM)||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.reopening-corridor-survey'),lcd=root.locator('canvas');
  const val=async k=>await root.getAttribute('data-fold-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const waitReady=()=>root.locator('[data-fold-control="16"]:enabled').waitFor({timeout:12000});
  await waitReady();
  const state=async()=>unpackFoldAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('fold')).map(([k,v])=>[k.slice(4).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<90;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-fold-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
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
   for(let i=0;i<count;i++)expected=oracleFold(expected,i===0?key:0);
   await send(key);await advanceTo(expected.ticks);
   const after=await state();assert.deepEqual(after,expected,'actual input '+key+' count '+count+' / tick '+start.ticks);assertFold(after,assert);return after;
  };
  return {page,root,lcd,val,n,want,send,state,checked,waitReady,errors};
 }
 const qa=p=>p.evaluate(()=>window.foldProof);
 async function walk(a,x,y,delay=0){let s=await a.state();for(const k of pathFold(s,x,y)){s=await a.checked(k);if(delay&&!s.phase)s=await a.checked(0,delay);}return s;}
 async function activate(a,i=0){const s=await a.state();const v=await walk(a,s['sx'+i],s['sy'+i]);assert(v.timer>0&&v.used&(1<<i));return v;}
 async function sample(a,which){const s=await a.state();await walk(a,which===1?4:8,which===1?s.sampley1:s.sampley2);const v=await a.checked(A);assert(v.found&which);return v;}
 async function solve(a){let s=await a.state();if(!s.timer&&s.found!==3)s=await activate(a,!(s.used&1)?0:1);if(!(s.found&1))s=await sample(a,1);if(!(s.found&2))s=await sample(a,2);s=await walk(a,1,3);assert.equal(s.phase,1);assert.equal(s.found,3);assert.equal(s.event,8);assert.equal(s.forced,0);return s;}
 async function capture(a,label){if(proof)await a.page.screenshot({path:join(proof,label+'.png')});}
 async function thumbnail(a,s){
  assert.equal(s.level,0);assert.equal(s.ticks,5);assert.equal(s.x,5);assert.equal(s.y,3);assert.equal(s.found,1);assert.equal(s.timer,87);assert.equal(s.used,1);assert.equal(s.phase,0);
  const shot=await a.root.evaluate(root=>({attrs:Object.fromEntries(Object.entries(root.dataset).filter(([k])=>k.startsWith('fold')).map(([k,v])=>[k.slice(4).toLowerCase(),v])),png:root.querySelector('canvas').toDataURL().split(',')[1]}));
  assert.deepEqual(unpackFoldAttrs(shot.attrs),s);assert(proof);
  const png=Buffer.from(shot.png,'base64'),original=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),d=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([original.info.width,original.info.height,original.info.channels],[128,64,4]);assert.deepEqual([d.info.width,d.info.height,d.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,b=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(d.data.subarray(k,k+4).equals(original.data.subarray(b,b+4)));}
  await writeFile(join(proof,'lab--pocket-reopening-corridor-survey.webp'),img);await writeFile(join(proof,'fold-thumb-state.json'),JSON.stringify(s,null,2));await capture(a,'actual-open-wall-survey');
 }
 const cases=[[844,390],[320,568],[568,320],[390,844],[1280,800],[390,844],[844,390],[1280,800]];
 for(let seed=0;seed<8;seed++){
  const [w,h]=cases[seed],a=await harness(w,h,'?short&host&seed='+seed+(seed===0?'&en&color':'')),{page,root,lcd,errors}=a;console.log(engine,w,h,'seed',seed);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-fold-lang'),seed===0?'1':'2');assert(await lcd.getAttribute('aria-label'));
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-fold-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9&&b.x>=-.5&&b.y>=-.5&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'control fits '+k+'/'+w+'/'+JSON.stringify(b));assert(await root.locator('[data-fold-control="'+k+'"]').getAttribute('aria-label'));}
  assert.equal((await qa(page)).found,0);
  if(seed===0){await a.checked(R);await a.checked(R);await a.checked(R);await a.checked(A);const s=await a.checked(R);if(proof)await thumbnail(a,s);}
  await solve(a);
  const q=await qa(page);assert.deepEqual(q.ends,[true]);assert.equal(q.found,1);assert.equal(q.scores.length,1);assert.equal(q.audio,0);assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE),null);assert.deepEqual(errors,[]);await capture(a,'short-'+seed+'-'+w+'x'+h);await page.close();
 }
 // Genuine same-cell closed -> simultaneous whole topology opens -> restored.
 {
  const a=await harness(844,390,'?short&host&en&color');let s=await a.checked(B);assert.equal(s.started,0);s=await a.checked(A);assert.equal(s.found,0);assert.equal((await qa(a.page)).found,0);
  await a.checked(U);await a.checked(R);s=await a.checked(R);assert.equal(s.timer,0);const closed=s;
  s=await a.checked(R);assert.equal(s.x,3);assert.equal(s.event,5);assert(!passable(s,4,2));
  s=await a.checked(D);assert.equal(s.event,2);const open=s;for(let y=0;y<7;y++){assert.equal(open['fixed'+y],closed['fixed'+y]);assert.equal(open['pass'+y]&~closed['pass'+y],closed['fold'+y]);}
  await walk(a,3,1);s=await a.checked(R);assert.equal(s.x,3);assert.equal(s.event,5);
  await walk(a,3,2);s=await a.checked(R);assert.equal(s.x,4);assert.equal(s.y,2);s=await a.checked(A);assert.equal(s.found,0);
  await walk(a,4,3);s=await a.checked(A);assert.equal(s.found,1);s=await a.checked(A);assert.equal(s.found,1);assert.equal(s.event,7);
  s=await walk(a,5,3);assert.equal(s.x,5);assert(passable(s,5,3));const last=[s.safex,s.safey];
  s=await a.checked(0,s.timer);assert.equal(s.event,4);assert.equal(s.forced,1);assert.equal(s.seals,1);assert.equal(s.found,0);assert.deepEqual([s.x,s.y],last);assert.deepEqual([s.x,s.y],[3,2]);
  for(let y=0;y<7;y++)assert.equal(s['pass'+y],closed['pass'+y]);s=await a.checked(R);assert.equal(s.x,3);assert.equal(s.event,5);assert(!passable(s,4,2));
  await activate(a,1);s=await walk(a,4,4);s=await a.checked(0,s.timer);assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.seals,0);assert(passable(s,s.x,s.y));assert.deepEqual((await qa(a.page)).ends,[false]);assert.equal((await qa(a.page)).found,1);await capture(a,'actual-safety-loss');assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // The same actual marked cell (not an adjacent unmarked cell) is blocked,
 // opens, is sampled once, and blocks again after forced restoration.
 {
  const a=await harness(390,844,'?short&host&seed=1');await a.checked(U);await a.checked(R);let s=await a.checked(R);assert.deepEqual([s.x,s.y],[3,2]);assert.equal(s.sampley1,2);
  s=await a.checked(R);assert.equal(s.event,5);assert(!passable(s,4,2));assert.equal(s.found,0);
  s=await a.checked(D);assert.equal(s.event,2);await a.checked(U);s=await a.checked(R);assert.deepEqual([s.x,s.y],[4,2]);s=await a.checked(A);assert.equal(s.event,3);assert.equal(s.found,1);s=await a.checked(A);assert.equal(s.event,7);assert.equal(s.found,1);
  s=await a.checked(0,s.timer);assert.equal(s.event,4);assert.equal(s.found,0);assert.deepEqual([s.x,s.y],[3,2]);assert(!passable(s,4,2));
  s=await a.checked(R);assert.equal(s.event,5);assert.deepEqual([s.x,s.y],[3,2]);assert.deepEqual((await qa(a.page)).ends,[]);assert.equal((await qa(a.page)).found,1);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Closure with both measurements never teleports to a fake win; unsafe mark is lost.
 {
  const a=await harness(390,844,'?short&host');await activate(a);await sample(a,1);let s=await sample(a,2);assert.equal(s.found,3);s=await a.checked(0,s.timer);assert.equal(s.forced,1);assert.equal(s.found,1);assert.equal(s.phase,0);s=await walk(a,1,3);assert.equal(s.phase,0);assert.deepEqual((await qa(a.page)).ends,[]);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Real no-switch natural loss while safe; real unqualified wall-attempt budget loss.
 {
  const a=await harness(390,844,'?short&host&untimed');let s=await activate(a);s=await a.checked(0,s.timer);assert.equal(s.event,6);s=await activate(a,1);s=await a.checked(0,s.timer);assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.switches,1);assert.equal(s.seals,2);assert.deepEqual((await qa(a.page)).ends,[false]);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 {
  const a=await harness(1280,800,'?short&host',false);let s=await a.state();for(let i=0;i<s.budget;i++)s=await a.checked(L);
  assert.equal(s.phase,2);assert.equal(s.reason,3);assert.equal(s.started,0);assert.equal(s.moves,0);assert.equal((await qa(a.page)).found,0);assert.deepEqual((await qa(a.page)).ends,[false]);await a.page.close();
 }
 // Continuous held direction actually crosses an automatically opened wall; no additional action button.
 {
  const a=await harness(1280,800,'?short&host',false);const before=await a.state();await a.root.evaluate(e=>e.focus());
  await a.page.keyboard.down('ArrowRight');let expected=before;for(const k of [R,0,R,0,R])expected=oracleFold(expected,k);
  await a.page.clock.runFor(500);for(let i=0;i<12&&await a.n('ticks')<5;i++)await a.page.clock.runFor(17);await a.page.keyboard.up('ArrowRight');
  const s=await a.state();assert.deepEqual(s,expected);assert.equal(s.x,4);assert(s.timer>0);assert.equal(s.activated,0);assert.equal((await qa(a.page)).found,1);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Jikkuri idle longer than the normal total deadline, no early qualification.
 {
  const a=await harness(844,390,'?short&host&untimed&seed=7&en',false);const before=await a.state();
  await a.page.locator('#pause').click();await a.page.clock.runFor(2000);assert.deepEqual(await a.state(),before);await a.page.locator('#pause').click();
  await a.page.locator('#cut').click();assert.equal(await a.n('cut'),0);let s=await a.checked(0,700);assert.equal(s.started,0);assert.equal(s.timer,0);assert.equal((await qa(a.page)).found,0);
  s=await solve(a);assert(s.ticks>650&&s.phase===1);assert.deepEqual((await qa(a.page)).ends,[true]);await capture(a,'late-jikkuri-clear');assert.deepEqual(a.errors,[]);await a.page.close();
 }
 {
  const a=await harness(390,844,'?short&host');await a.checked(R);await a.page.locator('#cut').click();await a.want('cut',1);const ticks=await a.n('ticks');await a.page.clock.runFor(5000);assert.equal(await a.n('ticks'),ticks);assert.deepEqual((await qa(a.page)).ends,[]);assert.equal(await a.n('phase'),3);await a.page.close();
 }
 {
  const a=await harness(390,844,'?short');await a.checked(0,650);assert.equal(await a.n('phase'),3);assert.equal((await qa(a.page)).found,0);assert.deepEqual((await qa(a.page)).ends,[false]);await a.page.close();
 }
 // All 8 real full corridors and active-phase save/reload: never restore a fresh timer.
 {
  const a=await harness(1280,800,'?en&color',false),{page,send,want,waitReady}=a;
  await want('scene','title');await send(B);await want('scene','guide');await send(A);await want('scene','levels');await send(A);await want('scene','field');
  for(let stage=0;stage<8;stage++){
   let s=await a.state();assert.equal(s.level,stage);assert.equal(s.trial,0);
   if(stage===0){
    await activate(a);s=await sample(a,1);s=await a.checked(0,5);const saved=s,record=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.equal(record.resume.stage,0);const expected=restored(0,record.resume.history);assert(expected);
    for(const k of Object.keys(expected).filter(k=>k!=='ticks'))assert.equal(expected[k],saved[k],k);
    await page.reload();await waitReady();await want('scene','title');await send(A);await want('scene','levels');await send(A);await want('scene','field');s=await a.state();assert.deepEqual(s,expected);assert.equal(s.timer,saved.timer);assert.equal(s.found,1);
    await send(64);await a.want('paused',1);await page.clock.runFor(1000);assert.deepEqual(await a.state(),s);await send(A);await a.want('paused',0);
   }
   if(stage===1){
    const en=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').click();assert.equal(await a.lcd.getAttribute('data-fold-lang'),'0');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),en);
    const ja=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').click();assert.equal(await a.lcd.getAttribute('data-fold-lang'),'2');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),ja);const col=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#palette').click();assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),col);
   }
   s=await solve(a);const record=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.equal(record.resume,null);assert.equal(record.open,Math.min(8,stage+2));assert(record.records[stage]>0);console.log(engine,'full corridor',stage+1);
   await send(A);if(stage<7){await want('scene','field');await want('level',stage+1);}
  }
  await want('scene','complete');const record=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert(record.records.every(n=>n>0));assert.equal(record.open,8);assert.equal((await qa(page)).audio,0);assert.deepEqual(a.errors,[]);await capture(a,'full-all-eight');await page.close();
 }
 console.log(engine,'real 8 seeded short routes and 5 sizes, simultaneous cell transitions, fixed wall, sample duplicate, safe ejection, natural safety/switch/step losses, held direction, true late/cut, full8 active save, 3 locales, mono, exact LCD and silence passed');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
