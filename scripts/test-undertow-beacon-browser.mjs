import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {winBeacon,loseBeacon} from './fixtures/undertow-beacon-tape.mjs';
const app='/math-rogue/',rel='arcade/undertow-beacon/',key='learning-rogue:undertow-beacon:v1',out=process.env.UNDERTOW_BEACON_PROOF;
if(out)await mkdir(out,{recursive:true});
const files=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async f=>[app+rel+f,await readFile('public/'+rel+f)])));
const {instance:{exports:rules}}=await WebAssembly.instantiate(files.get(app+rel+'core.wasm'));
const short=winBeacon(rules,0,true),full=winBeacon(rules,0,false),fail=loseBeacon(rules);
const src=[
 "import React from 'react'; import {createRoot} from 'react-dom/client';",
 "import {UndertowBeaconPilot} from "+JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/undertow-beacon/UndertowBeaconPilot.tsx'))+";",
 "import {undertowKanaComplete} from "+JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/undertow-beacon/beaconVisual.ts'))+";if(!undertowKanaComplete())throw Error('Missing Undertow Beacon kana LCD glyph.');",
 "const trial=new URLSearchParams(location.search).has('trial');window.stats={entered:0,played:[],score:[]};",
 "function Host(){const [en,language]=React.useState(false),[color,ink]=React.useState(false),[paused,pause]=React.useState(false);",
 "return <><button id='lang' className='fixture' onClick={()=>language(s=>!s)}>Lang</button><button id='ink' className='fixture' onClick={()=>ink(s=>!s)}>Ink</button><button id='wait' className='fixture' onClick={()=>pause(s=>!s)}>Wait</button>",
 "<UndertowBeaconPilot embedded={trial} palette={color?'pocket':'original'} languageMode={en?'ENGLISH':'HIRAGANA'} paused={paused} onPlayable={()=>window.stats.entered++} onScore={v=>window.stats.score.push(v)} onTrialEnd={trial?v=>window.stats.played.push(v):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<Host/>);"
].join('\n');
const bundle=await build({stdin:{contents:src,resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',outdir:'/tmp/undertow-beacon-bundle',write:false,define:{'import.meta.env.BASE_URL':JSON.stringify(app)}});
for(const ext of ['css','js'])files.set(app+'case.'+ext,bundle.outputFiles.find(f=>f.path.endsWith('.'+ext)).contents);
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://test').pathname, type={js:'text/javascript',css:'text/css',wasm:'application/wasm',txt:'text/plain'};
 if(files.has(p)){res.setHeader('Content-Type',type[p.split('.').pop()]);return res.end(files.get(p));}
 if(p!==app){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#121b31;font-family:sans-serif}.fixture{position:absolute;z-index:25;top:1px;left:1px;width:13px;height:13px;opacity:.02}.fixture:nth-child(2){left:15px}.fixture:nth-child(3){left:29px}</style><link rel="stylesheet" href="'+app+'case.css"><div id="root"></div><script defer src="'+app+'case.js"></script>');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const url='http://127.0.0.1:'+server.address().port+app,keys={1:'ArrowLeft',2:'ArrowRight',3:'ArrowUp',4:'ArrowDown',5:'z',6:'x',7:'p'};


try{
 for(const [width,height,touch,trial,lose] of [[1280,800,false,false,false],[390,844,true,false,false],[568,320,true,true,false],[320,568,true,true,true]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>{
   let time=1000,n=0;const frames=new Map();
   window.requestAnimationFrame=fn=>{frames.set(++n,fn);return n;};window.cancelAnimationFrame=i=>frames.delete(i);
   window.ready=()=>frames.size>0;
   window.steps=n=>{for(let i=0;i<n;i++){time+=1000/60+.00001;const q=[...frames.values()];frames.clear();q.forEach(fn=>fn(time));}};
   window.notes=0;const AC=window.AudioContext;if(AC){const make=AC.prototype.createOscillator;AC.prototype.createOscillator=function(){window.notes++;return make.call(this);};}
  });
  const ui=p.locator('.undertow-beacon-pilot'),screen=ui.locator('canvas'),shell=ui.locator('.arduboy-console');
  const tick=n=>p.evaluate(n=>window.steps(n),n),attr=x=>ui.getAttribute('data-undertow-'+x);
  const eq=async(k,e)=>assert.equal(await attr(k),String(e),k+' at '+width+'×'+height);
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)??'null'),key);
  const shot=async label=>{if(out)await p.screenshot({path:join(out,label+'-'+width+'x'+height+'.png')});};
  const pixels=()=>screen.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  const ready=async()=>{await p.waitForFunction(()=>window.ready?.(),null,{polling:10,timeout:15_000});await tick(1);await ui.focus();};
  const cdp=touch?await p.context().newCDPSession(p):null;
  const button=m=>ui.locator('[data-undertow-button="'+m+'"]');
  async function coord(m){
   const b=await button(m).boundingBox();
   assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,JSON.stringify({m,b}));
   assert(await button(m).evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
   return {x:b.x+b.width/2,y:b.y+b.height/2,id:m};
  }
  async function input(m,frames=1){
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await coord(m)]});else await p.keyboard.down(keys[m]);
   await tick(frames);
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.keyboard.up(keys[m]);
  }
  async function geometry(){
   const g=await shell.boundingBox(),s=await screen.boundingBox(),o=await ui.boundingBox();
   assert(g&&s&&o&&o.height<=height&&g.x>=0&&g.x+g.width<=width+.5&&Math.abs(s.width/s.height-2)<.03);
   if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
   for(const m of [1,2,3,4,5,6])await coord(m);
  }
  async function play(tape){
   for(const m of tape){if(m)await input(m);else{await eq('phase',4);await tick(62);}}
  }
  let loaded;p.on('response',r=>{if(r.url().endsWith('/core.wasm'))loaded=r.status();});
  await p.goto(url+(trial?'?trial=1':''));await ready();await geometry();assert.equal(loaded,200);
  if(!trial){
   const links=await ui.locator('footer a').evaluateAll(e=>e.map(i=>i.href));
   assert.equal(links[0],new URL(rel+'COPYING.txt',url).href);assert.equal(links[1],new URL(rel+'SOURCE.txt',url).href);
   assert(links[2].includes('0d7cba50fbfafa39ca37c44376c567e28589750b'));
   assert.equal(links[3],new URL(rel+'BUILD.txt',url).href);
   assert.match(await p.request.get(links[0]).then(r=>r.text()),/2026 bitb4nger/);
   assert.match(await p.request.get(links[1]).then(r=>r.text()),/Adafruit simulator font/);
   assert.match(await p.request.get(links[3]).then(r=>r.text()),/undertow-beacon-build.sh/);
   await eq('scene','cover');await shot('cover');
   const kana=await pixels();await p.locator('#lang').click();await tick(1);assert.notDeepEqual(await pixels(),kana);
   const mono=await pixels();await p.locator('#ink').click();await tick(1);assert.notDeepEqual(await pixels(),mono);
   await p.locator('#lang').click();await ui.focus();
   await input(5);await eq('scene','select');await input(5);await eq('scene','board');
   await input(7);await eq('paused',1);await input(5,22);await eq('played',0);await shot('paused');
   await input(7);await eq('paused',0);
   const before=await attr('units');
   await input(5);await eq('phase',1);await eq('played',0);
   const map=(await attr('cost')).split(',').map(Number);assert.equal(map[4+27],127,'the foe blocks a traversable bridge');await shot('weighted-range');
   await input(2);await input(5);await eq('phase',2);
   assert.notEqual(await attr('units'),before);await input(6);await eq('phase',1);assert.equal(await attr('units'),before);
   await input(6);await eq('phase',0);
   await play(full.tape);await eq('phase',5);await eq('score',full.score);assert.deepEqual(await persist(),{unlocked:2,best:full.score});
   await shot('full-beacon');
   await input(5);await eq('stage',1);await eq('phase',0);await shot('second-canal');
   await p.reload();await ready();await input(5);await eq('unlocked',2);assert.deepEqual(await persist(),{unlocked:2,best:full.score});
   assert.equal(await p.evaluate(()=>window.notes),0,'original music is opt-in');
   await ui.locator('header button[aria-pressed]').click();
   await p.waitForFunction(()=>window.notes>0,null,{polling:10,timeout:4500});
   await ui.locator('header button[aria-pressed]').click();
  }else{
   await tick(160);await eq('played',0);await eq('turn',1);
   await input(5);await eq('played',0);await eq('phase',1);await shot('trial-reach');await input(6);
   if(lose){await play(fail);await eq('phase',6);await eq('turn',3);await shot('trial-dusk');}
   else{await play(short.tape);await eq('phase',5);await eq('mask',1);await eq('score',short.score);await shot('trial-lit');}
   const s=await p.evaluate(()=>window.stats);assert.equal(s.entered,1);assert.deepEqual(s.played,[!lose]);assert.equal(await persist(),null);
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log(width+'×'+height,touch?'real CDP touch':'keyboard',trial?(lose?'native dusk loss':'actual completed beacon'):'full first canal, undo and save/reload', '2:1 LCD and ≥44px controls');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
