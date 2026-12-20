import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const base='/math-rogue/', id='german-whist-lantern-library';
const save='learning-rogue:german-whist-lantern-library:v1';
const temp=await mkdtemp(join(tmpdir(),'whist-browser-')), dir='public/arcade/'+id+'/';
const output=process.env.WHIST_BROWSER_PROOF; if(output)await mkdir(output,{recursive:true});
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {GermanWhistLanternLibrary} from './src/mini-games/after-school-rush/pocket/german-whist-lantern-library/GermanWhistLanternLibrary';
 import {whistHasFullKana} from './src/mini-games/after-school-rush/pocket/german-whist-lantern-library/whistVisual';
 const trial=new URLSearchParams(location.search).has('trial');
 window.signals={kana:whistHasFullKana(),started:0,result:[],score:[],effects:0};
 const start=OscillatorNode.prototype.start;
 Object.defineProperty(OscillatorNode.prototype,'start',{configurable:true,value:function(...args){window.signals.effects++;return start.apply(this,args);}});
 function Game(){
  const [english,locale]=useState(false),[muted,setMute]=useState(false),[locked,freeze]=useState(false);
  return <><main><GermanWhistLanternLibrary embedded={trial} paused={locked} languageMode={english?'ENGLISH':'HIRAGANA'} palette="pocket"
    getSfxLevel={()=>muted?0:.66} onPlayable={()=>window.signals.started++} onScore={x=>window.signals.score.push(x)} onTrialEnd={trial?win=>window.signals.result.push(win):undefined}/></main>
    {!trial&&<aside><button onClick={()=>locale(!english)} data-locale>EN</button><button onClick={()=>setMute(!muted)} data-mute>MUTE</button></aside>}
    {trial&&<aside><button onClick={()=>freeze(!locked)} data-freeze>PAUSE</button></aside>}</>;
 }
 createRoot(document.querySelector('#root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:join(temp,'entry.mjs'),platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes={};
for(const [f,t] of [['entry.mjs','text/javascript'],['entry.css','text/css']])routes[base+f]={file:join(temp,f),type:t};
for(const f of ['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'])routes[base+'arcade/'+id+'/'+f]={file:dir+f,type:f.endsWith('.wasm')?'application/wasm':'text/plain'};
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname===base){
  res.setHeader('content-type','text/html');res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{width:100%;height:100%;overflow:hidden;margin:0;background:#161d28}main{height:100%;display:grid;align-items:center}aside{position:fixed;bottom:0;right:0;display:flex;gap:4px}.arduboy-device{max-height:100%;}</style><link rel="stylesheet" href="entry.css"><div id="root"></div><script type="module" src="entry.mjs"></script>');
  return;
 }
 try{const r=routes[pathname];assert(r);res.setHeader('content-type',r.type);res.end(await readFile(r.file));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const fullPath=[12,7,5,4,2,10,4,4,11,0,2,4,9,8,5,5,0,1,6,2,2,2,2,2,0,0];
const briefPaths={win:[1,2,1,0,0],loss:[0,2,2,0,0]};
const K={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
let browser;
try{
 browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const cases=[
  [1280,800,false,'full'],[390,844,true,'full-opening'],[568,320,true,'win'],[320,568,true,'loss'],[844,390,false,'paused'],
 ];
 for(const [width,height,touch,mode] of cases){
  const trial=mode==='win'||mode==='loss'||mode==='paused';
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
  try{
   const p=await ctx.newPage();p.setDefaultTimeout(10000);
   const errors=[],loaded=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.url().endsWith('core.wasm'))loaded.push([new URL(r.url()).pathname,r.status()]);});
   const cdp=touch?await ctx.newCDPSession(p):null;
   await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
   await p.clock.pauseAt(new Date('2026-12-01T00:00:05Z'));
   await p.goto(origin+base+(trial?'?trial=1':''),{waitUntil:'domcontentloaded'});
   const host=p.locator('.german-whist-lantern-library'), lcd=host.locator('canvas');
   const a=k=>host.getAttribute('data-whist-'+k), n=async k=>Number(await a(k)); 
   async function until(cb,label,max=145){for(let i=0;i<max;i++){if(await cb())return;await p.clock.runFor(26);if(i%16===0)await new Promise(r=>setTimeout(r,0));}throw Error('Never reached '+label+' in '+mode);}
   const activity=()=>p.evaluate(()=>window.signals);
   const pixels=()=>lcd.evaluate(el=>el.toDataURL());
   const shot=async name=>{if(output)await p.screenshot({path:join(output,name+'-'+width+'x'+height+'.png')});};
   async function press(value){
    if(cdp){
     const key=host.locator('[data-whist-control="'+value+'"]');const b=await key.boundingBox();
     assert(b&&b.width>=43.5&&b.height>=43.5,'44px control at '+width+' '+value);
     assert(await key.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'control is exposed');
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
     await p.clock.runFor(67);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
     await p.keyboard.down(K[value]);await p.clock.runFor(67);await p.keyboard.up(K[value]);
    }
    await p.clock.runFor(72);
   }
   await until(async()=>await a('ready')==='true'&&!!(await a('scene')),'cabinet ready');
   assert((await activity()).kana,'all Japanese glyphs actually defined in LCD');
   assert.deepEqual(loaded,[[base+'arcade/'+id+'/core.wasm',200]]);
   assert.deepEqual(await lcd.evaluate(e=>[e.width,e.height]),[128,64]);
   const ap=await lcd.evaluate(e=>{const r=e.getBoundingClientRect();return [r.width,r.height]});assert(Math.abs(ap[0]/ap[1]-2)<.06,JSON.stringify(ap));
   if(!trial){
    assert.equal(await a('scene'),'cover');await shot('cover');
    for(const name of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
     const link=host.locator('a[href$="'+name+'"]');assert.equal(await link.count(),1);
     assert.equal((await ctx.request.get(await link.getAttribute('href'))).status(),200);
    }
    const kana=await pixels();await p.locator('[data-locale]').click();await p.clock.runFor(140);assert.notEqual(await pixels(),kana,'English redraws real pixels');
    assert((await host.locator('figcaption').innerText()).startsWith('Play a careful'));
    await p.locator('[data-locale]').click();await p.clock.runFor(140);assert.equal(await pixels(),kana);
    await host.focus();await press(16);await until(async()=>await a('scene')==='select','table select');
    await press(2);assert.equal(await n('stage'),0,'second table locked initially');
    await press(16);await until(async()=>await n('stock')===26&&await a('scene')==='table','full authored table');
    assert.equal(await n('cards'),13);await shot('draft');
    await press(8);assert.equal(await n('cursor'),4,'Down jumps instead of scrolling the page');
    await press(4);assert.equal(await n('cursor'),0);
    await press(64);assert.equal(await a('stop'),'true');
    await press(16);assert.equal(await n('committed'),0);
    await press(64);assert.equal(await a('stop'),'false');
    await press(32);assert((await host.locator('figcaption').innerText()).includes('おなじ しるし'));await press(16);assert.equal(await n('committed'),0);await press(32);
   }
   if(mode==='paused'){
    await p.locator('[data-freeze]').click();await p.clock.runFor(150);
    await host.focus();await press(16);await press(2);
    assert.equal(await n('committed'),0);assert.equal((await activity()).started,0);
    await p.locator('[data-freeze]').click();await host.focus();await press(32);assert.equal(await a('help'),'true');
    await press(32);await press(16);assert.equal(await n('committed'),1);assert.equal((await activity()).started,0);
   }else{
    if(trial){assert.equal(await n('stock'),4);assert.equal(await n('cards'),3);}
    const itinerary=trial?briefPaths[mode]:mode==='full'?fullPath:fullPath.slice(0,3);
    let rejection=0;
    for(const [turn,index] of itinerary.entries()){
     const before=await n('committed');
     const legal=await a('valid');assert.equal(legal[index],'1','verified scripted normal control path');
     const illegal=legal.indexOf('0');
     const select=async i=>{for(let x=0;x<26&&await n('cursor')!==i;x++){
      const c=await n('cursor');await press(i-c>=4?8:c-i>=4?4:i>c?2:1);
     }assert.equal(await n('cursor'),i);};
     if(illegal>=0&&!rejection){
      await select(illegal);await press(16);assert.equal(await n('committed'),before);assert.equal(await n('note'),5);
      assert(await host.locator('figcaption').evaluate(e=>e.innerText.includes('おなじ しるし')));rejection++;
     }
     await select(index);await press(16);
     await until(async()=>await n('committed')===before+1,'legal A');
     assert.equal(await n('phase'),1);assert.equal(await n('player')+await n('rival'),Math.max(0,turn-(trial?1:12)));
     if(turn===0||turn===(trial?2:13))await shot(turn===0?'first-reveal':'first-scoring');
     if(turn+1<itinerary.length && turn<(trial?2:13))assert.equal((await activity()).started,0,'draft and previews do not qualify');
     await press(16);
    }
    if(mode!=='full-opening'){
     const won=mode!=='loss';assert.equal(await n('phase'),won?2:3);
     assert.deepEqual((await activity()).result,trial?[won]:[]);
     assert.equal((await activity()).started,1);
     assert.equal((await activity()).score.length,won?1:0);
     await shot(won?'victory':'loss');
    }
    if(mode==='full'){
     assert(rejection>0,'exact full keyboard path visits a mandatory-follow rejection');
     assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),save),{unlocked:2});
     await p.reload({waitUntil:'domcontentloaded'});await until(async()=>await a('scene')==='cover'&&await a('ready')==='true','persisted cover');
     await host.focus();await press(16);await until(async()=>await a('scene')==='select','table shelf after reload');
     await press(2);assert.equal(await n('stage'),1);await press(16);
     assert.equal(await n('lead'),1,'alternating full opening lead in new authored deal');
    }
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',mode,width,height,touch?'actual touch':'keyboard','WASM cabinet; input, phase, artwork, credits and state checked');
  }finally{await ctx.close();}
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(temp,{recursive:true,force:true});}
