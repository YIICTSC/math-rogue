import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { build } from 'esbuild';
import { chromium, webkit } from 'playwright';
import sharp from 'sharp';
import { plans } from './fixtures/climate-tray-lab.mjs';

const temp=await mkdtemp(join(tmpdir(),'climate-cabinet-'));
const prefix='/math-rogue/', assetDir='public/arcade/climate-tray-lab/';
const screenshot=process.env.CLIMATE_SCREENSHOT, engine=process.env.CLIMATE_BROWSER||'chromium';
const entry=[
 "import {createElement,useState,useEffect} from 'react'; import {createRoot} from 'react-dom/client';",
 "import {ClimateTrayLab} from './src/mini-games/after-school-rush/pocket/climate-tray-lab/ClimateTrayLab';",
 "import {PocketDeviceFrame} from './src/mini-games/arduboy/PocketDeviceFrame';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "import './src/mini-games/after-school-rush/after-school-rush.css';",
 "const query=new URLSearchParams(location.search), mode=query.get('mode'), short=mode!=='full';",
 "window.climateResult={ends:[],scores:[],audible:[],onPlayable:0}; let volume=query.has('mute')?0:.37;",
 "const native=new PocketNativeAudio(()=>({bgm:0,sfx:volume})), outputs=[];",
 "const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(to,...rest){if(this instanceof GainNode&&to instanceof AudioDestinationNode)outputs.push(this);return connect.call(this,to,...rest)};",
 "OscillatorNode.prototype.start=function(...a){window.climateResult.audible.push(outputs.filter(x=>x.context===this.context).map(g=>g.gain.value));return start.apply(this,a)};",
 "function App(){const [expired,setExpired]=useState(false),[left,setLeft]=useState(false);",
 "useEffect(()=>{native.setAudible(!left&&!expired,false)},[expired,left]);",
 "window.climateHostExpire=()=>setExpired(true); window.climateGlobalSound=v=>{volume=v;native.refresh()};",
 "if(left)return <p data-host-return>Reached parent</p>;",
 "const back=()=>setLeft(true);",
 "return <><header className='fixture-parent-nav'>{!short&&<button type='button' data-asr-library-back onClick={back}>Back to library</button>}</header>",
 "<PocketNativeAudioContext.Provider value={native}><ClimateTrayLab embedded={short} hostOwnsDeadline={mode==='study'} hostTimedOut={expired}",
 "palette={query.get('palette')==='mono'?'original':'pocket'} languageMode={query.get('lang')||'HIRAGANA'} getSfxLevel={()=>volume}",
 "onPlayable={()=>window.climateResult.onPlayable++} onTrialEnd={short?n=>window.climateResult.ends.push(n):undefined} onBack={back} onScore={n=>window.climateResult.scores.push(n)}",
 "renderDevice={props=><PocketDeviceFrame {...props}/>}/></PocketNativeAudioContext.Provider></>}",
 "createRoot(document.querySelector('#root')).render(createElement(App));"
].join('\n');
const html='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>body{margin:0;min-width:0;background:#101516}#root{box-sizing:border-box;width:100%;height:100dvh;display:grid;grid-template-rows:auto minmax(0,1fr);align-items:center;overflow:hidden}#root>section{height:100%}#root>section>.arduboy-case-well{flex:1}.fixture-parent-nav button{min-height:44px}.fixture-parent-nav:empty{display:none}#root:has(.fixture-parent-nav:empty){display:block}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script></html>';
await build({stdin:{contents:entry,loader:'tsx',resolveDir:process.cwd()},outfile:join(temp,'runner.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(prefix)},logLevel:'warning'});
const paths=new Map([[prefix+'runner.mjs',[join(temp,'runner.mjs'),'text/javascript']],[prefix+'runner.css',[join(temp,'runner.css'),'text/css']],
 ...['climate-tray-lab.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[prefix+'arcade/climate-tray-lab/'+n,[assetDir+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');if(url.pathname===prefix){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return;}
 if(url.pathname==='/favicon.ico'){res.statusCode=204;res.end();return;}
 try{const [file,mime]=paths.get(url.pathname);res.setHeader('Content-Type',mime);res.end(await readFile(file));}catch{res.statusCode=404;res.end('not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try{
 browser=await (engine==='webkit'?webkit:chromium).launch({executablePath:process.env.CLIMATE_BROWSER_EXEC, ...(engine==='chromium'?{args:['--no-sandbox']}:{})});
 const origin='http://127.0.0.1:'+server.address().port+prefix;
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 page.setDefaultTimeout(9500);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const game=page.locator('.climate-tray'), lcd=page.locator('[data-climate-lcd]'), help=page.locator('.climate-controls-help');
 const control=n=>page.locator('[data-climate-control="'+n+'"]');
 const key={L:'left',R:'right',U:'up',D:'down',A:'a',B:'b'}, keyboard={L:'ArrowLeft',R:'ArrowRight',U:'ArrowUp',D:'ArrowDown',A:'z',B:'x'};
 const delta={L:-1,R:1,U:-13,D:13,A:0,B:0};
 const attr=n=>game.getAttribute('data-climate-'+n);
 const wait=(n,v)=>page.waitForFunction(([n,v])=>document.querySelector('.climate-tray')?.getAttribute('data-climate-'+n)===String(v),[n,v]);
 const result=()=>page.evaluate(()=>window.climateResult);
 async function begin(q){
  await page.goto(origin+q);await wait('ready','yes');await page.evaluate(()=>document.fonts.ready.then(()=>true));
  assert.equal((await result()).onPlayable,1);
 }
 async function move(str,{method='tap'}={}){
  let pos=Number(await attr('tile'));
  for(const code of str){
   const previous=await attr('assignment');
   if(method==='key')await page.keyboard.press(keyboard[code]);else await control(key[code])[method]();
   if(delta[code]){pos+=delta[code];await wait('tile',pos);}
   if(code==='A')await page.waitForFunction(initial=>document.querySelector('.climate-tray')?.getAttribute('data-climate-assignment')!==initial,previous);
  }
 }
 async function full(level) {
  await wait('page','title');await control('a').tap();await wait('page','level');await wait('stage',level);
  await control('a').tap();await wait('page','board');await wait('stage',level);
 }
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1280,800]]){
  await page.setViewportSize({width,height});await begin('?mode=study');await wait('tile',14);
  const box=await lcd.boundingBox();assert(box&&Math.abs(box.width/box.height-2)<.025,JSON.stringify({width,height,box}));
  const helpBox=await help.boundingBox();assert(helpBox&&helpBox.y>=box.y+box.height&&helpBox.y+helpBox.height<=height+1,JSON.stringify({height,box,helpBox}));
  assert((await help.textContent()).includes('シート'));
  for(const alias of Object.values(key)){const b=await control(alias).boundingBox();assert(b&&b.width>=43.9&&b.height>=43.9&&b.x>=0&&b.x+b.width<=width+1&&b.y>=0&&b.y+b.height<=height+1,JSON.stringify({alias,width,height,b}));}
 }
 await page.setViewportSize({width:390,height:844});await begin('?mode=study');await wait('tile',14);
 assert((await game.locator('[role=status]').textContent()).includes('じかんせいげん なし'));assert.equal(await attr('clock'),'0');
 if(process.env.CLIMATE_LATE==='1'){await page.waitForTimeout(46100);await wait('phase',0);}
 await move(plans[0].slice(0,4));
 assert.equal(await attr('assignment'),'1,0');assert.equal(await attr('tile'),'17');assert.equal(await attr('health'),'3,3');assert.equal(await attr('sheets'),'0,2');
 if(screenshot){
  const url=await lcd.locator('canvas').evaluate(canvas=>canvas.toDataURL('image/png'));
  const input=Buffer.from(url.slice(url.indexOf(',')+1),'base64');
  const resized=await sharp(input).resize(256,128,{kernel:'nearest'}).webp({quality:90,effort:6}).toBuffer();
  await mkdir(dirname(screenshot),{recursive:true});await writeFile(screenshot,resized);
  await page.screenshot({path:join(dirname(screenshot),'climate-nursery-'+engine+'.png')});
 }
 await move(plans[0].slice(4,-1));await wait('phase',0);assert.deepEqual((await result()).ends,[]);
 await move('B');await wait('phase',1);const win=await result();assert.deepEqual(win.ends,[true]);assert(win.scores[0]>0);
 assert(win.audible.some(b=>b.some(v=>v>.36&&v<.38)));
 await begin('?mode=study&lang=ENGLISH&palette=mono&mute=1');await move('RRRR');await wait('phase',2);
 assert.deepEqual((await result()).ends,[false]);assert.deepEqual((await result()).audible,[]);
 assert((await game.locator('[role=status]').textContent()).includes('damaged'));assert((await help.textContent()).includes('deliver'));
 await begin('?mode=normal&lang=JAPANESE');await wait('phase',0);assert(Number(await attr('clock'))>0);assert((await help.textContent()).includes('納品'));
 await page.evaluate(()=>window.climateHostExpire());await wait('phase',3);assert.deepEqual((await result()).ends,[false]);
 await page.setViewportSize({width:844,height:390});await begin('?mode=full&lang=ENGLISH');await full(1);await move(plans[1],{method:'key'});await wait('phase',1);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:climate-tray-lab:v1')).open),2);
 assert.equal(await page.getByRole('button',{name:/^Back/}).count(),1);
 await page.getByRole('button',{name:'Back to library',exact:true}).click();await page.locator('[data-host-return]').waitFor();assert.equal(await game.count(),0);
 await begin('?mode=full&lang=ENGLISH');await full(2);await move(plans[2]);await wait('phase',1);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:climate-tray-lab:v1')).open),3);
 await page.getByRole('button',{name:'Game sound',exact:true}).click();
 assert.equal(await page.evaluate(()=>localStorage.getItem('learning-rogue:climate-tray-lab:sfx')),'0');
 await begin('?mode=full&lang=ENGLISH');await full(3);await move(plans[3]);await wait('phase',1);assert.deepEqual((await result()).audible,[]);
 assert.deepEqual(errors,[]);console.log('PASS',engine,'five sizes, trusted touch and keyboard, game-only audio and mutes, true short win/loss, ordinary deadline/untimed Jikkuri '+(process.env.CLIMATE_LATE==='1'?'after 46 wall seconds':'' )+', full resume and one parent Back, lower help in JA/EN/kana, browser-captured WebP');
} finally {await browser?.close();await new Promise(resolve=>server.close(resolve));await rm(temp,{recursive:true,force:true});}
