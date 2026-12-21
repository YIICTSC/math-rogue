import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const proof=process.env.ACORN_PROOF,scratch=await mkdtemp(join(tmpdir(),'acorn-browser-'));
const root='/math-rogue/',folder='public/arcade/acorn-loop-catcher/',bundle=join(scratch,'acorn.mjs');
const save='learning-rogue:acorn-loop-catcher:v1';
const fixture=[
 "import React,{useLayoutEffect,useRef,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {AcornLoopCatcher} from './src/mini-games/after-school-rush/pocket/acorn-loop-catcher/AcornLoopCatcher';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search), trial=q.has('trial');",
 "window.acorn={found:0,outcomes:[],scores:[],notes:[],audible:true};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.acorn.audible ? .43 : 0})), branches=[];",
 "const connect=AudioNode.prototype.connect, start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(target,...args){if(target instanceof AudioDestinationNode&&this instanceof GainNode)branches.push(this);return connect.call(this,target,...args);};",
 "OscillatorNode.prototype.start=function(...args){window.acorn.notes.push({p:this.frequency.value,gains:branches.filter(b=>b.context===this.context).map(b=>b.gain.value)});return start.apply(this,args);};",
 "function Fixture(){",
 "const [locale,L]=useState('HIRAGANA'),[palette,I]=useState('pocket'),[pause,P]=useState(false),[cut,C]=useState(false);",
 "const b=useRef(null);",
 "useLayoutEffect(()=>{if(b.current)b.current.focus();},[]);",
 "useLayoutEffect(()=>scope.setAudible(!pause),[pause]);",
 "return <><nav className='fixture-tools'><button id='lang' onClick={()=>L(locale==='HIRAGANA'?'ENGLISH':'HIRAGANA')}>LANG</button><button id='ink' onClick={()=>I(palette==='pocket'?'original':'pocket')}>INK</button><button id='freeze' onClick={()=>P(!pause)}>FREEZE</button><button id='cut' onClick={()=>{C(true);P(true);}}>HOST CUT</button><button id='se' onClick={()=>{window.acorn.audible=!window.acorn.audible;scope.refresh();}}>SE</button></nav>",
 "<div data-asr-full-player>{!trial&&<button id='return' data-asr-library-back ref={b}>Library</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><AcornLoopCatcher embedded={trial} paused={pause} languageMode={locale} palette={palette}",
 "hostOwnsDeadline={q.has('host')} hostTimedOut={cut} getSfxLevel={()=>window.acorn.audible ? .43 : 0} onPlayable={()=>window.acorn.found++}",
 "onTrialEnd={trial?win=>window.acorn.outcomes.push(win):undefined} onScore={points=>window.acorn.scores.push(points)}/></PocketNativeAudioContext.Provider></div></>;",
 "}",
 "createRoot(document.getElementById('root')).render(<Fixture/>);"
].join('\n');
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(root)},logLevel:'warning'});
const paths=new Map([[root+'acorn.mjs',[bundle,'text/javascript']],[root+'acorn.css',[join(scratch,'acorn.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[root+'arcade/acorn-loop-catcher/'+n,[folder+n,n.endsWith('.wasm')?'application/wasm':'text/plain']])]);
const http=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===root){res.setHeader('Content-Type','text/html');return res.end(
  '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1b262e}#root{min-height:100dvh;display:grid;align-content:center}#return{position:absolute;top:0;left:0;z-index:2}.fixture-tools{position:absolute;top:0;right:0;z-index:2}</style><link rel="stylesheet" href="acorn.css"><div id="root"></div><script type="module" src="acorn.mjs"></script>');}
 try{const [name,mime]=paths.get(path);res.setHeader('Content-Type',mime);res.end(await readFile(name));}catch{res.statusCode=404;res.end('Missing');}
});await new Promise(r=>http.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox']});
 const origin='http://127.0.0.1:'+http.address().port,url=origin+root;
 for(const [width,height,touch,kind] of [[1280,800,false,'full'],[844,390,true,'full-mute'],[390,844,true,'clear'],
  [568,320,true,'earned-timeout'],[320,568,true,'near-and-wrong'],[414,896,true,'host-idle']]){
  const trial=!kind.startsWith('full'),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:04Z'));
  const link=url+(trial?'?trial=1':'')+(kind==='host-idle'?'&host=1':'');
  await page.goto(link,{waitUntil:'domcontentloaded'});
  const host=page.locator('.acorn-loop-catcher'),screen=host.locator('canvas'),caption=host.locator('figcaption');
  const data=()=>page.evaluate(()=>window.acorn),read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),save);
  const att=k=>host.getAttribute('data-acorn-'+k);
  const N=async k=>{const v=await att(k);assert.notEqual(v,null,kind+' actual attribute '+k);return +v;};
  const tick=ms=>page.clock.runFor(ms);
  const shot=async n=>{if(proof)await host.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+n+'.png')});};
  async function want(k,expected){
   for(let n=0;n<180;n++){if(await att(k)===String(expected))return;await tick(31);}
   assert.equal(await att(k),String(expected),kind+' actual '+k);
  }
  async function hit(k){
   const target=host.locator('[data-acorn-control="'+k+'"]');const b=await target.boundingBox();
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


  async function align(target){
   for(let i=0;i<4;i++){
    const lane=await N('lane');if(lane===target)return;
    const step=(target-lane+8)%8>4?-1:1;
    await tap(step<0?1:2);await want('lane',(lane+step+8)%8);
   }
   await want('lane',target);
  }
  async function catchDrop(kind='correct',proofShot=false){
   const old=await N('caught'),wrong=await N('wrong'),missed=await N('missed');
   await align(await N('drop-lane'));
   const required=await N('drop-kind'),chosen=kind==='wrong'?1-required:required;
   if(await N('kind')!==chosen)await tap(32);
   await want('kind',chosen);
   const left=await N('left');
   if(left>9)await tick(Math.max(0,(left-10)*1000/30));
   await want('left',9);
   assert.equal(await N('caught'),old,'a correctly positioned basket before the seed lands does not give credit');
   if(kind==='closed'){
    await tick(380);await want('caught',old);await want('missed',missed+1);return;
   }
   const lift=await hold(16);try{await want('open',1);await want('caught',old);if(proofShot)await shot('open-before-contact');await tick(370);}finally{await lift();}
   await tick(82);
   if(kind==='wrong'){await want('wrong',wrong+1);await want('caught',old);}else await want('caught',old+1);
  }
  await want('scene',trial?'field':'title');
  const l=await screen.boundingBox();assert(l&&l.width>=100&&Math.abs(l.width/(2*l.height)-1)<.025,'native 2:1 LCD');
  assert(l.x>=-1&&l.x+l.width<=width+1);if(width>height)assert(Math.abs(l.x+l.width/2-width/2)<1.5,'landscape centered');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!trial){
   assert(await page.locator('#return').evaluate(e=>e===document.activeElement),'shared Back remains focused');
   const actual=await screen.evaluate(e=>e.toDataURL());await page.locator('#lang').click();await tick(110);
   assert.notEqual(await screen.evaluate(e=>e.toDataURL()),actual,'real kana/English LCD');
   const en=await screen.evaluate(e=>e.toDataURL());await page.locator('#ink').click();await tick(110);
   assert.notEqual(await screen.evaluate(e=>e.toDataURL()),en,'same controls with changed palette');
   await page.locator('#lang').click();await tick(110);await shot('kana-title');
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const a=host.locator('a[href$="'+n+'"]');assert.equal(await a.count(),1);
    const r=await page.request.get(new URL(await a.getAttribute('href'),page.url()).href);assert.equal(r.status(),200);
    assert.deepEqual(await r.body(),await readFile(folder+n));
   }
   await tap(16);await want('scene','select');const lift=await hold(16);
   try{await tick(460);await want('scene','field');await want('open',0);await want('power',10);}
   finally{await lift();}
   await tick(110);await want('open',0);await want('power',10);
  }
  await shot('active-carousel');
  if(kind==='full'){
   await page.keyboard.press('Escape');await want('pause',1);const t=await N('left');await tick(700);await want('left',t);
   await page.keyboard.press('x');await want('pause',0);await want('kind',0);
   await catchDrop('correct',true);await want('wrapped',1);
   for(let i=0;i<4;i++)await catchDrop();await want('phase',1);
   const current=await read();assert(current.best>550);assert.equal(current.unlocked,2);assert.deepEqual((await data()).scores,[current.best]);
   await shot('cleared-first');await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');await want('unlocked',2);
   await tap(16);await want('scene','select');await tap(2);await want('selection',1);
   await host.locator('[data-acorn-control="16"]').focus();await page.keyboard.press('Enter');await want('stage',1);await want('drop-lane',1);
   assert.deepEqual(await read(),current);await shot('saved-second-orchard');
  }else if(kind==='full-mute'){
   await catchDrop();assert((await data()).notes.some(x=>x.gains.some(g=>Math.abs(g-.43)<.01)),'a genuine catch uses the native scope');
   await page.locator('#se').click();const old=(await data()).notes.length;await catchDrop();
   assert.equal((await data()).notes.length,old,'global mute silences the actual next catch');
   await page.locator('#se').click();const mute=host.getByRole('button',{name:'ゲームのおと',exact:true});await mute.click();
   assert.equal(await mute.getAttribute('aria-pressed'),'false');await catchDrop();await catchDrop();await catchDrop();
   await want('phase',1);assert.equal((await data()).notes.length,old,'cabinet mute silences actual completion');
   await shot('local-and-master-mute');
  }else if(kind==='clear'){
   await catchDrop('correct',true);assert.equal((await data()).found,1);await want('wrapped',1);
   await catchDrop();await catchDrop();await want('phase',1);
   assert.deepEqual((await data()).outcomes,[true]);assert.equal((await data()).found,1);
   assert.equal((await caption.innerText()).trim(),'きのみ キャッチ！');await shot('three-true-catches');
  }else if(kind==='earned-timeout'){
   await catchDrop();assert.equal((await data()).found,1);await tick(23000);await want('phase',3);
   assert.deepEqual((await data()).outcomes,[false]);await shot('one-real-catch-before-deadline');
  }else if(kind==='near-and-wrong'){
   await catchDrop('closed');assert.equal((await data()).found,0);await shot('correct-shape-closed-no-catch');
   await catchDrop('wrong');await catchDrop('wrong');await want('phase',2);assert.equal((await data()).found,0);
   assert.deepEqual((await data()).outcomes,[false]);assert.equal((await caption.innerText()).trim(),'キャッチが たりない');await shot('wrong-shape-does-not-open');
  }else{
   await tick(23000);await want('phase',3);assert.deepEqual((await data()).outcomes,[]);assert.equal((await data()).found,0);
   await page.locator('#cut').click();await want('host-cut',1);assert.equal((await caption.innerText()).trim(),'じかんぎれ');await shot('idle-host-deadline');
  }
  if(trial)assert.equal(await read(),null);
  assert(requests.some(u=>u.endsWith('/arcade/acorn-loop-catcher/core.wasm'))&&requests.every(u=>u.startsWith(origin+'/')));
  assert.deepEqual(errors,[]);await cdp?.detach();await page.close();
  console.log('PASS Acorn Loop Catcher',width,height,touch?'real CDP touch':'actual keyboard',kind);
 }
}finally{
 await browser?.close();await new Promise(resolve=>http.close(resolve));await rm(scratch,{recursive:true,force:true});
}
