import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {uptimeDriver,uptimeKeys,uptimeSave} from './fixtures/keykat-it-uptime-desk-rush-driver.mjs';
const prefix='/math-rogue/',asset='public/arcade/keykat-it-uptime-desk/',thumb='public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-keykat-it-uptime-desk.webp';
const bundle=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'uptime-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
 import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
 import {KeykatItUptimeDesk} from './src/mini-games/after-school-rush/pocket/keykat-it-uptime-desk/KeykatItUptimeDesk';
 import {uptimeLcdWords,hasUptimeKana} from './src/mini-games/after-school-rush/pocket/keykat-it-uptime-desk/uptimeDraw';
 const q=new URLSearchParams(location.search),v={seen:[],ends:[],scores:[],audio:0,missing:uptimeLcdWords.filter(x=>!hasUptimeKana(x))};window.uptimeProof=v;
 const A=window.AudioContext||window.webkitAudioContext;if(A?.prototype.createOscillator){const orig=A.prototype.createOscillator;A.prototype.createOscillator=function(...a){v.audio++;return orig.apply(this,a);};}
 const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){v.audio++;return play.apply(this,a);};
 function App(){
  const [open,O]=useState(true),[dead,D]=useState(false),[paused,P]=useState(false),[language,L]=useState(q.has('en')?'ENGLISH':q.has('ja')?'JAPANESE':'HIRAGANA'),[palette,C]=useState(q.has('mono')?'original':'pocket');
  window.uptimeDead=()=>D(true);window.uptimePaused=x=>P(x);window.uptimeLanguage=L;window.uptimePalette=C;
  const short=q.has('trial');
  return <section data-asr-full-player>{open?<KeykatItUptimeDesk embedded={short} hostOwnsDeadline={short} untimedTrial={q.has('untimed')}
   hostTimedOut={dead} paused={paused} palette={palette} languageMode={language} onBack={()=>O(false)}
   onPlayable={()=>v.seen.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(3,3,1,1).data[3])}
   onTrialEnd={short?n=>v.ends.push(n):undefined} onScore={n=>v.scores.push(n)}/>:<button id="reopen" onClick={()=>O(true)}>Library / reopen</button>}</section>;
 }
 createRoot(document.getElementById('app')).render(<App/>);
 `}});
const all=new Map(bundle.outputFiles.map(o=>[prefix+o.path.split('/').at(-1),[o.contents,o.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])all.set(prefix+'arcade/keykat-it-uptime-desk/'+f,[await readFile(f==='core.wasm'&&process.env.UPTIME_TEMP_WASM?process.env.UPTIME_TEMP_WASM:asset+f),f.endsWith('wasm')?'application/wasm':'text/plain; charset=utf-8']);
all.set(prefix,[`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="uptime-proof.css"><style>body{margin:0;background:#243958;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style><div id="app"></div><script type="module" src="uptime-proof.js"></script></html>`,'text/html; charset=utf-8']);
const server=createServer((req,res)=>{const value=all.get(new URL(req.url,'http://localhost').pathname);if(!value){res.statusCode=404;return res.end();}res.setHeader('content-type',value[1]);res.end(value[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.env.UPTIME_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.UPTIME_PROOF,hash=x=>createHash('sha256').update(x).digest('hex');
let browser;
try{
 browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.UPTIME_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(w,h,params,touch=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));const audioRequests=[];
  page.on('request',q=>{if(/\.(?:mp3|ogg|wav)(?:$|\?)/i.test(q.url()))audioRequests.push(q.url());});
  const clock=new Date('2026-12-24T00:00:00Z');await page.clock.install({time:clock});await page.clock.pauseAt(new Date(clock.getTime()+1000));
  const root=page.locator('.keykat-it-uptime-desk'),a=ms=>page.clock.runFor(ms),read=k=>root.getAttribute('data-uptime-'+k);
  async function reach(check,label){for(let i=0;i<120;i++){if(await check())return;await a(35);}assert.fail('unreachable: '+label+' at '+JSON.stringify({age:await read('age'),state:await read('state'),phase:await read('phase'),cursor:await read('cursor')}));}
  const tap=async k=>{if(touch){await root.locator('[data-uptime-control="'+k+'"]').tap();await a(70);}else{await page.keyboard.down(uptimeKeys[k]);await a(70);await page.keyboard.up(uptimeKeys[k]);await a(20);}};
  await page.goto(origin+params);await reach(async()=>!!await read('scene'),'first rendered native scene');
  assert.deepEqual(await page.evaluate(()=>window.uptimeProof.missing),[]);
  const d=uptimeDriver({host:root,advance:a,reach,tap});
  return{page,root,a,reach,tap,...d,close:async()=>{assert.deepEqual(errors,[]);assert.deepEqual(audioRequests,[]);assert.equal(await page.evaluate(()=>window.uptimeProof.audio),0);await page.close();}};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1366,900]]){
  const x=await open(w,h,'?trial&untimed',w<900);await x.want('scene','field');await x.want('active',6);await x.want('left',-1);await x.want('untimed',1);
  const canvas=x.root.locator('canvas'),bounds=await canvas.boundingBox();
  assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.01);
  assert(bounds.x>=0&&bounds.x+bounds.width<=w+.1&&bounds.y>=0&&bounds.y+bounds.height<=h+.1);
  assert.deepEqual(await x.page.evaluate(()=>window.uptimeProof.seen),[255]);assert.deepEqual(await x.page.evaluate(()=>window.uptimeProof.ends),[]);
  for(const el of await x.root.locator('[data-uptime-control]').all())assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'44px+ accessible control');
  await x.cursor(1);await x.tap(32);assert.equal((await x.read('state'))[1],'1');await x.tap(16);await x.want('off',1);
  if(w===844){
   await x.want('phase',0);await x.want('fault',1);await x.want('active',6);
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
   const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const m=await sharp(webp).metadata();assert.equal(m.width,256);assert.equal(m.height,128);
   if(process.env.UPTIME_VERIFY_THUMB==='1')assert.deepEqual(webp,await readFile(thumb));
   if(proof){await writeFile(join(proof,'yard--pocket-keykat-it-uptime-desk.webp'),webp);await x.page.screenshot({path:join(proof,'desk-844x390.png')});}
   console.log(engine+' actual OFF + FAULT gameplay LCD '+webp.length+'B '+hash(webp));
   const img=await canvas.evaluate(c=>c.toDataURL()),state=await x.read('state');
   await x.page.evaluate(()=>{window.uptimeLanguage('ENGLISH');window.uptimePalette('original');});await x.a(120);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),img);assert.equal(await x.read('state'),state);
   await x.page.evaluate(()=>{window.uptimeLanguage('JAPANESE');window.uptimePalette('pocket');});await x.a(120);assert.equal(await x.read('state'),state);
   await x.page.evaluate(()=>window.uptimePaused(true));await x.a(130);const age=await x.n('age');
   await x.tap(32);await x.tap(2);await x.a(1300);assert.equal(await x.n('age'),age);await x.want('off',1);await x.want('cursor',1);
   await x.page.evaluate(()=>window.uptimePaused(false));await x.a(90);
  }
  await x.on(1);await x.want('unique',1);await x.want('phase',0);
  if(w===320){
   await x.a(42800);assert(await x.n('age')>1290);await x.want('phase',0);
   assert.deepEqual(await x.page.evaluate(()=>window.uptimeProof.ends),[]);
  }
  await x.repair(5);await x.want('phase',1);await x.want('unique',2);
  assert.deepEqual(await x.page.evaluate(()=>window.uptimeProof.ends),[true]);assert((await x.page.evaluate(()=>window.uptimeProof.scores))[0]>200);
  await x.a(1000);assert.deepEqual(await x.page.evaluate(()=>window.uptimeProof.ends),[true]);
  assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),uptimeSave),null);
  if(proof&&w===320)await x.page.screenshot({path:join(proof,'desk-320x568-clear.png')});
  await x.close();
 }
 const loss=await open(390,844,'?trial&untimed&mono',true);await loss.lose();assert.deepEqual(await loss.page.evaluate(()=>window.uptimeProof.ends),[false]);assert.deepEqual(await loss.page.evaluate(()=>window.uptimeProof.scores),[]);await loss.close();
 const cutoff=await open(568,320,'?trial',true);await cutoff.off(1);await cutoff.page.evaluate(()=>window.uptimeDead());await cutoff.a(130);await cutoff.want('phase',3);await cutoff.want('cut',1);assert.deepEqual(await cutoff.page.evaluate(()=>window.uptimeProof.ends),[]);await cutoff.close();
 const full=await open(1366,900,'?en');await full.tap(16);await full.want('scene','select');await full.tap(16);await full.want('scene','field');
 await full.tap(64);await full.want('pause',1);const age=await full.n('age');await full.a(900);assert.equal(await full.n('age'),age);await full.tap(64);await full.want('pause',0);
 for(let i=0;i<100&&await full.n('phase')===0;i++){
  const state=await full.read('state'),faults=[...state].flatMap((v,i)=>v==='1'?[i]:[]);
  if(faults.length)await full.repair(faults[0]);else await full.a(250);
 }
 await full.want('phase',1);assert(await full.n('age')>=390);await full.want('open',2);
 const saved=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),uptimeSave);
 assert.equal(saved.completed,1);assert.equal(saved.open,2);assert(saved.best[0]>200);assert(saved.average[0]>=25);
 await full.root.getByRole('button',{name:'Back',exact:true}).click();await full.page.locator('#reopen').click();
 await full.want('scene','title');assert.deepEqual(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),uptimeSave),saved);
 await full.tap(16);await full.want('scene','select');await full.tap(2);await full.want('stage',2);await full.tap(16);await full.want('scene','field');await full.want('stage',2);await full.close();
 console.log('PASS '+engine+' true five-size cabinet, touch and desktop controls, three-language LCD/palette, 43s+ untimed repair, threshold loss, host cut, full shift saved/reopened, no sound generated or requested.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
