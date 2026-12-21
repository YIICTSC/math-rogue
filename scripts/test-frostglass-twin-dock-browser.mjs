import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {frostBoards as boards,frostDirections as directions} from './fixtures/frostglass-boards.mjs';
const proof=process.env.FROST_PROOF,scratch=await mkdtemp(join(tmpdir(),'frost-browser-'));
const root='/math-rogue/',folder='public/arcade/frostglass-twin-dock/',bundle=join(scratch,'frost.mjs');
const save='learning-rogue:frostglass-twin-dock:v1';
const fixture=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {FrostglassTwinDock} from './src/mini-games/after-school-rush/pocket/frostglass-twin-dock/FrostglassTwinDock';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), trial=q.has('trial');",
 "window.frost={found:0,outcomes:[],scores:[],notes:[],audible:true};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.frost.audible ? .43 : 0})), branches=[];",
 "const connect=AudioNode.prototype.connect, start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(target,...args){if(target instanceof AudioDestinationNode&&this instanceof GainNode)branches.push(this);return connect.call(this,target,...args);};",
 "OscillatorNode.prototype.start=function(...args){window.frost.notes.push({p:this.frequency.value,gains:branches.filter(b=>b.context===this.context).map(b=>b.gain.value)});return start.apply(this,args);};",
 "function Fixture(){",
 "const [locale,L]=useState('HIRAGANA'),[palette,I]=useState('pocket'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "const b=useRef(null);",
 "useLayoutEffect(()=>{if(b.current)b.current.focus();},[]);",
 "useLayoutEffect(()=>scope.setAudible(!pause),[pause]);",
 "return <><nav className='fixture-tools'><button id='lang' onClick={()=>L(locale==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button><button id='ink' onClick={()=>I(palette==='pocket'?'original':'pocket')}>INK</button><button id='freeze' onClick={()=>P(!pause)}>FREEZE</button><button id='cut' onClick={()=>{C(true);P(true);}}>HOST CUT</button><button id='se' onClick={()=>{window.frost.audible=!window.frost.audible;scope.refresh();}}>SE</button></nav>",
 "<div data-asr-full-player>{!trial&&<button id='return' data-asr-library-back ref={b}>Library</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><FrostglassTwinDock embedded={trial} paused={pause} languageMode={locale} palette={palette}",
 "hostOwnsDeadline={q.has('host')} hostTimedOut={cut} getSfxLevel={()=>window.frost.audible ? .43 : 0} onPlayable={()=>window.frost.found++}",
 "onTrialEnd={trial?win=>window.frost.outcomes.push(win):undefined} onScore={points=>window.frost.scores.push(points)}/></PocketNativeAudioContext.Provider></div></>;",
 "}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);"
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'frost.mjs',[bundle,'text/javascript']],[root+'frost.css',[join(scratch,'frost.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/frostglass-twin-dock/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const http=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');return res.end(
  '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b262e}#root{min-height:100dvh;display:grid;align-content:center}#return{position:absolute;top:0;left:0;z-index:2}.fixture-tools{position:absolute;top:0;right:0;z-index:2}</style><link rel="stylesheet" href="frost.css"><div id="root"></div><script type="module" src="frost.mjs"></script>');}
 try{const [name,mime]=paths.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(name));}catch{res.statusCode=404;res.end('Missing');}
});await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox']});
 const origin='http://127.0.0.1:'+http.address().port,url=origin+root;
 for(const [width,height,touch,kind] of [[1280,800,false,'full'],[844,390,true,'full-mute'],[390,844,true,'clear'],
  [568,320,true,'earned-timeout'],[320,568,true,'pass-through'],[414,896,true,'host-idle']]){
  const trial=!kind.startsWith('full'),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:04Z'));
  const link=url+(trial?'?trial=1':'')+(kind==='host-idle'?'&host=1':'');
  await page.goto(link,{waitUntil:'domcontentloaded'});
  const host=page.locator('.frostglass-twin-dock'),screen=host.locator('canvas'),caption=host.locator('figcaption');
  const data=()=>page.evaluate(()=>window.frost),read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),save);
  const att=k=>host.getAttribute('data-frost-'+k);
  const N=async k=>{const v=await att(k);assert.notEqual(v,null,kind+' actual attribute '+k);return +v;};
  const tick=ms=>page.clock.runFor(ms);
  const shot=async n=>{if(proof)await host.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+n+'.png')});};
  async function want(k,expected){
   for(let n=0;n<180;n++){if(await att(k)===String(expected))return;await tick(31);}
   assert.equal(await att(k),String(expected),kind+' actual '+k);
  }
  async function hit(k){
   const target=host.locator('[data-frost-control="'+k+'"]');const b=await target.boundingBox();
   assert(b&&b.width>=44&&b.height>=44,kind+' target ≥44px '+k);
   assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),kind+' target hit '+k);
   return b;
  }
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function hold(k){
   await host.focus();
   if(touch){const b=await hit(k);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   await page.keyboard.down(keys[k]);return ()=>page.keyboard.up(keys[k]);
  }
  async function tap(k){const lift=await hold(k);try{await tick(68);}finally{await lift();}await tick(72);}

  async function drive(path){
   for(const [t,d,to,reason] of path){
    if(await N('focus')!==t){await tap(32);await want('focus',t);}
    const old=await N('used');await tap(directions[d]);await want('used',old+1);
    await want('moving',0);await want(t?'b':'a',to);
    await want('cause',{edge:0,wall:0,other:1,brake:2}[reason]);
   }
  }
  await want('scene',trial?'board':'title');
  const box=await screen.boundingBox();assert(box&&box.width>=100&&Math.abs(box.width/(2*box.height)-1)<.025,'native 2:1 LCD');
  assert(box.x>=-1&&box.x+box.width<=width+1);if(width>height)assert(Math.abs(box.x+box.width/2-width/2)<1.5,'landscape centered');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!trial){
   assert(await page.locator('#return').evaluate(e=>e===document.activeElement),'shared Back remains focused');
   const b=await screen.evaluate(e=>e.toDataURL());await page.locator('#lang').click();await tick(110);
   assert.notEqual(await screen.evaluate(e=>e.toDataURL()),b,'actual LCD English changes');
   const en=await screen.evaluate(e=>e.toDataURL());await page.locator('#ink').click();await tick(100);
   assert.notEqual(await screen.evaluate(e=>e.toDataURL()),en,'actual palette changes');
   await page.locator('#lang').click();await tick(100);await shot('kana-title');
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const a=host.locator('a[href$="'+n+'"]');assert.equal(await a.count(),1);
    const r=await page.request.get(new URL(await a.getAttribute('href'),page.url()).href);assert.equal(r.status(),200);
    assert.deepEqual(await r.body(),await readFile(folder+n));
   }
   await tap(16);await want('scene','select');
   const lift=await hold(16);try{await tick(460);await want('scene','board');await want('used',0);await want('undo',0);}finally{await lift();}
   await tick(120);await want('used',0);await want('undo',0);
  }
  await shot('active-board');
  const plan=boards[trial?8:0].plan;
  if(kind==='full'){
   await page.keyboard.press('Escape');await want('pause',1);await tick(690);await want('used',0);await page.keyboard.press('x');await want('pause',0);await want('focus',0);
   await drive(plan);await want('phase',1);await want('docked',3);const saved=await read();
   assert.equal(saved.unlocked,2);assert(saved.best>300);assert.deepEqual((await data()).scores,[saved.best]);await shot('cleared-room');
   await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');await want('unlocked',2);
   await tap(16);await want('scene','select');await tap(2);await want('selection',1);
   await host.locator('[data-frost-control="16"]').focus();await page.keyboard.press('Enter');await want('stage',1);await want('a',9);
   assert.deepEqual(await read(),saved);await shot('saved-second-room');
  }else if(kind==='full-mute'){
   await drive(plan.slice(0,5));await want('docked',2);
   assert((await data()).notes.some(x=>x.gains.some(g=>Math.abs(g-.43)<.01)),'a real stop and completed dock use scoped gain');
   await page.locator('#se').click();const count=(await data()).notes.length;await drive(plan.slice(5,6));
   assert.equal((await data()).notes.length,count,'master mute silences actual rough stop');
   await page.locator('#se').click();const btn=host.getByRole('button',{name:'ゲームのおと',exact:true});await btn.click();assert.equal(await btn.getAttribute('aria-pressed'),'false');
   await drive(plan.slice(6));await want('docked',3);await want('phase',1);
   assert.equal((await data()).notes.length,count,'cabinet mute silences actual solved dock');
   await shot('both-mutes');
  }else if(kind==='clear'){
   await drive(plan.slice(0,2));assert.equal((await data()).found,0);
   await drive(plan.slice(2,4));await want('docked',2);assert.equal((await data()).found,1);
   await shot('first-true-dock');await drive(plan.slice(4));await want('phase',1);await want('docked',3);
   const d=await data();assert.deepEqual(d.outcomes,[true]);assert.equal(d.found,1);assert(d.scores[0]>300);
   assert.equal((await caption.innerText()).trim(),'2つとも そろった！');await shot('both-shapes-docked');
  }else if(kind==='earned-timeout'){
   await drive(plan.slice(0,4));await want('docked',2);await tick(23000);await want('phase',3);
   assert.equal((await data()).found,1);assert.deepEqual((await data()).outcomes,[false]);await shot('valid-first-and-timeout');
  }else if(kind==='pass-through'){
   await drive(plan.slice(0,1));await tap(2);await want('a',5);await want('moving',2);
   assert.equal((await data()).found,0);await want('verified',0);await shot('crossed-own-dock-not-qualified');
   await want('moving',0);await want('a',7);await want('docked',0);await tick(250);
   await tap(16);await want('a',2);await want('used',2);await want('undo',0);await want('verified',0);
   await tick(23000);await want('phase',3);assert.deepEqual((await data()).outcomes,[false]);assert.equal((await data()).found,0);
   assert.equal((await caption.innerText()).trim(),'じかんぎれ');await shot('undo-no-qualification');
  }else{
   await tick(23000);await want('phase',3);assert.equal((await data()).found,0);assert.deepEqual((await data()).outcomes,[]);
   await page.locator('#cut').click();await want('host-cut',1);assert.equal((await caption.innerText()).trim(),'じかんぎれ');await shot('host-cut-no-qualification');
  }
  if(trial)assert.equal(await read(),null);
  assert(requests.some(u=>u.endsWith('/arcade/frostglass-twin-dock/core.wasm'))&&requests.every(u=>u.startsWith(origin+'/')));
  assert.deepEqual(errors,[]);await cdp?.detach();await page.close();
  console.log('PASS Frostglass Twin Dock',width,height,touch?'real CDP touch':'actual keyboard',kind);
 }
}finally{
 await browser?.close();await new Promise(resolve=>http.close(resolve));await rm(scratch,{recursive:true,force:true});
}
