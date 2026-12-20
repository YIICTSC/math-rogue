import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {winJump,loseJump} from './fixtures/jump-boy-2-tape.mjs';
const app='/math-rogue/',rel='arcade/jump-boy-2/',key='learning-rogue:jump-boy-2-moon-spring:v1',out=process.env.JUMP_BOY_2_PROOF;
if(out)await mkdir(out,{recursive:true});
const files=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(async f=>[app+rel+f,await readFile('public/'+rel+f)])));
const {instance:{exports:rules}}=await WebAssembly.instantiate(files.get(app+rel+'core.wasm'));

const src=[
 "import React from 'react'; import {createRoot} from 'react-dom/client';",
 "import {JumpBoy2Pilot} from "+JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/jump-boy-2/JumpBoy2Pilot.tsx'))+";",
 "import {jumpKanaComplete} from "+JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/jump-boy-2/jumpVisual.ts'))+";if(!jumpKanaComplete())throw Error('Missing Jump Boy 2 kana LCD glyph.');",
 "const trial=new URLSearchParams(location.search).has('trial');window.stats={entered:0,played:[],score:[]};",
 "function Host(){const [en,language]=React.useState(false),[color,ink]=React.useState(false),[paused,pause]=React.useState(false);",
 "return <><button id='lang' className='fixture' onClick={()=>language(s=>!s)}>Lang</button><button id='ink' className='fixture' onClick={()=>ink(s=>!s)}>Ink</button><button id='wait' className='fixture' onClick={()=>pause(s=>!s)}>Wait</button>",
 "<JumpBoy2Pilot embedded={trial} palette={color?'pocket':'original'} languageMode={en?'ENGLISH':'HIRAGANA'} paused={paused} onPlayable={()=>window.stats.entered++} onScore={v=>window.stats.score.push(v)} onTrialEnd={trial?v=>window.stats.played.push(v):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<Host/>);"
].join('\n');
const bundle=await build({stdin:{contents:src,resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',outdir:'/tmp/jump-boy-2-bundle',write:false,define:{'import.meta.env.BASE_URL':JSON.stringify(app)}});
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
const url='http://127.0.0.1:'+server.address().port+app,keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};

try{
 for(const [width,height,touch,trial,lose] of [[1280,800,false,false,false],[390,844,true,false,false],[568,320,true,true,false],[320,568,true,true,true]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>{
   let time=1000,n=0;const callbacks=new Map();
   window.requestAnimationFrame=fn=>{callbacks.set(++n,fn);return n;};window.cancelAnimationFrame=i=>callbacks.delete(i);
   window.ready=()=>callbacks.size>0;
   window.steps=n=>{for(let i=0;i<n;i++){time+=1000/60+.00001;const q=[...callbacks.values()];callbacks.clear();q.forEach(fn=>fn(time));}};
   window.notes=0;const AC=window.AudioContext;if(AC){const make=AC.prototype.createOscillator;AC.prototype.createOscillator=function(){window.notes++;return make.call(this);};}
  });
  const ui=p.locator('.jump-boy-2-pilot'),screen=ui.locator('canvas'),shell=ui.locator('.arduboy-console');
  const frame=n=>p.evaluate(n=>window.steps(n),n), attr=x=>ui.getAttribute('data-jb2-'+x),v=x=>attr(x).then(Number);
  const eq=async(k,expect)=>assert.equal(await attr(k),String(expect),k+' at '+width+'×'+height);
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)??'null'),key);
  const shot=async label=>{if(out)await p.screenshot({path:join(out,label+'-'+width+'x'+height+'.png')});};
  const pixels=()=>screen.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  const ready=async()=>{await p.waitForFunction(()=>window.ready?.(),null,{polling:10,timeout:15_000});await frame(1);await ui.focus();};
  const cdp=touch?await p.context().newCDPSession(p):null;
  const button=m=>ui.locator('[data-jb2-button="'+m+'"]');
  async function coord(m){
   const b=await button(m).boundingBox();
   assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,JSON.stringify({m,b}));
   assert(await button(m).evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
   return {x:b.x+b.width/2,y:b.y+b.height/2,id:m};
  }
  async function input(mask,time){
   const ks=Object.keys(keys).map(Number).filter(m=>mask&m);
   if(cdp&&ks.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await Promise.all(ks.map(coord))});
   else for(const k of ks)await p.keyboard.down(keys[k]);
   await frame(time*2);
   if(cdp&&ks.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else for(const k of ks.toReversed())await p.keyboard.up(keys[k]);
  }
  async function play(route){
   let i=0;
   while(i<route.masks.length){
    let j=i+1;while(j<route.masks.length&&route.masks[j]===route.masks[i])j++;
    const before=await v('ticks');await input(route.masks[i],j-i);await eq('ticks',before+j-i);i=j;
   }
  }
  async function geometry(){
   const g=await shell.boundingBox(),s=await screen.boundingBox(),o=await ui.boundingBox();
   assert(g&&s&&o&&o.height<=height&&g.x>=0&&g.x+g.width<=width+.5&&Math.abs(s.width/s.height-2)<.03);
   if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
   for(const m of [1,2,4,8,16,32])await coord(m);
  }
  let httpStatus;p.on('response',r=>{if(r.url().endsWith('/core.wasm'))httpStatus=r.status();});
  await p.goto(url+(trial?'?trial=1':''));await ready();await geometry();assert.equal(httpStatus,200);
  if(!trial){
   const links=await ui.locator('footer a').evaluateAll(e=>e.map(i=>i.href));
   for(const [i,n] of ['COPYING.txt','SOURCE.txt','BUILD.txt'].entries())assert.equal(links[i],new URL(rel+n,url).href);
   assert.match(await p.request.get(links[0]).then(r=>r.text()),/Copyright 2020 t-iwasaki/);
   assert.match(await p.request.get(links[2]).then(r=>r.text()),/jump-boy-2-build.sh/);
   assert(links[3].includes('09a10fc5ff864f2827bbca163d7317295c18ac50'));
   await eq('scene','cover');await shot('cover');
   const jp=await pixels();await p.locator('#lang').click();await frame(1);assert.notDeepEqual(await pixels(),jp);
   const mono=await pixels();await p.locator('#ink').click();await frame(1);assert.notDeepEqual(await pixels(),mono);
   await p.locator('#lang').click();await ui.focus();
   await input(16,1);await input(0,1);await eq('scene','select');
   await input(16,1);await input(0,1);await eq('scene','jump');
   await input(64,1);await eq('paused',1);const held=await v('ticks');await input(2,12);await eq('ticks',held);await shot('paused');
   await input(0,1);await input(64,1);await eq('paused',0);await input(0,1);
   const base=await v('ticks'),r=winJump(rules,0,false,base);
   await play(r);await eq('phase',2);await eq('runes',10);await eq('score',r.score);await shot('full-clear');
   assert.deepEqual(await persist(),{unlocked:2,best:r.score,cleared:false});
   await input(0,1);await input(16,1);await eq('stage',1);await shot('second-hall');
   await p.reload();await ready();await input(16,1);await eq('unlocked',2);
   assert.deepEqual(await persist(),{unlocked:2,best:r.score,cleared:false});
   assert.equal(await p.evaluate(()=>window.notes),0,'music is opt-in');
   await ui.locator('header button[aria-pressed]').click();
   await p.waitForFunction(()=>window.notes>0,null,{polling:10,timeout:4500});
   await ui.locator('header button[aria-pressed]').click();
  }else{
   await eq('scene','jump');await frame(22);
   assert.deepEqual(await p.evaluate(()=>window.stats),{entered:0,played:[],score:[]});
   await eq('played',0);await shot('trial-initial');
   const base=await v('ticks'),r=lose?loseJump(rules,true,base):winJump(rules,0,true,base);
   await play(r);await eq('phase',lose?3:2);await eq('played',1);
   if(!lose){await eq('runes',3);await eq('score',r.score);}
   await shot(lose?'trial-fall':'trial-key');
   const s=await p.evaluate(()=>window.stats);assert.equal(s.entered,1);assert.deepEqual(s.played,[!lose]);assert.equal(await persist(),null);
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log(width+'×'+height,touch?'real CDP touch':'keyboard',trial?(lose?'native spring fall':'native key recovered'):'full first course and reload', '2:1 LCD and ≥44px cabinet controls');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
