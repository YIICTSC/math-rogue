import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {balanceCommand,runBalance} from './fixtures/banana-rocker-balance-tape.mjs';
const out=process.env.BANANA_ROCKER_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'workshop-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/banana-rocker-balance/',store='learning-rogue:banana-rocker-balance:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {BananaRockerBalance} from './src/mini-games/after-school-rush/pocket/banana-rocker-balance/BananaRockerBalance';
 import {allBalanceKana} from './src/mini-games/after-school-rush/pocket/banana-rocker-balance/balanceVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={defined:allBalanceKana(),plays:0,results:[],scores:[]};
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 </div><BananaRockerBalance embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/banana-rocker-balance/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===base){res.setHeader('content-type','text/html');res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#181824}</style><link rel="stylesheet" href="workshop.css"><div id="root"></div><script type="module" src="workshop.mjs"></script>');return;}
 const file=routes.get(url.pathname);
 try{if(!file)throw Error('missing');res.setHeader('Content-Type',file[1]);res.end(await readFile(file[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(out)await mkdir(out,{recursive:true});
 const expectedOrigin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const {instance:{exports:core}}=await WebAssembly.instantiate(await readFile(assets+'core.wasm'));
 const short=runBalance(core,0,true),fell=runBalance(core,0,true,false);
 assert(short.arcs>=8&&short.brakes>0&&fell.ticks<100);
 for(const [width,height,touch,trial,loses] of [[1280,800,false,false,false],[390,844,true,false,false],[568,320,true,true,false],[320,568,true,true,true]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  p.setDefaultTimeout(9000);
  const errors=[],wasm=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('core.wasm'))wasm.push(new URL(r.url()).pathname);});
  const cdp=touch?await p.context().newCDPSession(p):null;
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const url=expectedOrigin+base+(trial?'?trial=1':'');
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const host=p.locator('.banana-rocker-balance'),lcd=host.locator('canvas'),shell=host.locator('.arduboy-console');
  await host.waitFor();
  const attr=n=>host.getAttribute('data-balance-'+n),v=async n=>Number(await attr(n));
  async function until(fn,label,n=200){for(let i=0;i<n;i++){if(await fn())return;await p.clock.runFor(17);}throw Error('No '+label);}
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async n=>{if(out)await p.screenshot({path:join(out,n+'-'+width+'x'+height+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function change(mask,previous=0){
   if(!cdp){for(const n of [1,2,4,8,16,32,64])if((n&mask)!==(n&previous)){await (mask&n?p.keyboard.down(keys[n]):p.keyboard.up(keys[n]));}return;}
   const points=[];
   for(const n of [1,2,4,8,16,32,64])if(n&mask){
    const control=host.locator('[data-balance-control="'+n+'"]');
    const b=await control.boundingBox();assert(b&&b.width>=44&&b.height>=44,'Always reachable: '+n+' at '+width);
    assert(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:n});
   }
   if(previous)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }
  async function tap(mask){await change(mask);await p.clock.runFor(67);await change(0,mask);await p.clock.runFor(67);}
  async function tick(n){
   let target=await v('tick')+n;
   for(let i=0;i<1000;i++){
    const left=target-await v('tick');
    if(!left||await v('phase')>=3)return;
    assert(left>0,'game clock skipped a frame');
    await p.clock.runFor(left>5?Math.floor((left-3)*1000/30):4);
   }
   throw Error('No more ticks');
  }
  async function play(wins){
   let held=0;
   for(let n=0;n<640;n++){
    const d=await host.evaluate(el=>{const get=k=>Number(el.getAttribute('data-balance-'+k));return {phase:get('phase'),direction:get('direction'),energy:get('energy')};});
    if(d.phase>=3)break;
    const next=balanceCommand(d,wins,touch);
    if(next!==held){await change(next,held);held=next;}
    await tick(1);
   }
   await change(0,held);await p.clock.runFor(75);
   assert.equal(await v('phase'),wins?3:4);
   assert.equal(await v('played'),1);
   if(wins){assert(await v('brakes')>0);assert(await v('pushes')>25);assert((await v('score'))>=await v('goal'));assert((await v('scoring-arcs'))>=await v('arc-goal'));}
   else{assert(await v('peak')>=await v('threshold'));assert(await v('fall-tick')>=7);}
  }
  await until(async()=>await attr('scene')===(trial?'work':'cover'),'loaded vault');
  await host.focus();
  assert.equal(await p.evaluate(()=>window.gameStats.defined),true);
  const [b,caseBox]=await Promise.all([lcd.boundingBox(),shell.boundingBox()]);
  assert(b&&caseBox&&Math.abs(b.width/b.height-2)<.02&&caseBox.x>=0&&caseBox.x+caseBox.width<=width+.5,'2:1 playing pixels (excluding bezel) and cabinet within viewport: '+JSON.stringify([width,height,b,caseBox]));
  if(width>height)assert(Math.abs((b.x+b.width/2)-width/2)<1.5,'landscape center is exact');
  assert.deepEqual(wasm,[base+'arcade/banana-rocker-balance/core.wasm']);
  assert.deepEqual(errors,[]);
  if(!trial){
   for(const f of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
    const name=base+'arcade/banana-rocker-balance/'+f;
    assert(await host.locator('a[href="'+expectedOrigin+name+'"]').count()===1,f+' clickable');
    const r=await p.request.get(expectedOrigin+name);assert.equal(r.status(),200);assert((await r.body()).equals(await readFile(assets+f)));
   }
   await shot('kana-cover');
   const data=()=>lcd.evaluate(e=>e.toDataURL());
   const jp=await data();await p.locator('#freeze').click();await p.clock.runFor(50);
   await p.locator('#locale').click();await p.clock.runFor(50);assert.notEqual(await data(),jp);
   await shot('english-cover');
   await p.locator('#locale').click();await p.locator('#palette').click();await p.locator('#freeze').click();await p.clock.runFor(70);await host.focus();
   await tap(16);assert.equal(await attr('scene'),'select');await tap(16);
   assert.equal(await attr('scene'),'work');assert.equal(await v('phase'),0);assert.equal(await v('period'),24);
   await tap(32);assert.equal(await v('played'),1);assert((await v('side'))>0,'B really leans right in the live cabinet');
   await shot('full-play');
   await play(true);
   const score=await v('score');assert(score>0);assert.deepEqual(await persist(),{best:score,unlocked:2});
   await shot('full-win');
   await tap(16);await until(async()=>await attr('stage')==='1'&&await attr('phase')==='0','next full bench');assert.equal(await v('period'),22);await shot('second-bench');
   await p.reload({waitUntil:'domcontentloaded'});await until(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','persistent full unlock');
   await host.focus();await tap(16);await tap(2);assert.equal(await attr('stage'),'1');await tap(16);assert.equal(await attr('phase'),'0');
   console.log('PASS',width,height,touch?'native CDP touch':'keyboard','full original balance bench, kana/English/palette and saved second bench');
  }else{
   assert.equal(await v('period'),22);assert.equal(await v('arc-goal'),8);assert.equal(await v('played'),0);
   await tick(20);await tap(8);assert.equal(await v('played'),0);assert.equal(await v('energy'),0);await shot('trial-idle');
   // The first lean is real input, but damping before a scored swing cannot reveal the full game.
   await tap(16);assert.equal(await v('played'),1);assert.equal(await v('qualified'),0);assert.equal(await p.evaluate(()=>window.gameStats.plays),0);
   await p.clock.runFor(1950);assert.equal(await v('phase'),0);assert.equal(await v('scoring-arcs'),0);
   await play(!loses);
   const stat=await p.evaluate(()=>window.gameStats);assert.equal(stat.plays,1);assert.deepEqual(stat.results,[!loses]);assert.equal(await persist(),null);
   await shot(loses?'trial-fell':'trial-cleared');
   console.log('PASS',width,height,'true touchscreen trial',loses?'native tilt threshold and true fall':'counted rocking arcs, brakes and score clear');
  }
  assert.deepEqual(errors,[]);
  await cdp?.detach();await p.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{force:true,recursive:true});}
