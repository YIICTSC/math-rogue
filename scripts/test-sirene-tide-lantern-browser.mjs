import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const out=process.env.SIRENE_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'workshop-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/sirene-tide-lantern/',store='learning-rogue:sirene-tide-lantern:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {SireneTideLantern} from './src/mini-games/after-school-rush/pocket/sirene-tide-lantern/SireneTideLantern';
 import {allTideKana} from './src/mini-games/after-school-rush/pocket/sirene-tide-lantern/tideVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={defined:allTideKana(),plays:0,results:[],scores:[]};
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 </div><SireneTideLantern embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/sirene-tide-lantern/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
  const host=p.locator('.sirene-tide-lantern'),lcd=host.locator('canvas'),shell=host.locator('.arduboy-console');
  await host.waitFor();
  const attr=n=>host.getAttribute('data-tide-'+n),v=async n=>{const a=await attr(n);assert.notEqual(a,null,'required state field '+n);return Number(a);};
  async function until(fn,label,n=200){for(let i=0;i<n;i++){if(await fn())return;await p.clock.runFor(17);}throw Error('No '+label);}
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async n=>{if(out)await p.screenshot({path:join(out,n+'-'+width+'x'+height+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function change(mask,previous=0){
   if(!cdp){for(const n of [1,2,4,8,16,32,64])if((n&mask)!==(n&previous)){await (mask&n?p.keyboard.down(keys[n]):p.keyboard.up(keys[n]));}return;}
   const points=[];
   for(const n of [1,2,4,8,16,32,64])if(n&mask){
    const control=host.locator('[data-tide-control="'+n+'"]');
    const b=await control.boundingBox();assert(b&&b.width>=44&&b.height>=44,'Always reachable: '+n+' at '+width);
    assert(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:n});
   }
   if(previous)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }
  async function tap(mask){await change(mask);await p.clock.runFor(67);await change(0,mask);await p.clock.runFor(67);}

  const matrix=async field=>(await attr(field)).split(';').map(row=>row.split(':').map(Number));
  async function hold(keys,frames){await change(keys);await p.clock.runFor(Math.ceil(1000/30*frames));await change(0,keys);await p.clock.runFor(51);}
  async function shift(pos,minus,plus,goal){
   for(let i=0;i<20;i++){
    const d=goal-await v(pos);if(Math.abs(d)<=1||await attr('phase')==='1')return;
    await hold((d>0?plus:minus)|16,Math.max(2,Math.min(18,Math.ceil(Math.abs(d)*16/13))));
   }
   throw Error('Could not move '+pos+' to '+goal+'; now '+await v(pos));
  }
  async function release(tier, cancel=false){
   const before=await v('launches');await change(32);
   await until(async()=>await v('charge')>=tier&&await attr('charging')==='1','charged '+tier);
   assert.equal(await v('launches'),before,'hold does not discharge');
   if(cancel){
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    else await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    if(!cdp)await change(0,32);
    await p.clock.runFor(75);
    assert.equal(await v('launches'),before,'cancel did not fire');
    assert.equal(await v('charge'),0);assert.equal(await v('cancelled'),1);
    return;
   }
   await change(0,32);await p.clock.runFor(480);
   assert.equal(await v('launches'),before+1);assert.equal(await v('tier'),tier);assert.equal(await v('charge'),0);
  }
  await until(async()=>await attr('scene')===(trial?'dive':'cover'),'loaded');
  assert.equal(await p.evaluate(()=>window.gameStats.defined),true);
  const monoKana=await lcd.evaluate(e=>e.toDataURL());
  await p.locator('#locale').click();
  await p.clock.runFor(180);
  assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),monoKana);
  await p.locator('#locale').click();await p.locator('#palette').click();await p.clock.runFor(180);
  assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),monoKana);
  await host.focus();
  const dim=await lcd.boundingBox();assert(dim&&Math.abs(dim.width/dim.height-2)<.08);
  if(width>height&&touch)assert(Math.abs(dim.x+dim.width/2-width/2)<=3);
  const cab=await shell.boundingBox();assert(cab&&cab.x>=0&&cab.x+cab.width<=width+1);
  for(const n of [1,2,4,8,16,32]){
   const btn=host.locator('[data-tide-control="'+n+'"]'),bb=await btn.boundingBox();
   assert(bb&&bb.width>=44&&bb.height>=44&&bb.y>=0&&bb.y+bb.height<=height,'visible '+n);
  }
  if(!trial){await shot('tide-cover');await tap(16);await until(async()=>await attr('scene')==='select','stage select');await tap(16);await until(async()=>await attr('phase')==='0','first dive');}
  else assert.equal(await attr('phase'),'0');
  assert.equal(await v('qualified'),0);
  await release(1,true);
  const phases=await matrix('gates');assert(phases.filter(g=>g[2]).length>=2);
  if(loses){
   await shift('y',4,8,55);await shift('x',1,2,26);
   await change(16);await p.clock.runFor(4900);await change(0,16);
   await until(async()=>await attr('phase')==='2','hazard depleted real oxygen');
   assert.equal(await v('hp'),0);assert.equal(await v('qualified'),0);
   assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[false]);assert.equal(await persist(),null);
   await shot('tide-hazard-defeat');
  }else{
   for(const [i,[x,y,tier]] of phases.entries())if(tier){
    await shift('y',4,8,y);await shift('x',1,2,x-11);
    if(i===0){
     await until(async()=>{const k=(await v('tick'))%30;return k>3&&k<17;},'weak tap beat gap');
     const before=await v('launches');await hold(32,2);await p.clock.runFor(350);
     assert.equal(await v('launches'),before+1);
     if(await v('open')!==0){ // A 2-frame input can straddle the original global charge beat.
      throw Error('Undercharge began too close to a global beat: '+await v('tick'));
     }
     assert.equal(await v('qualified'),0);assert.equal(await p.evaluate(()=>window.gameStats.plays),0);
    }
    await release(tier);
    assert.equal(await v('open')&(1<<i),1<<i);assert.equal(await p.evaluate(()=>window.gameStats.plays),1);
    await shot('tide-lit-gate-'+i);
   }
   await shift('y',4,8,await v('finish'));await shift('x',1,2,115);
   await until(async()=>await attr('phase')==='1','ringing the bell');
   assert.equal(await v('qualified'),1);assert((await v('score'))>0);
   await shot('tide-clear');
   if(trial){assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[true]);assert.equal(await persist(),null);}
   else {
    assert.equal((await persist()).unlocked,2);
    await p.reload({waitUntil:'domcontentloaded'});await host.waitFor();
    await until(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','persisted true restarted cover');
    await tap(16);await until(async()=>await attr('scene')==='select','persisted dive list');await tap(2);await tap(16);
    await until(async()=>await attr('phase')==='0'&&await attr('level')==='2','real unlocked second dive');
   }
  }
  assert.equal(errors.length,0,errors.join('\n'));assert(wasm.length>0&&wasm.every(x=>x===base+'arcade/sirene-tide-lantern/core.wasm'));
  for(const name of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
   const res=await p.request.get(expectedOrigin+base+'arcade/sirene-tide-lantern/'+name);
   assert(res.ok(),name);assert.deepEqual(await res.body(),await readFile(assets+name));
   if(!trial)assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
  }
  console.log('PASS tide charge, cancel, '+(loses?'hazard defeat':'gates and bell clear')+' '+width+'x'+height+' '+(touch?'actual CDP touch':'keyboard'));
  await p.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
