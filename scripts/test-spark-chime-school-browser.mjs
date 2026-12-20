import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const route='/math-rogue/',slug='spark-chime-school',publicDir='public/arcade/'+slug+'/';
const tmp=await mkdtemp(join(tmpdir(),'spark-browser-')),output=process.env.SPARK_SCREEN;
if(output)await mkdir(output,{recursive:true});
await build({
 stdin:{contents:[
 "import React,{useState} from 'react'; import {createRoot} from 'react-dom/client';",
 "import {SparkChimeSchool} from './src/mini-games/after-school-rush/pocket/spark-chime-school/SparkChimeSchool';",
 "import {SPARK_SAVE} from './src/mini-games/after-school-rush/pocket/spark-chime-school/chimeCore';",
 "import {checkChimeKana} from './src/mini-games/after-school-rush/pocket/spark-chime-school/chimeVisual';",
 "const trial=new URLSearchParams(location.search).has('trial');",
 "window.spark={seen:0,results:[],score:[],notes:[],kana:checkChimeKana(),save:SPARK_SAVE};",
 "const original=OscillatorNode.prototype.start; OscillatorNode.prototype.start=function(...args){window.spark.notes.push(this.frequency.value);return original.apply(this,args);};",
 "function Game(){const [paused,setPause]=useState(false),[en,setEn]=useState(false),[mono,setMono]=useState(false);return <>",
 "<main><SparkChimeSchool languageMode={en?'ENGLISH':'HIRAGANA'} palette={mono?'original':'pocket'} embedded={trial} paused={paused}",
 "onPlayable={()=>window.spark.seen++} onTrialEnd={trial?ok=>window.spark.results.push(ok):undefined} onScore={n=>window.spark.score.push(n)}/></main>",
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

const cases=[[1280,800,false,'solo-full'],[390,844,true,'duel-touch'],[844,390,false,'duel-keyboard'],
 [568,320,true,'short-win'],[320,568,true,'short-idle'],[844,390,false,'short-early'],[414,896,true,'short-submitted-miss']];
let browser;
const one=[4,1,8],two=[16,2,32];
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 for(const [width,height,touch,mode] of cases){
  const short=mode.startsWith('short'),ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'});
  try{
   const p=await ctx.newPage(),errors=[],network=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().endsWith('core.wasm'))network.push([new URL(r.url()).pathname,r.status()]);});
   await p.clock.install({time:new Date('2026-12-20T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-20T00:00:03Z'));
   const url=origin+route+(short?'?trial=1':'');await p.goto(url,{waitUntil:'domcontentloaded'});
   const h=p.locator('.spark-chime-school'),lcd=h.locator('canvas'),cdp=touch?await ctx.newCDPSession(p):null,proof=()=>p.evaluate(()=>window.spark);
   const a=k=>h.getAttribute('data-spark-'+k),n=async k=>Number(await a(k)),snap=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),'learning-rogue:spark-chime-school:v1');
   const shot=async name=>{if(output)await p.screenshot({path:join(output,name+'-'+width+'x'+height+'.png')});};
   async function want(k,value,max=550){
    for(let i=0;i<max;i++){if(await a(k)===String(value))return;await p.clock.runFor(25);if(i%20===0)await new Promise(r=>setTimeout(r,0));}
    throw Error('Never '+k+'='+value+' current '+await a(k)+' for '+mode);
   }
   async function hold(mask){
    const bits=Object.keys(key).map(Number).filter(b=>mask&b);
    if(!cdp){for(const b of bits)await p.keyboard.down(key[b]);return async()=>{for(const b of bits.toReversed())await p.keyboard.up(key[b]);};}
    const points=[];
    for(const b of bits){
     const target=h.locator('[data-spark-control="'+b+'"]'),box=await target.boundingBox();
     assert(box&&box.width>0&&box.height>0);
     if(b<64)assert(box.width>=43.5&&box.height>=43.5,'physical touch target is large enough');
     assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'reachable buzzer or answer key');
     points.push({id:b,x:box.x+box.width/2,y:box.y+box.height/2});
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   async function tap(mask){const release=await hold(mask);await p.clock.runFor(54);await release();await p.clock.runFor(42);}
   async function answer(seat,index){
    await tap(seat===1?1:32);await want('owner',seat);await want('phase',3);await tap((seat===1?one:two)[index]);await want('phase',4);
   }
   await want('ready',true);await want('scene',short?'play':'cover');
   assert.deepEqual(network,[[route+'arcade/'+slug+'/core.wasm',200]]);assert((await proof()).kana,'LCD labels are entirely in the native kana glyphset');
   const g=await lcd.boundingBox();assert(g&&g.width>120&&g.height>60&&Math.abs(g.width/g.height-2)<.025);
   assert(g.x>=-1&&g.x+g.width<=width+1&&g.y>=-1&&g.y+g.height<=height+1,'complete pixel LCD fits the screen');
   if(short){
    assert.equal(await n('mode'),1);assert.equal(await n('length'),3);assert.equal(await snap(),null);
    if(mode==='short-win'){
     for(let i=0;i<3;i++){await want('q',i);await want('phase',1);await answer(1,(2*i+1)%3);}
     await want('phase',5);assert.equal(await n('p1'),3);assert.equal((await proof()).seen,1);assert.deepEqual((await proof()).results,[true]);await shot('trial-clear');
    }else{
     if(mode==='short-early'){
      const release=await hold(1);await want('phase',1);await p.clock.runFor(260);assert.equal(await n('owner'),-1);await release();
     }else if(mode==='short-submitted-miss'){
      await want('phase',1);await answer(1,0);assert.equal(await n('submits'),1);assert.equal(await n('p1'),0);
      await p.locator('[data-host]').click();await want('hostpause',1);const frozen=await n('ticks');
      await p.clock.runFor(650);assert.equal(await n('ticks'),frozen);
      await p.locator('[data-host]').click();await want('hostpause',0);
     }
     await want('phase',6);assert.equal((await proof()).seen,mode==='short-submitted-miss'?1:0);
     assert.deepEqual((await proof()).results,[false]);
    }
    assert.equal(await snap(),null,'short trial never writes the full notebook');
   }else{
    const links=await h.locator('footer a').evaluateAll(nodes=>nodes.map(e=>e.href));assert.equal(links.length,3);for(const uri of links)assert((await p.request.get(uri)).ok());
    await shot('buzzer-title');
    if(mode==='solo-full'){
     const old=await lcd.evaluate(c=>c.toDataURL());await p.locator('[data-lang]').click();await p.clock.runFor(68);
     assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),old);await p.locator('[data-lang]').click();
     await p.locator('[data-mono]').click();await p.clock.runFor(68);assert.notEqual(await lcd.evaluate(c=>c.toDataURL()),old);await p.locator('[data-mono]').click();
     await p.locator('[data-spark-pace]').click();await p.locator('[data-spark-volume]').fill('41');
     await p.locator('[data-spark-audio]').click();await h.focus();await tap(16);await want('scene','select');await tap(16);await want('scene','play');await want('wide',1);
     const empty=(await proof()).notes.length;
     for(let i=0;i<8;i++){
      await want('q',i);await want('phase',1);
      if(i===1){await tap(64);await want('halted',1);const old=await n('ticks');await p.clock.runFor(500);assert.equal(await n('ticks'),old);await tap(64);await want('halted',0);}
      await answer(1,i*2%3);
      if(i===2)await shot('solo-answer');
     }
     await want('phase',5);assert.equal(await n('p1'),8);assert.equal(await n('p2'),0);assert.equal(await n('submits'),8);assert.equal((await proof()).notes.length,empty);
     assert.deepEqual(await snap(),[8,0,0,0,0,0]);assert.deepEqual((await proof()).score,[800]);
     await p.reload({waitUntil:'domcontentloaded'});await want('scene','cover');await want('ready',true);assert.deepEqual(await snap(),[8,0,0,0,0,0]);
     assert.equal(await p.locator('[data-spark-volume]').inputValue(),'41');assert.equal(await p.locator('[data-spark-audio]').getAttribute('aria-pressed'),'false');
    }else{
     await h.focus();await tap(16);await want('scene','select');await tap(4);await want('local',1);await tap(16);await want('scene','play');await want('mode',2);await want('phase',1);
     const pair=await hold(1|32);await want('event',4);await p.clock.runFor(290);assert.equal(await n('owner'),-1);assert.equal(await n('qualified'),0);
     await pair();await p.clock.runFor(65);await tap(32);await want('owner',2);await want('phase',3);
     await tap(4);assert.equal(await n('submits'),0,'P1 controls cannot provide P2 choices');
     await tap(two[0]);await want('phase',4);assert.equal(await n('p2'),1);assert.equal(await n('p1'),0);
     await shot('duel-second-seat');
     await want('q',1);await want('phase',1);await answer(1,2);
     assert.equal(await n('p1'),1);assert.equal(await n('p2'),1);assert.equal(await n('submits'),2);
     if(mode==='duel-keyboard'){
      for(let i=2;i<8;i++){await want('q',i);await want('phase',1);await answer(i===4||i===7?1:2,i*2%3);}
      await want('phase',6);assert.equal(await n('p1'),3);assert.equal(await n('p2'),5);assert.equal(await n('submits'),8);
      await shot('duel-final');
     }
     assert.equal((await proof()).seen,1);assert.deepEqual((await proof()).score,[]);
     assert.equal(await snap(),null,'local player controls do not alter solo records');
    }
   }
   assert.deepEqual(errors,[]);console.log('PASS Spark Chime real '+mode+' '+width+'x'+height);
  }finally{await ctx.close();}
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
