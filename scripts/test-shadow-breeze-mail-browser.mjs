import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {targets} from './fixtures/shadow-breeze-mail-plan.mjs';
const out=process.env.BREEZE_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'workshop-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/shadow-breeze-mail/',store='learning-rogue:shadow-breeze-mail:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {ShadowBreezeMail} from './src/mini-games/after-school-rush/pocket/shadow-breeze-mail/ShadowBreezeMail';
 import {allBreezeKana} from './src/mini-games/after-school-rush/pocket/shadow-breeze-mail/breezeVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={defined:allBreezeKana(),plays:0,results:[],scores:[]};
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 </div><ShadowBreezeMail embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/shadow-breeze-mail/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
  const host=p.locator('.shadow-breeze-mail'),lcd=host.locator('canvas'),shell=host.locator('.arduboy-console');
  await host.waitFor();
  const attr=n=>host.getAttribute('data-breeze-'+n),v=async n=>{const a=await attr(n);assert.notEqual(a,null,'required state field '+n);return Number(a);};
  async function until(fn,label,n=200){for(let i=0;i<n;i++){if(await fn())return;await p.clock.runFor(17);}throw Error('No '+label);}
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async n=>{if(out)await p.screenshot({path:join(out,n+'-'+width+'x'+height+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function change(mask,previous=0){
   if(!cdp){for(const n of [1,2,4,8,16,32,64])if((n&mask)!==(n&previous)){await (mask&n?p.keyboard.down(keys[n]):p.keyboard.up(keys[n]));}return;}
   const points=[];
   for(const n of [1,2,4,8,16,32,64])if(n&mask){
    const control=host.locator('[data-breeze-control="'+n+'"]');
    const b=await control.boundingBox();assert(b&&b.width>=44&&b.height>=44,'Always reachable: '+n+' at '+width);
    assert(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:n});
   }
   if(previous)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }
  async function tap(mask){await change(mask);await p.clock.runFor(67);await change(0,mask);await p.clock.runFor(67);}




  const waitTick=(tick)=>until(async()=>await v('tick')>=tick||await attr('phase')!=='0', 'native courier reaches '+tick,600);
  async function step(name){const from=await v('tick');await change(name);await waitTick(from+2);await change(0,name);
   if(await attr('phase')==='0'){const end=await v('tick');await waitTick(end+2);}
  }
  async function run(skip=new Set()){
   const m=(await attr('marks')).split(';').map(r=>r.split(':').map(Number));assert(m.length>=6);
   for(const [at,key,index,kind] of targets(m)){
    if(skip.has(index))continue;
    await waitTick(at-1);assert.equal(await attr('phase'),'0');
    await step(key);assert.equal(await v('pose'),kind===1?1:2);
    await waitTick(m[index][3]-4);
    assert(kind===1?(await v('lift'))>=8:(await v('pose'))===2,'clearly visible jump/duck at the live obstacle');
    await shot(kind===1?'breeze-jump-gate-'+index:'breeze-crouch-gate-'+index);
    await waitTick(m[index][3]+13);
    const seen=(await attr('marks')).split(';')[index].split(':').map(Number);
    assert.equal(seen[4],0,'gate contact must be avoided');assert.equal(seen[5],1,'gate actually sampled the correct pose');
   }
   await waitTick(await v('limit'));
  }
  await until(async()=>await attr('scene')===(trial?'gallery':'cover'),'ready real courier cabinet');
  assert.equal(await p.evaluate(()=>window.gameStats.defined),true);
  const jp=await lcd.evaluate(e=>e.toDataURL());await p.locator('#locale').click();await p.clock.runFor(100);
  assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),jp);
  await p.locator('#locale').click();await p.locator('#palette').click();await p.clock.runFor(105);
  assert.notEqual(await lcd.evaluate(e=>e.toDataURL()),jp);
  await host.focus();
  const dim=await lcd.boundingBox(),cab=await shell.boundingBox();
  assert(dim&&Math.abs(dim.width/dim.height-2)<.08);assert(cab&&cab.x>=0&&cab.x+cab.width<=width+1);
  if(width>height&&touch)assert(Math.abs(dim.x+dim.width/2-width/2)<=3,'landscape LCD centered');
  for(const n of [1,2,4,8,16,32]){
   const btn=host.locator('[data-breeze-control="'+n+'"]'),bb=await btn.boundingBox();
   assert(bb&&bb.width>=44&&bb.height>=44&&bb.y>=0&&bb.y+bb.height<=height,'visible button '+n);
  }
  if(!trial){
   await shot('breeze-title');await tap(16);await until(async()=>await attr('scene')==='select','actual route select');
   await tap(16);await until(async()=>await attr('phase')==='0'&&await attr('scene')==='gallery','actual route run');
  }
  assert.equal(await v('dodges'),0);await shot('breeze-start');
  if(width===1280){
   await step(32);assert.equal(await v('pose'),1);
   await step(16);assert.equal(await v('pose'),1);assert.equal(await v('ducks'),0);assert.equal(await p.evaluate(()=>window.gameStats.plays),0);
  }
  if(loss===2){
   await p.clock.runFor(16_500);await until(async()=>await attr('phase')==='3','untouched route ends without qualified evasions');
   assert.equal(await v('dodges'),0);assert.equal(await v('refills'),1);assert.equal(await p.evaluate(()=>window.gameStats.plays),0);
   assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[false]);assert.equal(await persist(),null);
   await shot('breeze-unqualified-end');
  }else{
   const skip=loss===1?new Set([0,1]):new Set();
   await run(skip);await until(async()=>await attr('phase')==='1','complete real courier route');
   assert((await v('dodges'))>=(await v('wanted')));assert.equal(await v('life'),128);
   assert.equal(await v('refills'),trial?1:2);assert.equal(await p.evaluate(()=>window.gameStats.plays),1);assert((await v('score'))>0);await shot('breeze-complete');
   if(loss===1)assert((await v('hits'))>0,'pressure and actual heal were tested');
   else assert.equal(await v('hits'),0);
   if(trial){assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[true]);assert.equal(await persist(),null);}
   else{
    const saved=await persist();assert.equal(saved.unlocked,2);assert(saved.best>0);
    await p.reload({waitUntil:'domcontentloaded'});await host.waitFor();
    await until(async()=>await attr('scene')==='cover'&&await attr('unlocked')==='2','saved stage list after real reload');
    await tap(16);await until(async()=>await attr('scene')==='select','reloaded route select');
    await tap(2);await tap(16);await until(async()=>await attr('phase')==='0'&&await attr('level')==='2','different saved full route unlocked');
    assert.equal((await persist()).best,saved.best);await shot('breeze-route-two');
   }
  }
  assert.equal(errors.length,0,errors.join('\n'));assert(wasm.length>0&&wasm.every(x=>x===base+'arcade/shadow-breeze-mail/core.wasm'));
  for(const name of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
   const res=await p.request.get(expectedOrigin+base+'arcade/shadow-breeze-mail/'+name);
   assert(res.ok(),name);assert.deepEqual(await res.body(),await readFile(assets+name));
   if(!trial)assert.equal(await host.locator('a[href$="'+name+'"]').count(),1);
  }
  console.log('PASS Shadow Breeze Mail '+width+'x'+height+' '+(touch?'real CDP touch':'keyboard')+' '+(loss===1?'won after contact and actual refill':loss===2?'unqualified timeout':'actual jump/duck, delivery, and save policy'));
  await p.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
