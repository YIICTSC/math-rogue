import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {unpackSoilAttrs,oracleSoil,assertSoil,PLANS,BOARDS} from './fixtures/soil-link-survey-driver.mjs';
const engine=process.env.SOIL_ENGINE??'chromium',proof=process.env.SOIL_PROOF;
const work=await mkdtemp(join(tmpdir(),'soil-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/soil-link-survey/',SAVE='learning-rogue:soil-link-survey:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {SoilLinkSurvey} from './src/mini-games/after-school-rush/pocket/soil-link-survey/SoilLinkSurvey';
const q=new URLSearchParams(location.search),short=q.has('short');
window.soilProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.soilProof.audio++;return old.apply(this,a)};
if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.soilProof.audio++;return osc.apply(this,a)};const buf=AudioContext.prototype.createBufferSource;AudioContext.prototype.createBufferSource=function(...a){window.soilProof.audio++;return buf.apply(this,a)}}
function App(){
 const back=useRef(null),[language,L]=useState(q.has('en')?'ENGLISH':'HIRAGANA'),[mono,M]=useState(!q.has('color')),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <SoilLinkSurvey embedded={short} languageMode={language} palette={mono?'pocket':'original'} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.soilProof.found++} onTrialEnd={short?n=>window.soilProof.ends.push(n):undefined} onScore={n=>window.soilProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/soil-link-survey/'+n,[n.endsWith('.wasm')&&process.env.SOIL_TEMP_WASM||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const now=new Date('2026-12-25T00:00:00Z');await page.clock.install({time:now});await page.clock.pauseAt(new Date(now.getTime()+1000));await page.goto(base+flags);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const root=page.locator('.soil-link-survey'),lcd=root.locator('canvas');
  await root.locator('[data-soil-control="16"]:enabled').waitFor({timeout:12000});
  const val=async k=>await root.getAttribute('data-soil-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const state=async()=>unpackSoilAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('soil')).map(([k,v])=>[k.slice(4).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<70;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-soil-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
   else{await root.evaluate(e=>e.focus());await page.keyboard.press(map[key]);}
  };
  const advanceTo=async goal=>{
   for(let guard=0;guard<1500;guard++){
    const {ticks:t,phase}=await state();if(t===goal)return;
    assert(t<goal,'deterministic frame exceeded '+goal+'/'+t);assert.equal(phase,0,'not terminal before requested frame');
    await page.clock.runFor(Math.max(17,Math.min(1400,100*(goal-t-1))));
   }throw Error('No deterministic clock progress '+goal);
  };
  const advance=async count=>{if(count)await advanceTo(await n('ticks')+count);};
  const step=async(key=0)=>{const before=await n('ticks');await send(key);await advanceTo(before+1);};
  const checked=async key=>{const before=await state();assert.equal(before.phase,0);const expected=oracleSoil(before,key);await step(key);const after=await state();assert.deepEqual(after,expected,'real input '+key+' / '+before.ticks);assertSoil(after,assert);return after;};
  const settle=async key=>{let s=await checked(key);for(let i=0;s.motion&&!s.phase;i++){assert(i<16);s=await checked(0);}return s;};
  const stream=async sequence=>{let s;for(const key of sequence){assert.equal((await state()).phase,0);s=await settle(key);}return s??await state();};
  return {page,root,lcd,val,n,want,send,advance,step,checked,settle,stream,state,errors};
 }
 const qa=p=>p.evaluate(()=>window.soilProof);

 function actualWin(s){assert.equal(s.phase,1);assert.equal(s.got,3);assert.equal(s.sampleCount,2);assert.equal(s.head,s.exit);assert(s.detach>0&&s.fallRounds>0&&s.crawlerFalls>0);assert.equal(s.score,Math.max(100,1000-20*s.moves));assertSoil(s,assert);}
 async function capture(a,label){if(proof)await a.page.screenshot({path:join(proof,label+'.png')});}
 async function thumb(a,s){
  if(!proof)return;const png=Buffer.from(await a.lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
  const orig=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(orig.info.width,128);assert.equal(orig.info.height,64);
  const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
  const out=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([out.info.width,out.info.height,out.info.channels],[256,128,4]);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,b=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(out.data.subarray(k,k+4).equals(orig.data.subarray(b,b+4)),'actual native nearest RGBA');}
  await writeFile(join(proof,'lab--pocket-soil-link-survey.webp'),img);await writeFile(join(proof,'soil-thumb-state.json'),JSON.stringify(s,null,2));await capture(a,'soil-real-detachment');
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&host'+(w===844?'&en&color':'')),{page,root,lcd,n,want,advance,state,checked,settle,stream,errors}=a;console.log(engine,w,h);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-soil-lang'),w===844?'1':'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-soil-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible '+k);}
  await want('ticks',0);await want('stage',8);await want('left',-1);await want('untimed',1);await want('moves',0);assert.equal((await qa(page)).found,0);
  await advance(8);const initial=await state();assert.equal(initial.groups,1);assert.equal(initial.looseCount,0);assert.equal(initial.fallRounds,0);assert.equal(initial.started,0);assert.equal((await qa(page)).found,0);
  if(w===390){
   const kana=await lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').evaluate(x=>x.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-soil-lang'),'1');const en=await lcd.evaluate(c=>c.toDataURL());assert.notEqual(en,kana);
   await page.locator('#lang').evaluate(x=>x.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-soil-lang'),'0');const ja=await lcd.evaluate(c=>c.toDataURL());assert.notEqual(ja,en);assert.notEqual(ja,kana);
   await page.locator('#palette').evaluate(x=>x.click());await page.clock.runFor(17);assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),ja);
  }
  await checked(32);assert.equal((await state()).overlay,1);await checked(16);assert.equal((await state()).preview,1);await checked(32);await checked(16);const preview=await state();assert.equal(preview.overlay,0);assert.equal(preview.preview,0);assert.deepEqual(preview.earth,initial.earth);assert.equal(preview.moves,0);assert.equal((await qa(page)).found,0);
  let cut=await checked(8);assert.equal(cut.moves,1);assert.equal(cut.head,30);assert.equal(cut.tail,16);assert.equal(cut.looseCount,7);assert.equal(cut.lastDetachGroups,1);assert.equal(cut.fallRounds,0);assert.equal(cut.crawlerFalls,0);assert.equal((await qa(page)).found,1);
  let first=await checked(0);assert.equal(first.head,30);assert.equal(first.tail,16);assert.equal(first.fallRounds,1);assert.equal(first.fallCells,7);assert.equal(first.looseCount,7);assert.equal(first.crawlerFalls,0);assert.equal(first.motion,1);
  if(w===844)await thumb(a,first);
  let second=await checked(0);assert.equal(second.fallRounds,2);assert.equal(second.fallCells,14);assert.equal(second.looseCount,0);assert.equal(second.head,30);assert.equal(second.crawlerFalls,0);
  await checked(0);assert.equal((await state()).motion,2);await checked(0);await checked(0);await checked(0);
  const exitWithoutSamples=await state();assert.equal(exitWithoutSamples.head,exitWithoutSamples.exit);assert.equal(exitWithoutSamples.got,0);assert.equal(exitWithoutSamples.phase,0);assert.equal(exitWithoutSamples.committed,1);assert.equal(exitWithoutSamples.crawlerFalls,2);
  const win=await stream(PLANS[0].slice(1));actualWin(win);assert.equal(win.moves,9);assert.equal(win.score,820);
  assert.deepEqual((await qa(page)).ends,[true]);assert.equal((await qa(page)).found,1);assert.deepEqual((await qa(page)).scores,[820]);assert.equal((await qa(page)).audio,0);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.x-g.x)<1&&Math.abs(after.y-g.y)<1&&Math.abs(after.width-g.width)<1,'stable LCD');assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE),null);
  const t=await n('ticks');await page.clock.runFor(4000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);
  if(w===390||w===844)await capture(a,'soil-'+engine+'-'+w);await page.close();
 }
 // True loss via soil above the head: not timer or fake score.
 for(const flag of ['?short&host','?short&host&untimed']){
  const a=await harness(1280,800,flag,false),{page,checked,settle,stream,state,want,n,errors}=a;
  const initial=(await state()).earth;await stream([2,2]);assert.deepEqual((await state()).earth,initial);assert.equal((await state()).detach,0);
  await settle(2);await checked(16);const pred=await state();assert.equal(pred.predict[20],2);assert.equal(pred.predict[6],1);assert.equal(pred.previewCount,1);
  await checked(2);let falling=await state();assert.equal(falling.head,20);assert.equal(falling.looseCount,1);assert.equal(falling.phase,0);assert.equal(falling.crawlerFalls,0);
  await checked(0);const loss=await state();assert.equal(loss.phase,2);assert.equal(loss.reason,1);assert.equal(loss.earth[loss.head],1);assert.equal(loss.crawlerFalls,0);assert.equal(loss.moves,4);assert.deepEqual((await qa(page)).ends,[false]);assert.equal((await qa(page)).found,1);assert.equal((await qa(page)).audio,0);await capture(a,'soil-'+engine+'-true-loss');await page.close();
 }
 {
  const a=await harness(1280,800,'?short&host',false),{page,stream,checked,state,settle}=a;await stream([1,1]);const before=await state();assert.equal(before.head%14,0);await checked(1);await checked(8);const blocked=await state();assert.equal(blocked.moves,before.moves);assert.equal(blocked.blocked,2);assert.equal(blocked.head,before.head);assert.equal(blocked.tail,before.tail);await page.close();
 }
 for(const flag of ['?short&host','?short&host&untimed']){
  const a=await harness(1280,800,flag,false),{page,settle,state,n,want,errors}=a;
  for(let k=0;k<BOARDS[0].limit;k++)await settle(k%2?1:2);
  const s=await state();assert.equal(s.phase,2);assert.equal(s.reason,2);assert.equal(s.moves,BOARDS[0].limit);assert.equal(s.detach,0);assert.deepEqual((await qa(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host&untimed'),{page,n,want,checked,settle,stream,state,errors}=a;
  await page.clock.runFor(49000);assert(await n('ticks')>=300);await want('phase',0);await want('moves',0);assert.equal((await qa(page)).found,0);await want('left',-1);
  await page.locator('#cut').evaluate(x=>x.click());await want('cut',0);await settle(8);const tick=await n('ticks');
  await page.locator('#pause').evaluate(x=>x.click());await page.clock.runFor(6000);await want('ticks',tick);
  await page.locator('#pause').evaluate(x=>x.click());actualWin(await stream(PLANS[0].slice(1)));assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host'),{page,root,want,n}=a;await page.locator('#cut').evaluate(x=>x.click());await want('phase',3);await want('cut',1);const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.equal((await qa(page)).found,0);assert.deepEqual((await qa(page)).ends,[]);assert.ok(await root.locator('[data-soil-control="16"]').isDisabled());await page.close();
 }
 {
  const a=await harness(844,390,'?short'),{page,n,want}=a;await page.clock.runFor(39000);await want('phase',3);await want('reason',3);await want('moves',0);assert.deepEqual((await qa(page)).ends,[false]);assert.equal((await qa(page)).found,0);await page.close();
 }
 {
  const a=await harness(1280,800,'',false),{page,send,want,state,n,stream,settle,checked,errors}=a;await want('scene','title');assert.equal(await page.evaluate(()=>document.activeElement.id),'back');
  await send(32);await want('scene','guide');await send(16);await want('scene','levels');await send(16);await want('scene','field');
  await settle(8);const live=await state();const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE);assert.deepEqual(save.resume.earth,live.earth);assert.equal(save.resume.moves,1);assert.equal(save.resume.head,live.head);assert.equal(save.resume.got,live.got);
  await checked(4);assert.equal((await state()).motion,1);assert.equal((await state()).moves,2);
  await page.reload();await a.root.locator('[data-soil-control="16"]:enabled').waitFor({timeout:12000});await want('scene','title');await want('resume',0);await send(16);await want('scene','levels');await send(16);await want('scene','field');
  const restored=await state();assert.equal(restored.resumed,1);for(const k of ['head','tail','moves','committed','got','detach','dug','fallRounds','fallCells','crawlerFalls'])assert.equal(restored[k],live[k]);assert.deepEqual(restored.earth,live.earth);
  const records=[];
  for(let level=0;level<8;level++){
   await want('level',level);await want('phase',0);await want('left',-1);
   let win;
   if(level===0)win=await stream(PLANS[0].slice(1));
   else if(level===1){
    await settle(2);await checked(8);const cut=await state();assert.equal(cut.looseGroups,2);assert.equal(cut.lastDetachGroups,2);assert.equal(cut.looseCount,4);await checked(0);const both=await state();assert.equal(both.lastFallGroups,2);assert.equal(both.lastFallCells,4);assert.equal(both.head,cut.head);assert.equal(both.tail,cut.tail);assert.equal(both.earth[60],1);assert.equal(both.earth[47],1);await capture(a,'soil-'+engine+'-two-groups');
    while((await state()).motion)await checked(0);win=await stream(PLANS[1].slice(2));
   }else if(level===2){
    await stream([1,1]);await checked(8);const diag=await state();assert.equal(diag.rock[22],1);assert.equal(diag.earth[35],1);assert.equal(diag.support[35],0);assert.equal(diag.looseCount,7);
    await checked(0);assert.equal((await state()).earth[49],1);while((await state()).motion)await checked(0);
    win=await stream([2,2,2,2,2,4,2,4,1,1,1,1,1,4,2,8]);
   }else if(level===4){
    await stream([2,2]);await checked(8);const anchored=await state();assert.equal(anchored.dug,1);assert.equal(anchored.detach,0);assert.equal(anchored.looseCount,0);assert.equal(anchored.support[37],1);while((await state()).motion)await checked(0);win=await stream(PLANS[4].slice(3));
   }else win=await stream(PLANS[level]);
   actualWin(win);records.push(win.moves);await want('open',Math.min(8,level+2));
   const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE);assert.equal(saved.open,Math.min(8,level+2));assert.deepEqual(saved.records.slice(0,records.length),records);assert.equal(saved.resume,null);console.log('full soil room '+(level+1),win.moves,win.detach,win.fallRounds,win.crawlerFalls);
   await send(16);await want('scene',level===7?'complete':'field');
  }
  await capture(a,'soil-'+engine+'-complete');assert.equal((await qa(page)).scores.length,8);assert.equal((await qa(page)).audio,0);assert.deepEqual(errors,[]);
  await page.reload();await a.root.locator('[data-soil-control="16"]:enabled').waitFor({timeout:12000});await want('scene','title');await want('open',8);await want('records',records.join(','));await send(16);await want('scene','levels');await want('stage',7);await send(16);await want('level',7);assert.equal(await n('moves'),0);await page.close();
 }
 console.log(engine+' actual five sizes, anchored soil/orthogonal not diagonal, synchronous independent group drops, soil before connected crawler, true two distinct settled samples and exit, actual crush and budget loss, delayed Jikkuri, cut/timeout, eight full with exact stable board restore, 3 LCD languages/two palettes/silence verified');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
