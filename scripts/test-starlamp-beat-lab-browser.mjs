import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const route='/math-rogue/',slug='starlamp-beat-lab',publicDir='public/arcade/'+slug+'/';
const tmp=await mkdtemp(join(tmpdir(),'starlamp-browser-')),output=process.env.STARLAMP_SCREEN;
if(output)await mkdir(output,{recursive:true});
await build({
 stdin:{contents:[
 "import React,{useState} from 'react'; import {createRoot} from 'react-dom/client';",
 "import {StarlampBeatLab} from './src/mini-games/after-school-rush/pocket/starlamp-beat-lab/StarlampBeatLab';",
 "import {RHYTHM_SAVE} from './src/mini-games/after-school-rush/pocket/starlamp-beat-lab/beatCore';",
 "import {allBeatKana} from './src/mini-games/after-school-rush/pocket/starlamp-beat-lab/beatVisual';",
 "const trial=new URLSearchParams(location.search).has('trial');",
 "window.starlamp={seen:0,results:[],score:[],notes:[],kana:allBeatKana(),save:RHYTHM_SAVE};",
 "const original=OscillatorNode.prototype.start; OscillatorNode.prototype.start=function(...args){window.starlamp.notes.push(this.frequency.value);return original.apply(this,args);};",
 "function Game(){const [paused,setPause]=useState(false),[en,setEn]=useState(false),[mono,setMono]=useState(false);return <>",
 "<main><StarlampBeatLab languageMode={en?'ENGLISH':'HIRAGANA'} palette={mono?'original':'pocket'} embedded={trial} paused={paused}",
 "onPlayable={()=>window.starlamp.seen++} onTrialEnd={trial?ok=>window.starlamp.results.push(ok):undefined} onScore={n=>window.starlamp.score.push(n)}/></main>",
 "<aside>{!trial&&<><button data-lang onClick={()=>setEn(!en)}>EN</button><button data-mono onClick={()=>setMono(!mono)}>MONO</button></>}",
 "<button data-host onClick={()=>setPause(!paused)}>HOST</button></aside></>;}",
 "createRoot(document.getElementById('root')).render(<Game/>);"
 ].join('\n'),loader:'tsx',resolveDir:process.cwd()},
 bundle:true,format:'esm',platform:'browser',jsx:'automatic',outfile:join(tmp,'beat.mjs'),logLevel:'warning',define:{'import.meta.env.BASE_URL':JSON.stringify(route)}
});
const files=new Map([['beat.mjs',[join(tmp,'beat.mjs'),'text/javascript']],['beat.css',[join(tmp,'beat.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(name=>['arcade/'+slug+'/'+name,[publicDir+name,name.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://x').pathname;
 if(pathname===route){res.setHeader('content-type','text/html');res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;width:100%;margin:0;background:#1c2140;overflow:hidden}main{height:100%;display:grid;align-items:center}.arduboy-device{max-height:100%}aside{position:fixed;right:0;bottom:0;z-index:2}</style><link rel="stylesheet" href="beat.css"><div id="root"></div><script type="module" src="beat.mjs"></script></html>');return;}
 try{const f=files.get(pathname.slice(route.length));assert(f);res.setHeader('content-type',f[1]);res.end(await readFile(f[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const cases=[[1280,800,false,'full-lesson'],[390,844,true,'full-practice'],[844,390,true,'full-chords'],
 [568,320,true,'short-win'],[320,568,true,'short-idle'],[844,390,false,'short-wrong-early'],[414,896,true,'short-hit-pause']];
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 for(const [width,height,touch,mode] of cases){
  const short=mode.startsWith('short'),ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:mode==='full-chords'?'reduce':'no-preference'});
  try{
   const p=await ctx.newPage(),errors=[],network=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().endsWith('core.wasm'))network.push([new URL(r.url()).pathname,r.status()]);});
   if(mode==='full-chords')await p.addInitScript(()=>{if(!localStorage.getItem('learning-rogue:starlamp-beat:v1'))localStorage.setItem('learning-rogue:starlamp-beat:v1','{"unlocked":4,"best":2100}');});
   await p.clock.install({time:new Date('2026-12-20T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-20T00:00:03Z'));
   const url=origin+route+(short?'?trial=1':'');await p.goto(url,{waitUntil:'domcontentloaded'});
   const host=p.locator('.starlamp-beat-lab'),lcd=host.locator('canvas'),a=n=>host.getAttribute('data-beat-'+n),n=async k=>Number(await a(k));
   const proof=()=>p.evaluate(()=>window.starlamp),cdp=touch?await ctx.newCDPSession(p):null;
   const shot=async name=>{if(output)await p.screenshot({path:join(output,name+'-'+width+'x'+height+'.png')});};
   async function until(check,msg,max=270){
    for(let i=0;i<max;i++){if(await check())return;await p.clock.runFor(26);if(i%20===0)await new Promise(r=>setTimeout(r,0));}
    throw Error('Never '+msg+' / '+mode);
   }
   async function tap(mask,ms=49){
    const bits=Object.keys(key).map(Number).filter(b=>mask&b);
    if(cdp){
     const points=[];
     for(const b of bits){
      const button=host.locator('[data-beat-control="'+b+'"]'),z=await button.boundingBox();
      assert(z&&z.height>0&&z.width>0,'every physical input remains visible');
      if(b<64)assert(z.width>=43.5&&z.height>=43.5,'at least 44 CSS pixels for play controls');
      assert(await button.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'real touch target '+b+' '+mode);
      points.push({id:b,x:z.x+z.width/2,y:z.y+z.height/2});
     }
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});await p.clock.runFor(ms);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
     for(const b of bits)await p.keyboard.down(key[b]);await p.clock.runFor(ms);
     for(const b of bits.toReversed())await p.keyboard.up(key[b]);
    }
    await p.clock.runFor(41);
   }
   async function at(t){
    for(let i=0;i<20;i++){
     const d=t-await n('tick');if(d<=0)return;
     await p.clock.runFor(d>3?Math.max(1,Math.floor((d-2)*1000/60)):11);
    }
    throw Error('Native beat did not reach '+t);
   }
   async function visible(){
    const z=await a('visible');if(!z)return [];
    return z.split(';').map(e=>e.split(',').map(Number));
   }
   async function one(){
    const o=await visible();assert(o.length);
    const [time]=o[0], match=o.filter(a=>a[0]===time),mask=match.reduce((s,a)=>s|a[1],0), old=await n('hit');
    await at(time-1);await tap(mask,45);
    assert.equal(await n('hit'),old+match.length,'real beat input must count all lanes '+mask+' at '+time+' from '+old);
    return match.length;
   }
   async function all(firstShot=true){
    let stacks=0,save=firstShot;
    for(let i=0;i<85;i++){
     const live=await visible();if(live.length===0)break;
     stacks+=Number((await one())>1);
     if(save&&await n('hit')>=3){save=false;await shot('live-rhythm');}
    }
    await until(async()=>await n('phase')!==0,'finish real chart',100);return stacks;
   }
   await until(async()=>await a('ready')==='true'&&Boolean(await a('scene')),'load licensed scoped core');assert.deepEqual(network,[[route+'arcade/'+slug+'/core.wasm',200]]);
   assert((await proof()).kana,'actual LCD kana font covers the labels');
   const panel=await lcd.boundingBox();assert(panel&&panel.width>120&&panel.height>60&&Math.abs(panel.width/panel.height-2)<.025);
   assert(panel.x>=-1&&panel.y>=-1&&panel.x+panel.width<=width+1&&panel.y+panel.height<=height+1,'whole LCD visible');
   if(short){
    assert.equal(await a('scene'),'stage');assert.equal(await n('goal'),6);assert.equal(await n('count'),8);assert.equal(await n('mode'),1);
    if(mode==='short-win'){
     await all();assert.equal(await n('phase'),1);assert.equal(await n('hit'),8);assert.equal((await proof()).seen,1);
     assert.deepEqual((await proof()).results,[true]);await shot('trial-clear');
    }else{
     if(mode==='short-wrong-early'){
      const [[t,b]]=await visible();assert.equal(b,1);
      await at(t-23);await tap(1);assert.equal(await n('hit'),0);
      await at(t-1);await tap(32);assert.equal(await n('hit'),0);
     }else if(mode==='short-hit-pause'){
      await one();assert.equal((await proof()).seen,1);
      await p.locator('[data-host]').click();await p.clock.runFor(60);
      const stopped=await n('tick');await p.clock.runFor(720);assert.equal(await n('tick'),stopped);
      await p.locator('[data-host]').click();await p.clock.runFor(80);
      assert(await n('tick')>stopped);
     }
     await p.clock.runFor(8500);assert.equal(await n('phase'),2);assert.deepEqual((await proof()).results,[false]);
     assert.equal((await proof()).seen,mode==='short-hit-pause'?1:0);
    }
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),(await proof()).save),null);
   }else{
    assert.equal(await a('scene'),'cover');await shot('original-title');
    const links=await host.locator('footer a').evaluateAll(nodes=>nodes.map(a=>a.href));
    assert.equal(links.length,3);for(const uri of links)assert((await p.request.get(uri)).ok());
    const jp=await lcd.evaluate(c=>c.toDataURL());await p.locator('[data-lang]').click();await p.clock.runFor(65);
    assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),jp);
    await p.locator('[data-lang]').click();await p.locator('[data-mono]').click();await p.clock.runFor(54);
    assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),jp);
    await p.locator('[data-mono]').click();await host.focus();
    await tap(16);await until(async()=>await a('scene')==='select','open original track cards');await shot('track-selection');
    if(mode==='full-practice'){
     await tap(32);await until(async()=>await n('mode')===2&&await a('scene')==='stage','begin a separate practice');
     assert.equal(await n('count'),12);await all();
     assert.equal(await n('phase'),1);assert.equal(await n('hit'),12);
     assert.equal((await proof()).seen,0,'practice does not count as discovery');
     assert.equal(await p.evaluate(k=>localStorage.getItem(k),(await proof()).save),null);
     await tap(32);await until(async()=>await a('scene')==='select','leave practice');
    }else if(mode==='full-chords'){
     await until(async()=>await n('unlocked')===4,'fixture existing fourth-track access');
     await tap(2);await tap(2);await tap(2);assert.equal(await n('level'),3);await tap(16);
     await until(async()=>await a('scene')==='stage','start authored chord track');
     const chords=await all();assert(chords>4);assert.equal(await n('phase'),1);
    }else{
     await p.locator('[data-beat-wide-toggle]').click();assert.equal(await p.locator('[data-beat-wide-toggle]').getAttribute('aria-pressed'),'true');
     await p.locator('[data-beat-music]').click();await p.locator('[data-beat-effects]').click();
     assert.equal(await p.locator('[data-beat-music]').getAttribute('aria-pressed'),'false');assert.equal(await p.locator('[data-beat-effects]').getAttribute('aria-pressed'),'false');
     await p.locator('[data-beat-volume]').fill('45');await host.focus();await tap(16);
     await until(async()=>await a('scene')==='stage','wide real track');
     assert.equal(await n('wide'),13);const silent=(await proof()).notes.length;
     await one();assert.equal((await proof()).notes.length,silent,'muted music and SFX schedule no oscillators');
     await p.locator('[data-beat-music]').click();await p.locator('[data-beat-effects]').click();await host.focus();
     await new Promise(r=>setTimeout(r,120));await one();
     assert((await proof()).notes.length>silent,'own accompaniment and hit voices are real audible oscillator events');
     await tap(64);await until(async()=>await n('pause')===1,'local pause');
     const freeze=await n('tick');await p.clock.runFor(650);assert.equal(await n('tick'),freeze);
     await tap(64);await all();assert.equal(await n('phase'),1);assert.equal(await n('hit'),24);await shot('complete-notebook-track');
     const saved=(await proof()).save, score=await n('score');
     assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saved),{unlocked:2,best:score});
     await p.reload({waitUntil:'domcontentloaded'});await until(async()=>await a('scene')==='cover'&&await a('ready')==='true','reload persisted notebook');
     assert.equal(await n('unlocked'),2);await tap(16);await tap(2);assert.equal(await n('level'),1);
     assert.equal(await p.locator('[data-beat-volume]').inputValue(),'45');
    }
   }
   assert.deepEqual(errors,[]);console.log('PASS actual Starlamp controls '+mode+' '+width+'x'+height);
  }finally{await ctx.close();}
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
