import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {driveCanopy,readCanopyBrowser} from './fixtures/mystic-balloon-canopy-route.mjs';

const base='/canopy-proof/', cabinet='arcade/mystic-balloon-canopy-lab/',save='learning-rogue:mystic-balloon-canopy-lab:v1',out=process.env.CANOPY_PROOF;
const mount=`
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MysticBalloonCanopyPilot as Game} from './src/mini-games/after-school-rush/pocket/mystic-balloon-canopy-lab/MysticBalloonCanopyPilot';
import {canopyKanaComplete} from './src/mini-games/after-school-rush/pocket/mystic-balloon-canopy-lab/canopyVisual';
const trial=new URLSearchParams(location.search).has('trial');
const evidence=window.canopyProof={starts:0,wins:[],points:[],backs:0,kana:canopyKanaComplete()};
function Demo(){
 const [en,setEn]=useState(false),[pal,setPal]=useState(false);
 return <><div className="fixture"><button id="locale" onClick={()=>setEn(!en)}>Locale</button><button id="palette" onClick={()=>setPal(!pal)}>Palette</button></div>
 <Game languageMode={en?'ENGLISH':'HIRAGANA'} palette={pal?'pocket':'original'} embedded={trial}
  getSfxLevel={()=>.8} onBack={()=>evidence.backs++} onPlayable={()=>evidence.starts++}
  onScore={n=>evidence.points.push(n)} onTrialEnd={trial?win=>evidence.wins.push(win):undefined}/></>;
}
createRoot(document.querySelector('#root')).render(<Demo/>);
`;
const bundle=await build({stdin:{contents:mount,loader:'tsx',resolveDir:process.cwd()},jsx:'automatic',bundle:true,write:false,outfile:'main.js',define:{'import.meta.env.BASE_URL':JSON.stringify(base)}});
const assets=new Map(bundle.outputFiles.map(f=>[f.path.split('/').at(-1),Buffer.from(f.contents)]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])assets.set(cabinet+n,await readFile('public/'+cabinet+n));
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===base){
  res.setHeader('content-type','text/html');
  res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#102520;font:14px system-ui}.fixture{position:absolute;top:1px;left:1px;pointer-events:none;opacity:.01}</style><link rel="stylesheet" href="main.css"><div id="root"></div><script defer src="main.js"></script></html>');
 }else if(path.startsWith(base)&&assets.has(path.slice(base.length))){
  res.setHeader('content-type',path.endsWith('.css')?'text/css':path.endsWith('.js')?'application/javascript':path.endsWith('.wasm')?'application/wasm':'text/plain; charset=utf-8');
  res.end(assets.get(path.slice(base.length)));
 }else{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port+base;
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
if(out)await mkdir(out,{recursive:true});
try{
 const results=[];
 for(const [w,h,trial,touch,win] of [[1280,800,false,false,true],[390,844,true,true,true],[568,320,true,true,true],[320,568,true,true,false],[844,390,false,true,true]]){
  const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const p=await context.newPage(),err=[];
  p.on('pageerror',e=>err.push(e.message));
  await p.addInitScript(()=>{window.canopyOscillators=0;const make=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(...args){window.canopyOscillators++;return make.apply(this,args);};});
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await p.goto(origin+(trial?'?trial=1':''));
  const root=p.locator('.mystic-balloon-canopy-lab'),lcd=root.locator('canvas'),v=k=>root.getAttribute('data-mb-'+k);
  const expect=async(k,n)=>{
   for(let i=0;i<150;i++){if(await v(k)===String(n))return;await p.clock.runFor(16);if(i%24===0)await new Promise(r=>setTimeout(r,8));}
   throw Error(k+' never reached '+n+'; actual '+await v(k)+' at '+w+'×'+h);
  };
  await root.waitFor();await expect('phase',trial?2:0);
  assert.equal(await root.getAttribute('lang'),'ja');assert.equal(await p.evaluate(()=>window.canopyProof.kana),true);
  const geo=await root.evaluate(e=>{
   const lcd=e.querySelector('canvas'),area=lcd.getBoundingClientRect();
   return {x:area.x,w:area.width,h:area.height,inner:lcd.width+':'+lcd.height,docWidth:document.documentElement.scrollWidth,
    controls:[...e.querySelectorAll('[data-mb-control]:not(:disabled)')].map(b=>{
     const r=b.getBoundingClientRect();return {bit:Number(b.dataset.mbControl),box:[r.x,r.y,r.width,r.height],hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
    })};
  });
  assert.equal(geo.inner,'128:64');assert(Math.abs(geo.w/geo.h-2)<.012,JSON.stringify(geo));assert(geo.docWidth<=w+1);
  assert(Math.abs(geo.x+geo.w/2-w/2)<=2,JSON.stringify(geo));
  assert.deepEqual(geo.controls.map(x=>x.bit).sort((a,b)=>a-b),[1,2,16,32]);
  for(const {box:[x,y,width,height],hit} of geo.controls)assert(width>=43.5&&height>=43.5&&x>=0&&y>=0&&x+width<=w+1&&y+height<=h+1&&hit,JSON.stringify(geo));
  const cdp=touch?await p.context().newCDPSession(p):null,key={1:'ArrowLeft',2:'ArrowRight',16:'z',32:'x',64:'Escape'};
  let pressed=0;
  const set=async mask=>{
   if(mask===pressed)return;
   if(touch){
    if(pressed)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    if(mask){
     const points=[];
     for(const {bit,box:[x,y,w,h]} of geo.controls)if(mask&bit)points.push({id:bit,x:x+w/2,y:y+h/2});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    }
   }else{
    for(const bit of Object.keys(key).map(Number))if((pressed&bit)&&!(mask&bit))await p.keyboard.up(key[bit]);
    for(const bit of Object.keys(key).map(Number))if((mask&bit)&&!(pressed&bit))await p.keyboard.down(key[bit]);
   }
   pressed=mask;
  };
  async function tap(mask){await set(mask);await p.clock.runFor(52);await set(0);await p.clock.runFor(54);}
  const picture=async name=>{if(out)await p.screenshot({path:join(out,w+'x'+h+'-'+name+'.png')});};
  const memory=()=>p.evaluate(k=>localStorage.getItem(k),save);
  let sawBalloon=false,lastFlight=[];
  if(touch&&trial&&w===390){
   await expect('x',8);
   // A second genuine finger can join while Right remains pressed. A jump and an
   // X change must both be processed; don't infer multi-touch from DOM geometry.
   const pts=mask=>geo.controls.filter(x=>mask&x.bit).map(({bit,box:[x,y,w,h]})=>({id:bit,x:x+w/2,y:y+h/2}));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts(2)});
   await p.clock.runFor(42);
   const beforeX=Number(await v('x'));
   assert(beforeX>8&&Number(await v('y'))===0,'first physical Right finger moves on the floor');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts(2|16)});
   await p.clock.runFor(88);
   assert.equal(Number(await v('jumps')),1,'second finger adds a real A while the directional finger is held');
   assert(Number(await v('x'))>=beforeX+4&&Number(await v('y'))>0&&Number(await v('ground'))===0,'rightward motion and jumping happen during the same actual touch gesture');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await picture('multitouch-right-and-jump');
   await p.reload();await expect('phase',2);await expect('x',8);
  }
  const flight=allowGlide=>driveCanopy({observe:()=>readCanopyBrowser(root),allowGlide,jumpFirst:touch,
   step:async(mask,frames)=>{await set(mask);await p.clock.runFor(Math.ceil(frames*1000/60));},
   picture:async s=>{lastFlight.push(s);if(lastFlight.length>14)lastFlight.shift();if(s.balloon&&s.feathers&&!sawBalloon){sawBalloon=true;await picture('real-levitation-kana');}}
  });
  await root.focus();await picture(trial?'trial':'cover');
  if(!trial){
   await tap(16);await expect('phase',1);await tap(16);await expect('phase',2);
   if(!touch){await tap(64);await expect('phase',3);const x=await v('x');await p.clock.runFor(400);assert.equal(await v('x'),x);await tap(64);await expect('phase',2);}
   await expect('exit',215);
  }else await expect('exit',139);
  assert.equal(await v('qualified'),null);
  const before=await v('air');await tap(32);assert.equal(await v('air'),before);assert.equal(await v('qualified'),null);
  await flight(win);await set(0);
  assert.equal(Number(await v('phase')),win?4:5,`${w}×${h} live Canopy path ${JSON.stringify(lastFlight)}`);
  const proof=await p.evaluate(()=>window.canopyProof);
  if(win){
   assert(sawBalloon);await expect('caught',trial?1:2);assert.equal(await v('qualified'),'true');assert.equal(proof.starts,1);
   assert.equal(proof.points.length,1);assert((await p.evaluate(()=>window.canopyOscillators))>=6);
   assert.deepEqual(proof.wins,trial?[true]:[]);
   await picture('clear-kana');
   if(trial)assert.equal(await memory(),null);
   else{
    assert.equal(await memory(),'2');
    const kana=await lcd.evaluate(c=>c.toDataURL());
    await p.locator('#locale').dispatchEvent('click');await p.locator('#palette').dispatchEvent('click');await p.clock.runFor(85);
    assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),kana);assert.equal(await root.getAttribute('lang'),'en');await picture('clear-english-color');
    for(const n of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
     const l=root.locator('footer a[href$="'+n+'"]');assert.equal(await l.count(),1);
     assert.deepEqual(await (await p.request.get(await l.getAttribute('href'))).body(),assets.get(cabinet+n));
    }
    await p.reload();await expect('phase',0);await expect('unlocked',2);await root.focus();await tap(16);await expect('phase',1);
    await tap(2);await expect('selected',1);await tap(16);await expect('stage',1);await expect('phase',2);
   }
  }else{
   assert.equal(sawBalloon,false);assert.deepEqual(proof.wins,[false]);assert.equal(proof.starts,0);assert.equal(await v('qualified'),null);
   await expect('jumps',1);await expect('falls',1);assert.equal(await memory(),null);await picture('dry-jump-locked');
  }
  assert.deepEqual(err,[]);await cdp?.detach();await context.close();results.push({w,h,trial,touch,win});
 }
 console.log('PASS Mystic Balloon Canopy actual controls, 2:1, real gliding, only qualified discovery, sound, kana and saved route 2 '+JSON.stringify(results));
}finally{await browser.close();await new Promise(r=>server.close(r));}
