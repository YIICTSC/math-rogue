import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {relayRoute} from './fixtures/satellite-relay-route.mjs';
const out=process.env.RELAY_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'satellite-relay-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/satellite-relay/',store='learning-rogue:satellite-relay:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {SatelliteRelay} from './src/mini-games/after-school-rush/pocket/satellite-relay/SatelliteRelay';
 import {allRelayKana} from './src/mini-games/after-school-rush/pocket/satellite-relay/relayVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={defined:allRelayKana(),plays:0,results:[],scores:[]};
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 </div><SatelliteRelay embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/satellite-relay/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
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
  const errors=[],wasm=[];const requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{requests.push(r.url());if(r.url().endsWith('core.wasm'))wasm.push(new URL(r.url()).pathname);});
  const cdp=touch?await p.context().newCDPSession(p):null;
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const url=expectedOrigin+base+(trial?'?trial=1':'');
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const host=p.locator('.satellite-relay'),lcd=host.locator('canvas'),shell=host.locator('.arduboy-console');
  await host.waitFor();
  const attr=n=>host.getAttribute('data-relay-'+n),v=async n=>{const a=await attr(n);assert.notEqual(a,null,'required state field '+n);return Number(a);};
  async function until(fn,label,n=200){for(let i=0;i<n;i++){if(await fn())return;await p.clock.runFor(17);}throw Error('No '+label);}
  const persist=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async n=>{if(out)await p.screenshot({path:join(out,n+'-'+width+'x'+height+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function change(mask,previous=0){
   if(!cdp){for(const n of [1,2,4,8,16,32,64])if((n&mask)!==(n&previous)){await (mask&n?p.keyboard.down(keys[n]):p.keyboard.up(keys[n]));}return;}
   const points=[];
   for(const n of [1,2,4,8,16,32,64])if(n&mask){
    const control=host.locator('[data-relay-control="'+n+'"]');
    const b=await control.boundingBox();assert(b&&b.width>=44&&b.height>=44,'Always reachable: '+n+' at '+width);
    assert(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
    points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:n});
   }
   if(previous)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  }
  async function tap(mask){await change(mask);await p.clock.runFor(67);await change(0,mask);await p.clock.runFor(67);}




  const wanted=(k,value)=>until(async()=>await attr(k)===String(value),k+'='+value,950);
  async function exact(k){
   const raw=await attr(k);assert(raw!==null&&/^-?\d+$/.test(raw),k+' is a valid native observation: '+raw);return Number(raw);
  }
  const at=target=>until(async()=>{const a=await attr('tick');return a!==null&&/^\d+$/.test(a)&&Number(a)>=target;},'native tick '+target,1500);
  async function holdForNative(mask,ticks){
   const prior=await exact('tick');await change(mask);
   try{await at(prior+ticks);}finally{await change(0,mask);}
   const advanced=await exact('tick');assert.equal(advanced,prior+ticks,'native movement counted by exact sampled ticks');
   await at(advanced+2);
  }
  const select=k=>host.locator('[data-relay-control="'+k+'"]');
  const focus=()=>host.focus();
  async function coverToFirst(level=1){
   await wanted('scene','cover');await focus();await tap(16);await wanted('scene','select');
   if(level===2){await tap(2);await wanted('stage',1);}
   await tap(16);await wanted('scene','gallery');await wanted('phase',0);await wanted('level',level);
  }
  async function reachDock(){
   const gx=await exact('gx'),gy=await exact('gy'),mode=await exact('gform');
   const rubble=(await attr('debris')).split(';').map(cell=>cell.split(':').map(Number));
   // Genuine controls follow a route calculated from the displayed field.
   for(const [mask,ticks] of relayRoute(await exact('x'),await exact('y'),gx,gy,rubble))await holdForNative(mask,ticks);
   assert(Math.abs(await exact('x')-gx)<=2&&Math.abs(await exact('y')-gy)<=2);
   while(await exact('form')!==mode)await tap(32);
   await wanted('stable',7);
  }
  await until(()=>select(16).isEnabled(),'real native module loaded',400);
  await wanted('scene',trial?'gallery':'cover');
  const opaque=await lcd.evaluate(c=>c.getContext('2d').getImageData(1,0,1,1).data[3]);
  assert.equal(opaque,255,'the first actual LCD frame is already painted');
  assert(await p.evaluate(()=>window.gameStats.defined),'every kana used in the LCD has an authored bitmap');
  const open=await lcd.boundingBox();
  assert(open&&Math.abs(open.width/open.height-2)<.015,'128×64 in-game LCD ratio');
  if(width>height)assert(Math.abs(open.x+open.width/2-width/2)<2.25,'landscape LCD centered');
  assert.deepEqual(await host.locator('[data-relay-control="16"],[data-relay-control="32"]').allTextContents(),['A','B']);
  await shot('relay-start-kana');
  const motionless=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(13,20,49,6).data).join(','));
  if(!trial){
   const first=await motionless();
   await p.locator('#locale').click();await p.clock.runFor(40);assert.equal(await host.getAttribute('lang'),'en');
   assert.notEqual(await motionless(),first,'actual fixed LCD title text differs in EN');
   await p.locator('#locale').click();await p.clock.runFor(40);
   assert.equal(await motionless(),first,'actual kana title pixels restored');
  }
  const ink=await lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(1,0,1,1).data).join(','));
  await p.locator('#palette').click();await p.clock.runFor(40);
  assert.notEqual(await lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(1,0,1,1).data).join(',')),ink,'actual LCD ink changes independently of the clocks');
  await p.locator('#palette').click();await p.clock.runFor(40);await focus();
  if(trial){await wanted('scene','gallery');await wanted('phase',0);await wanted('trial',1);await wanted('limit',750);}
  else{
   await coverToFirst();await wanted('trial',0);await wanted('limit',0);
   assert.equal(await host.locator('footer a').count(),3);
   for(const file of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+file+'"]').count(),1);
   if(!touch){
    await holdForNative(2,1);const tick=await exact('tick'),x=await exact('x');
    await p.locator('#freeze').click();await p.clock.runFor(500);
    assert.equal(await exact('tick'),tick);assert.equal(await exact('x'),x);
    await p.locator('#freeze').click();await p.clock.runFor(100);await focus();assert((await exact('tick'))>tick);
   }
  }
  assert.equal(await persist(),null);
  if(loss===2){
   await holdForNative(2,4);await tap(32);await tap(16);await wanted('miss',1);await wanted('changes',1);
   await at(750);await wanted('phase',2);await wanted('tick',750);assert.equal(await exact('done'),0);
   assert.deepEqual(await p.evaluate(()=>window.gameStats),{defined:true,plays:0,results:[false],scores:[]});
   await shot('relay-no-qualifier');
  }else{
   const finishCount=loss===1?1:await exact('goal');
   for(let i=0;i<finishCount;i++){
    if(i===0){
     assert.equal(await exact('form'),0);const dx=await exact('sx');await holdForNative(32,1);
     assert.equal(await exact('form'),1);const nx=await exact('sx');assert(nx>dx&&nx<=0,'the actual satellite glides rather than snapping in a multi-tick transition');
    }
    await reachDock();assert.equal(await exact('done'),i,'perfect idle alignment is not a real dock press');
    if(i===0){assert.equal(await p.evaluate(()=>window.gameStats.plays),0);await shot('relay-live-alignment');}
    await tap(16);await wanted('done',i+1);
    if(i===0){assert.equal(await p.evaluate(()=>window.gameStats.plays),1);await shot('relay-first-order-linked');}
   }
   if(loss===1){
    await at(750);await wanted('phase',2);await wanted('tick',750);assert.equal(await exact('done'),1);
    assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[false]);
    assert.equal(await p.evaluate(()=>window.gameStats.plays),1);await shot('relay-qualified-timeout');
   }else{
    await wanted('phase',1);const score=await exact('score');assert(score>0);
    assert.deepEqual(await p.evaluate(()=>window.gameStats.scores),[score]);await shot('relay-genuine-success');
    if(trial)assert.deepEqual(await p.evaluate(()=>window.gameStats.results),[true]);
    else{
     assert.deepEqual(await persist(),{best:score,unlocked:2});
     await p.reload({waitUntil:'domcontentloaded'});await until(()=>select(16).isEnabled(),'actual reloaded core',430);
     await coverToFirst(2);assert.deepEqual(await persist(),{best:score,unlocked:2});
     await shot('relay-stage-two-reopened');
    }
   }
  }
  if(trial)assert.equal(await persist(),null,'short tests never touch persistent full state');
  assert.deepEqual(errors,[]);
  assert(wasm.length>0&&wasm.every(p=>p===base+'arcade/satellite-relay/core.wasm'));
  assert(requests.every(u=>u.startsWith(expectedOrigin+'/')),'no network required for relay gameplay');
  await cdp?.detach();await p.close();
  console.log('PASS Satellite Relay Workshop',width,height,touch?'real touchscreen':'real keyboard',loss===2?'no qualification after pose changes and dry confirmation':loss===1?'qualified genuinely but lost on real independent short clock':trial?'short two-link clear':'full genuine link and stage two after reload');
 }
}finally{
 await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});
}
