import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {lighthouseRoutes as routes} from './fixtures/lantern-circuit-routes.mjs';
const proof=process.env.LANTERN_PROOF,scratch=await mkdtemp(join(tmpdir(),'lantern-browser-'));
const root='/math-rogue/',folder='public/arcade/lantern-circuit/',bundle=join(scratch,'lantern.mjs');
const save='learning-rogue:lantern-circuit-courier:v1';
const fixture=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {LanternCircuitCourier} from './src/mini-games/after-school-rush/pocket/lantern-circuit/LanternCircuitCourier';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), trial=q.has('trial');",
 "window.lantern={found:0,outcomes:[],scores:[],notes:[],audible:true};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.lantern.audible ? .43 : 0})), branches=[];",
 "const connect=AudioNode.prototype.connect, start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(target,...args){if(target instanceof AudioDestinationNode&&this instanceof GainNode)branches.push(this);return connect.call(this,target,...args);};",
 "OscillatorNode.prototype.start=function(...args){window.lantern.notes.push({p:this.frequency.value,gains:branches.filter(b=>b.context===this.context).map(b=>b.gain.value)});return start.apply(this,args);};",
 "function Fixture(){",
 "const [locale,L]=useState('HIRAGANA'),[palette,I]=useState('pocket'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "const b=useRef(null);",
 "useLayoutEffect(()=>{if(b.current)b.current.focus();},[]);",
 "useLayoutEffect(()=>scope.setAudible(!pause),[pause]);",
 "return <><nav className='fixture-tools'><button id='lang' onClick={()=>L(locale==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button><button id='ink' onClick={()=>I(palette==='pocket'?'original':'pocket')}>INK</button><button id='freeze' onClick={()=>P(!pause)}>FREEZE</button><button id='cut' onClick={()=>{C(true);P(true);}}>HOST CUT</button><button id='se' onClick={()=>{window.lantern.audible=!window.lantern.audible;scope.refresh();}}>SE</button></nav>",
 "<div data-asr-full-player>{!trial&&<button id='return' data-asr-library-back ref={b}>Library</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><LanternCircuitCourier embedded={trial} paused={pause} languageMode={locale} palette={palette}",
 "hostOwnsDeadline={q.has('host')} hostTimedOut={cut} getSfxLevel={()=>window.lantern.audible ? .43 : 0} onPlayable={()=>window.lantern.found++}",
 "onTrialEnd={trial?win=>window.lantern.outcomes.push(win):undefined} onScore={points=>window.lantern.scores.push(points)}/></PocketNativeAudioContext.Provider></div></>;",
 "}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);"
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'lantern.mjs',[bundle,'text/javascript']],[root+'lantern.css',[join(scratch,'lantern.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/lantern-circuit/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const http=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');return res.end(
  '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b262e}#root{min-height:100dvh;display:grid;align-content:center}#return{position:absolute;top:0;left:0;z-index:2}.fixture-tools{position:absolute;top:0;right:0;z-index:2}</style><link rel="stylesheet" href="lantern.css"><div id="root"></div><script type="module" src="lantern.mjs"></script>');}
 try{const [name,mime]=paths.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(name));}catch{res.statusCode=404;res.end('Missing');}
});await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox']});
 const origin='http://127.0.0.1:'+http.address().port,url=origin+root;
 for(const [width,height,touch,kind] of [[1280,800,false,'full'],[844,390,true,'full-mute'],[390,844,true,'clear'],
  [568,320,true,'earned-timeout'],[320,568,true,'dry'],[414,896,true,'host-idle']]){
  const trial=!kind.startsWith('full'),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:04Z'));
  const link=url+(trial?'?trial=1':'')+(kind==='host-idle'?'&host=1':'');
  await page.goto(link,{waitUntil:'domcontentloaded'});
  const host=page.locator('.lantern-circuit'),screen=host.locator('canvas'),caption=host.locator('figcaption');
  const data=()=>page.evaluate(()=>window.lantern),read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),save);
  const att=k=>host.getAttribute('data-lantern-'+k);
  const N=async k=>{const v=await att(k);assert.notEqual(v,null,kind+' actual attribute '+k);return +v;};
  const tick=ms=>page.clock.runFor(ms);
  const shot=async n=>{if(proof)await host.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+n+'.png')});};
  async function want(k,expected){
   for(let n=0;n<180;n++){if(await att(k)===String(expected))return;await tick(31);}
   assert.equal(await att(k),String(expected),kind+' actual '+k);
  }
  async function hit(k){
   const target=host.locator('[data-lantern-control="'+k+'"]');const b=await target.boundingBox();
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
  async function path(actions){
   for(const [k,node] of actions){
    if(k===32){await want('node',node);const old=await N('done'),energy=await N('energy'),fee=await N('fee');assert(fee>0);
     await tap(32);assert.notEqual(await N('done'),old);await want('energy',energy-fee);
    }else{
     await tap(k===0?4:k===1?2:8);await want('choice',k);
     assert.equal(await N('to'+k),node);await tap(16);await want('node',node);
    }
   }
  }
  await want('scene',trial?'map':'title');
  const box=await screen.boundingBox();assert(box&&box.width>=100&&Math.abs(box.width/(2*box.height)-1)<.025,'native 2:1 LCD');
  assert(box.x>=-1&&box.x+box.width<=width+1);
  if(width>height)assert(Math.abs(box.x+box.width/2-width/2)<1.5,'landscape centered');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!trial){
   assert(await page.locator('#return').evaluate(e=>e===document.activeElement),'cabinet ready leaves shared Back focused');
   const b=await screen.evaluate(e=>e.toDataURL());await page.locator('#lang').click();await tick(110);
   assert.notEqual(await screen.evaluate(e=>e.toDataURL()),b,'actual LCD English changes');
   await page.locator('#lang').click();await tick(80);await shot('cover-kana');
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const a=host.locator('a[href$="'+n+'"]');assert.equal(await a.count(),1);
    const r=await page.request.get(new URL(await a.getAttribute('href'),page.url()).href);assert.equal(r.status(),200);assert.deepEqual(await r.body(),await readFile(folder+n));
   }
   await tap(16);await want('scene','select');
   const lift=await hold(16);try{await tick(460);await want('scene','map');await want('node',0);await want('moves',0);}finally{await lift();}
   await tick(120);await want('node',0);await want('moves',0);
  }
  await shot('active-route');
  if(kind==='full'){
   await page.keyboard.press('Escape');await want('pause',1);const t=await N('ticks');
   await tick(690);await want('ticks',t);await page.keyboard.press('x');await want('pause',0);
   await path(routes[0]);await want('phase',1);const saved=await read();assert.equal(saved.unlocked,2);assert(saved.best>390);
   assert.equal((await data()).found,0);assert.deepEqual((await data()).scores,[saved.best]);await shot('passed-first');
   await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');await want('unlocked',2);
   await tap(16);await want('scene','select');await tap(2);await want('selection',1);
   await host.locator('[data-lantern-control="16"]').focus();await page.keyboard.press('Enter');await want('stage',1);
   assert.deepEqual(await read(),saved);await shot('saved-next-route');
  }else if(kind==='full-mute'){
   await tap(16);await want('node',1);
   for(let n=0;n<18&&!(await data()).notes.some(x=>x.gains.some(g=>Math.abs(g-.43)<.01));n++)await tick(40);
   assert((await data()).notes.some(x=>x.gains.some(g=>Math.abs(g-.43)<.01)),'real refuel notifies scoped gain');
   await page.locator('#se').click();const count=(await data()).notes.length;
   await tap(16);await want('node',2);assert.equal((await data()).notes.length,count,'global mute prevents real travel note');
   await page.locator('#se').click();const btn=host.getByRole('button',{name:'ゲームのおと',exact:true});await btn.click();assert.equal(await btn.getAttribute('aria-pressed'),'false');
   await tap(16);await want('node',3);assert.equal((await data()).notes.length,count,'local mute prevents actual travel/refuel note');
   await btn.click();await tap(32);await want('done',4);assert((await data()).notes.length>count);
   await shot('mute-controls');assert.equal(await read(),null);
  }else if(kind==='clear'){
   await path(routes[8]);await want('phase',1);const d=await data();assert.deepEqual(d.outcomes,[true]);assert.equal(d.found,1);
   assert.equal((await caption.innerText()).trim(),'とうだいが ともった！');assert(d.scores[0]>260);
   await shot('verified-clear');
  }else if(kind==='earned-timeout'){
   await path(routes[8].slice(0,3));assert.equal((await data()).found,1);await tick(25000);await want('phase',3);
   assert.deepEqual((await data()).outcomes,[false]);await shot('valid-first-and-timeout');
  }else if(kind==='dry'){
   await tap(32);await want('reason',3);await want('done',0);await tap(16);await want('node',1);
   await tick(25000);await want('phase',3);assert.equal((await data()).found,0);assert.deepEqual((await data()).outcomes,[false]);
   assert.equal((await caption.innerText()).trim(),'じかんぎれ');await shot('dry-beacon-no-unlock');
  }else{
   await tick(25000);await want('phase',3);assert.equal((await data()).found,0);assert.deepEqual((await data()).outcomes,[]);
   await page.locator('#cut').click();await want('host-cut',1);assert.equal((await caption.innerText()).trim(),'じかんぎれ');await shot('host-over-no-unlock');
  }
  if(trial)assert.equal(await read(),null);
  assert(requests.some(u=>u.endsWith('/arcade/lantern-circuit/core.wasm'))&&requests.every(u=>u.startsWith(origin+'/')));
  assert.deepEqual(errors,[]);await cdp?.detach();await page.close();
  console.log('PASS Lantern Circuit',width,height,touch?'real CDP touch':'actual keyboard',kind);
 }
}finally{
 await browser?.close();await new Promise(resolve=>http.close(resolve));await rm(scratch,{recursive:true,force:true});
}
