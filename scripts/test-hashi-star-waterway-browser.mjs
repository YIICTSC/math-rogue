import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {observeWaterway,solveWaterway} from './fixtures/hashi-star-waterway-route.mjs';
const out=process.env.HASHI_PROOF,base='/math-rogue/',arcade='arcade/hashi-star-waterway/',save='learning-rogue:hashi-star-waterway:v1';
const entry=`
 import {useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {HashiStarWaterwayPilot} from './src/mini-games/after-school-rush/pocket/hashi-star-waterway/HashiStarWaterwayPilot';
 import {waterwayKanaComplete} from './src/mini-games/after-school-rush/pocket/hashi-star-waterway/waterwayVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 const proof={kana:waterwayKanaComplete(),passes:[],scored:[],earned:0};
 Object.assign(window,{waterwayProof:proof});
 function App(){
  const [en,setEnglish]=useState(false),[p,setColor]=useState(false);
  return <><button id="english" style={{position:'fixed',top:0,left:0,zIndex:10}} onClick={()=>setEnglish(x=>!x)}>EN</button>
   <button id="color" style={{position:'fixed',top:0,right:0,zIndex:10}} onClick={()=>setColor(x=>!x)}>COLOR</button>
   <HashiStarWaterwayPilot embedded={trial} languageMode={en?'ENGLISH':'HIRAGANA'} palette={p?'pocket':'original'} getSfxLevel={()=>.55}
    onPlayable={()=>{proof.earned++;}} onTrialEnd={trial?(s)=>proof.passes.push(s):undefined} onScore={n=>proof.scored.push(n)}/></>;
 }
 createRoot(document.getElementById('root')).render(<App/>);
`;
const bundled=await build({stdin:{contents:entry,loader:'tsx',sourcefile:'hashi-cabinet.tsx',resolveDir:process.cwd()},bundle:true,outdir:'unused',write:false,
 platform:'browser',format:'iife',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(base),'process.env.NODE_ENV':'"production"'}});
const assets=new Map(bundled.outputFiles.map(x=>[x.path.endsWith('.css')?'cabinet.css':'cabinet.js',Buffer.from(x.contents)]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])assets.set(arcade+n,await readFile('public/'+arcade+n));
const html='<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./cabinet.css"><style>body{margin:0;background:#122225}*{box-sizing:border-box}</style><div id="root"></div><script src="./cabinet.js"></script></html>';
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://local').pathname;
 if(path===base){res.setHeader('content-type','text/html');return res.end(html);}
 const bytes=assets.get(path.slice(base.length));
 if(!path.startsWith(base)||!bytes){res.statusCode=404;return res.end('not found');}
 res.setHeader('content-type',path.endsWith('.wasm')?'application/wasm':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/plain; charset=utf-8');
 res.end(bytes);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port+base;
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
if(out)await mkdir(out,{recursive:true});
try{
 const ok=[];
 for(const [w,h,short,touch,win] of [[1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true]]){
  const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.waterwayTones=0;const fn=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){window.waterwayTones++;return fn.apply(this,args);};});
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await p.goto(origin+(short?'?trial=1':''));
  const root=p.locator('.hashi-star-waterway'),lcd=root.locator('canvas'),obs=()=>observeWaterway(root),a=k=>root.getAttribute('data-hs-'+k);
  const want=async(k,v)=>{for(let i=0;i<120;i++){if(await a(k)===String(v))return;await p.clock.runFor(16);if(i%24===0)await new Promise(r=>setTimeout(r,4));}
   throw Error(w+'×'+h+' '+k+' did not reach '+v+', saw '+await a(k));};
  await root.waitFor();await want('phase',short?2:0);
  assert.equal(await p.evaluate(()=>window.waterwayProof.kana),true);
  assert.equal(await root.getAttribute('lang'),'ja');
  const points=await root.evaluate(e=>{
   const lc=e.querySelector('canvas'),view=lc.getBoundingClientRect();
   return {x:view.x,w:view.width,h:view.height,canvas:[lc.width,lc.height],overflow:document.documentElement.scrollWidth,
    keys:[...e.querySelectorAll('[data-hs-control]:not(:disabled)')].map(b=>{const r=b.getBoundingClientRect();
     return {x:r.x,y:r.y,w:r.width,h:r.height,hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};})};
  });
  assert.deepEqual(points.canvas,[128,64]);assert(points.overflow<=w+1&&Math.abs(points.w-2*points.h)<=1.1&&Math.abs(points.x+points.w/2-w/2)<=2);
  assert.equal(points.keys.length,6);
  assert(points.keys.every(r=>r.w>=44&&r.h>=44&&r.hit&&r.x>=0&&r.y>=0&&r.x+r.w<=w+1&&r.y+r.h<=h+1),JSON.stringify(points));
  const db=()=>p.evaluate(k=>localStorage.getItem(k),save);
  const pic=async n=>{if(out)await p.screenshot({path:join(out,w+'x'+h+'-'+n+'.png')});};
  const press=async bit=>{
   const ind={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
   if(touch)await root.locator('[data-hs-control="'+bit+'"]').tap();
   else await p.keyboard.press(ind[bit]);
   await p.clock.runFor(28);
  };
  const solve=()=>solveWaterway({observe:obs,press});
  await root.focus();await pic(short?'trial-kana':'cover-kana');
  if(!short){await press(16);await want('phase',1);await press(16);await want('phase',2);await want('stage',0);}
  const n=short?4:6;assert.equal((await obs()).islands.length,n);
  if(short){
   await press(2);await press(1);
   await press(32);await want('event',5);
   await press(16);await want('moves',1);assert.equal(await a('qualified'),null);
   await press(32);await want('marks',0);assert.equal(await a('qualified'),null);
   assert.equal(await p.evaluate(()=>window.waterwayProof.earned),0);
  }
  if(win){
   await solve();await want('phase',4);await want('filled',n);await want('connected',1);await want('degree-ok',1);
   assert.equal(await a('qualified'),'true');assert.equal(await p.evaluate(()=>window.waterwayProof.earned),1);
   assert((await p.evaluate(()=>window.waterwayTones))>=2);
   await pic('clear-kana');
   if(short){assert.deepEqual(await p.evaluate(()=>window.waterwayProof.passes),[true]);assert.equal(await db(),null);}
   else{
    assert.equal(await db(),'2');await press(16);await want('stage',1);await want('phase',2);
    const ja=await lcd.evaluate(c=>c.toDataURL());await p.locator('#english').dispatchEvent('click');await p.locator('#color').dispatchEvent('click');
    assert.equal(await root.getAttribute('lang'),'en');assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),ja);await pic('stage2-english-color');
    for(const label of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
     const link=root.locator('footer a[href$="'+label+'"]');assert.equal(await link.count(),1);
     assert.deepEqual(await (await p.request.get(await link.getAttribute('href'))).body(),assets.get(arcade+label));
    }
    await p.reload();await want('phase',0);await want('open',2);await root.focus();await press(16);await want('phase',1);
    await press(2);await want('selected',1);await press(16);await want('stage',1);
    if(!touch){
     await solve();await want('phase',4);await press(16);await want('stage',2);await press(8);await want('cursor',3);
     await press(16);await want('moves',1);await press(2);await press(2);await want('cursor',5);await press(16);
     await want('event',4);await want('refused',1);assert.equal((await obs()).bridges[5][2],0);assert.equal(await a('qualified'),null);
     await pic('real-blocked-crossing');await press(1);await press(1);await press(32);await want('marks',0);
    }
   }
  }else{
   await p.clock.runFor(27_000);await want('phase',6);
   assert.deepEqual(await p.evaluate(()=>window.waterwayProof.passes),[false]);assert.equal(await p.evaluate(()=>window.waterwayProof.earned),0);
   assert.equal(await db(),null);await pic('timeout-undiscovered-kana');
  }
  assert.deepEqual(errors,[]);
  await context.close();ok.push([w,h,short,touch,win]);
 }
 console.log('PASS Hashi actual keyboard/touch, 128×64, distinct trial/full, crossing reject, Japanese LCD/English/2 palettes and saved route '+JSON.stringify(ok));
}finally{await browser.close();await new Promise(r=>server.close(r));}
