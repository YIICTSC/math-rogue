import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const out=process.env.ROOK_PROOF,base='/math-rogue/',arcade='arcade/little-rook-studio/',save='learning-rogue:little-rook-studio:v1';
const entry=[
" import {useState} from 'react';",
" import {createRoot} from 'react-dom/client';",
" import {PocketNativeAudio, PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
" import {LittleRookStudioPilot} from './src/mini-games/after-school-rush/pocket/little-rook-studio/LittleRookStudioPilot';",
" import {rookKanaComplete} from './src/mini-games/after-school-rush/pocket/little-rook-studio/rookVisual';",
" const parm=new URLSearchParams(location.search), trial=parm.get('mode')==='trial';",
" const proof={kana:rookKanaComplete(),passed:[],scores:[],earned:0,tones:0,audio:[]};",
" const levels={bgm:.91,sfx:.55},scope=new PocketNativeAudio(()=>levels); scope.setAudible(true,false);",
" const buses=new Set(); const dest=scope.destination.bind(scope);",
" scope.destination=(ctx,channel)=>{const out=dest(ctx,channel);buses.add(out);proof.audio.push([channel,out.gain.value]);return out;};",
" Object.assign(window,{rookProof:proof,rookMute:()=>{levels.sfx=0;scope.refresh();return [...buses].map(g=>g.gain.value);}});",
" function App(){",
"  const [en,setEnglish]=useState(false),[p,setColor]=useState(false);",
"  return <PocketNativeAudioContext.Provider value={scope}><button id='english' style={{position:'fixed',bottom:0,left:0,zIndex:10}} onClick={()=>setEnglish(x=>!x)}>EN</button>",
"  <button id='color' style={{position:'fixed',bottom:0,right:0,zIndex:10}} onClick={()=>setColor(x=>!x)}>COLOR</button>",
"  <LittleRookStudioPilot embedded={trial} languageMode={en?'ENGLISH':'HIRAGANA'} palette={p?'pocket':'original'} getSfxLevel={()=>.55}",
"   onPlayable={()=>{proof.earned++;}} onTrialEnd={trial?(s)=>proof.passed.push(s):undefined} onScore={n=>proof.scores.push(n)} coreUrl={parm.has('missing')?'/absent.wasm':undefined} /> </PocketNativeAudioContext.Provider>;",
" }",
" createRoot(document.getElementById('root')).render(<App/>);",
].join('\n');
const bundled=await build({stdin:{contents:entry,loader:'tsx',sourcefile:'rook-cabinet.tsx',resolveDir:process.cwd()},bundle:true,outdir:'unused',write:false,
 platform:'browser',format:'iife',jsx:'automatic',define:{'import.meta.env.BASE_URL':JSON.stringify(base),'process.env.NODE_ENV':'"production"'}});
const assets=new Map(bundled.outputFiles.map(x=>[x.path.endsWith('.css')?'cabinet.css':'cabinet.js',Buffer.from(x.contents)]));
for(const n of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])assets.set(arcade+n,await readFile('public/'+arcade+n));
const html='<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./cabinet.css"><style>body{margin:0;background:#142536}*{box-sizing:border-box}</style><div id="root"></div><script src="./cabinet.js"></script></html>';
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
   AudioContext.prototype.createOscillator=function(...args){if(window.rookProof)window.rookProof.tones++;return fn.apply(this,args);};
  });
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  await p.goto(origin+(short?'?mode=trial':''));
  const root=p.locator('.little-rook-studio'),lcd=root.locator('canvas'),a=k=>root.getAttribute('data-lr-'+k);
  const num=async k=>Number(await a(k));
  const want=async(k,v)=>{for(let i=0;i<150;i++){if(await a(k)===String(v))return;await p.clock.runFor(16);if(i%24===0)await new Promise(r=>setTimeout(r,3));}
   throw Error(w+'×'+h+' '+k+' did not reach '+v+', saw '+await a(k));};
  const wait=ms=>p.clock.runFor(ms);
  const db=()=>p.evaluate(k=>localStorage.getItem(k),save);
  const proof=()=>p.evaluate(()=>window.rookProof);
  const img=()=>lcd.evaluate(c=>c.toDataURL());
  const pic=async name=>{if(out)await p.screenshot({path:join(out,w+'x'+h+'-'+name+'.png')});};
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  const cdp=touch?await context.newCDPSession(p):null;
  const press=async bit=>{
   if(!cdp){await p.keyboard.press(keys[bit]);return;}
   const bb=await root.locator('button[data-lr-control="'+bit+'"]').boundingBox();assert(bb);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bb.x+bb.width/2,y:bb.y+bb.height/2}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const sq=s=>s.charCodeAt(0)-97+8*(8-Number(s[1]));
  async function move(to){
   for(let k=0;k<20;k++){
    const c=await num('cursor');if(c===to)return;
    const col=c%8,next=to%8;const bit=col<next?2:col>next?1:(c>>3)<(to>>3)?8:4;
    const delta={1:-1,2:1,4:-8,8:8}[bit];await press(bit);await want('cursor',c+delta);
   }
   throw Error('D-pad did not reach destination '+to);
  }
  const action=async(from,to)=>{
   await want('gap',0);await move(sq(from));await press(16);await want('selected',sq(from));await move(sq(to));
   await press(16);
  };
  await root.waitFor();await want('phase',short?2:0);await wait(42);
  assert((await proof()).kana);assert.equal(await root.getAttribute('lang'),'ja');
  const points=await root.evaluate(e=>{
   const c=e.querySelector('canvas'),view=c.getBoundingClientRect();
   return {x:view.x,w:view.width,h:view.height,canvas:[c.width,c.height],overflow:document.documentElement.scrollWidth,
    keys:[...e.querySelectorAll('[data-lr-control]:not(:disabled)')].map(b=>{const r=b.getBoundingClientRect();
     return {x:r.x,y:r.y,w:r.width,h:r.height,label:b.getAttribute('aria-label'),hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};})};
  });
  assert.deepEqual(points.canvas,[128,64]);assert(points.overflow<=w+1&&Math.abs(points.w-2*points.h)<=1.1&&Math.abs(points.x+points.w/2-w/2)<=2,JSON.stringify(points));
  assert.equal(points.keys.length,6);
  assert(points.keys.every(r=>r.w>=44&&r.h>=44&&r.hit&&r.label&&r.x>=0&&r.y>=0&&r.x+r.w<=w+1&&r.y+r.h<=h+1),JSON.stringify(points));
  const jp=await img();await p.locator('#english').click();await wait(50);assert.notEqual(await img(),jp);
  await p.locator('#english').click();await wait(50);assert.equal(await img(),jp);
  await p.locator('#color').click();await wait(50);assert.notEqual(await img(),jp);
  await root.focus();await pic(short?'trial-board':'title-cabinet');
  if(!short){
   const link=root.getByRole('link',{name:'BSD-2-Clause'}),href=await link.getAttribute('href');
   assert.equal(href,origin+arcade+'COPYING.txt');
   for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt']){
    const response=await p.request.get(origin+arcade+f);assert.equal(response.status(),200);assert.deepEqual(await response.body(),assets.get(arcade+f));
   }
   await press(16);await want('phase',1);await press(16);await want('phase',2);
  }
  const initial=await a('cells');
  assert.equal((await proof()).earned,0);
  if(short){
   await move(sq('e2'));await press(16);await want('selected',sq('e2'));
   const destinations=(await a('legal')).split(',').map(Number);
   assert(destinations.includes(sq('e5')));assert(!destinations.includes(sq('f2')),'pin must remove horizontal motion');
   await move(sq('f2'));await press(16);await want('reject',1);assert.equal(await a('cells'),initial);
   assert.equal(await num('moves'),0);assert.equal((await proof()).earned,0);
   await pic('pinned-rook-unsafe');await press(32);await want('selected',-1);
   if(win){
    await action('e2','e5');await want('done',1);await want('stage',1);assert.equal((await proof()).earned,1);
    await want('gap',0);await pic('real-legal-capture-next');
    if(w===568){
     await action('e6','e8');await want('wrong',1);await want('foe-checked',1);
     assert.equal(await num('done'),1,'mere check does not count as mate');await pic('check-but-not-mate');await want('gap',0);
    }
    await action('e6','h6');await want('phase',4);await want('done',2);
    assert.deepEqual((await proof()).passed,[true]);assert.equal(await db(),null);
    await pic('true-checkmate-clear');
   }else{
    await action('e1','d1');await want('wrong',1);await want('gap',0);assert.equal(await a('cells'),initial);
    assert.equal((await proof()).earned,0,'a legal but off-objective move never earns discovery');
    await wait(31_000);await want('phase',6);await pic('no-discovery-timeout');
    assert.deepEqual((await proof()).passed,[false]);assert.equal((await proof()).earned,0);assert.equal(await db(),null);
   }
  }else{
   await move(sq('a1'));await press(16);await want('selected',sq('a1'));await press(32);await want('selected',-1);
   assert.equal((await proof()).earned,0);
   if(!cdp){
    await press(64);await want('phase',3);const pos=await num('cursor');await press(2);assert.equal(await num('cursor'),pos);
    await press(64);await want('phase',2);
   }
   await action('a1','a7');await want('phase',4);assert.equal((await proof()).earned,1);
   await pic('full-board-clear');assert.equal(await db(),'2');
   await p.reload();await want('phase',0);await want('open',2);await root.focus();
   await press(16);await want('phase',1);await press(2);await want('choice',1);await press(16);await want('stage',1);await want('phase',2);
   assert.notEqual(await a('cells'),initial);
   if(w===1280){
    await move(sq('b4'));await press(16);await want('selected',sq('b4'));await press(32);await want('selected',-1);
    await wait(450);
    const audible=(await proof()).audio;assert(audible.some(([ch,v])=>ch==='sfx'&&Math.abs(v-.55)<.001));
    assert(audible.every(([ch])=>ch==='sfx'),'this owned cabinet must not touch the BGM bus');
    assert((await p.evaluate(()=>window.rookMute())).every(v=>v===0),'muting the real local output refreshes the live gain immediately');
    const from=audible.length;await action('b4','b7');await want('phase',4);
    const muted=(await proof()).audio.slice(from);assert(muted.length>0&&muted.every(([ch,v])=>ch==='sfx'&&v===0),'muting the scoped bus must silence a true solved move without blocking it');
   }else {await action('b4','b7');await want('phase',4);}
   assert.equal(await db(),'3');await pic('full-continued');
  }
  await wait(140);
  const audio=(await proof()).audio;
  assert((await proof()).tones>0&&audio.length>0&&audio.every(([ch])=>ch==='sfx'),'actual game emits only on its scoped effects path');
  if(w!==1280)assert(audio.some(([,v])=>Math.abs(v-.55)<.001),'the real scoped SFX gain must open at the configured global level');
  assert.deepEqual(errors,[]);reports.push({width:w,height:h,contact:touch?'CDP touch':'keyboard',lc:[128,64],
   minH:Math.min(...points.keys.map(x=>Math.min(x.w,x.h))), open:await db(),mode:short?'trial':'full',proof:await proof()});
  await context.close();
 }
 const broken=await browser.newPage();await broken.goto(origin+'?missing=1');await broken.getByRole('button',{name:'よみなおす'}).waitFor();
 assert.equal(await broken.locator('button[data-lr-control]:disabled').count(),6);
 console.log(JSON.stringify(reports,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));}
