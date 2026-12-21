import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {chalkDriver} from './fixtures/chalk-drift-rush-driver.mjs';
const work=await mkdtemp(join(tmpdir(),'chalk-proof-')),proof=process.env.CHALK_PROOF;
const base='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/chalk-drift-relay/';
const saveKey='learning-rogue:chalk-drift-relay:v1';
const jsx=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {ChalkDriftRelay} from './src/mini-games/after-school-rush/pocket/chalk-drift-relay/ChalkDriftRelay';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),trial=q.has('trial');",
 "window.chalkProof={found:0,ends:[],points:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.chalkProof.level})),nodes=[];",
 "const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return connect.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.chalkProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[pocket,P]=useState(true),[paused,F]=useState(false),[cut,C]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!paused&&!cut);},[paused,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>P(!pocket)}>INK</button><button type='button' id='freeze' onClick={()=>F(!paused)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!trial&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><ChalkDriftRelay embedded={trial} paused={paused} hostOwnsDeadline={q.has('external')} hostTimedOut={cut}",
 "palette={pocket?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'}",
 "onPlayable={()=>window.chalkProof.found++} onTrialEnd={trial?x=>window.chalkProof.ends.push(x):undefined} onScore={n=>window.chalkProof.points.push(n)} getSfxLevel={()=>window.chalkProof.level}/></PocketNativeAudioContext.Provider>",
 "</div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:jsx,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const map=new Map([[base+'runner.mjs',[out,'text/javascript']],[base+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[base+'arcade/chalk-drift-relay/'+n,[n==='core.wasm'&&process.env.CHALK_TEMP_WASM||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===base){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1c2130;color:white}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=map.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=user-gesture-required']});
 const url='http://127.0.0.1:'+server.address().port+base;
 const scenarios=[[1280,800,false,'all-routes'],[844,390,true,'owned-mute'],[568,320,true,'short-clear'],
  [390,844,true,'partial-route'],[320,568,true,'chalkless-loss'],[414,896,true,'host-clock'],[932,430,true,'pause-kart'],[412,915,true,'same-path-lift']];
 for(const [width,height,touch,kind] of scenarios){
  const trial=!['all-routes','owned-mute'].includes(kind),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T12:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T12:00:04Z'));
  const urlForTest=url+(trial?'?trial':'?full')+(kind==='host-clock'?'&external':'');
  await page.goto(urlForTest,{waitUntil:'domcontentloaded'});
  const g=page.locator('.chalk-drift-relay'),canvas=g.locator('canvas');
  const data=()=>page.evaluate(()=>window.chalkProof);
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const attr=k=>g.getAttribute('data-chalk-'+k),n=async k=>+(await attr(k)??-1);
  const clock=ms=>page.clock.runFor(ms);
  async function want(k,v){for(let i=0;i<110;i++){if(await attr(k)===String(v))return;await clock(17);}assert.equal(await attr(k),String(v),kind+' '+k);}
  async function shot(label){if(proof)await g.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+label+'.png')});}
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const a=g.locator('[data-chalk-control="'+k+'"]'),b=await a.boundingBox();
   assert(b&&b.width>=44&&b.height>=44&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,kind+' reachable 44px '+k);
   assert(await a.evaluate(e=>{const d=e.getBoundingClientRect();return e.contains(document.elementFromPoint(d.x+d.width/2,d.y+d.height/2));}),kind+' hit '+k);
   return b;
  }
  async function hold(mask){
   await g.focus();const buttons=Object.keys(key).map(Number).filter(k=>(mask&k)!==0);
   if(!buttons.length)return async()=>{};
   if(touch){
    const points=[];for(const k of buttons){const b=await hit(k);points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:k});}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   for(const k of buttons)await page.keyboard.down(key[k]);
   return async()=>{for(const k of buttons.reverse())await page.keyboard.up(key[k]);};
  }
  async function press(mask){const lift=await hold(mask);try{await clock(51);}finally{await lift();}await clock(18);}
  async function reach(test,label){for(let i=0;i<110;i++){if(await test())return;await clock(17);}assert.fail(label);}
  const d=chalkDriver({host:g,hold,reach,advance:clock});
  async function finish(room){await d.drive(room);await want('phase',1);}
  await want('scene',trial?'field':'title');
  const lcd=await canvas.boundingBox();assert(lcd&&lcd.width>=100&&Math.abs(lcd.width/lcd.height-2)<.02,kind+' true 2:1 LCD');
  assert(lcd.x>=0&&lcd.x+lcd.width<=width+1&&lcd.y>=0&&lcd.y+lcd.height<=height+1);
  if(width>height)assert(Math.abs(lcd.x+lcd.width/2-width/2)<1.5,kind+' horizontal center');
  for(const k of [1,2,4,8,16,32])await hit(k);
  if(!trial){
   assert(await page.locator('#back').evaluate(e=>e===document.activeElement),'host Back retains its focus');
   const jp=await canvas.evaluate(c=>c.toDataURL());await page.locator('#lang').click();await clock(70);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),jp,'kana and English redraw the actual LCD');
   const en=await canvas.evaluate(c=>c.toDataURL());await page.locator('#ink').click();await clock(70);
   assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),en,'monochrome alters actual art and preserves labels');
   await page.locator('#lang').click();await clock(70);await shot('kana-title');
   for(const file of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
    const href=await g.locator('a[href$="'+file+'"]').getAttribute('href');
    const r=await page.request.get(new URL(href,page.url()).href);assert.equal(r.status(),200);assert.deepEqual(await r.body(),await readFile(folder+file));
   }
   await press(16);await want('scene','routes');await press(16);await want('scene','field');await want('stage',0);
   if(kind==='owned-mute'){await page.getByRole('button',{name:'ゲームのおと'}).tap();}
   else await sleep(300);
   await shot('kana-in-play');await finish(0);await want('progress',5);
   assert.equal((await saved()).open,2);assert((await saved()).records[0]>0);const record=(await saved()).records[0];
   if(kind==='owned-mute'){
    assert.deepEqual((await data()).voices,[]);
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');
    assert.equal(await page.getByRole('button',{name:'ゲームのおと'}).getAttribute('aria-pressed'),'false');
    await press(16);await want('scene','routes');await want('stage',1);await press(16);await want('scene','field');
    await finish(1);assert.deepEqual((await data()).voices,[]);await page.evaluate(()=>{window.chalkProof.level=0;});
    await page.getByRole('button',{name:'ゲームのおと'}).tap();await press(16);await want('scene','field');await finish(2);
    assert.deepEqual((await data()).voices,[],'master mute still wins over cabinet toggle');
    console.log('PASS full touch, persistent local mute and independent master mute');
   }else{
    assert((await data()).voices.some(v=>v.some(n=>Math.abs(n-.41)<1e-5)),'real chalk events use the only game-owned bus');
    assert((await data()).voices.every(v=>v.length&&v.every(n=>Math.abs(n-.41)<1e-5)),'no direct audible audio outside scoped gate');
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');
    await press(16);await want('scene','routes');await want('stage',1);assert.equal((await saved()).records[0],record);
    for(let i=1;i<8;i++){
     await press(16);await want('scene','field');await want('stage',i);await finish(i);
    }
    await press(16);await want('scene','complete');assert.equal((await saved()).open,8);assert((await saved()).records.every(x=>x>0));await shot('eight-courses');
   }
  }else if(kind==='short-clear'){
   await shot('short');await finish(8);await want('progress',3);
   const d=await data();assert.deepEqual(d.ends,[true]);assert.equal(d.found,1);assert.deepEqual(d.voices,[]);assert.equal(await saved(),null);await shot('short-clear');
  }else if(kind==='partial-route'){
   await d.crossing(8,0);await want('progress',1);
   await clock(13_000);await want('phase',3);assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).found,0);await shot('one-flag-keeps-locked');
  }else if(kind==='chalkless-loss'){
   await d.crossing(8,0,true);await want('progress',0);await want('stock',1);
   await d.crossing(8,0,true);await want('phase',2);assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).found,0);await shot('chalkless-loss-refused');
  }else if(kind==='host-clock'){
   await clock(12_600);await want('phase',0);assert.deepEqual((await data()).ends,[]);await want('waiting',0);const y=await n('y');await d.held(4,240);assert((await n('y'))<y);
   await page.locator('#cut').click();await clock(70);await want('phase',3);await want('cut',1);assert.equal((await data()).found,0);await shot('host-cut');
  }else if(kind==='same-path-lift'){
   await d.crossing(8,0,true,()=>shot('actual-skid-before-chalk-release'));assert.equal(await n('last-band'),1);assert.equal(await n('last-trail'),0);
   assert.equal(await n('phase'),0);assert.equal(await n('stock'),1);assert.equal((await data()).found,0);
   await shot('valid-position-without-chalk');
   await finish(8);assert.deepEqual((await data()).ends,[true]);await shot('chalk-through-all-flags');
  }else{
   const prior=await n('y');await d.held(4,330);assert((await n('y'))<prior);
   await page.locator('#freeze').click();const before=await n('ticks'),position=await n('y'),head=Math.abs(await n('head'));await clock(900);assert.equal(await n('ticks'),before);assert.equal(await n('y'),position);
   await page.locator('#freeze').click();await clock(120);assert(Math.abs(await n('head'))<=head);assert((await n('ticks'))>before);await shot('pause-no-stale-steering');
  }
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',kind,width,height,Math.round(lcd.width),Math.round(lcd.height));
 }
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
