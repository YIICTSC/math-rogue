import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {route,startCell,center,diffAngle} from './fixtures/rift-glowlane-route.mjs';
const out=process.env.RIFT_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'workshop-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/rift-glowlane/',store='learning-rogue:rift-glowlane:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {RiftGlowlane} from './src/mini-games/after-school-rush/pocket/rift-glowlane/RiftGlowlane';
 import {allGlowKana} from './src/mini-games/after-school-rush/pocket/rift-glowlane/glowVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={defined:allGlowKana(),plays:0,results:[],scores:[]};
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 </div><RiftGlowlane embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/rift-glowlane/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,trial,loses] of [[1280,800,false,false,false],[390,844,true,true,false],[844,390,true,false,false],[568,320,true,true,false],[320,568,true,true,true]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  p.setDefaultTimeout(9000);
  const errors=[],wasm=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('core.wasm'))wasm.push(new URL(r.url()).pathname);});
  const cdp=touch?await p.context().newCDPSession(p):null;
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const url=expectedOrigin+base+(trial?'?trial=1':'');
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const host=p.locator('.rift-glowlane'),lcd=host.locator('canvas'),shell=host.locator('.arduboy-console');
  await host.waitFor();
  const attr=n=>host.getAttribute('data-rift-'+n),v=async n=>{const a=await attr(n);assert.notEqual(a,null,'required state field '+n);return Number(a);};
  async function until(fn,label,n=200){for(let i=0;i<n;i++){if(await fn())return;await p.clock.runFor(17);}throw Error('No '+label);}
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async n=>{if(out)await p.screenshot({path:join(out,n+'-'+width+'x'+height+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function change(mask,previous=0){
   if(!cdp){for(const n of [1,2,4,8,16,32,64])if((n&mask)!==(n&previous)){await (mask&n?p.keyboard.down(keys[n]):p.keyboard.up(keys[n]));}return;}
   const points=[];
   for(const n of [1,2,4,8,16,32,64])if(n&mask){
    const control=host.locator('[data-rift-control="'+n+'"]');
    const b=await control.boundingBox();assert(b&&b.width>=44&&b.height>=44,'Always reachable: '+n+' at '+width);
    assert(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:n});
   }
   if(previous)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }
  async function tap(mask){await change(mask);await p.clock.runFor(67);await change(0,mask);await p.clock.runFor(67);}


  async function step(mask,n){
   const before=await v('tick');await change(mask);
   await until(async()=>await v('tick')>=before+n||await attr('phase')!=='0','real held input '+mask);
   await change(0,mask);await p.clock.runFor(35);
  }
  const pos=async()=>startCell(await v('x'),await v('y'));
  const dir=async(goal)=>{
   for(let i=0;i<5;i++){
    const d=diffAngle(await v('angle'),goal);if(d===0)return;
    await step(d>0?2:1,Math.abs(d));
   }
   assert.equal(await v('angle'),goal);
  };
  const board=async()=>(await attr('grid')).split('/');
  const relays=async()=>(await attr('lamps')).split(';').map(row=>row.split(':').map(Number));
  async function move(e){
   await dir(e.yaw);const target=center(e.to[e.axis==='x'?0:1]);
   for(let i=0;i<50;i++){
    if(await attr('phase')==='1')return;
    const delta=(target-await v(e.axis))*e.dir;
    if(Math.abs(delta)<=32){await p.clock.runFor(135);if(Math.abs(target-await v(e.axis))<=42)return;}
    else await step(delta>0?4:8,Math.max(1,Math.min(12,Math.ceil(Math.abs(delta)/24))));
   }
   throw Error('Failed real gallery movement '+JSON.stringify(e)+' from '+JSON.stringify(await pos()));
  }
  async function clear(){
   const lamps=await relays(),grid=await board();assert(lamps.length>=2);
   for(const [i,target]of lamps.entries()){
    const steps=route(grid,await pos(),target);assert(steps.length>0);
    for(const e of steps.slice(0,-1))await move(e);
    await dir(steps.at(-1).yaw);
    await until(async()=>await v('target')===i,'targeted lamp '+i);
    const before=await v('lit');await step(16,4);assert.equal(await v('lit'),before+1);
    assert((await v('seen'))&(1<<i));await shot('rift-live-relay-'+i);
   }
   for(const e of route(grid,await pos(),[await v('exit-x'),await v('exit-y')]))await move(e);
   await until(async()=>await attr('phase')==='1','real exit reached');
   assert((await v('score'))>0);
  }
  await until(async()=>await attr('scene')===(trial?'gallery':'cover'),'loaded real cabinet');
  assert.equal(await p.evaluate(()=>window.gameStats.defined),true);
  const jp=await lcd.evaluate(e=>e.toDataURL());
  await p.locator('#locale').click();await p.clock.runFor(115);assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),jp);
  await p.locator('#locale').click();await p.locator('#palette').click();await p.clock.runFor(115);
  assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),jp);
  await host.focus();
  const dim=await lcd.boundingBox();assert(dim&&Math.abs(dim.width/dim.height-2)<.08);
  if(width>height&&touch)assert(Math.abs(dim.x+dim.width/2-width/2)<=3);
  const cab=await shell.boundingBox();assert(cab&&cab.x>=0&&cab.x+cab.width<=width+1);
  for(const n of [1,2,4,8,16,32]){
   const btn=host.locator('[data-rift-control="'+n+'"]'),bb=await btn.boundingBox();
   assert(bb&&bb.width>=44&&bb.height>=44&&bb.y>=0&&bb.y+bb.height<=height,'visible button '+n);
  }
  if(!trial){await shot('rift-cover');await tap(16);await until(async()=>await attr('scene')==='select','gallery list');
   await tap(16);await until(async()=>await attr('phase')==='0'&&await attr('scene')==='gallery','first live local gallery');}
  assert.equal(await v('lit'),0);await shot('rift-before-input-kana');
  // Wrong-facing action at spawn must not unlock a full gallery.
  const facing=await v('angle');
  await dir((facing+64)%128);await step(16,4);
  assert.equal(await v('misses'),1);assert.equal(await v('lit'),0);await dir(facing);
  const view=await lcd.evaluate(e=>e.toDataURL());
  if(!loses){
   const y=await v('y');await step(2|32,6);
   assert.equal(await v('angle'),facing);assert((await v('steps'))>=6);
   assert.notEqual(await v('y'),y,'actual two-touch strafe translates without turning');
   await step(1|32,6);
   assert.equal(await v('angle'),facing);
   const turns=await v('turns');await step(2,5);assert((await v('turns'))>turns);assert.notEqual(await v('angle'),facing);
   assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),view,'actual rotation changes projected pixels');await dir(facing);
   await p.clock.runFor(250);
   await clear();
   assert.equal(await p.evaluate(()=>window.gameStats.plays),1);
   if(trial){
    assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[true]);assert.equal(await persist(),null);
   }else{
    assert.equal((await persist()).unlocked,2);
    const saved=(await persist()).best;assert(saved>0);
    await p.reload({waitUntil:'domcontentloaded'});await host.waitFor();
    await until(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','saved actual gallery list');
    await tap(16);await until(async()=>await attr('scene')==='select','reloaded route list');
    await tap(2);await tap(16);await until(async()=>await attr('phase')==='0'&&await attr('level')==='2','unlocked second full layout');
    assert.equal((await persist()).best,saved);
   }
   await shot('rift-post-clear');
  }else{
   await p.clock.runFor(23_000);
   await until(async()=>await attr('phase')==='2','actual unqualified short timeout');
   assert.equal(await v('tick'),660);assert.equal(await v('lit'),0);
   assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[false]);
   assert.equal(await p.evaluate(()=>window.gameStats.plays),0);assert.equal(await persist(),null);
   await shot('rift-idle-locked');
  }
  assert.equal(errors.length,0,errors.join('\n'));assert(wasm.length>0&&wasm.every(x=>x===base+'arcade/rift-glowlane/core.wasm'));
  for(const name of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
   const res=await p.request.get(expectedOrigin+base+'arcade/rift-glowlane/'+name);
   assert(res.ok(),name);assert.deepEqual(await res.body(),await readFile(assets+name));
   if(!trial)assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
  }
  console.log('PASS Rift Glowlane '+width+'x'+height+' '+(touch?'real CDP touch':'keyboard')+' '+(loses?'unqualified timeout':'local traversal, relays, exit and save policy'));
  await p.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
