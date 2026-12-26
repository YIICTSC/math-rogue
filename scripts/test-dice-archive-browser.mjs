import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {unpackDiceAttrs,planDice,diceCommands,pickCommands,destinationCommands,oracleDice,assertDice} from './fixtures/dice-archive-driver.mjs';
const engine=process.env.DICE_ENGINE??'chromium',proof=process.env.DICE_PROOF;
const work=await mkdtemp(join(tmpdir(),'dice-proof-')),sub='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/dice-stack-archive/',SAVE='learning-rogue:dice-stack-archive:v1';
const source=`
import React,{useRef,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {DiceStackArchive} from './src/mini-games/after-school-rush/pocket/dice-stack-archive/DiceStackArchive';
const q=new URLSearchParams(location.search),short=q.has('short');
window.diceProof={found:0,ends:[],scores:[],audio:0};
const old=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){window.diceProof.audio++;return old.apply(this,a)};
if(window.AudioContext){const osc=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(...a){window.diceProof.audio++;return osc.apply(this,a)};const buf=AudioContext.prototype.createBufferSource;AudioContext.prototype.createBufferSource=function(...a){window.diceProof.audio++;return buf.apply(this,a)}}
function App(){
 const back=useRef(null),[language,L]=useState('HIRAGANA'),[mono,M]=useState(true),[cut,C]=useState(false),[pause,P]=useState(false);
 useLayoutEffect(()=>{back.current?.focus();},[]);
 return <><div className="qa-tools"><button id="lang" onClick={()=>L(language==='HIRAGANA'?'ENGLISH':language==='ENGLISH'?'JAPANESE':'HIRAGANA')}>LANG</button><button id="palette" onClick={()=>M(!mono)}>MONO</button><button id="pause" onClick={()=>P(!pause)}>PAUSE</button><button id="cut" onClick={()=>C(true)}>CUT</button></div>
 <div data-asr-full-player>{!short&&<button id="back" ref={back} data-asr-library-back>Back</button>}
 <DiceStackArchive embedded={short} languageMode={language} palette={mono?'pocket':'original'} hostOwnsDeadline={q.has('host')} untimedTrial={q.has('untimed')} hostTimedOut={cut} paused={pause} getSfxLevel={()=>0}
 onPlayable={()=>window.diceProof.found++} onTrialEnd={short?n=>window.diceProof.ends.push(n):undefined} onScore={n=>window.diceProof.scores.push(n)}/>
 </div></>;
}
createRoot(document.querySelector('#root')).render(<App/>);`;
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:out,bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(sub)},logLevel:'warning'});
const files=new Map([[sub+'runner.mjs',[out,'text/javascript']],[sub+'runner.css',[join(work,'runner.css'),'text/css']],...['core.wasm','SOURCE.txt','COPYING.txt','BUILD.txt'].map(n=>[sub+'arcade/dice-stack-archive/'+n,[n.endsWith('.wasm')&&process.env.DICE_TEMP_WASM||folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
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
  const root=page.locator('.dice-stack-archive'),lcd=root.locator('canvas');
  await root.locator('[data-dice-control="16"]:enabled').waitFor({timeout:12000});
  const val=async k=>await root.getAttribute('data-dice-'+k.toLowerCase()),n=async k=>Number(await val(k));
  const state=async()=>unpackDiceAttrs(await root.evaluate(r=>Object.fromEntries(Object.entries(r.dataset).filter(([k])=>k.startsWith('dice')).map(([k,v])=>[k.slice(4).toLowerCase(),v]))));
  const want=async(k,x)=>{for(let i=0;i<70;i++){if(String(await val(k))===String(x))return;await page.clock.runFor(17);}assert.equal(await val(k),String(x),k);};
  const send=async key=>{
   if(!key)return;
   if(touch){const b=root.locator('[data-dice-control="'+key+'"]'),r=await b.boundingBox();assert.ok(r&&await b.isEnabled());await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}
   else{await root.evaluate(e=>e.focus());await page.keyboard.press(map[key]);}
  };
  const advanceTo=async goal=>{
   for(let guard=0;guard<1500;guard++){
    const {ticks:t,phase}=await state();if(t===goal)return;
    assert(t<goal,'deterministic frame exceeded '+goal+'/'+t);assert.equal(phase,0,'not terminal before requested frame');
    await page.clock.runFor(Math.max(17,Math.min(1400,120*(goal-t-1))));
   }throw Error('No deterministic clock progress '+goal);
  };
  const advance=async count=>{if(count)await advanceTo(await n('ticks')+count);};
  const step=async(key=0)=>{const before=await n('ticks');await send(key);await advanceTo(before+1);};
  const stream=async cmd=>{for(const key of cmd){assert.equal(await n('phase'),0);await step(key);}};
  const streamChecked=async seq=>{for(const key of seq){const before=await state();assert.equal(before.phase,0);const expected=oracleDice(before,key);await step(key);const after=await state();assert.deepEqual(after,expected,'real input '+key);assertDice(after,assert);}};
  const transfer=async seq=>{const out=diceCommands(await state(),seq);await streamChecked(out.seq);return await state();};
  const pick=async(src,pos)=>{await streamChecked(pickCommands(await state(),src,pos).seq);return await state();};
  const destination=async(dst,place=true)=>{await streamChecked(destinationCommands(await state(),dst,place).seq);return await state();};
  const solve=async()=>{const s=await state(),plan=planDice(s);assert(plan.moves);return transfer(plan.moves);};
  return {page,root,lcd,val,n,want,send,advance,step,stream,streamChecked,transfer,pick,destination,solve,state,errors};
 }
 const qa=p=>p.evaluate(()=>window.diceProof);


 function actualWin(s){assert.equal(s.phase,1);assert.equal(s.archives,2);assert.equal(s.active,0);assert.equal(s.load,0);assert(s.moves>=3);assert.equal(s.score,Math.max(100,1000-25*s.moves));assertDice(s,assert);}
 async function capture(a,label){if(proof)await a.page.screenshot({path:join(proof,label+'.png')});}
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  const a=await harness(w,h,'?short&host'),{page,root,lcd,n,want,advance,state,transfer,pick,destination,streamChecked,errors}=a;console.log(engine,w,h);
  const g=await lcd.boundingBox();assert.ok(g&&Math.abs(g.width/g.height-2)<.06);
  assert.equal(await lcd.getAttribute('width'),'128');assert.equal(await lcd.getAttribute('height'),'64');assert.equal(await lcd.getAttribute('data-dice-lang'),'2');
  for(const k of [1,2,4,8,16,32]){const b=await root.locator('[data-dice-control="'+k+'"]').boundingBox();assert.ok(b&&b.width>=43.9&&b.height>=43.9,'44px '+k);assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=w+1&&b.y+b.height<=h+1,'visible');}
  await want('ticks',0);await want('stage',8);await want('left',-1);await want('untimed',1);await want('moves',0);assert.equal((await qa(page)).found,0);
  await advance(8);await want('started',0);assert.equal((await qa(page)).found,0);
  // Actual interior lift leaves cube A1 on source shelf, then archives B6..B1.
  await pick(2,1);const lifted=await state();assert.deepEqual(lifted.held,[11,10]);assert.deepEqual(lifted.piles[2],[1]);assert.equal(lifted.source,2);assert.equal(lifted.sourcePos,1);assert.equal((await qa(page)).found,1);
  let out=await destination(0);assert.deepEqual(out.piles[0],[6,5,12,11,10]);assert.equal(out.moves,1);
  out=await transfer([[3,0,0]]);assert.equal(out.archives,1);assert.equal(out.marks[0],2);assert.deepEqual(out.piles[0],[6,5]);assert.equal(out.moves,2);
  await pick(1,0);await destination(0,false);
  const mid=await state();assert.equal(mid.archives,1);assert.equal(mid.row,0);assert.deepEqual(mid.held,[4,3,2]);assert.equal(mid.load,3);assert.equal(mid.col,2);assert.equal(mid.source,1);assert.equal(mid.moves,2);
  if(w===844&&engine==='chromium'&&proof){
   await page.locator('#palette').evaluate(x=>x.click());await page.clock.runFor(17);
   const png=Buffer.from(await lcd.evaluate(c=>c.toDataURL().split(',')[1]),'base64');
   const orig=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   const img=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const o=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([o.info.width,o.info.height,o.info.channels],[256,128,4]);
   for(let y=0;y<128;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4,b=(Math.floor(y/2)*128+Math.floor(x/2))*4;assert(o.data.subarray(k,k+4).equals(orig.data.subarray(b,b+4)),'actual nearest RGBA');}
   await writeFile(join(proof,'lab--pocket-dice-stack-archive.webp'),img);await writeFile(join(proof,'dice-thumb-state.json'),JSON.stringify(mid,null,2));await capture(a,'dice-real-held');
   const kana=await lcd.evaluate(c=>c.toDataURL());await page.locator('#lang').evaluate(x=>x.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-dice-lang'),'1');const en=await lcd.evaluate(c=>c.toDataURL());assert.notEqual(en,kana);
   await page.locator('#lang').evaluate(x=>x.click());await page.clock.runFor(17);assert.equal(await lcd.getAttribute('data-dice-lang'),'0');const ja=await lcd.evaluate(c=>c.toDataURL());assert.notEqual(ja,en);assert.notEqual(ja,kana);
   await page.locator('#palette').evaluate(x=>x.click());await page.clock.runFor(17);assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),ja);
  }
  // An archive with remaining real dice accepts a compatible suffix.
  await streamChecked([16]);assert.deepEqual((await state()).piles[0],[6,5,4,3,2]);actualWin(await transfer([[2,0,0]]));await want('moves',4);await want('score',900);
  assert.deepEqual((await qa(page)).ends,[true]);assert.equal((await qa(page)).found,1);assert.deepEqual((await qa(page)).scores,[900]);assert.equal((await qa(page)).audio,0);
  const after=await lcd.boundingBox();assert.ok(after&&Math.abs(after.x-g.x)<1&&Math.abs(after.y-g.y)<1&&Math.abs(after.width-g.width)<1,'stable LCD');assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE),null);
  const t=await n('ticks');await page.clock.runFor(4000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);
  if(w===390||w===844)await capture(a,'dice-'+engine+'-'+w);await page.close();
 }
 // Real rejected color/rank, cancel exactly restores the interior suffix, and
 // a sealed archive-only shelf cannot be used even if its base is the right space.
 {
  const a=await harness(1280,800,'?short&host'),{page,pick,destination,transfer,streamChecked,state,solve,errors}=a;
  const initial=(await state()).piles;await pick(2,1);await destination(1);const bad=await state();assert.equal(bad.badMismatch,1);assert.equal(bad.moves,0);assert.deepEqual(bad.held,[11,10]);await streamChecked([32]);assert.deepEqual((await state()).piles,initial);assert.equal((await state()).cancels,1);
  await transfer([[2,1,0],[3,0,0],[0,0,3]]);await pick(3,0);await destination(0);const sealed=await state();assert.equal(sealed.badArchive,1);assert.deepEqual(sealed.piles[0],[]);assert.equal(sealed.marks[0],2);assert.equal(sealed.moves,3);await streamChecked([32]);actualWin(await solve());assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host&untimed'),{page,n,want,transfer,solve,errors}=a;
  await page.clock.runFor(49000);assert(await n('ticks')>=375);await want('phase',0);await want('moves',0);assert.equal((await qa(page)).found,0);await want('left',-1);
  await page.locator('#cut').evaluate(x=>x.click());await want('cut',0);await transfer([[2,1,0]]);const tick=await n('ticks');
  await page.locator('#pause').evaluate(x=>x.click());await page.clock.runFor(6000);await want('ticks',tick);
  await page.locator('#pause').evaluate(x=>x.click());actualWin(await solve());assert.deepEqual((await qa(page)).ends,[true]);assert.deepEqual(errors,[]);await page.close();
 }
 for(const flag of ['?short&host','?short&host&untimed']){
  const a=await harness(1280,800,flag),{page,transfer,state,want,n,errors}=a;
  await transfer([[2,1,0],[3,0,0],[0,0,3]]);
  while(!(await n('phase'))){const s=await state(),from=s.piles[3].length?3:4;await transfer([[from,0,from===3?4:3]]);}
  await want('phase',2);await want('reason',2);await want('moves',14);assert.deepEqual((await qa(page)).ends,[false]);assert.equal((await qa(page)).found,1);assert.equal((await qa(page)).audio,0);
  const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.deepEqual((await qa(page)).ends,[false]);assert.deepEqual(errors,[]);await page.close();
 }
 {
  const a=await harness(844,390,'?short&host'),{page,root,want,n}=a;await page.locator('#cut').evaluate(x=>x.click());await want('phase',3);await want('cut',1);const t=await n('ticks');await page.clock.runFor(3000);await want('ticks',t);assert.equal((await qa(page)).found,0);assert.deepEqual((await qa(page)).ends,[]);assert.ok(await root.locator('[data-dice-control="16"]').isDisabled());await page.close();
 }
 {
  const a=await harness(844,390,'?short'),{page,n,want}=a;await page.clock.runFor(49000);await want('phase',3);await want('reason',3);await want('moves',0);assert.deepEqual((await qa(page)).ends,[false]);assert.equal((await qa(page)).found,0);await page.close();
 }
 // Genuine full UI: persist mid-room archives and all active dice, restore
 // from normal title, reject unsaved transient hold, then solve eight levels.
 {
  const a=await harness(1280,800,'',false),{page,send,want,state,n,solve,transfer,pick,destination,streamChecked,errors}=a;await want('scene','title');assert.equal(await page.evaluate(()=>document.activeElement.id),'back');
  await send(32);await want('scene','guide');await send(16);await want('scene','levels');await send(16);await want('scene','field');
  await transfer([[2,1,0],[3,0,0]]);const live=await state();const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE);assert.deepEqual(save.resume.piles,live.piles);assert.deepEqual(save.resume.marks,live.marks);assert.equal(save.resume.moves,2);
  await pick(1,0);assert.equal((await state()).load,3);
  await page.reload();await a.root.locator('[data-dice-control="16"]:enabled').waitFor({timeout:12000});await want('scene','title');await want('resume',0);await send(16);await want('scene','levels');await send(16);await want('scene','field');
  const restored=await state();assert.equal(restored.resumed,1);assert.equal(restored.load,0);assert.equal(restored.moves,2);assert.deepEqual(restored.piles,live.piles);assert.deepEqual(restored.marks,live.marks);
  const records=[];
  for(let level=0;level<8;level++){
   await want('level',level);await want('phase',0);await want('left',-1);
   if(level===4){await pick(2,0);await destination(0);assert.equal((await state()).badCapacity,1);await streamChecked([32]);await transfer([[0,0,3]]);assert.equal((await state()).mixed,1);}
   if(level===7){await transfer([[0,0,3],[1,0,3],[2,2,0],[3,2,1]]);const lost=await state();assert.equal(lost.phase,2);assert.equal(lost.reason,1);assert.equal(lost.legal,0);assert.equal(lost.moves,4);assert.equal(lost.left,-1);await send(16);await want('phase',0);await want('moves',0);}
   const win=await solve();actualWin(win);records.push(win.moves);await want('open',Math.min(8,level+2));
   const save=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE);assert.equal(save.open,Math.min(8,level+2));assert.deepEqual(save.records.slice(0,records.length),records);assert.equal(save.resume,null);console.log('full room '+(level+1),win.moves,win.mixed,win.archives);
   await send(16);await want('scene',level===7?'complete':'field');
  }
  await capture(a,'dice-'+engine+'-complete');assert.equal((await qa(page)).scores.length,8);assert.equal((await qa(page)).audio,0);assert.deepEqual(errors,[]);
  await page.reload();await a.root.locator('[data-dice-control="16"]:enabled').waitFor({timeout:12000});await want('scene','title');await want('open',8);await want('records',records.join(','));await send(16);await want('scene','levels');await want('stage',7);await send(16);await want('level',7);assert.equal(await n('moves'),0);await page.close();
 }
 console.log(engine+' actual five sizes, interior whole suffix, archive compression and sealed/mixed/capacity rules, dead-end and budget failures, late Jikkuri, cut/timeout, full8 with real board restore, 3 LCD languages, two palettes and silence verified');
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(work,{recursive:true,force:true});}
