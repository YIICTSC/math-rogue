import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {fivePathDriver,fivePathKeys,fivePathSave} from './fixtures/five-path-blockade-rush-driver.mjs';
const prefix='/math-rogue/',asset='public/arcade/five-path-blockade/',thumb='public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-five-path-blockade.webp';
const bundle=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'five-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
 import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
 import {FivePathBlockade} from './src/mini-games/after-school-rush/pocket/five-path-blockade/FivePathBlockade';
 import {fiveLcdWords,hasFiveKana} from './src/mini-games/after-school-rush/pocket/five-path-blockade/fivePathDraw';
 const q=new URLSearchParams(location.search),v={seen:[],ends:[],scores:[],audio:0,missing:fiveLcdWords.filter(x=>!hasFiveKana(x))};window.fiveProof=v;
 const A=window.AudioContext||window.webkitAudioContext;if(A?.prototype.createOscillator){const orig=A.prototype.createOscillator;A.prototype.createOscillator=function(...a){v.audio++;return orig.apply(this,a);};}
 const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){v.audio++;return play.apply(this,a);};
 function App(){
  const [open,O]=useState(true),[dead,D]=useState(false),[paused,P]=useState(false),[language,L]=useState(q.has('en')?'ENGLISH':q.has('ja')?'JAPANESE':'HIRAGANA'),[palette,C]=useState(q.has('mono')?'original':'pocket');
  window.fiveDead=()=>D(true);window.fivePaused=x=>P(x);window.fiveLanguage=L;window.fivePalette=C;
  const short=q.has('trial');
  return <section data-asr-full-player>{open?<FivePathBlockade embedded={short} hostOwnsDeadline={short&&!q.has('own')} untimedTrial={q.has('untimed')} trialSeed={Number(q.get('seed')||0)}
   hostTimedOut={dead} paused={paused} palette={palette} languageMode={language} onBack={()=>O(false)}
   onPlayable={()=>v.seen.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(3,3,1,1).data[3])}
   onTrialEnd={short?n=>v.ends.push(n):undefined} onScore={n=>v.scores.push(n)}/>:<button id="reopen" onClick={()=>O(true)}>Library / reopen</button>}</section>;
 }
 createRoot(document.getElementById('app')).render(<App/>);
 `}});
const all=new Map(bundle.outputFiles.map(o=>[prefix+o.path.split('/').at(-1),[o.contents,o.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])all.set(prefix+'arcade/five-path-blockade/'+f,[await readFile(f==='core.wasm'&&process.env.FIVE_TEMP_WASM?process.env.FIVE_TEMP_WASM:asset+f),f.endsWith('wasm')?'application/wasm':'text/plain; charset=utf-8']);
all.set(prefix,[`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="five-proof.css"><style>body{margin:0;background:#243958;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style><div id="app"></div><script type="module" src="five-proof.js"></script></html>`,'text/html; charset=utf-8']);
const server=createServer((req,res)=>{const value=all.get(new URL(req.url,'http://localhost').pathname);if(!value){res.statusCode=404;return res.end();}res.setHeader('content-type',value[1]);res.end(value[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.env.FIVE_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.FIVE_PROOF,hash=x=>createHash('sha256').update(x).digest('hex');
let browser;
try{
 browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.FIVE_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(w,h,params,touch=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const audioRequests=[];page.on('request',q=>{if(/\.(?:mp3|ogg|wav)(?:$|\?)/i.test(q.url()))audioRequests.push(q.url());});
  const clock=new Date('2026-12-25T00:00:00Z');await page.clock.install({time:clock});await page.clock.pauseAt(new Date(clock.getTime()+1000));
  const root=page.locator('.five-path-blockade'),a=ms=>page.clock.runFor(ms),read=k=>root.getAttribute('data-five-'+k);
  async function reach(check,label){for(let i=0;i<180;i++){if(await check())return;await a(35);}assert(await check(),engine+' '+w+'×'+h+' '+label);}
  const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
  await page.goto(base+params,{waitUntil:'domcontentloaded'});await root.waitFor();await want('scene',params.includes('trial')?'field':'title');
  async function tap(k){if(touch)await root.locator('[data-five-control="'+k+'"]').tap();else{await root.focus();await page.keyboard.press(fivePathKeys[k]);}await a(70);}
  const driver=fivePathDriver({host:root,reach,advance:a,tap});
  return {page,root,a,tap,reach,want,...driver,close:async()=>{assert.deepEqual(errors,[]);assert.deepEqual(audioRequests,[]);assert.equal(await page.evaluate(()=>window.fiveProof.audio),0);await page.close();}};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1363,936]]){
  const x=await open(w,h,'?trial&untimed',w<1000),canvas=x.root.locator('canvas'),bounds=await canvas.boundingBox();
  assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.04&&bounds.x>=0&&bounds.x+bounds.width<=w+.1&&bounds.y>=0&&bounds.y+bounds.height<=h+.1,'2:1 LCD safe viewport');
  assert.deepEqual(await x.page.evaluate(()=>window.fiveProof.missing),[]);assert.deepEqual(await x.page.evaluate(()=>window.fiveProof.seen),[255]);assert.deepEqual(await x.page.evaluate(()=>window.fiveProof.ends),[]);
  for(const el of await x.root.locator('[data-five-control]').all())assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'44px+ accessible control');
  await x.want('left',-1);
  if(w===320){const age=await x.n('age');await x.a(46000);assert(await x.n('age')>age+1300);await x.want('phase',0);await x.choose(0);await x.tap(32);await x.want('selected',-1);}
  await x.choose(0);await x.want('phase',0);await x.want('moves',0);
  if(w===844){
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
   const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const m=await sharp(webp).metadata();assert.equal(m.width,256);assert.equal(m.height,128);
   if(process.env.FIVE_VERIFY_THUMB==='1'&&engine==='chromium')assert.deepEqual(webp,await readFile(thumb));
   if(proof){await writeFile(join(proof,'yard--pocket-five-path-blockade.webp'),webp);await x.page.screenshot({path:join(proof,'five-844x390.png')});}
   console.log(engine+' actual selected blockade LCD '+webp.length+'B '+hash(webp));
   const img=await canvas.evaluate(c=>c.toDataURL()),board=await x.read('board');
   await x.page.evaluate(()=>{window.fiveLanguage('ENGLISH');window.fivePalette('original');});await x.a(120);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),img);assert.equal(await x.read('board'),board);await x.want('selected',0);
   await x.page.evaluate(()=>{window.fiveLanguage('JAPANESE');window.fivePalette('pocket');});await x.a(120);assert.equal(await x.read('board'),board);
   await x.page.evaluate(()=>window.fivePaused(true));await x.a(120);const pausedAt=await x.n('age');await x.tap(1);await x.tap(32);await x.a(1500);assert.equal(await x.n('age'),pausedAt);await x.want('selected',0);
   await x.page.evaluate(()=>window.fivePaused(false));await x.a(90);
  }
  await x.win();assert.deepEqual(await x.page.evaluate(()=>window.fiveProof.ends),[true]);assert((await x.page.evaluate(()=>window.fiveProof.scores))[0]>100);
  await x.a(1000);assert.deepEqual(await x.page.evaluate(()=>window.fiveProof.ends),[true]);assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),fivePathSave),null);await x.close();
 }
 // Eight actual short scenarios: ordinary and Jikkuri, both true outcomes.
 for(let seed=0;seed<8;seed++)for(const untimed of [false,true])for(const winning of [false,true]){
  const x=await open(390,844,'?trial&seed='+seed+(untimed?'&untimed':'')+(seed%2?'&mono':''),true);
  await x.want('stage',seed);
  if(winning)await x.win();else await x.lose();
  assert.deepEqual(await x.page.evaluate(()=>window.fiveProof.ends),[winning]);await x.close();
 }
 const cutoff=await open(568,320,'?trial',true);await cutoff.choose(0);await cutoff.page.evaluate(()=>window.fiveDead());await cutoff.a(120);await cutoff.want('phase',4);await cutoff.want('cut',1);assert.deepEqual(await cutoff.page.evaluate(()=>window.fiveProof.ends),[]);await cutoff.close();
 const own=await open(390,844,'?trial&own',true);await own.a(25000);await own.want('phase',4);assert.deepEqual(await own.page.evaluate(()=>window.fiveProof.ends),[false]);await own.close();
 const full=await open(1363,936,'?en');await full.tap(16);await full.want('scene','select');await full.want('open',1);
 // Locked stage cannot start. Back to first stage and play through all eight.
 await full.tap(2);await full.want('choice',1);await full.tap(16);await full.want('scene','select');await full.tap(1);await full.tap(16);await full.want('scene','field');
 const paths=[[0],[2],[1,2,4],[1],[2,4],[1],[3,0,4],[3]],fullMoves=[1,1,5,1,3,1,5,1];
 for(let s=0;s<8;s++){
  await full.want('stage',s);
  for(let i=0;i<paths[s].length;i++){
   await full.slide(paths[s][i]);await full.cpu();
   if(s===2&&i===0){
    const board=await full.read('board'),n=await full.n('moves');assert.equal(n,2);
    const active=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),fivePathSave);assert.equal(active.active.stage,2);assert.equal(active.active.moves.length,2);
    await full.root.getByRole('button',{name:'Back',exact:true}).click();await full.page.locator('#reopen').click();await full.want('scene','title');
    await full.tap(16);await full.want('choice',2);await full.tap(16);await full.want('scene','field');await full.want('moves',n);assert.equal(await full.read('board'),board);
   }
  }
  await full.want('phase',1);await full.want('moves',fullMoves[s]);await full.want('reason',1);
  const rec=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),fivePathSave);assert(rec.cleared[s]&&rec.best[s]>100&&rec.wins[s]===1&&rec.active===null);
  if(s<7){await full.tap(16);await full.want('phase',0);}
 }
 await full.want('cleared','11111111');
 await full.tap(32);await full.want('scene','select');await full.tap(2);await full.tap(2);await full.want('choice',9);await full.tap(16);await full.want('mode',3);
 for(const [i,from]of [0,3,2,0,3,2,0,3,2,0,3,2].entries()){
  await full.slide(from);
  if(i===0){await full.want('turn',2);const b=await full.read('board');await full.a(1200);assert.equal(await full.read('board'),b);await full.tap(64);await full.want('pause',1);await full.tap(64);await full.want('pause',0);}
 }
 await full.want('phase',3);await full.want('reason',2);await full.want('moves',12);
 const final=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),fivePathSave);assert(final.classic[3]===1&&final.cleared.every(Boolean));
 await full.root.getByRole('button',{name:'Back',exact:true}).click();await full.page.locator('#reopen').click();await full.want('scene','title');assert.deepEqual(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),fivePathSave),final);
 await full.close();
 console.log('PASS '+engine+' 5 viewports/touch/A/B/real LCD, JP/EN/kana/mono, 46s late Jikkuri win, 32 actual normal/Jikkuri win/loss boards, host/local expiry, full eight true wins, in-progress save-replay, local true threefold draw, no audio requests.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
