import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {bitAnswer,bitDigit,bitKeys,bitReader,bitSolve} from './fixtures/bit-signal-survey-rush-driver.mjs';
const prefix='/math-rogue/',asset='public/arcade/bit-signal-survey/',thumb='public/sprites/after-school-rush/gameplay-thumbs/yard--pocket-bit-signal-survey.webp',save='learning-rogue:bit-signal-survey:v1';
const bundle=await build({write:false,bundle:true,format:'esm',platform:'browser',outfile:'bit-proof.js',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
 import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
 import {bitLcdWords,hasBitKana} from './src/mini-games/after-school-rush/pocket/bit-signal-survey/bitDraw';
 import {BitSignalSurvey} from './src/mini-games/after-school-rush/pocket/bit-signal-survey/BitSignalSurvey';
 const q=new URLSearchParams(location.search),v={seen:[],ends:[],scores:[],audio:0,missing:bitLcdWords.filter(s=>!hasBitKana(s))};window.bitProof=v;
 const A=window.AudioContext||window.webkitAudioContext;if(A?.prototype.createOscillator){const orig=A.prototype.createOscillator;A.prototype.createOscillator=function(...a){v.audio++;return orig.apply(this,a);};}
 const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){v.audio++;return play.apply(this,a);};
 function App(){
  const [open,O]=useState(true),[dead,D]=useState(false),[paused,P]=useState(false),[language,L]=useState(q.has('en')?'ENGLISH':q.has('ja')?'JAPANESE':'HIRAGANA'),[palette,C]=useState(q.has('mono')?'original':'pocket');
  window.bitDead=()=>D(true);window.bitPaused=x=>P(x);window.bitLanguage=L;window.bitPalette=C;
  const short=q.has('trial');
  return <section data-asr-full-player>{open?<BitSignalSurvey embedded={short} hostOwnsDeadline={short&&!q.has('own')} untimedTrial={q.has('untimed')} trialSeed={Number(q.get('seed')||0)}
   hostTimedOut={dead} paused={paused} palette={palette} languageMode={language} onBack={()=>O(false)}
   onPlayable={()=>v.seen.push(document.querySelector('canvas')?.getContext('2d')?.getImageData(3,3,1,1).data[3])}
   onTrialEnd={short?n=>v.ends.push(n):undefined} onScore={n=>v.scores.push(n)}/>:<button id="reopen" onClick={()=>O(true)}>Library / reopen</button>}</section>;
 }
 createRoot(document.getElementById('app')).render(<App/>);
 `}});
const all=new Map(bundle.outputFiles.map(o=>[prefix+o.path.split('/').at(-1),[o.contents,o.path.endsWith('.css')?'text/css':'text/javascript']]));
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])all.set(prefix+'arcade/bit-signal-survey/'+f,[await readFile(asset+f),f.endsWith('wasm')?'application/wasm':'text/plain; charset=utf-8']);
all.set(prefix,[`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="bit-proof.css"><style>body{margin:0;background:#243958;color:white}#app{min-height:100dvh;display:grid;align-content:center}button{color:inherit}</style><div id="app"></div><script type="module" src="bit-proof.js"></script></html>`,'text/html; charset=utf-8']);
const server=createServer((req,res)=>{const value=all.get(new URL(req.url,'http://localhost').pathname);if(!value){res.statusCode=404;return res.end();}res.setHeader('content-type',value[1]);res.end(value[0]);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+prefix;
const engine=process.env.BIT_ENGINE==='webkit'?'webkit':'chromium',proof=process.env.BIT_PROOF,hash=x=>createHash('sha256').update(x).digest('hex');
let browser;
try{
 browser=await (engine==='webkit'?webkit.launch({executablePath:process.env.BIT_WEBKIT_PATH}):chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}));
 if(proof)await mkdir(proof,{recursive:true});
 async function open(w,h,params,touch=false){
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));const audioRequests=[];page.on('request',q=>{if(/\.(?:mp3|ogg|wav)(?:$|\?)/i.test(q.url()))audioRequests.push(q.url());});
  const clock=new Date('2026-12-26T00:00:00Z');await page.clock.install({time:clock});await page.clock.pauseAt(new Date(clock.getTime()+1000));
  const root=page.locator('.bit-signal-survey'),a=ms=>page.clock.runFor(ms),read=k=>bitReader(root,k),raw=k=>root.getAttribute('data-bit-'+k);
  async function reach(check,label){for(let i=0;i<200;i++){if(await check())return;await a(35);}assert(await check(),engine+' '+w+'×'+h+' '+label);}
  const want=(k,v)=>reach(async()=>await raw(k)===String(v),k+'='+v);
  await page.goto(base+params,{waitUntil:'domcontentloaded'});await root.waitFor();await want('scene',params.includes('trial')?'field':'title');
  async function tap(k){if(touch)await root.locator('[data-bit-control="'+k+'"]').tap();else{await root.focus();await page.keyboard.press(bitKeys[k]);}await a(70);}
  async function chooseReading(wrong=false){
   for(let i=0;i<4;i++){
    await reach(async()=>await read('ready')===1&&await read('x')<=84,'real reader window');
    const truth=bitDigit(bitAnswer(await read('op'),await read('lhs'),await read('rhs')),await read('pos'));
    let lane=(await read('top'))===truth?0:1;if(wrong)lane=1-lane;
    if(await read('lane')!==lane)await tap(lane?8:4);
    if(await read('ready')&&await read('x')<=90){await tap(16);return;}
   }throw Error('physical reading window missed');
  }
  const win=()=>bitSolve({read,tap,advance:()=>a(100)});
  return {page,root,a,tap,reach,want,read,raw,win,chooseReading,close:async()=>{assert.deepEqual(errors,[]);assert.deepEqual(audioRequests,[]);assert.equal(await page.evaluate(()=>window.bitProof.audio),0);await page.close();}};
 }
 for(const [w,h] of [[320,568],[568,320],[390,844],[844,390],[1363,936]]){
  const x=await open(w,h,'?trial&untimed'+(w===844?'&en':''),w<1000),canvas=x.root.locator('canvas'),bounds=await canvas.boundingBox();
  assert(bounds&&Math.abs(bounds.width/bounds.height-2)<.04&&bounds.x>=0&&bounds.x+bounds.width<=w+.1&&bounds.y>=0&&bounds.y+bounds.height<=h+.1,'2:1 LCD safe viewport');
  assert.deepEqual(await x.page.evaluate(()=>window.bitProof.missing),[]);assert.deepEqual(await x.page.evaluate(()=>window.bitProof.seen),[255]);assert.deepEqual(await x.page.evaluate(()=>window.bitProof.ends),[]);
  for(const el of await x.root.locator('[data-bit-control]').all())assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'44px+ accessible control');
  await x.want('left',-1);
  if(w===320){const age=await x.read('age');await x.a(46000);assert(await x.read('age')>age+1300);await x.want('phase',0);await x.want('energy',3);}
  await x.tap(32);await x.want('hint',1);await x.tap(32);await x.want('hint',0);
  await x.chooseReading();await x.want('reads',1);
  if(w===844){
   // Actual game state after one accepted digit: second packet at a fixed age/coordinate.
   const per=await x.read('period'),cy=await x.read('cycle'),target=(cy+1)*per+Math.ceil(72*per/112);
   for(let i=0;i<180&&await x.read('age')<target;i++)await x.a(17);
   await x.want('age',target);await x.want('ready',1);await x.want('reads',1);
   await x.page.evaluate(()=>window.bitPaused(true));await x.a(100);
   const png=Buffer.from((await canvas.evaluate(c=>c.toDataURL('image/png'))).split(',')[1],'base64');
   const webp=await sharp(png).resize(256,128,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
   const m=await sharp(webp).metadata();assert.equal(m.width,256);assert.equal(m.height,128);
   if(process.env.BIT_VERIFY_THUMB==='1'&&engine==='chromium')assert.deepEqual(webp,await readFile(thumb));
   if(proof){await writeFile(join(proof,'yard--pocket-bit-signal-survey.webp'),webp);await x.page.screenshot({path:join(proof,'bit-844x390.png')});}
   console.log(engine+' actual second moving packet LCD '+webp.length+'B '+hash(webp));
   const img=await canvas.evaluate(c=>c.toDataURL()),age=await x.read('age');
   await x.page.evaluate(()=>{window.bitLanguage('JAPANESE');window.bitPalette('original');});await x.a(100);assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),img);assert.equal(await x.read('age'),age);
   if(proof)await x.page.screenshot({path:join(proof,'bit-japanese-mono.png')});
   await x.page.evaluate(()=>window.bitLanguage('HIRAGANA'));await x.a(100);
   if(proof)await x.page.screenshot({path:join(proof,'bit-kana-mono.png')});
   await x.tap(16);await x.a(600);await x.want('age',age);await x.want('reads',1);await x.page.evaluate(()=>window.bitPaused(false));await x.a(100);
  }
  await x.win();assert.deepEqual(await x.page.evaluate(()=>window.bitProof.ends),[true]);assert.deepEqual(await x.page.evaluate(()=>window.bitProof.scores),[50]);
  await x.a(1000);assert.deepEqual(await x.page.evaluate(()=>window.bitProof.ends),[true]);assert.equal(await x.page.evaluate(k=>localStorage.getItem(k),save),null);await x.close();
 }
 // All eight real short variants in rush and untimed, with true correct/incorrect outcomes.
 for(let seed=0;seed<8;seed++)for(const untimed of [false,true])for(const winning of [false,true]){
  const x=await open(390,844,'?trial&seed='+seed+(untimed?'&untimed':'')+(seed%2?'&mono':''),false);
  await x.want('stage',seed);
  if(winning)await x.win();else{await x.chooseReading(true);await x.want('phase',2);await x.want('reason',1);}
  assert.deepEqual(await x.page.evaluate(()=>window.bitProof.ends),[winning]);await x.close();
 }
 const empty=await open(568,320,'?trial&untimed',true);
 for(let i=0;i<3;i++){await empty.tap(16);}await empty.want('phase',2);await empty.want('reason',2);await empty.want('energy',0);assert.deepEqual(await empty.page.evaluate(()=>window.bitProof.ends),[false]);await empty.close();
 const cutoff=await open(568,320,'?trial',true);await cutoff.chooseReading();await cutoff.page.evaluate(()=>window.bitDead());await cutoff.a(120);await cutoff.want('phase',3);await cutoff.want('cut',1);assert.deepEqual(await cutoff.page.evaluate(()=>window.bitProof.ends),[]);await cutoff.close();
 const own=await open(390,844,'?trial&own',false);await own.a(19000);await own.want('phase',3);assert.deepEqual(await own.page.evaluate(()=>window.bitProof.ends),[false]);await own.close();
 const full=await open(1363,936,'?en');await full.tap(16);await full.want('scene','select');await full.want('open',1);
 await full.tap(2);await full.want('choice',1);await full.tap(16);await full.want('scene','select');await full.tap(1);await full.tap(16);await full.want('scene','field');
 for(let s=0;s<8;s++){
  await full.want('stage',s);if(s===2){
   await full.chooseReading();await full.chooseReading();
   const pos=await full.read('pos'),ans=await full.read('answer');assert.equal(pos,2);
   const active=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);assert.equal(active.active.stage,2);assert.equal(active.active.pos,pos);
   await full.root.getByRole('button',{name:'Back',exact:true}).click();await full.page.locator('#reopen').click();await full.want('scene','title');
   await full.tap(16);await full.want('choice',2);await full.tap(16);await full.want('scene','field');await full.want('pos',pos);assert.equal(await full.read('answer'),ans);
   await full.tap(64);await full.want('pause',1);const a=await full.read('age');await full.a(1000);await full.want('age',a);await full.tap(64);await full.want('pause',0);
  }
  await full.win();await full.want('phase',1);await full.want('reads',10);
  const rec=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);assert(rec.cleared[s]&&rec.best[s]===100&&rec.wins[s]===1&&rec.active===null);
  if(s<7){await full.tap(16);await full.want('phase',0);}
 }
 await full.want('cleared','11111111');
 await full.tap(16);await full.want('phase',0);await full.chooseReading(true);await full.want('phase',2);
 const final=await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);assert(final.losses[7]===1&&final.cleared.every(Boolean));
 await full.root.getByRole('button',{name:'Back',exact:true}).click();await full.page.locator('#reopen').click();await full.want('scene','title');assert.deepEqual(await full.page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save),final);
 await full.close();
 console.log('PASS '+engine+' 5 viewports and touch, JP/EN/kana/mono, 46s late Jikkuri, 32 real short wins/losses, three empty reads, host/local cutoff, full eight real wins and loss, checkpoint reopen, no audio.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
