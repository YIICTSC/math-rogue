import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {winningTape, arrows} from './fixtures/incher-pilot-tape.mjs';
const app='/math-rogue/',rel='arcade/incher/',key='learning-rogue:incher-greenhouse:v1',out=process.env.INCHER_PROOF;
if(out)await mkdir(out,{recursive:true});
const files=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt'].map(async f=>[app+rel+f,await readFile('public/'+rel+f)])));
const {instance:{exports:rules}}=await WebAssembly.instantiate(files.get(app+rel+'core.wasm'));
const short=winningTape(rules,0,1),floors=Array.from({length:9},(_,i)=>winningTape(rules,i,0));
const src=[
 "import React from 'react'; import {createRoot} from 'react-dom/client';",
 "import {IncherPilot} from "+JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/incher/IncherPilot.tsx'))+";",
 "import {incherKanaComplete} from "+JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/incher/incherVisual.ts'))+";if(!incherKanaComplete())throw Error('Missing Incher kana LCD glyph.');",
 "const trial=new URLSearchParams(location.search).has('trial');window.stats={entered:0,played:[],score:[]};",
 "function Host(){const [en,language]=React.useState(false),[color,ink]=React.useState(false),[paused,pause]=React.useState(false);",
 "return <><button id='lang' className='fixture' onClick={()=>language(s=>!s)}>Lang</button><button id='ink' className='fixture' onClick={()=>ink(s=>!s)}>Ink</button><button id='wait' className='fixture' onClick={()=>pause(s=>!s)}>Wait</button>",
 "<IncherPilot embedded={trial} palette={color?'pocket':'original'} languageMode={en?'ENGLISH':'HIRAGANA'} paused={paused} onPlayable={()=>window.stats.entered++} onScore={v=>window.stats.score.push(v)} onTrialEnd={trial?v=>window.stats.played.push(v):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<Host/>);"
].join('\n');
const bundle=await build({stdin:{contents:src,resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',outdir:'/tmp/incher-bundle',write:false,define:{'import.meta.env.BASE_URL':JSON.stringify(app)}});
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
const url='http://127.0.0.1:'+server.address().port+app,keys={...arrows,5:'z',6:'x',7:'p'};
assert.equal(short[0]===2,false);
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
  const ui=p.locator('.incher-pilot'),screen=ui.locator('canvas'),shell=ui.locator('.arduboy-console');
  const tick=n=>p.evaluate(n=>window.steps(n),n);
  const attr=x=>ui.getAttribute('data-incher-'+x);
  const eq=async(k,v)=>assert.equal(await attr(k),String(v),k+' at '+width+'×'+height);
  const get=k=>attr(k).then(Number);
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)??'null'),key);
  const shot=async label=>{if(out)await p.screenshot({path:join(out,label+'-'+width+'x'+height+'.png')});};
  const pixels=()=>screen.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  const ready=async()=>{await p.waitForFunction(()=>window.ready?.(),null,{polling:10,timeout:15_000});await tick(1);await ui.focus();};
  const cdp=touch?await p.context().newCDPSession(p):null;
  const button=m=>ui.locator('[data-incher-button="'+m+'"]');
  async function coord(m){
   const b=await button(m).boundingBox();
   assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,JSON.stringify({m,b}));
   assert(await button(m).evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'active hit target');
   return {x:b.x+b.width/2,y:b.y+b.height/2,id:m};
  }
  async function input(m,frames=1){
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[await coord(m)]});
   else await p.keyboard.down(keys[m]);
   await tick(frames);
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await p.keyboard.up(keys[m]);
  }
  async function play(tape,firstHold=0){
   for(let i=0;i<tape.length;i++){
    await input(tape[i],i===0&&firstHold?firstHold:1);
    await tick(18);
    await eq('turns',i+1);
   }
  }
  async function geometry(){
   const g=await shell.boundingBox(),s=await screen.boundingBox(),o=await ui.boundingBox();
   assert(g&&s&&o&&o.height<=height&&g.x>=0&&g.x+g.width<=width+.5&&Math.abs(s.width/s.height-2)<.03);
   if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
   for(const m of [1,2,3,4,5,6])await coord(m);
  }
  let loaded; p.on('response',r=>{if(r.url().endsWith('/core.wasm'))loaded=r.status();});
  await p.goto(url+(trial?'?trial=1':''));await ready();await geometry();assert.equal(loaded,200);
  if(!trial){
   const links=await ui.locator('footer a').evaluateAll(e=>e.map(i=>i.href));
   assert.equal(links[0],new URL(rel+'COPYING.txt',url).href);assert.equal(links[1],new URL(rel+'SOURCE.txt',url).href);
   assert(links[2].includes('0d68b608f77efdd0b8afa5b8d2893d5838b72b32'));
   assert.match(await p.request.get(links[0]).then(r=>r.text()),/2021 DLeinHellios/);
   assert.match(await p.request.get(links[1]).then(r=>r.text()),/No original ROM, ZN art/);
   await eq('scene','cover');await shot('cover');
   const jp=await pixels();await p.locator('#lang').click();await tick(1);assert.notDeepEqual(await pixels(),jp);
   const original=await pixels();await p.locator('#ink').click();await tick(1);assert.notDeepEqual(await pixels(),original);assert((await pixels()).some((v,i,a)=>i%4===0&&v!==a[i+1]));
   await p.locator('#lang').click();await ui.focus();await input(5);await eq('scene','select');await input(5);await eq('scene','board');
   await input(7);await eq('paused',1);await input(2,32);await eq('turns',0);await shot('paused');
   await input(7);await eq('paused',0);await shot('closed-gate');
   await p.locator('#wait').click();await ui.focus();await input(2,30);await eq('turns',0);
   await p.locator('#wait').click();await ui.focus();await tick(2);
   const before=await attr('tiles');await input(floors[0][0],35);await eq('turns',1);assert.notEqual(await attr('tiles'),before);
   for(const m of floors[0].slice(1)){await input(m);await tick(18);}
   await eq('phase',3);await eq('key',1);assert((await persist()).unlocked>=2);
   assert.equal((await p.evaluate(()=>window.stats)).score.length,1);await shot('escorted');
   if(!touch){
    for(let i=1;i<floors.length;i++){await input(5);await eq('floor',i);await play(floors[i]);await eq('phase',3);}
    assert.equal((await persist()).unlocked,10);await input(5);await eq('scene','ending');await shot('ending');
    await input(5);await input(2);await eq('selected',9);await input(5);await eq('scene','board');
    assert(await get('floor')>=0&&await get('floor')<9);await shot('endless');
   }
   const saved=await persist();await p.reload();await ready();await input(5);await eq('unlocked',saved.unlocked);
   await input(2);await eq('selected',1);await input(5);await eq('floor',1);assert.deepEqual(await persist(),saved);
   const notes=await p.evaluate(()=>window.notes);assert.equal(notes,0,'audio is opt-in');
   await ui.locator('header button').click();await p.waitForFunction(()=>window.notes>0,null,{polling:10,timeout:4500});await ui.locator('header button').click();
  }else{
   const idle=await attr('tiles');await tick(150);await eq('turns',0);assert.equal(await attr('tiles'),idle);
   assert.deepEqual(await p.evaluate(()=>window.stats),{entered:0,played:[],score:[]});await shot('trial-start');
   if(lose){await input(2,30);await eq('phase',4);await eq('lives',0);await shot('trial-lost');}
   else{await play(short,30);await eq('phase',3);await eq('key',1);await shot('trial-won');}
   const stats=await p.evaluate(()=>window.stats);assert.equal(stats.entered,1);assert.deepEqual(stats.played,[!lose]);assert.equal(await persist(),null);
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log(width+'×'+height, touch?'real CDP touch':'keyboard',trial?(lose?'loss':'win'):'full navigation and persistent course unlock','cabinet, 2:1 LCD, 44px minimum controls');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
