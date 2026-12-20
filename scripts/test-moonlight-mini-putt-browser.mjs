import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const out=process.env.PUTT_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'moonlight-putt-'));
const base='/math-rogue/',bundle=join(scratch,'putt.mjs'),assets='public/arcade/moonlight-mini-putt/',saveKey='learning-rogue:moonlight-mini-putt:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {MoonlightMiniPutt} from './src/mini-games/after-school-rush/pocket/moonlight-mini-putt/MoonlightMiniPutt';
 import {validPuttGlyphs} from './src/mini-games/after-school-rush/pocket/moonlight-mini-putt/puttVisual';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const trial=new URLSearchParams(location.search).has('trial');
 let level=.43;
 const scope=new PocketNativeAudio(()=>({bgm:.37,sfx:level}));
 scope.setAudible(true,false);
 const buses=[];
 const old=scope.destination.bind(scope);
 scope.destination=(ctx,k)=>{const bus=old(ctx,k);buses.push([k,bus]);return bus;};
 window.puttProof={glyphs:validPuttGlyphs(),on:0,end:[],scores:[],starts:0,backs:0};
 window.puttAudio=()=>buses.map(([k,b])=>[k,b.gain.value]);
 const start=OscillatorNode.prototype.start;
 OscillatorNode.prototype.start=function(...args){window.puttProof.starts++;return start.apply(this,args);};
 function Game(){
  const [lang,setLang]=useState('HIRAGANA'),[color,ink]=useState('pocket'),[hidden,hide]=useState(false);
  if(hidden)return <button id="library">Library</button>;
  return <><aside style={{display:'flex',gap:4,justifyContent:'center'}}>
   <button id="en" onClick={()=>setLang(lang==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN/KANA</button>
   <button id="ja" onClick={()=>setLang(lang==='JAPANESE'?'HIRAGANA':'JAPANESE')}>JA/KANA</button>
   <button id="ink" onClick={()=>ink(color==='pocket'?'original':'pocket')}>PALETTE</button>
   <button id="mute" onClick={()=>{level=level>0?0:.43;scope.refresh();}}>MUTE</button>
  </aside><PocketNativeAudioContext.Provider value={scope}>
   <MoonlightMiniPutt embedded={trial} palette={color} languageMode={lang} getSfxLevel={()=>level}
    onBack={()=>{window.puttProof.backs++;hide(true);requestAnimationFrame(()=>document.querySelector('#library')?.focus());}}
    onPlayable={()=>window.puttProof.on++}
    onTrialEnd={trial?(won)=>window.puttProof.end.push(won):undefined}
    onScore={n=>window.puttProof.scores.push(n)} />
  </PocketNativeAudioContext.Provider></>;
 }
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const files=new Map([[base+'putt.mjs',[bundle,'text/javascript']],[base+'putt.css',[join(scratch,'putt.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/moonlight-mini-putt/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===base){res.setHeader('content-type','text/html');res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b272d}</style><link rel="stylesheet" href="putt.css"><div id="root"></div><script type="module" src="putt.mjs"></script>');return;}
 const f=files.get(url.pathname);
 try{if(!f)throw Error('missing');res.setHeader('Content-Type',f[1]);res.end(await readFile(f[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const site='http://127.0.0.1:'+server.address().port, browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const labels={
 won:['2つの カップに はいったよ！','Both cups sunk!','2つのカップに入りました！'],
 deadline:['じかんぎれ。','Time is up.','時間切れです。'],
 noShots:['この ホールの だすうを つかいきったよ。','No putts left on this hole.','このホールの打数を使い切りました。'],
 full:['カップイン！ Aで つぎへ、Bで ホールを えらぶ。','In the cup! A continues; B chooses a hole.','カップイン！ Aで次へ、Bでホール選択。']
};
try{
 if(out)await mkdir(out,{recursive:true});
 for(const [width,height,touch,mode] of [[1280,800,false,'full'],[844,390,true,'full'],[390,844,true,'clear'],[568,320,true,'qualify'],[320,568,true,'miss'],[414,896,true,'strokes']]){
  const full=mode==='full';
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});page.setDefaultTimeout(10000);
  const cdp=touch?await page.context().newCDPSession(page):null,errs=[],requests=[];
  page.on('pageerror',e=>errs.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:01Z'));
  const url=site+base+(full?'':'?trial=1');
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const host=page.locator('.moonlight-mini-putt'),lcd=host.locator('canvas');
  const button=n=>host.locator('[data-putt-control="'+n+'"]');
  await host.waitFor();
  const read=n=>host.getAttribute('data-putt-'+n);
  const val=async n=>Number(await read(n));
  const stats=()=>page.evaluate(()=>window.puttProof);
  const audio=()=>page.evaluate(()=>window.puttAudio());
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const advance=ms=>page.clock.runFor(ms);
  const shot=async name=>{if(out)await page.screenshot({path:join(out,name+'-'+width+'x'+height+'.png')});};
  async function reach(fn,label,cap=150){
   for(let i=0;i<cap;i++){if(await fn())return;await advance(34);}
   assert(await fn(),label+' '+width+'x'+height+' '+await host.evaluate(e=>JSON.stringify({...e.dataset})));
  }
  const want=(n,v)=>reach(async()=>await read(n)===String(v),n+'='+v);
  const KEYS={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'p'};
  async function hold(n){
   if(!touch){await page.keyboard.down(KEYS[n]);return ()=>page.keyboard.up(KEYS[n]);}
   const el=button(n);await el.scrollIntoViewIfNeeded();const r=await el.boundingBox();
   assert(r&&r.width>=44&&r.height>=44,'touch target '+n);
   assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function press(n){const up=await hold(n);await advance(39);await up();await advance(40);}
  async function play(a,power){
   const old=await val('angle'),cw=(a-old+16)%16;
   for(let i=0;i<Math.min(cw,16-cw);i++)await press(cw<=8?2:1);
   await want('angle',a);
   const prev=await val('power');
   for(let i=0;i<Math.abs(power-prev);i++)await press(power>prev?4:8);
   await want('power',power);
   await press(16);
   await reach(async()=>!(await val('rolling')),'real putt ended');
  }
  async function cap(exact){
   const f=host.locator('figcaption');
   await reach(async()=>await f.innerText()===exact[0],'kana '+exact[0]);
   await page.locator('#en').click();await reach(async()=>await f.innerText()===exact[1],'English '+exact[1]);
   await page.locator('#en').click();await page.locator('#ja').click();await reach(async()=>await f.innerText()===exact[2],'Japanese '+exact[2]);
   await page.locator('#ja').click();await reach(async()=>await f.innerText()===exact[0],'kana restored');
  }
  async function screen(){
   await reach(()=>button(16).isEnabled(),'ready',490);
   const r=await lcd.boundingBox();assert(r&&Math.abs(r.width/r.height-2)<.018,'true 2:1 LCD');
   assert(Math.abs(r.x+r.width/2-width/2)<2.2,'centered LCD');assert(await page.evaluate(()=>window.puttProof.glyphs));
   assert.deepEqual(await host.locator('[data-putt-control="16"],[data-putt-control="32"]').allTextContents(),['A','B']);
   for(const n of [1,2,4,8,16,32]){const b=await button(n).boundingBox();assert(b&&b.width>=44&&b.height>=44);}
  }
  await screen();await want('scene',full?'title':'green');await host.focus();
  if(full){
   await shot('putt-title');
   const px=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,1,1).data).join(','));
   const before=await px();await page.locator('#ink').click();await advance(68);assert.notEqual(await px(),before);
   await page.locator('#ink').click();await advance(68);assert.equal(await px(),before);
   for(const f of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const a=host.locator('footer a[href$="'+f+'"]');
    assert.equal(await a.count(),1);
    const uri=await a.getAttribute('href'),copy=await page.request.get(uri);
    assert(copy.ok());assert((await copy.body()).equals(await readFile(assets+f)));
   }
   await host.focus();await press(16);await want('scene','select');
   const leaveStart=await hold(16);
   await want('scene','green');await advance(420);await want('charge',0);await leaveStart();await advance(96);
   await want('strokes',0);await want('rolling',0);
   assert.equal(await save(),null);
   await shot('putt-green');
   if(!touch){
    await press(64);await want('paused',1);const tick=await val('tick');await advance(400);assert.equal(await val('tick'),tick);
    await press(64);await want('paused',0);
   }
   await play(0,3);
   await want('phase',1);await want('cups',1);await want('strokes',1);await cap(labels.full);
   assert.deepEqual(await save(),{unlocked:2,best:[1,0,0,0,0,0,0,0]});
   await reach(async()=>(await stats()).starts>0,'actual native oscillator');
   const buses=await audio();assert(buses.length&&buses.every(([ch,v])=>ch==='sfx'&&Math.abs(v-.43)<1e-5));
   await shot('putt-full-clear');
   await page.reload({waitUntil:'domcontentloaded'});await screen();await host.focus();
   await press(16);await want('scene','select');await press(2);await want('stage',1);await press(16);await want('hole',1);
   assert.equal((await save()).unlocked,2);
   const started=(await stats()).starts;
   await page.locator('#mute').click();await host.focus();
   await play(14,3);await want('phase',1);assert.equal((await stats()).starts,started);
   assert.equal((await save()).unlocked,3);await shot('putt-next-hole-persisted-muted');
   await host.locator('header button').click();await advance(34);
   assert.equal(await page.locator('#library').evaluate(e=>document.activeElement===e),true);
  }else{
   await want('scene','green');await want('phase',0);await want('limit',840);assert.equal(await save(),null);
   if(mode==='miss'){
    await play(4,3);await want('strokes',1);await want('cups',0);
    assert.equal((await stats()).on,0);await shot('putt-genuine-miss');
    await advance(30000);await want('phase',3);await cap(labels.deadline);
    assert.deepEqual((await stats()).end,[false]);assert.equal((await stats()).on,0);
   }else if(mode==='strokes'){
    for(let x=0;x<7;x++){
     // Let the next real cabinet RAF consume each hold before sending its release.
     const release=await hold(32);await want('retees',x+1);await release();await advance(120);
    }
    await want('phase',2);await want('strokes',7);await cap(labels.noShots);
    assert.equal((await stats()).on,0);assert.deepEqual((await stats()).end,[false]);await shot('putt-stroke-limit');
   }else{
    await play(0,3);await want('cups',1);assert.equal((await stats()).on,1);
    await want('hole',1);await shot('putt-trial-second-hole');
    if(mode==='clear'){
     await play(14,3);await want('phase',1);await want('cups',2);
     assert.deepEqual((await stats()).end,[true]);assert.equal((await stats()).scores.length,1);await cap(labels.won);
     assert((await audio()).every(([ch,v])=>ch==='sfx'&&v>0));await shot('putt-trial-clear');
    }else{
     await advance(30000);await want('phase',3);await cap(labels.deadline);
     await want('cups',1);assert.deepEqual((await stats()).end,[false]);await shot('putt-qualified-time');
    }
   }
   assert.equal(await save(),null,'short play cannot overwrite full progress');
  }
  assert.deepEqual(errs,[]);assert(requests.some(x=>x.endsWith(base+'arcade/moonlight-mini-putt/core.wasm')));
  assert(requests.every(x=>x.startsWith(site+'/')));
  await cdp?.detach();await page.close();
  console.log('PASS Moonlight Mini-Putt',width,height,touch?'actual CDP touch':'actual keyboard',mode);
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));await rm(scratch,{recursive:true,force:true});}
