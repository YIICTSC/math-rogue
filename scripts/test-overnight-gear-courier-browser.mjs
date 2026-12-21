import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {dawnDriver,dawnSave} from './fixtures/dawn-gear-courier-rush-driver.mjs';
const proof=process.env.DAWN_PROOF,scratch=await mkdtemp(join(tmpdir(),'dawn-browser-'));
const root='/math-rogue/',folder='public/arcade/overnight-gear-courier/',bundle=join(scratch,'dawn.mjs');
const save=dawnSave;
const fixture=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {DawnGearCourier} from './src/mini-games/after-school-rush/pocket/overnight-gear-courier/DawnGearCourier';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), trial=q.has('trial');",
 "window.dawn={found:0,outcomes:[],scores:[],notes:[],audible:true};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.dawn.audible ? .43 : 0})), branches=[];",
 "const connect=AudioNode.prototype.connect, start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(target,...args){if(target instanceof AudioDestinationNode&&this instanceof GainNode)branches.push(this);return connect.call(this,target,...args);};",
 "OscillatorNode.prototype.start=function(...args){window.dawn.notes.push({p:this.frequency.value,gains:branches.filter(b=>b.context===this.context).map(b=>b.gain.value)});return start.apply(this,args);};",
 "function Fixture(){",
 "const [locale,L]=useState('HIRAGANA'),[palette,I]=useState('pocket'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "const b=useRef(null);",
 "useLayoutEffect(()=>{if(b.current)b.current.focus();},[]);",
 "useLayoutEffect(()=>scope.setAudible(!pause),[pause]);",
 "return <><nav className='fixture-tools'><button id='lang' onClick={()=>L(locale==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button><button id='ink' onClick={()=>I(palette==='pocket'?'original':'pocket')}>INK</button><button id='freeze' onClick={()=>P(!pause)}>FREEZE</button><button id='cut' onClick={()=>{C(true);P(true);}}>HOST CUT</button><button id='se' onClick={()=>{window.dawn.audible=!window.dawn.audible;scope.refresh();}}>SE</button></nav>",
 "<div data-asr-full-player>{!trial&&<button id='return' data-asr-library-back ref={b}>Library</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><DawnGearCourier embedded={trial} paused={pause} languageMode={locale} palette={palette}",
 "hostOwnsDeadline={q.has('host')} hostTimedOut={cut} getSfxLevel={()=>window.dawn.audible ? .43 : 0} onPlayable={()=>window.dawn.found++}",
 "onTrialEnd={trial?win=>window.dawn.outcomes.push(win):undefined} onScore={points=>window.dawn.scores.push(points)}/></PocketNativeAudioContext.Provider></div></>;",
 "}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);"
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'dawn.mjs',[bundle,'text/javascript']],[root+'dawn.css',[join(scratch,'dawn.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/overnight-gear-courier/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const http=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');return res.end(
  '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b262e}#root{min-height:100dvh;display:grid;align-content:center}#return{position:absolute;top:0;left:0;z-index:2}.fixture-tools{position:absolute;top:0;right:0;z-index:2}</style><link rel="stylesheet" href="dawn.css"><div id="root"></div><script type="module" src="dawn.mjs"></script>');}
 try{const [name,mime]=paths.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(name));}catch{res.statusCode=404;res.end('Missing');}
});await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox']});
 const origin='http://127.0.0.1:'+http.address().port,url=origin+root;
 for(const [width,height,touch,kind] of [[1280,800,false,'full'],[844,390,true,'full-mute'],[390,844,true,'short-win'],
  [568,320,true,'earned-mistake'],[320,568,true,'wrong-gear'],[414,896,true,'idle-host']]){
  const trial=!kind.startsWith('full'),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:04Z'));
  await page.goto(url+(trial?'?trial=1':'')+(kind==='idle-host'?'&host=1':''),{waitUntil:'domcontentloaded'});
  const host=page.locator('.dawn-gear-courier'),screen=host.locator('canvas'),caption=host.locator('figcaption');
  const data=()=>page.evaluate(()=>window.dawn);
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),save);
  const shot=async name=>{if(proof)await host.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+name+'.png')});};
  const tick=ms=>page.clock.runFor(ms);
  async function reach(check,why){
   for(let i=0;i<220;i++){if(await check())return;await tick(31);}
   throw Error(kind+': '+why);
  }
  async function hit(n){
   const target=host.locator('[data-dawn-control="'+n+'"]'),box=await target.boundingBox();
   assert(box&&box.width>=44&&box.height>=44,kind+' requires target at least 44 by 44 '+n);
   assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),kind+' target hit '+n);
   return box;
  }
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function hold(mask){
   const buttons=[1,2,4,8,16,32].filter(n=>n&mask);
   if(touch){
    const points=[];for(const id of buttons){const b=await hit(id);points.push({id,x:b.x+b.width/2,y:b.y+b.height/2});}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   for(const k of buttons)await page.keyboard.down(keys[k]);
   return async()=>{for(const k of buttons.toReversed())await page.keyboard.up(keys[k]);};
  }
  const d=dawnDriver({host,hold,advance:tick,reach});
  async function key(n){await host.focus();await d.press(n);}
  const inspect=async()=>{
   const b=await screen.boundingBox();assert(b&&b.width>=100,'visible LCD');assert(Math.abs(b.width/b.height-2)<.04,'128×64 LCD keeps 2:1 without its bezel');
   assert(b.x>=-1&&b.x+b.width<=width+1,'screen cannot overflow width');
   if(width>height)assert(Math.abs(b.x+b.width/2-width/2)<1.5,'landscape LCD is centered');
   for(const id of [1,2,4,8,16,32])await hit(id);
   assert.deepEqual(await host.locator('[data-dawn-control="16"],[data-dawn-control="32"]').allTextContents(),['A','B']);
  };
  const pixel=()=>screen.evaluate(e=>e.toDataURL());
  await d.want('scene',trial?'road':'cover');await inspect();
  if(!trial){
   assert.equal(await page.locator('#return').evaluate(e=>e===document.activeElement),true,'opening core must leave shared Back focused');
   assert((await page.locator('#return').boundingBox()).x<width/2,'Back lives on the left');
   const kana=await pixel();await shot('kana-cover');
   await page.locator('#lang').click();await tick(90);assert.notEqual(await pixel(),kana,'English words inside the actual LCD');
   await shot('english-cover');await page.locator('#lang').click();await tick(50);
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const a=host.locator('a[href$="'+n+'"]');assert.equal(await a.count(),1);
    const r=await page.request.get(await a.getAttribute('href'));assert.equal(r.status(),200);
    assert.deepEqual(await r.body(),await readFile(folder+n));
   }
   await key(16);await d.want('scene','select');await d.want('unlocked',1);
   await host.focus();
   const releaseConfirm=await hold(16);
   try {
    await d.want('scene','road');await tick(450);
    await d.want('speed',0);await d.want('distance',0);
   } finally {await releaseConfirm();}
   await tick(130);await d.want('speed',0);await d.want('distance',0);
   await d.want('trial',0);await d.want('goal',3);
  }
  await host.focus();
  await shot('real-route');
  if(kind==='full'){
   const release=await hold(16);await tick(800);await release();await tick(65);assert(await d.n('speed')>20&&await d.n('distance')>0,'held accelerator physically moves');
   await page.keyboard.press('Escape');await d.want('pause',1);const stopped=await d.n('distance');await tick(700);await d.want('distance',stopped);
   await page.keyboard.press('x');await d.want('pause',0);
   await d.enter();await d.enter();await d.enter();await d.want('phase',1);
   assert.deepEqual(await read(),{unlocked:2,best:300,auto:false});assert.deepEqual((await data()).scores,[300]);
   assert.equal((await data()).found,0);await shot('verified-complete');
   await page.reload({waitUntil:'domcontentloaded'});await d.want('scene','cover');await d.want('unlocked',2);
   await key(16);await d.want('scene','select');await key(2);await d.want('selection',1);
   await key(4);await d.want('assist',1);
   await host.locator('[data-dawn-control="16"]').focus();await page.keyboard.press('Enter');
   await d.want('scene','road');await d.want('stage',1);await d.want('auto',1);
   const gas=await hold(16);try{await reach(async()=>await d.n('gear')>1,'actual assisted upshift');}finally{await gas();}
   await d.press(32,540,50);await d.want('gear',1);await d.want('speed',0);
   await shot('saved-next-route-assist');
  }else if(kind==='full-mute'){
   await key(4);await d.want('gear',2);
   await reach(async()=>(await data()).notes.some(x=>x.gains.some(g=>Math.abs(g-.43)<.01)),'audible game-owned gear note at selected master level');
   await page.locator('#se').click();let count=(await data()).notes.length;await key(8);await d.want('gear',1);
   assert.equal((await data()).notes.length,count,'master mute suppresses actual shift tone');await page.locator('#se').click();
   const sound=host.getByRole('button',{name:'ゲームのおと'});await sound.click();assert.equal(await sound.getAttribute('aria-pressed'),'false');
   count=(await data()).notes.length;await key(4);await d.want('gear',2);
   assert.equal((await data()).notes.length,count,'game-local mute suppresses actual shift tone');
   await sound.click();count=(await data()).notes.length;await key(8);await d.want('gear',1);
   await reach(async()=>(await data()).notes.length>count,'local unmute really restores gear tone');
   await shot('verified-mute-controls');assert.equal(await read(),null);
  }else if(kind==='short-win'){
   await d.enter();assert.equal((await data()).found,1);await shot('first-checkpoint');
   await d.enter();await d.want('phase',1);await tick(85);
   assert.equal((await data()).found,1);assert.deepEqual((await data()).outcomes,[true]);assert.deepEqual((await data()).scores,[200]);
   assert.equal((await caption.innerText()).trim(),'2かしょに とどいた！');assert.equal(await read(),null);await shot('genuine-short-clear');
  }else if(kind==='earned-mistake'){
   await d.enter();assert.equal((await data()).found,1);await d.enter({badLane:true});await tick(85);
   assert.deepEqual((await data()).outcomes,[false]);assert.equal((await data()).found,1);
   assert.equal((await caption.innerText()).trim(),'しゃせんが ちがった。');assert.equal(await read(),null);await shot('valid-first-then-wrong-lane');
  }else if(kind==='wrong-gear'){
   await d.enter({badGear:true});await tick(85);assert.equal((await data()).found,0);assert.deepEqual((await data()).outcomes,[false]);
   assert.equal((await caption.innerText()).trim(),'ギアが ちがった。');assert.equal(await read(),null);await shot('real-unqualified-wrong-gear');
  }else{
   await tick(24500);await d.want('phase',3);assert.equal(await d.n('distance'),0);assert.equal((await data()).found,0);
   assert.deepEqual((await data()).outcomes,[],'host owns the deadline and child must not mislabel it as a mistake');
   await page.locator('#cut').click();await d.want('host-cut',1);assert.equal((await caption.innerText()).trim(),'じかんぎれ。');
   assert.equal(await read(),null);await shot('idle-timeout-without-discovery');
  }
  assert(requests.some(u=>u.endsWith('/arcade/overnight-gear-courier/core.wasm'))&&requests.every(u=>u.startsWith(origin+'/')));
  assert.deepEqual(errors,[]);await cdp?.detach();await page.close();
  console.log('PASS Dawn Gear Courier',width,height,touch?'real CDP touch':'actual keyboard',kind);
 }
}finally{
 await browser?.close();await new Promise(resolve=>http.close(resolve));await rm(scratch,{recursive:true,force:true});
}
