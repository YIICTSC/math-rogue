import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {unpackNotchAttrs,oracleNotch,assertNotch,passable,pathNotch,station,targets,tagOf,sideOf,humanDecision,restoreNotch,L,R,U,D,A,B} from './fixtures/linked-notch-record-race-driver.mjs';
const engine=process.env.NOTCH_ENGINE??'chromium',proof=process.env.NOTCH_PROOF;
const work=await mkdtemp(join(tmpdir(),'notch-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/linked-notch-record-race/',SAVE='learning-rogue:linked-notch-record-race:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {LinkedNotchRecordRace} from './src/mini-games/after-school-rush/pocket/linked-notch-record-race/LinkedNotchRecordRace';
const q=new URLSearchParams(location.search),short=q.has('short');
window.notchProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.notchProof.audio++;return old.apply(this,a)};
if(window.AudioContext){for(const n of ['createOscillator','createBufferSource']){const old=AudioContext.prototype[n];AudioContext.prototype[n]=function(...a){window.notchProof.audio++;return old.apply(this,a)};}}
function App(){
 const back=useRef(null),[language,L]=useState(q.has('en')?'ENGLISH':'HIRAGANA'),[mono,M]=useState(!q.has('color')),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <LinkedNotchRecordRace embedded={short} languageMode={language} palette={mono?'pocket':'original'} trialSeed={Number(q.get('seed')||0)} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.notchProof.found++} onTrialEnd={short?n=>window.notchProof.ends.push(n):undefined} onScore={n=>window.notchProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/linked-notch-record-race/'+n,[(n.endsWith('.wasm')&&process.env.NOTCH_TEMP_WASM)||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.linked-notch-record-race'),lcd=root.locator('canvas');
  const val=async k=>await root.getAttribute('data-notch-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const waitReady=()=>root.locator('[data-notch-control="16"]:enabled').waitFor({timeout:12000});
  await waitReady();
  const state=async()=>unpackNotchAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('notch')).map(([k,v])=>[k.slice(5).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<90;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-notch-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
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
   for(let i=0;i<count;i++)expected=oracleNotch(expected,i===0?key:0);
   await send(key);await advanceTo(expected.ticks);
   const after=await state();assert.deepEqual(after,expected,'actual input '+key+' count '+count+' / tick '+start.ticks);assertNotch(after,assert);return after;
  };
  return {page,root,lcd,val,n,want,send,state,checked,waitReady,errors};
 }
 const qa=p=>p.evaluate(()=>window.notchProof);
 async function walk(a,x,y){let s=await a.state();const path=pathNotch(s,'h',x,y);assert(path);for(const k of path)s=await a.checked(k);assert.equal(s.hx,x);assert.equal(s.hy,y);return s;}
 async function select(a,id){let s=await a.state(),n=0;while(s.hselected!==id){assert(++n<=4);s=await a.checked(A);}return s;}
 async function use(a,id){let s=await a.state();await walk(a,...station(s,targets[id]));s=await a.state();while(!sideOf(s,'h').hand.includes(id)){assert(!s.phase&&s.hlen<4);s=await a.checked(0,Math.max(1,12-s.hgauge));}
  await select(a,id);s=await a.checked(B);assert(s.hconsumed&(1<<id));return s;
 }
 async function solve(a){let s=await a.state(),n=0;while(!s.phase){assert(++n<1500);const k=humanDecision(s);s=await a.checked(k,k?1:Math.max(1,12-s.hgauge));}assert.equal(s.phase,1);assert.equal(s.hrecords,3);assert.equal(s.hprepared,7);assert.equal(s.hplacements,3);return s;}
 async function capture(a,label){if(proof)await a.page.screenshot({path:join(proof,label+'.png')});}
 async function thumb(a,s){
  assert.equal(s.level,0);assert.equal(s.hx,3);assert.equal(s.hy,2);assert.equal(s.hprepared,7);assert.deepEqual([s.hfifo0,s.hfifo1],[2,3]);assert.equal(s.hremoved,0);assert.equal(s.hoccupancy,6);assert.equal(s.hrecords,0);assert(s.cmoves>0);assert.equal(s.phase,0);
  const shot=await a.root.evaluate(root=>({attrs:Object.fromEntries(Object.entries(root.dataset).filter(([k])=>k.startsWith('notch')).map(([k,v])=>[k.slice(5).toLowerCase(),v])),png:root.querySelector('canvas').toDataURL().split(',')[1]}));
  assert.deepEqual(unpackNotchAttrs(shot.attrs),s);assert(proof);
  const png=Buffer.from(shot.png,'base64'),original=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer(),d=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([original.info.width,original.info.height,original.info.channels],[128,64,4]);assert.deepEqual([d.info.width,d.info.height,d.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,b=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(d.data.subarray(k,k+4).equals(original.data.subarray(b,b+4)));}
  await writeFile(join(proof,'lab--pocket-linked-notch-record-race.webp'),img);await writeFile(join(proof,'notch-thumb-state.json'),JSON.stringify(s,null,2));await capture(a,'actual-fifo-passage');
 }
 const sizes=[[844,390],[320,568],[568,320],[390,844],[1280,800],[390,844],[844,390],[1280,800]];
 for(let seed=0;seed<8;seed++){
  const [w,h]=sizes[seed],a=await harness(w,h,'?short&host&seed='+seed+(seed===0?'&en&color':''));const {page,root,lcd,errors}=a;console.log(engine,w,h,'seed',seed);
  const g=await lcd.boundingBox();assert(g&&Math.abs(g.width/g.height-2)<.06);assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-notch-lang'),seed===0?'1':'2');assert(await lcd.getAttribute('aria-label'));
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-notch-control="'+k+'"]').boundingBox();assert(b&&b.width>=43.9&&b.height>=43.9&&b.x>=-.5&&b.y>=-.5&&b.x+b.width<=w+.5&&b.y+b.height<=h+.5,'button fits '+k+'/'+w);assert(await root.locator('[data-notch-control="'+k+'"]').getAttribute('aria-label'));}
  assert.equal((await qa(page)).found,0);
  if(seed===0){let s=await a.checked(0,60);assert.equal(s.hhead,4);assert.equal(s.cgauge,12);assert.equal(s.hhand0,0);assert.equal(s.chand0,1);await use(a,0);assert(!passable(await a.state(),'h',3,2));await use(a,2);s=await use(a,3);assert.equal(s.hremoved,0);assert(passable(s,'h',3,2));s=await walk(a,3,2);if(proof)await thumb(a,s);}
  const s=await solve(a);const q=await qa(page);assert.deepEqual(q.ends,[true]);assert.equal(q.found,1);assert.equal(q.scores.length,1);assert.equal(q.audio,0);assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE),null);assert.deepEqual(errors,[]);await capture(a,'short-'+seed+'-'+w+'x'+h);await page.close();
 }
 // Same-seed equal elapsed traces, true notch bonus and genuine next physical draw.
 let matched;
 for(const yes of [true,false]){
  const a=await harness(844,390,'?short&host&en',false);let s=await a.checked(0,11);assert.equal(s.hlen,0);s=await a.checked(0);assert.equal(s.hhand0,0);assert.equal(s.chand0,1);
  s=await a.checked(0,48);assert.equal(s.hhead,4);assert.equal(s.hgauge,12);assert.equal(s.hdraws,4);assert.equal((await qa(a.page)).found,0);
  await walk(a,2,2);s=await a.checked(yes?0:A);const id=yes?0:1;assert.equal(s.hselected,id);const preview=s;assert.equal(s.hconsumed,0);assert.equal(s.hprev,-1);assert.equal(s.hbonuses,0);
  s=await a.checked(B);assert.equal(s.hfifo0,id);assert.equal(s.hhead,5);assert.equal(s.hgauge,0);
  await walk(a,1,1);s=await a.checked(yes?A:0);assert.equal(s.hselected,2);const pre=s;s=await a.checked(B);assert.equal(s.hfifo1,2);assert.equal(s.hbonuses,yes?1:0);assert.equal(s.hgauge,pre.hgauge+1+(yes?6:0));const post=s;s=await a.checked(0,2);
  if(yes){matched={post,s};assert.equal(s.hhand3,5);}else{assert.equal(post.ticks,matched.post.ticks);assert.equal(matched.post.hgauge-post.hgauge,6);assert.equal(s.ticks,matched.s.ticks);assert.equal(matched.s.hhead,s.hhead+1);for(const k of Object.keys(s).filter(k=>k.startsWith('c')))assert.equal(s[k],matched.s[k],k);}
  assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Actual occupied gate blocks; rejected duplicate/invalid same-tag do not
 // consume, add gauge or mutate FIFO. Oldest exact identity removed by third.
 {
  const a=await harness(390,844,'?short&host');await a.checked(0,60);let s=await use(a,0);assert.equal(s.hfifo0,0);
  s=await a.checked(R);assert.equal(s.hx,2);assert.equal(s.hevent,3);assert(!passable(s,'h',3,2));
  await select(a,1);let before=await a.state();s=await a.checked(B);assert.equal(s.hevent,7);for(const k of ['hconsumed','hbonuses','hprev','hfifo0','hfifo1'])assert.equal(s[k],before[k],k);
  await select(a,3);before=await a.state();assert.equal(before.htag,before.hprev);s=await a.checked(B);assert.equal(s.hevent,7);for(const k of ['hconsumed','hbonuses','hprev','hfifo0','hfifo1'])assert.equal(s[k],before[k],k);
  s=await use(a,2);assert.deepEqual([s.hfifo0,s.hfifo1],[0,2]);assert(!passable(s,'h',3,2));
  s=await use(a,3);assert.equal(s.hremoved,0);assert.deepEqual([s.hfifo0,s.hfifo1],[2,3]);assert(passable(s,'h',3,2));assert(!sideOf(s,'h').hand.includes(0));
  s=await walk(a,3,2);assert.equal(s.hx,3);assert.equal(s.hrecords,0);s=await use(a,4);assert.equal(s.hrecords,1);s=await use(a,5);assert.equal(s.phase,1);assert.deepEqual((await qa(a.page)).ends,[true]);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Genuine finite filing/attempt losses, no false qualification or tag credit.
 {
  const a=await harness(390,844,'?short&host&untimed');let s=await a.state();
  while(!s.phase){if(s.hlen){const before=s;s=await a.checked(B);assert.equal(s.hprev,before.hprev);assert.equal(s.hbonuses,before.hbonuses);}else s=await a.checked(0,Math.max(1,12-s.hgauge));}
  assert.equal(s.reason,2);assert(s.hfiled>0);assert.equal(s.haccepted,0);assert.equal(s.hstarted,0);assert.deepEqual((await qa(a.page)).ends,[false]);assert.equal((await qa(a.page)).found,0);await a.page.close();
 }
 {
  const a=await harness(1280,800,'?short&host',false);let s=await a.state();for(let i=0;i<s.budget;i++)s=await a.checked(L);
  assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.hstarted,0);assert.equal(s.hmoves,0);assert.equal((await qa(a.page)).found,0);assert.deepEqual((await qa(a.page)).ends,[false]);await a.page.close();
 }
 // A rival wins by actual five legal actions and physical movement before
 // the ordinary deadline on the fast profile, without any player inputs.
 {
  const a=await harness(844,390,'?short&host&seed=1&en',false);let s=await a.checked(0,435);assert.equal(s.phase,2);assert.equal(s.reason,1);assert.equal(s.crecords,3);assert.equal(s.caccepted,5);assert(s.cmoves>10&&s.cpuactions>s.caccepted);assert.equal(s.hstarted,0);assert.deepEqual((await qa(a.page)).ends,[false]);await capture(a,'actual-rival-finish');assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // True simultaneous last record is a draw, not a synthetic player win.
 {
  const a=await harness(844,390,'?short&host&untimed&en',false);await a.checked(0,60);for(const id of [0,2,3,4])await use(a,id);
  let s=await a.state();await walk(a,...station(s,4));s=await a.state();while(!sideOf(s,'h').hand.includes(5))s=await a.checked(0,Math.max(1,12-s.hgauge));await select(a,5);s=await a.state();assert.equal(s.hrecords,1);
  s=await a.checked(0,1055-s.ticks);assert.equal(s.crecords,1);s=await a.checked(B);assert.equal(s.phase,2);assert.equal(s.reason,3);assert.equal(s.hrecords,3);assert.equal(s.crecords,3);assert.deepEqual((await qa(a.page)).ends,[false]);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Real keyboard hold navigates the actual initially free gate.
 {
  const a=await harness(1280,800,'?short&host',false);const before=await a.state();await a.root.evaluate(e=>e.focus());
  await a.page.keyboard.down('ArrowRight');let expected=before;for(const k of [R,0,R,0,R])expected=oracleNotch(expected,k);
  await a.page.clock.runFor(500);for(let i=0;i<12&&await a.n('ticks')<5;i++)await a.page.clock.runFor(17);await a.page.keyboard.up('ArrowRight');
  const s=await a.state();assert.deepEqual(s,expected);assert.equal(s.hx,3);assert.equal((await qa(a.page)).found,1);assert.deepEqual(a.errors,[]);await a.page.close();
 }
 // Jikkuri: idle past usual total deadline while independent rival keeps
 // drawing, moving and recording; then actual human first completion.
 {
  const a=await harness(844,390,'?short&host&untimed&en',false);const before=await a.state();
  await a.page.locator('#pause').click();await a.page.clock.runFor(2000);assert.deepEqual(await a.state(),before);await a.page.locator('#pause').click();
  await a.page.locator('#cut').click();assert.equal(await a.n('cut'),0);let s=await a.checked(0,700);assert.equal(s.phase,0);assert.equal(s.hstarted,0);assert(s.caccepted>0&&s.cmoves>0&&s.cpuactions>0);assert.equal((await qa(a.page)).found,0);
  s=await solve(a);assert(s.ticks>700);assert.deepEqual((await qa(a.page)).ends,[true]);await capture(a,'late-actual-race');assert.deepEqual(a.errors,[]);await a.page.close();
 }
 {
  const a=await harness(390,844,'?short&host');await a.checked(R);await a.page.locator('#cut').click();await a.want('cut',1);const ticks=await a.n('ticks');await a.page.clock.runFor(5000);assert.equal(await a.n('ticks'),ticks);assert.deepEqual((await qa(a.page)).ends,[]);assert.equal(await a.n('phase'),3);await a.page.close();
 }
 {
  const a=await harness(390,844,'?short');await a.checked(0,650);assert.equal(await a.n('phase'),3);assert.equal((await qa(a.page)).found,0);assert.deepEqual((await qa(a.page)).ends,[false]);await a.page.close();
 }
 // Eight actual full labs; exact live gauge, queue/order, CPU position and
 // physical FIFO are restored by replay of actual elapsed frames.
 {
  const a=await harness(1280,800,'?en&color',false),{page,send,want,waitReady}=a;
  await want('scene','title');await send(B);await want('scene','guide');await send(A);await want('scene','levels');await send(A);await want('scene','field');
  for(let stage=0;stage<8;stage++){
   let s=await a.state();assert.equal(s.level,stage);assert.equal(s.trial,0);
   if(stage===0){
    await a.checked(0,60);s=await use(a,0);s=await use(a,2);s=await a.checked(0,5);const saved=s,record=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.equal(record.resume.stage,0);const expected=restoreNotch(0,record.resume.history);assert(expected);assert.deepEqual(expected,saved);
    await page.reload();await waitReady();await want('scene','title');await send(A);await want('scene','levels');await send(A);await want('scene','field');s=await a.state();assert.deepEqual(s,expected);assert.equal(s.hfifo0,0);assert.equal(s.hfifo1,2);
    await send(64);await a.want('paused',1);await page.clock.runFor(1000);assert.deepEqual(await a.state(),s);await send(A);await a.want('paused',0);
   }
   if(stage===1){
    const en=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').click();assert.equal(await a.lcd.getAttribute('data-notch-lang'),'0');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),en);
    const ja=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').click();assert.equal(await a.lcd.getAttribute('data-notch-lang'),'2');assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),ja);
    const colour=await a.lcd.evaluate(c=>c.toDataURL());await page.locator('#palette').click();assert.notEqual(await a.lcd.evaluate(c=>c.toDataURL()),colour);
   }
   s=await solve(a);const record=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert.equal(record.resume,null);assert.equal(record.open,Math.min(8,stage+2));assert(record.records[stage]>0);console.log(engine,'full research lab',stage+1);
   await send(A);if(stage<7){await want('scene','field');await want('level',stage+1);}
  }
  await want('scene','complete');const record=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),SAVE));assert(record.records.every(n=>n>0));assert.equal(record.open,8);assert.equal((await qa(page)).audio,0);assert.deepEqual(a.errors,[]);await capture(a,'full-all-eight');await page.close();
 }
 console.log(engine,'8 true short/full, 5 sizes, exact identity refill and same-tick tag, FIFO liberated passage, valid/rejected, CPU true first/draw, natural resource loss, held input, late/cut, exact live save, 3 locales, mono, 2x LCD and silence passed');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
