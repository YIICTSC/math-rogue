import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import sharp from 'sharp';
import {keys,routeOf,shortProof} from './fixtures/fan-door-conservatory.mjs';

const dir=await mkdtemp(join(tmpdir(),'fan-door-proof-')),prefix='/math-rogue/';
const asset='public/arcade/fan-door-conservatory/';
const proof=process.env.FAN_SCREENSHOT,engine=process.env.FAN_ENGINE==='webkit'?'webkit':'chromium';
const b=await readFile(asset+'core.wasm'),e=new WebAssembly.Instance(new WebAssembly.Module(b)).exports;
const plans=Array.from({length:9},(_,i)=>routeOf(e,i).plan);
const source=[
 "import {createElement,useEffect,useState} from 'react'; import {createRoot} from 'react-dom/client';",
 "import {FanDoorConservatory} from './src/mini-games/after-school-rush/pocket/fan-door-conservatory/FanDoorConservatory';",
 "import {PocketDeviceFrame} from './src/mini-games/arduboy/PocketDeviceFrame';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), short=q.get('mode')!=='full', untimed=q.get('mode')==='study';",
 "window.fanProof={ends:[],scores:[],audible:[],ready:0};let volume=q.has('mute')?0:.44;const nodes=[];",
 "const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(to,...a){if(this instanceof GainNode&&to instanceof AudioDestinationNode)nodes.push(this);return connect.call(this,to,...a);}",
 "OscillatorNode.prototype.start=function(...a){window.fanProof.audible.push(nodes.filter(g=>g.context===this.context).map(g=>g.gain.value));return start.apply(this,a);};",
 "const scope=new PocketNativeAudio(()=>({sfx:volume,bgm:0}));",
 "function App(){const [time,expire]=useState(false),[left,leave]=useState(false);",
 "window.expireFan=()=>expire(true);useEffect(()=>{scope.setAudible(!left&&!time,false)},[left,time]);",
 "if(left)return <p data-fan-parent-return>Library reached</p>;",
 "return <><header className='nav'>{!short&&<button type='button' data-asr-library-back onClick={()=>leave(true)}>Back to library</button>}</header>",
 "<PocketNativeAudioContext.Provider value={scope}><FanDoorConservatory embedded={short} hostTimedOut={time} untimedTrial={untimed}",
 "languageMode={q.get('lang')||'HIRAGANA'} palette={q.has('mono')?'original':'pocket'} getSfxLevel={()=>volume}",
 "onPlayable={()=>window.fanProof.ready++} onTrialEnd={short?v=>window.fanProof.ends.push(v):undefined} onScore={v=>window.fanProof.scores.push(v)}",
 "onBack={()=>leave(true)} renderDevice={p=><PocketDeviceFrame {...p}/>}/></PocketNativeAudioContext.Provider></>;}",
 "createRoot(document.querySelector('#root')).render(createElement(App));",
].join('\n');
await build({stdin:{contents:source,loader:'tsx',resolveDir:process.cwd()},outfile:join(dir,'fan.mjs'),bundle:true,platform:'browser',format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)}});
const html='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#192429;color:white}#root{height:100dvh;display:grid;grid-template-rows:auto minmax(0,1fr);overflow:hidden}.nav:empty{display:none}#root:has(.nav:empty){grid-template-rows:1fr}#root>.fan-door-conservatory{height:100%}.nav button{min-height:44px}</style><link rel="stylesheet" href="fan.css"><div id="root"></div><script type="module" src="fan.mjs"></script></html>';
const serving=new Map([[prefix+'fan.mjs',[join(dir,'fan.mjs'),'text/javascript']],[prefix+'fan.css',[join(dir,'fan.css'),'text/css']],
 ...['core.wasm','COPYING.txt','BUILD.txt','SOURCE.txt'].map(n=>[prefix+'arcade/fan-door-conservatory/'+n,[asset+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const p=new URL(req.url??'/','http://localhost').pathname;
 if(p===prefix){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return;}
 if(p==='/favicon.ico'){res.statusCode=204;res.end();return;}
 try{const [f,m]=serving.get(p);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await (engine==='webkit'?webkit:chromium).launch({executablePath:process.env.FAN_BROWSER_EXEC,...(engine==='chromium'?{args:['--no-sandbox']}:{})});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.setDefaultTimeout(6000);
 const root=page.locator('.fan-door-conservatory'),lcd=page.locator('[data-fan-lcd]'),help=page.locator('.fan-door-help');
 const button=c=>page.locator('[data-fan-control="'+c+'"]');
 const pkey={L:'left',R:'right',U:'up',D:'down',A:'a',B:'b'},kkey={L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown',A:'z',B:'x'};
 const attr=key=>root.getAttribute('data-fan-'+key);
 const want=(k,v)=>page.waitForFunction(([k,v])=>document.querySelector('.fan-door-conservatory')?.getAttribute('data-fan-'+k)===String(v),[k,v]);
 const proofValue=()=>page.evaluate(()=>window.fanProof);
 const errors=[];page.on('pageerror',x=>errors.push(x.message));
 async function begin(q){await page.goto('http://127.0.0.1:'+server.address().port+prefix+q);await want('ready','yes');await page.evaluate(()=>document.fonts.ready.then(()=>true));assert.equal((await proofValue()).ready,1);}
 async function hit(c,kbd=false){if(kbd)await page.keyboard.press(kkey[c]);else await button(pkey[c]).tap();}
 async function openFull(stage){await want('scene','title');await hit('A');await want('scene','route');await want('stage',stage);await hit('A');await want('scene','field');}
 async function play(stage,options={}){
  const {kbd=false,preFinal=false}=options;const plan=preFinal?plans[stage].slice(0,-1):plans[stage];
  e.fd_begin(stage,0);
  for(let j=0;j<plan.length;j++){
   const k=plan[j];
   if(k===' '){
    while(j+1<plan.length&&plan[j+1]===' '){e.fd_step(0);j++;}
    e.fd_step(0);await want('active',-1);continue;
   }
   e.fd_step(keys.indexOf(k));await hit(k,kbd);
   await want('pos',e.fd_get(1));await want('hold',e.fd_get(2));await want('planted',e.fd_get(3));await want('phase',e.fd_get(0));
   if(e.fd_get(6)>=0)await want('active',e.fd_get(6));
  }
 }
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  await page.setViewportSize({width,height});await begin('?mode=study');await want('phase',0);
  const box=await lcd.boundingBox(),hint=await help.boundingBox();
  assert(box&&Math.abs(box.width/box.height-2)<.021,JSON.stringify({width,height,box}));
  assert(hint&&hint.y>=box.y+box.height&&hint.y+hint.height<=height+1,JSON.stringify({width,height,box,hint}));
  for(const c of Object.values(pkey)){const v=await button(c).boundingBox();assert(v&&v.width>=43.9&&v.height>=43.9&&v.x>=0&&v.y>=0&&v.x+v.width<=width+1&&v.y+v.height<=height+1,JSON.stringify({c,width,height,v}));}
 }
 await page.setViewportSize({width:390,height:844});await begin('?mode=study');await want('pos',47);
 assert.equal(await attr('clock'),'0');assert.equal(await attr('palette'),'pocket');
 assert((await root.locator('[role=status]').textContent()).includes('じかんせいげん なし'));assert((await help.textContent()).includes('ひだりまわり'));
 await hit('R');await want('pos',48);await hit('B');await want('active',0);await want('left',2);
 if(proof){
  const raw=await lcd.locator('canvas').evaluate(c=>c.toDataURL('image/png'));
  const thumb=await sharp(Buffer.from(raw.split(',')[1],'base64')).resize(256,128,{kernel:'nearest'}).webp({quality:89,effort:6}).toBuffer();
  await mkdir(dirname(proof),{recursive:true});await writeFile(proof,thumb);
  await page.screenshot({path:join(dirname(proof),'fan-door-'+engine+'.png')});
 }
 await begin('?mode=study');if(process.env.FAN_LATE==='1'){await page.waitForTimeout(39200);await want('phase',0);}await play(0,{preFinal:true});assert.deepEqual((await proofValue()).ends,[]);
 await hit('B');await want('phase',1);const win=await proofValue();
 assert.deepEqual(win.ends,[true]);assert.equal(win.scores[0],300);assert(win.audible.some(b=>b.some(v=>v>.43&&v<.45)));
 await begin('?mode=study&mute&mono&lang=ENGLISH');await want('pos',47);await hit('R');await want('pos',48);
 assert((await help.textContent()).includes('A turns right'));assert.equal(await attr('palette'),'original');
 await hit('A');await want('strain',1);await want('square',shortProof.blockedCorner);await hit('A');await want('strain',2);await hit('A');await want('phase',2);
 assert.deepEqual((await proofValue()).ends,[false]);assert.deepEqual((await proofValue()).audible,[]);
 await begin('?mode=study&lang=JAPANESE');await hit('R');await want('pos',48);await hit('R');await want('pos',49);
 await hit('B');await want('hold',1);await hit('L');await want('pos',48);await hit('A');await want('active',0);
 await hit('R');await want('event',9);await want('pos',48);await want('active',-1);
 await hit('R');await want('pos',49);assert((await help.textContent()).includes('左回り'));
 await begin('?mode=normal&lang=ENGLISH');await want('phase',0);assert(Number(await attr('clock'))>0);
 await page.evaluate(()=>window.expireFan());await want('phase',3);assert.deepEqual((await proofValue()).ends,[false]);
 await page.setViewportSize({width:844,height:390});await begin('?mode=full&lang=ENGLISH');
 assert.equal(await page.getByRole('button',{name:/^Back/}).count(),1);await openFull(1);await play(1,{kbd:true});await want('phase',1);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:fan-door-conservatory:v1')).open),2);
 await page.getByRole('button',{name:'Back to library'}).click();await page.locator('[data-fan-parent-return]').waitFor();assert.equal(await root.count(),0);
 await begin('?mode=full&lang=ENGLISH');await openFull(2);await play(2);await want('phase',1);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:fan-door-conservatory:v1')).open),3);
 await page.getByRole('button',{name:'Game sound',exact:true}).click();
 await begin('?mode=full&lang=ENGLISH');await openFull(3);await play(3);assert.deepEqual((await proofValue()).audible,[]);
 assert.deepEqual(errors,[]);
 console.log('PASS '+engine+' five sizes 44px/2:1, touch/keyboard, swept cell collision, real short win/loss, active thumbnail, mute/Back and full route-three save, '+(process.env.FAN_LATE==='1'?'untimed beyond 39 actual seconds':'untimed/ordinary contrast'));
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true});}
