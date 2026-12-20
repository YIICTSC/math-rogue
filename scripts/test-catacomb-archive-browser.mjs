import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {end,plan,route} from './fixtures/catacomb-archive-route.mjs';
const out=process.env.ARCHIVE_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'workshop-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/catacomb-archive/',store='learning-rogue:catacomb-archive:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {CatacombArchive} from './src/mini-games/after-school-rush/pocket/catacomb-archive/CatacombArchive';
 import {allArchiveKana} from './src/mini-games/after-school-rush/pocket/catacomb-archive/archiveVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={defined:allArchiveKana(),plays:0,results:[],scores:[]};
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 </div><CatacombArchive embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/catacomb-archive/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
 for(const [width,height,touch,trial,loss] of [[1280,800,false,false,0],[390,844,true,true,0],[844,390,true,false,0],[568,320,true,true,1],[320,568,true,true,2]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  p.setDefaultTimeout(9000);
  const errors=[],wasm=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().endsWith('core.wasm'))wasm.push(new URL(r.url()).pathname);});
  const cdp=touch?await p.context().newCDPSession(p):null;
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const url=expectedOrigin+base+(trial?'?trial=1':'');
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const host=p.locator('.catacomb-archive'),lcd=host.locator('canvas'),shell=host.locator('.arduboy-console');
  await host.waitFor();
  const attr=n=>host.getAttribute('data-archive-'+n),v=async n=>{const a=await attr(n);assert.notEqual(a,null,'required state field '+n);return Number(a);};
  async function until(fn,label,n=200){for(let i=0;i<n;i++){if(await fn())return;await p.clock.runFor(17);}throw Error('No '+label);}
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async n=>{if(out)await p.screenshot({path:join(out,n+'-'+width+'x'+height+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function change(mask,previous=0){
   if(!cdp){for(const n of [1,2,4,8,16,32,64])if((n&mask)!==(n&previous)){await (mask&n?p.keyboard.down(keys[n]):p.keyboard.up(keys[n]));}return;}
   const points=[];
   for(const n of [1,2,4,8,16,32,64])if(n&mask){
    const control=host.locator('[data-archive-control="'+n+'"]');
    const b=await control.boundingBox();assert(b&&b.width>=44&&b.height>=44,'Always reachable: '+n+' at '+width);
    assert(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:n});
   }
   if(previous)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }
  async function tap(mask){await change(mask);await p.clock.runFor(67);await change(0,mask);await p.clock.runFor(67);}



  const loc=async()=>[await v('x'),await v('y')];
  const pp=async()=>(await attr('finds')).split(';').map(row=>row.split(':').map(Number));
  const board=async()=>(await attr('grid')).split('/');
  const walk=async(steps)=>{assert(steps);for(const {dir,x,y} of steps){await tap(dir);assert.deepEqual(await loc(),[x,y]);}};
  await until(async()=>await attr('scene')===(trial?'gallery':'cover'),'ready real cabinet');
  assert.equal(await p.evaluate(()=>window.gameStats.defined),true);
  assert(await lcd.getAttribute('aria-label'));
  const jp=await lcd.evaluate(e=>e.toDataURL());
  await p.locator('#locale').click();await p.clock.runFor(100);
  const en=await lcd.evaluate(e=>e.toDataURL());assert.notEqual(en,jp);
  await p.locator('#locale').click();await p.locator('#palette').click();await p.clock.runFor(105);
  assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),jp);
  await host.focus();
  const dim=await lcd.boundingBox(),cab=await shell.boundingBox();
  assert(dim&&Math.abs(dim.width/dim.height-2)<.08);
  assert(cab&&cab.x>=0&&cab.x+cab.width<=width+1);
  if(width>height&&touch)assert(Math.abs(dim.x+dim.width/2-width/2)<=3,'landscape LCD centered');
  for(const n of [1,2,4,8,16,32]){
   const btn=host.locator('[data-archive-control="'+n+'"]'),bb=await btn.boundingBox();
   assert(bb&&bb.width>=44&&bb.height>=44&&bb.y>=0&&bb.y+bb.height<=height,'visible button '+n);
  }
  if(!trial){
   await shot('archive-cover');
   await tap(16);await until(async()=>await attr('scene')==='select','actual full list');
   await tap(16);await until(async()=>await attr('phase')==='0'&&await attr('scene')==='gallery','legitimate entrance');
  }
  assert.equal(await v('taken'),0);await shot('archive-start');
  const frozenBefore=await v('tick');await p.locator('#freeze').click();await p.clock.runFor(400);
  assert.equal(await v('tick'),frozenBefore);await p.locator('#freeze').click();await host.focus();
  await tap(16);assert.equal(await v('misses'),1);
  await tap(32);assert.equal(await v('map'),1);const survey=await lcd.evaluate(e=>e.toDataURL());
  await shot('archive-survey');await tap(2);assert.deepEqual(await loc(),[1,1]);assert.equal(await p.evaluate(()=>window.gameStats.plays),0);
  await tap(32);assert.equal(await v('map'),0);assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),survey);
  const b=await board(),finds=await pp(),order=plan(b,[1,1],finds).order;
  if(!loss){
   if(width===1280){
    await walk(route(b,[1,1],end));assert.equal(await attr('phase'),'0');assert.equal(await v('blocked'),1);
    await walk(route(b,end,[1,1]));assert.equal(await p.evaluate(()=>window.gameStats.plays),0);
   }
   for(const target of order){
    await walk(route(b,await loc(),target));const before=await v('taken');await tap(16);
    assert.equal(await v('taken'),before+1);await shot('archive-excavation-'+(before+1));
   }
   await walk(route(b,await loc(),end));await until(async()=>await attr('phase')==='1','actual correct exit');
   assert.equal(await p.evaluate(()=>window.gameStats.plays),1);assert((await v('score'))>0);
   await shot('archive-clear');
   if(trial){
    assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[true]);assert.equal(await persist(),null);
   }else{
    const saved=await persist();assert.equal(saved.unlocked,2);assert(saved.best>0);
    await p.reload({waitUntil:'domcontentloaded'});await host.waitFor();
    await until(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','saved stage list after actual reload');
    await tap(16);await until(async()=>await attr('scene')==='select','reloaded archive select');
    await tap(2);await tap(16);await until(async()=>await attr('phase')==='0'&&await attr('level')==='2','unlocked distinct full stage');
    assert.notEqual(await attr('grid'),b.join('/'));assert.equal((await persist()).best,saved.best);
    await shot('archive-stage-two');
   }
  }else{
   if(loss===1){await walk(route(b,[1,1],order[0]));await tap(16);assert.equal(await v('taken'),1);await shot('archive-qualified-timeout-pre');}
   await p.clock.runFor(28_000);await until(async()=>await attr('phase')==='2','actual short deadline');
   assert.equal(await v('taken'),loss===1?1:0);
   assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[false]);assert.equal(await v('tick'),780);
   assert.equal(await p.evaluate(()=>window.gameStats.plays),loss===1?1:0);assert.equal(await persist(),null);
   await shot('archive-timeout-'+loss);
  }
  assert.equal(errors.length,0,errors.join('\n'));assert(wasm.length>0&&wasm.every(x=>x===base+'arcade/catacomb-archive/core.wasm'));
  for(const name of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
   const res=await p.request.get(expectedOrigin+base+'arcade/catacomb-archive/'+name);
   assert(res.ok(),name);assert.deepEqual(await res.body(),await readFile(assets+name));
   if(!trial)assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
  }
  console.log('PASS Catacomb Archive '+width+'x'+height+' '+(touch?'real CDP touch':'keyboard')+' '+(loss===1?'qualified expiry':loss===2?'unqualified expiry': 'full real exploration, extraction and exit'));
  await p.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
