import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {victoryTape} from './fixtures/stellar-pilot-tape.mjs';
const app='/math-rogue/',rel='arcade/stellar-impact/',key='learning-rogue:stellar-rescue:v1',out=process.env.STELLAR_PROOF;
if(out)await mkdir(out,{recursive:true});
const files=new Map(await Promise.all(['core.wasm','COPYING.txt','SOURCE.txt'].map(async f=>[app+rel+f,await readFile('public/'+rel+f)])));
const scripted=victoryTape(files.get(app+rel+'core.wasm'),false),short=victoryTape(files.get(app+rel+'core.wasm'),true);
const src=[
 "import React from 'react'; import {createRoot} from 'react-dom/client';",
 "import {StellarImpactPilot} from "+JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/stellar-impact/StellarImpactPilot.tsx'))+";",
 "import {stellarKanaComplete} from "+JSON.stringify(resolve('src/mini-games/after-school-rush/pocket/stellar-impact/stellarVisual.ts'))+";if(!stellarKanaComplete())throw Error('Missing Stellar kana LCD glyph.');",
 "const trial=new URLSearchParams(location.search).has('trial');window.stats={entered:0,played:[],score:[]};",
 "function Host(){const [en,language]=React.useState(false),[color,ink]=React.useState(false),[paused,pause]=React.useState(false);",
 "return <><button id='lang' className='fixture' onClick={()=>language(s=>!s)}>Lang</button><button id='ink' className='fixture' onClick={()=>ink(s=>!s)}>Ink</button><button id='wait' className='fixture' onClick={()=>pause(s=>!s)}>Wait</button>",
 "<StellarImpactPilot embedded={trial} palette={color?'pocket':'original'} languageMode={en?'ENGLISH':'HIRAGANA'} paused={paused} onPlayable={()=>window.stats.entered++} onScore={v=>window.stats.score.push(v)} onTrialEnd={trial?v=>window.stats.played.push(v):undefined}/></>;}",
 "createRoot(document.getElementById('root')).render(<Host/>);"
].join('\n');
const bundle=await build({stdin:{contents:src,resolveDir:process.cwd(),loader:'tsx'},bundle:true,jsx:'automatic',outdir:'/tmp/stellar-bundle',write:false,define:{'import.meta.env.BASE_URL':JSON.stringify(app)}});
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
   let time=1000,n=0;const frames=new Map;
   window.requestAnimationFrame=fn=>{frames.set(++n,fn);return n;};window.cancelAnimationFrame=i=>frames.delete(i);
   window.ready=()=>frames.size>0;
   window.steps=n=>{for(let i=0;i<n;i++){time+=1000/60+.00001;const q=[...frames.values()];frames.clear();q.forEach(fn=>fn(time));}};
   window.notes=0;const AC=window.AudioContext;if(AC){const make=AC.prototype.createOscillator;AC.prototype.createOscillator=function(){window.notes++;return make.call(this);};}
  });
  const ui=p.locator('.stellar-impact-pilot'),screen=ui.locator('canvas'),shell=ui.locator('.arduboy-console');
  const tick=n=>p.evaluate(n=>window.steps(n),n);
  const attr=x=>ui.getAttribute('data-stellar-'+x);
  const eq=async(k,v)=>assert.equal(await attr(k),String(v),k+' at '+width+'×'+height);
  const get=k=>attr(k).then(Number);
  const data=()=>p.evaluate(k=>localStorage.getItem(k),key);
  const shot=async label=>{if(out)await p.screenshot({path:join(out,label+'-'+width+'x'+height+'.png')});};
  const pixels=()=>screen.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,128,64).data));
  const ready=async()=>{await p.waitForFunction(()=>window.ready?.(),null,{polling:10,timeout:15_000});await tick(1);await ui.focus();};
  const cdp=touch?await p.context().newCDPSession(p):null;
  const button=m=>ui.locator('[data-stellar-button="'+m+'"]');
  async function coord(m){
   const b=await button(m).boundingBox();
   assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,JSON.stringify({m,b}));
   assert(await button(m).evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'active hit target');
   return {x:b.x+b.width/2,y:b.y+b.height/2,id:m};
  }
  async function input(mask,n=1){
   const ks=Object.keys(keys).map(Number).filter(k=>mask&k);
   if(cdp&&ks.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await Promise.all(ks.map(coord))});
   else for(const k of ks)await p.keyboard.down(keys[k]);
   await tick(n);
   if(cdp&&ks.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else for(const k of ks.toReversed())await p.keyboard.up(keys[k]);
  }
  async function playback(tape){
   for(let i=0;i<tape.length;){
    let j=i+1;while(j<tape.length&&tape[j]===tape[i])j++;
    await input(tape[i],j-i);
    if((tape[i]&16)&&await attr('frozen')==='1'&&i<80)await shot('stasis');
    i=j;
   }
  }
  async function geometry(){
   const g=await shell.boundingBox(),s=await screen.boundingBox(),o=await ui.boundingBox();
   assert(g&&s&&o&&o.height<=height&&g.x>=0&&g.x+g.width<=width+.5&&Math.abs(s.width/s.height-2)<.03);
   if(width>height)assert(Math.abs(s.x+s.width/2-g.x-g.width/2)<=1);
   for(const m of [1,2,4,8,16,32])await coord(m);
  }
  await p.goto(url+(trial?'?trial=1':''));await ready();await geometry();
  if(!trial){
   const a=await ui.locator('footer a').evaluateAll(e=>e.map(i=>i.href));
   assert.equal(a[0],new URL(rel+'COPYING.txt',url).href);assert.equal(a[1],new URL(rel+'SOURCE.txt',url).href);
   assert(a[2].includes('e56419cbbcf8e22e4633936d2acd0ddaf1bd87d6'));
   assert.match(await p.request.get(a[0]).then(r=>r.text()),/Athene Allen/);
   assert.match(await p.request.get(a[1]).then(r=>r.text()),/newly authored missions/);
   await eq('page','cover');await shot('cover');
   const jp=await pixels();await p.locator('#lang').click();await tick(1);assert.notDeepEqual(await pixels(),jp);
   await p.locator('#ink').click();await tick(1);assert((await pixels()).some((v,i,a)=>i%4===0&&v!==a[i+1]));
   await p.locator('#lang').click();
   if(!touch){
    const sound=ui.locator('header button[aria-pressed]');assert.equal(await sound.getAttribute('aria-pressed'),'false');
    await sound.click();await p.waitForFunction(()=>window.notes>=2,null,{polling:10,timeout:4500});assert.equal(await sound.getAttribute('aria-pressed'),'true');await sound.click();
   }
   await ui.focus();await input(32);await eq('page','dock');await input(2);await eq('sector',0);
   await input(16);await eq('page','flight');await eq('ticks',0);
   await input(64);await eq('phase',1);await tick(75);await eq('ticks',0);
   await input(64);await eq('phase',0);await eq('world',0);
   if(!touch){
    await playback(scripted.masks);
    await eq('phase',2);await eq('shots',scripted.shots);assert.equal(await data(),'2');await shot('warden-clear');
    await input(16);await eq('sector',1);await eq('world',0);
    await p.reload({waitUntil:'domcontentloaded'});await ready();await input(32);await eq('unlocked',2);
    await input(2);await eq('sector',1);await input(16);await eq('page','flight');await shot('next-route');
   }else{
    await tick(16);const frozenWorld=await get('world'),mobs=await attr('objects');
    await input(16);await eq('frozen',1);await eq('left',139);
    await input(4,10);await eq('y',22);await eq('world',frozenWorld);assert.equal(await attr('objects'),mobs);
    await shot('manual-stasis');await tick(await get('left'));await eq('frozen',1);await eq('world',frozenWorld);
    await tick(1);await eq('frozen',0);await eq('world',frozenWorld+1);assert.equal(await data(),null);
   }
  }else{
   await eq('page','flight');await eq('ticks',0);await eq('world',0);assert.equal(await p.evaluate(()=>window.stats.entered),0);
   assert.equal(await ui.locator('header button').count(),0);
   if(lose){
    await p.locator('#wait').click();await tick(90);await eq('ticks',0);await p.locator('#wait').click();
    await tick(850);await eq('phase',3);assert.deepEqual(await p.evaluate(()=>window.stats),{entered:0,played:[false],score:[]});
    await shot('quiet-timeout');
   }else{
    await playback(short.masks);await eq('phase',2);await eq('relays',2);await eq('hits',short.hits);
    await tick(120);assert.deepEqual(await p.evaluate(()=>window.stats),{entered:1,played:[true],score:[short.score]});
    await shot('trial-clear');
   }
   assert.equal(await data(),null);
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log('PASS live keyboard/touch Stellar native route',width,height,{trial,touch,lose});
 }
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
