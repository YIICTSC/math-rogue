import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const route='/math-rogue/', slug='poop-panic-puddle-park', bytes='public/arcade/'+slug+'/';
const tmp=await mkdtemp(join(tmpdir(),'puddle-browser-')), out=process.env.PUDDLE_PARK_SCREEN;
if(out)await mkdir(out,{recursive:true});
const entry=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {PoopPanicPuddlePark,PUDDLE_PARK_SAVE} from './src/mini-games/after-school-rush/pocket/poop-panic-puddle-park/PoopPanicPuddlePark';
 import {parkHasAllKana} from './src/mini-games/after-school-rush/pocket/poop-panic-puddle-park/parkVisual';
 const brief=new URLSearchParams(location.search).has('trial');
 window.parkProof={kana:parkHasAllKana(),save:PUDDLE_PARK_SAVE,seen:0,results:[],scores:[],effects:0};
 const old=OscillatorNode.prototype.start;
 OscillatorNode.prototype.start=function(...a){window.parkProof.effects++;return old.apply(this,a);};
 function Game(){
  const [english,setEnglish]=useState(false),[pause,setPause]=useState(false),[mono,setMono]=useState(false);
  return <><main><PoopPanicPuddlePark languageMode={english?'ENGLISH':'HIRAGANA'} embedded={brief} paused={pause} palette={mono?'original':'pocket'}
   getSfxLevel={()=>.65} onScore={n=>window.parkProof.scores.push(n)} onPlayable={()=>window.parkProof.seen++} onTrialEnd={brief?ok=>window.parkProof.results.push(ok):undefined}/></main>
  <aside>{!brief&&<><button onClick={()=>setEnglish(!english)} data-language>EN</button><button onClick={()=>setMono(!mono)} data-mono>MONO</button></>}<button onClick={()=>setPause(!pause)} data-pause>HOST PAUSE</button></aside></>;
 }
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:entry,loader:'tsx',resolveDir:process.cwd()},outfile:join(tmp,'yard.mjs'),bundle:true,format:'esm',platform:'browser',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(route)},logLevel:'warning'});
const local=new Map([['yard.mjs',[join(tmp,'yard.mjs'),'text/javascript']],['yard.css',[join(tmp,'yard.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>['arcade/'+slug+'/'+n,[bytes+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async (req,res)=>{
 const path=new URL(req.url,'http://x').pathname;
 if(path===route){
  res.setHeader('content-type','text/html');res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;width:100%;margin:0;background:#192c33;overflow:hidden}main{height:100%;display:grid;align-items:center}.arduboy-device{max-height:100%}aside{position:fixed;right:0;bottom:0;z-index:2}</style><link rel="stylesheet" href="yard.css"><div id="root"></div><script type="module" src="yard.mjs"></script></html>');return;
 }
 try{const f=local.get(path.slice(route.length));assert(f);res.setHeader('content-type',f[1]);res.end(await readFile(f[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const cases=[[1280,800,false,'full-win'],[390,844,true,'full-site'],[568,320,true,'short-win'],[320,568,true,'short-idle'],[844,390,false,'short-move-only'],[414,896,true,'short-host-pause'],[390,844,true,'short-help']];
 for(const [width,height,touch,mode] of cases){
  const short=mode.startsWith('short'),ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
  try{
   const p=await ctx.newPage();p.setDefaultTimeout(11000);const errs=[],loads=[];
   p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.url().endsWith('core.wasm'))loads.push([new URL(r.url()).pathname,r.status()]);});
   await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
   await p.goto(origin+route+(short?'?trial=1':''),{waitUntil:'domcontentloaded'});
   const dev=p.locator('.poop-panic-puddle-park'),lcd=dev.locator('canvas');
   const value=k=>dev.getAttribute('data-park-'+k),num=async k=>Number(await value(k)),stat=()=>p.evaluate(()=>window.parkProof);
   const cdp=touch?await ctx.newCDPSession(p):null;
   async function until(test,msg,cap=140){for(let i=0;i<cap;i++){if(await test())return;await p.clock.runFor(24);if(i%20===0)await new Promise(res=>setTimeout(res,0));}throw Error('Never reached '+msg+' '+mode);}
   async function hold(mask,ms=90){
    const bits=Object.keys(keys).map(Number).filter(x=>x&mask);
    if(!bits.length){await p.clock.runFor(ms);return;}
    if(cdp){
     const points=[];
     for(const m of bits){
      const btn=dev.locator('[data-park-control="'+m+'"]'),box=await btn.boundingBox();
      assert(box&&box.width>=43.5&&box.height>=43.5,'button is at least 44 CSS px');
      assert(await btn.evaluate(e=>{const z=e.getBoundingClientRect();return e.contains(document.elementFromPoint(z.x+z.width/2,z.y+z.height/2));}),'real touch button is reachable');
      points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:m});
     }
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});await p.clock.runFor(ms);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
     for(const m of bits)await p.keyboard.down(keys[m]);await p.clock.runFor(ms);
     for(const m of bits.toReversed())await p.keyboard.up(keys[m]);
    }
    await p.clock.runFor(40);
   }
   const img=()=>lcd.evaluate(c=>c.toDataURL());
   const screenshot=async step=>{if(out)await p.screenshot({path:join(out,step+'-'+width+'x'+height+'.png')});};
   async function snapshot(){return dev.evaluate(d=>{
    const ds=d.dataset,items=(ds.parkItems??'').split(';').filter(Boolean).map(row=>row.split(',').map(Number));
    return {items,x:+ds.parkX,y:+ds.parkY,clean:+ds.parkClean,phase:+ds.parkPhase,tick:+ds.parkTick};
   });}
   async function guide(){
    let shot=false;
    for(let i=0;i<230;i++){
     const f=await snapshot();if(f.phase)return;
     const distance=([x,y])=>Math.max(Math.abs(x-f.x),Math.abs(y-f.y));
     const goal=f.items.sort((a,b)=>distance(a)-distance(b))[0];
     if(!goal){await hold(0,90);continue;}
     if(!shot&&f.clean>=2){await screenshot('active-care');shot=true;}
     const [tx,ty]=goal,dx=tx-f.x,dy=ty-f.y,used=(dx<-2?1:dx>2?2:0)|(dy<-2?4:dy>2?8:0);
     await hold(used,90);
    }
    throw Error('Live direction control did not reach an outcome');
   }
   await until(async()=>await value('ready')==='true'&&Boolean(await value('scene')),'native ready');
   assert((await stat()).kana);
   assert.deepEqual(loads,[[route+'arcade/'+slug+'/core.wasm',200]]);
   assert.deepEqual(await lcd.evaluate(c=>[c.width,c.height]),[128,64]);
   assert(Math.abs(await lcd.evaluate(e=>{const r=e.getBoundingClientRect();return r.width/r.height;})-2)<.07);
   if(!short){
    assert.equal(await value('scene'),'cover');await screenshot('cover');
    for(const f of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
     const n=dev.locator('a[href$="'+f+'"]');assert.equal(await n.count(),1);
     assert.equal((await ctx.request.get(await n.getAttribute('href'))).status(),200);
    }
    const first=await img();await p.locator('[data-language]').click();await p.clock.runFor(100);
    assert.notEqual(await img(),first);await p.locator('[data-language]').click();await p.clock.runFor(100);
    assert.equal(await img(),first);await p.locator('[data-mono]').click();await p.clock.runFor(100);assert.notEqual(await img(),first);
    await p.locator('[data-mono]').click();await dev.focus();
    await hold(16);await until(async()=>await value('scene')==='select','full park choice');
    await hold(2);assert.equal(await num('level'),0);
    await hold(16);await until(async()=>await value('scene')==='yard'&&await num('limit')===840,'full 14-second authored route');
    if(!touch){
     await hold(64);assert.equal(await num('paused'),1);const frozen=await num('tick');
     await hold(1,200);assert.equal(await num('tick'),frozen);
     await hold(64);assert.equal(await num('paused'),0);
    }
    await hold(32);assert.equal(await num('help'),1);const f=await num('tick');
    await hold(2,150);assert.equal(await num('tick'),f);await hold(32);assert.equal(await num('help'),0);
    assert.equal((await stat()).seen,0,'help and initial ready do not qualify');
   }else{
    assert.equal(await value('scene'),'yard');assert.equal(await num('goal'),7);assert.equal(await num('limit'),540);assert.equal(await num('qualified'),0);
   }
   if(mode==='full-win'||mode==='short-win'){
    await guide();assert.equal(await num('phase'),1);assert(await num('clean')>=await num('goal'));
    assert.equal((await stat()).seen,1);assert.equal((await stat()).scores.length,1);assert((await stat()).effects>0);
    assert.deepEqual((await stat()).results,short?[true]:[]);await screenshot('success');
    if(short){assert.equal(await p.evaluate(k=>localStorage.getItem(k),(await stat()).save),null);}
    else{
     assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).unlocked,(await stat()).save),2);
     await p.reload({waitUntil:'domcontentloaded'});await until(async()=>await value('scene')==='cover'&&await value('ready')==='true','private record replay');
     await dev.focus();await hold(16);await until(async()=>await value('scene')==='select','second visit');
     await hold(2);assert.equal(await num('level'),1);await hold(16);assert.equal(await num('limit'),900);
    }
   }else if(mode==='short-idle'||mode==='short-move-only'||mode==='short-help'){
    if(mode==='short-move-only'){await dev.focus();await hold(2,1600);assert.equal(await num('x'),120);assert(await num('steps')>0);}
    if(mode==='short-help'){
     await hold(32);assert.equal(await num('help'),1);const tt=await num('tick');
     await hold(2,350);assert((await num('tick'))>tt,'short instructions keep the visible timer progressing');
     assert.equal(await num('steps'),0);assert.equal(await num('clean'),0);
    }
    await until(async()=>await num('phase')===2,'real crowd loss',450);
    assert.equal(await num('clean'),0);assert.equal(await num('qualified'),0);
    assert.equal((await stat()).seen,0);assert.deepEqual((await stat()).results,[false]);await screenshot('crowd-loss');
   }else if(mode==='short-host-pause'){
    await p.locator('[data-pause]').click();await p.clock.runFor(30);
    const frozen=await num('tick');await p.clock.runFor(420);assert.equal(await num('tick'),frozen);
    await p.locator('[data-pause]').click();await p.clock.runFor(400);
    await hold(1|4,280);
    if(!await num('clean'))await hold(1,112);
    assert(await num('clean')>0);assert.equal((await stat()).seen,1);await screenshot('first-pickup');
   }
   assert.deepEqual(errs,[]);await cdp?.detach();
   console.log('PASS',mode,width,height,touch?'actual touch':'keyboard','WASM cabinet, real movement/pickups, LCD and state');
  } finally {await ctx.close();}
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
