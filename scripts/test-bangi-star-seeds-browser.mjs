import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const out=process.env.BANGI_PROOF,base='/math-rogue/',arcade='arcade/bangi-star-seeds/',save='learning-rogue:bangi-star-seeds:v1';
const entry=[
" import {useState} from 'react';",
" import {createRoot} from 'react-dom/client';",
" import {BangiStarSeedsPilot} from './src/mini-games/after-school-rush/pocket/bangi-star-seeds/BangiStarSeedsPilot';",
" import {bangiKanaComplete} from './src/mini-games/after-school-rush/pocket/bangi-star-seeds/bangiVisual';",
" const parm=new URLSearchParams(location.search), trial=parm.get('mode')==='trial';",
" const proof={kana:bangiKanaComplete(),passed:[],scores:[],earned:0,tones:0};",
" Object.assign(window,{bangiProof:proof});",
" function App(){",
"  const [en,setEnglish]=useState(false),[p,setColor]=useState(false);",
"  return <><button id='english' style={{position:'fixed',bottom:0,left:0,zIndex:10}} onClick={()=>setEnglish(x=>!x)}>EN</button>",
"  <button id='color' style={{position:'fixed',bottom:0,right:0,zIndex:10}} onClick={()=>setColor(x=>!x)}>COLOR</button>",
"  <BangiStarSeedsPilot embedded={trial} languageMode={en?'ENGLISH':'HIRAGANA'} palette={p?'pocket':'original'} getSfxLevel={()=>.55}",
"   onPlayable={()=>{proof.earned++;}} onTrialEnd={trial?(s)=>proof.passed.push(s):undefined} onScore={n=>proof.scores.push(n)} coreUrl={parm.has('missing')?'/absent.wasm':undefined} /> </>;",
" }",
" createRoot(document.getElementById('root')).render(<App/>);",
].join('\n');
const bundled=await build({stdin:{contents:entry,loader:'tsx',sourcefile:'bangi-cabinet.tsx',resolveDir:process.cwd()},bundle:true,outdir:'unused',write:false,
 platform:'browser',format:'iife',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(base),'process.env.NODE_ENV':'"production"'}});
const assets=new Map(bundled.outputFiles.map(x=>[x.path.endsWith('.css')?'cabinet.css':'cabinet.js',Buffer.from(x.contents)]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])assets.set(arcade+n,await readFile('public/'+arcade+n));
const html='<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./cabinet.css"><style>body{margin:0;background:#152d28}*{box-sizing:border-box}</style><div id="root"></div><script src="./cabinet.js"></script></html>';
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
 const reports=[];
 for(const [w,h,short,touch,win] of [[1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true]]){
  const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const fn=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){if(window.bangiProof)window.bangiProof.tones++;return fn.apply(this,args);};
  });
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await p.goto(origin+(short?'?mode=trial':''));
  const root=p.locator('.bangi-star-seeds'),lcd=root.locator('canvas'),a=k=>root.getAttribute('data-bg-'+k);
  const num=async k=>Number(await a(k));
  const want=async(k,v)=>{for(let i=0;i<130;i++){if(await a(k)===String(v))return;await p.clock.runFor(16);if(i%20===0)await new Promise(r=>setTimeout(r,3));}
   throw Error(w+'×'+h+' '+k+' did not reach '+v+', saw '+await a(k));};
  const wait=async ms=>p.clock.runFor(ms);
  const db=()=>p.evaluate(k=>localStorage.getItem(k),save);
  const proof=()=>p.evaluate(()=>window.bangiProof);
  const img=()=>lcd.evaluate(c=>c.toDataURL());
  const pic=async name=>{if(out)await p.screenshot({path:join(out,w+'x'+h+'-'+name+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  const cdp=touch?await context.newCDPSession(p):null;
  const press=async bit=>{
   if(!cdp){await p.keyboard.press(keys[bit]);return;}
   const bb=await root.locator('button[data-bg-control="'+bit+'"]').boundingBox();
   assert(bb);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bb.x+bb.width/2,y:bb.y+bb.height/2}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await root.waitFor();await want('phase',short?2:0);await wait(42);
  assert((await proof()).kana);assert.equal(await root.getAttribute('lang'),'ja');
  const points=await root.evaluate(e=>{
   const c=e.querySelector('canvas'),view=c.getBoundingClientRect();
   return {x:view.x,w:view.width,h:view.height,canvas:[c.width,c.height],overflow:document.documentElement.scrollWidth,
    keys:[...e.querySelectorAll('[data-bg-control]:not(:disabled)')].map(b=>{const r=b.getBoundingClientRect();
     return {x:r.x,y:r.y,w:r.width,h:r.height,href:b.getAttribute('aria-label'),hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};})};
  });
  assert.deepEqual(points.canvas,[128,64]);assert(points.overflow<=w+1&&Math.abs(points.w-2*points.h)<=1.1&&Math.abs(points.x+points.w/2-w/2)<=2,JSON.stringify(points));
  assert.equal(points.keys.length,6);
  assert(points.keys.every(r=>r.w>=44&&r.h>=44&&r.hit&&r.href&&r.x>=0&&r.y>=0&&r.x+r.w<=w+1&&r.y+r.h<=h+1),JSON.stringify(points));
  const jp=await img();await p.locator('#english').click();await wait(50);assert.notEqual(await img(),jp);
  await p.locator('#english').click();await wait(50);assert.equal(await img(),jp);
  await p.locator('#color').click();await wait(50);assert.notEqual(await img(),jp);
  await root.focus();await pic(short?'trial-cabinet':'title-cabinet');
  if(!short){
   const link=root.getByRole('link',{name:'Apache-2.0'}), href=await link.getAttribute('href');
   assert.equal(href,origin+arcade+'COPYING.txt');
   for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt']){
    const response=await p.request.get(origin+arcade+f);assert.equal(response.status(),200);assert.deepEqual(await response.body(),assets.get(arcade+f));
   }
   await press(16);await want('phase',1);await press(16);await want('phase',2);
  }
  const sceneInitial=await a('lanes');
  const loadCoords=async()=> (await a('lanes')).split(';').map(line=>line.split(',').map(Number));
  const baseState=await img();await press(1);await press(32);await wait(160);
  assert.equal((await proof()).earned,0);assert.equal(await num('shots'),0);assert.notEqual(await img(),baseState);
  if(!win){
   await wait(27_000);await want('phase',6);await pic('idle-timeout');
   assert.deepEqual((await proof()).passed,[false]);assert.equal((await proof()).earned,0);assert.equal(await db(),null);
  }else{
   const solve=async withShot=>{
    let count=0;
    while(await num('phase')===2){
     assert(count++<5);
     await want('remaining',0);
     const i=await num('row'),[left,right,...rest]=(await loadCoords())[i],slots=rest.slice(0,3),flip=rest[3];
     const good=slots.findIndex(x=>left<x&&x<right&&Math.abs((x-left)-(right-x))<=1);assert(good>=0);
     for(let j=0,k=await num('socket');k!==good&&j<3;j++,k=await num('socket')){await press(2);await want('socket',(k+1)%3);}
     if(await num('flip')!==flip){await press(32);await want('flip',flip);}
     const before=await num('lit'),x=slots[good]*4;
     await press(16);await want('running',1);assert.equal(await num('left'),x);assert.equal(await num('right'),x);
     await wait(168);assert(await num('left')<x&&await num('right')>x);
     if(withShot&&count===1){await pic('split-motion');}
     if(!cdp&&count===1){
      await press(64);await want('phase',3);const X=await num('left');await wait(400);assert.equal(await num('left'),X);
      await press(64);await want('phase',2);
     }
     for(let j=0;j<60&&await num('lit')===before;j++)await wait(33);
     assert.equal(await num('lit'),before|(1<<i));assert.equal(await num('misses'),0);
    }
    await want('phase',4);
   };
   if(w===568){
    const [l,r,...row]=(await loadCoords())[await num('row')];
    const wrong=row.slice(0,3).findIndex(x=>x<=l||x>=r||Math.abs((x-l)-(r-x))>1);
    for(let j=0,k=await num('socket');k!==wrong&&j<3;j++,k=await num('socket')){await press(2);await want('socket',(k+1)%3);}
    await press(16);await want('running',1);await wait(1650);await want('misses',1);
    assert.equal((await proof()).earned,0);assert.equal(await num('lit'),0);await pic('wrong-pair');
    await p.reload();await want('phase',2);
   }
   await solve(true);await wait(350);
   assert.equal((await proof()).earned,1);assert.equal((await proof()).scores.length,1);assert((await proof()).tones>0);
   await pic('paired-clear');
   if(short){assert.deepEqual((await proof()).passed,[true]);assert.equal(await db(),null);}
   else{
    assert.equal(await db(),'2');await p.reload();await want('phase',0);await want('open',2);
    await root.focus();await press(16);await want('phase',1);await press(2);await want('selected',1);await press(16);await want('stage',1);await want('phase',2);
    assert.notEqual(await a('lanes'),sceneInitial);
    await solve(false);assert.equal(await db(),'3');
   }
  }
  assert.deepEqual(errors,[]);
  const actual=await proof();
  reports.push({width:w,height:h,control:touch?'CDP touch':'keyboard',lcd:[128,64],styledLCD:[points.w,points.h],controlMin:Math.min(...points.keys.map(x=>Math.min(x.w,x.h))),
   open:await db(),mode:short?'trial':'full',outcome:win?'solved':'idle timeout',proof:actual});
  await context.close();
 }
 const fail=await browser.newPage();
 await fail.goto(origin+'?missing=1');
 await fail.getByRole('button',{name:'よみなおす'}).waitFor();
 assert.equal(await fail.locator('button[data-bg-control]:disabled').count(),6);
 console.log(JSON.stringify(reports,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));}
