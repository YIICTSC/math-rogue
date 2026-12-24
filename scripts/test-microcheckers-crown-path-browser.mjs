import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {crownDriver,crownKeys,crownSave} from './fixtures/microcheckers-crown-path-rush-driver.mjs';
const prefix='/math-rogue/',asset='public/arcade/microcheckers-crown-path/',thumb='public/sprites/after-school-rush/gameplay-thumbs/lab--pocket-microcheckers-crown-path.webp';
const bundle=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'crown-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
 import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
 import {MicroCheckersCrownPath} from './src/mini-games/after-school-rush/pocket/microcheckers-crown-path/MicroCheckersCrownPath';
 import {crownLcdWords,hasCrownKana} from './src/mini-games/after-school-rush/pocket/microcheckers-crown-path/crownDraw';
 const q=new URLSearchParams(location.search),v={seen:[],ends:[],scores:[],audio:0,missing:crownLcdWords.filter(x=>!hasCrownKana(x))};window.crownProof=v;
 const A=window.AudioContext||window.webkitAudioContext;if(A?.prototype.createOscillator){const orig=A.prototype.createOscillator;A.prototype.createOscillator=function(...a){v.audio++;return orig.apply(this,a);};}
 const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){v.audio++;return play.apply(this,a);};
 function App(){
  const [open,O]=useState(true),[dead,D]=useState(false),[paused,P]=useState(false),[language,L]=useState(q.has('en')?'ENGLISH':q.has('ja')?'JAPANESE':'HIRAGANA'),[palette,C]=useState(q.has('mono')?'original':'pocket');
  window.crownDead=()=>D(true);window.crownPaused=x=>P(x);window.crownLanguage=L;window.crownPalette=C;
  const short=q.has('trial');
  return <section data-asr-full-player>{open?<MicroCheckersCrownPath embedded={short} hostOwnsDeadline={short} untimedTrial={q.has('untimed')}
   hostTimedOut={dead} paused={paused} palette={palette} languageMode={language} onBack={()=>O(false)}
   onPlayable={()=>v.seen.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(3,3,1,1).data[3])}
   onTrialEnd={short?n=>v.ends.push(n):undefined} onScore={n=>v.scores.push(n)}/>:<button id="reopen" onClick={()=>O(true)}>Library / reopen</button>}</section>;
 }
 createRoot(document.getElementById('app')).render(<App/>);
 `}});
const all=new Map(bundle.outputFiles.map(o=>[prefix+o.path.split('/').at(-1),[o.contents,o.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])all.set(prefix+'arcade/microcheckers-crown-path/'+f,[await readFile(f==='core.wasm'&&process.env.CROWN_TEMP_WASM?process.env.CROWN_TEMP_WASM:asset+f),f.endsWith('wasm')?'application/wasm':'text/plain; charset=utf-8']);
all.set(prefix,[`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="crown-proof.css"><style>body{margin:0;background:#243958;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style><div id="app"></div><script type="module" src="crown-proof.js"></script></html>`,'text/html; charset=utf-8']);
const server=createServer((req,res)=>{const value=all.get(new URL(req.url,'http://localhost').pathname);if(!value){res.statusCode=404;return res.end();}res.setHeader('content-type',value[1]);res.end(value[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.env.CROWN_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.CROWN_PROOF,hash=x=>createHash('sha256').update(x).digest('hex');
let browser;
try{
 browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.CROWN_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(w,h,params,touch=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const audioRequests=[];page.on('request',q=>{if(/\.(?:mp3|ogg|wav)(?:$|\?)/i.test(q.url()))audioRequests.push(q.url());});
  const clock=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:clock});await page.clock.pauseAt(new Date(clock.getTime()+1000));
  const root=page.locator('.microcheckers-crown-path'),a=ms=>page.clock.runFor(ms),read=k=>root.getAttribute('data-crown-'+k);
  async function reach(check,label){for(let i=0;i<180;i++){if(await check())return;await a(35);}assert(await check(),engine+' '+w+'×'+h+' '+label);}
  const want=(k,v)=>reach(async()=>await read(k)===String(v),k+'='+v);
  await page.goto(base+params,{waitUntil:'domcontentloaded'});await root.waitFor();await want('scene',params.includes('trial')?'field':'title');
  async function tap(k){
   if(touch)await root.locator('[data-crown-control="'+k+'"]').tap();
   else{await root.focus();await page.keyboard.press(crownKeys[k]);}
   await a(70);
  }
  const driver=crownDriver({host:root,reach,advance:a,tap});
  return {page,root,a,tap,reach,want,...driver,close:async()=>{assert.deepEqual(errors,[]);assert.deepEqual(audioRequests,[]);assert.equal(await page.evaluate(()=>window.crownProof.audio),0);await page.close();}};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1363,936]]){
  const x=await open(w,h,'?trial&untimed',w<1000),canvas=x.root.locator('canvas'),bounds=await canvas.boundingBox();
  assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.04&&bounds.x>=0&&bounds.x+bounds.width<=w+.1&&bounds.y>=0&&bounds.y+bounds.height<=h+.1);
  assert.deepEqual(await x.page.evaluate(()=>window.crownProof.missing),[]);
  assert.deepEqual(await x.page.evaluate(()=>window.crownProof.seen),[255]);assert.deepEqual(await x.page.evaluate(()=>window.crownProof.ends),[]);
  for(const el of await x.root.locator('[data-crown-control]').all())assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'44px+ accessible control');
  await x.want('left',-1);
  if(w===320){
   const age=await x.n('age');await x.a(44000);assert(await x.n('age')>age+1000);await x.want('phase',0);assert.deepEqual(await x.page.evaluate(()=>window.crownProof.ends),[]);
   await x.tap(32);await x.want('selected',46);await x.tap(16);await x.want('selected',-1);
  }
  await x.firstChain();
  if(w===844){
   await x.want('phase',0);await x.want('selected',21);await x.want('white',1);
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
   const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const m=await sharp(webp).metadata();assert.equal(m.width,256);assert.equal(m.height,128);
   if(process.env.CROWN_VERIFY_THUMB==='1')assert.deepEqual(webp,await readFile(thumb));
   if(proof){await writeFile(join(proof,'lab--pocket-microcheckers-crown-path.webp'),webp);await x.page.screenshot({path:join(proof,'crown-844x390.png')});}
   console.log(engine+' actual forced-chain LCD '+webp.length+'B '+hash(webp));
   const img=await canvas.evaluate(c=>c.toDataURL()),board=await x.read('board');
   await x.page.evaluate(()=>{window.crownLanguage('ENGLISH');window.crownPalette('original');});await x.a(120);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),img);assert.equal(await x.read('board'),board);
   await x.page.evaluate(()=>{window.crownLanguage('JAPANESE');window.crownPalette('pocket');});await x.a(120);
   assert.equal(await x.read('board'),board);
   await x.page.evaluate(()=>window.crownPaused(true));await x.a(120);
   const pausedAt=await x.n('age');await x.tap(1);await x.tap(16);await x.a(1500);assert.equal(await x.n('age'),pausedAt);await x.want('selected',21);
   await x.page.evaluate(()=>window.crownPaused(false));await x.a(90);
  }
  await x.tap(16);await x.want('selected',21);
  await x.finishChain();assert.deepEqual(await x.page.evaluate(()=>window.crownProof.ends),[true]);assert((await x.page.evaluate(()=>window.crownProof.scores))[0]>100);
  await x.a(1800);assert.deepEqual(await x.page.evaluate(()=>window.crownProof.ends),[true]);assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),crownSave),null);
  await x.close();
 }
 const loss=await open(390,844,'?trial&untimed&mono',true);await loss.lose();assert.deepEqual(await loss.page.evaluate(()=>window.crownProof.ends),[false]);await loss.close();
 const cutoff=await open(568,320,'?trial',true);await cutoff.hop(46,53);await cutoff.page.evaluate(()=>window.crownDead());await cutoff.a(120);await cutoff.want('phase',4);await cutoff.want('cut',1);assert.deepEqual(await cutoff.page.evaluate(()=>window.crownProof.ends),[]);await cutoff.close();
 const full=await open(1363,936,'?en');await full.tap(16);await full.want('scene','mode');await full.tap(16);await full.want('scene','field');await full.want('black',12);await full.want('white',12);
 // Complete a real full CPU game by legal D-pad and B input. Choose playable
 // moves from the cabinet's current rule state; the opponent computes replies.
 let rand=146;const rng=n=>{rand^=rand<<13;rand^=rand>>>17;rand^=rand<<5;return (rand>>>0)%n;};
 for(let guard=0;guard<350&&await full.n('phase')===0;guard++){
  if(await full.n('turn')===0){await full.cpu();continue;}
  let from=await full.n('selected');if(from<0){const legal=await full.read('legal');const src=[...legal].flatMap((z,i)=>Number(z)&1?[i]:[]);assert(src.length);from=src[rng(src.length)];await full.cursor(from);await full.tap(32);await full.want('selected',from);}
  const legal=await full.read('legal'),dst=[...legal].flatMap((z,i)=>Number(z)&2?[i]:[]);assert(dst.length);
  await full.hop(from,dst[rng(dst.length)]);
 }
 const terminal=await full.n('phase');assert([1,2,3].includes(terminal),'full match terminates by actual board rules');assert(await full.n('turns')>6);
 await full.a(150);const stored=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),crownSave);assert.equal(stored.wins[0]+stored.losses[0]+stored.draws[0],1);
 if(terminal===1)assert(stored.wins[0]===1&&stored.best[0]>100);else if(terminal===2)assert.equal(stored.losses[0],1);else assert.equal(stored.draws[0],1);
 await full.root.getByRole('button',{name:'Back',exact:true}).click();await full.page.locator('#reopen').click();await full.want('scene','title');assert.deepEqual(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),crownSave),stored);
 await full.tap(16);await full.want('scene','mode');await full.tap(8);await full.tap(8);await full.want('mode',3);await full.tap(16);await full.want('scene','field');
 const src=[...await full.read('legal')].flatMap((z,i)=>Number(z)&1?[i]:[]);await full.cursor(src[0]);await full.tap(32);await full.want('selected',src[0]);
 const dest=[...await full.read('legal')].flatMap((z,i)=>Number(z)&2?[i]:[]);await full.hop(src[0],dest[0]);await full.want('turn',0);const localBoard=await full.read('board');await full.a(2000);assert.equal(await full.read('board'),localBoard);await full.want('turn',0);
 await full.tap(64);await full.want('pause',1);await full.tap(64);await full.want('pause',0);
 await full.close();
 console.log('PASS '+engine+' five viewport sizes/touch+A/B, three-language LCD and palette, 44-second late genuine win, true loss, external cutoff, forced chain, full CPU result saved and reopened, pass-and-play, no audio requested.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
