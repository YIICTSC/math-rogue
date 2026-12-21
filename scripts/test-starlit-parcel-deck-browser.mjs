import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {rooms,plan} from './fixtures/starlit-parcel-deck.mjs';
const work=await mkdtemp(join(tmpdir(),'starlit-parcel-proof-')),proof=process.env.PARCEL_PROOF;
const base='/math-rogue/',out=join(work,'runner.mjs'),folder='public/arcade/starlit-parcel-deck/';
const saveKey='learning-rogue:starlit-parcel-deck:v1';
const jsx=[
 "import React,{useRef,useLayoutEffect,useState} from 'react';",
 "import {createRoot} from 'react-dom/client';",
 "import {StarlitParcelDeck} from './src/mini-games/after-school-rush/pocket/starlit-parcel-deck/StarlitParcelDeck';",
 "import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';",
 "const q=new URLSearchParams(location.search),trial=q.has('trial');",
 "window.parcelProof={found:0,ends:[],points:[],voices:[],level:.41};",
 "const scope=new PocketNativeAudio(()=>({bgm:0,sfx:window.parcelProof.level})),nodes=[];",
 "const connect=AudioNode.prototype.connect,start=OscillatorNode.prototype.start;",
 "AudioNode.prototype.connect=function(dst,...a){if(this instanceof GainNode&&dst instanceof AudioDestinationNode)nodes.push(this);return connect.call(this,dst,...a);};",
 "OscillatorNode.prototype.start=function(...a){window.parcelProof.voices.push(nodes.filter(n=>n.context===this.context).map(n=>n.gain.value));return start.apply(this,a);};",
 "function App(){const b=useRef(null),[ja,J]=useState(true),[pocket,P]=useState(true),[paused,F]=useState(false),[cut,C]=useState(false);",
 "useLayoutEffect(()=>{b.current?.focus();},[]);useLayoutEffect(()=>{scope.setAudible(!paused&&!cut);},[paused,cut]);",
 "return <><div className='qa-tools'><button type='button' id='lang' onClick={()=>J(!ja)}>LANG</button><button type='button' id='ink' onClick={()=>P(!pocket)}>INK</button><button type='button' id='freeze' onClick={()=>F(!paused)}>STOP</button><button type='button' id='cut' onClick={()=>C(true)}>CUT</button></div>",
 "<div data-asr-full-player>{!trial&&<button type='button' id='back' ref={b} data-asr-library-back>Back</button>}",
 "<PocketNativeAudioContext.Provider value={scope}><StarlitParcelDeck embedded={trial} paused={paused} hostOwnsDeadline={q.has('external')} hostTimedOut={cut}",
 "palette={pocket?'pocket':'original'} languageMode={ja?'HIRAGANA':'ENGLISH'}",
 "onPlayable={()=>window.parcelProof.found++} onTrialEnd={trial?x=>window.parcelProof.ends.push(x):undefined} onScore={n=>window.parcelProof.points.push(n)} getSfxLevel={()=>window.parcelProof.level}/></PocketNativeAudioContext.Provider>",
 "</div></>;}",
 "createRoot(document.querySelector('#root')).render(<App/>);"
].join('\n');
await build({stdin:{contents:jsx,loader:'tsx',resolveDir:process.cwd()},outfile:out,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const map=new Map([[base+'runner.mjs',[out,'text/javascript']],[base+'runner.css',[join(work,'runner.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(n=>[base+'arcade/starlit-parcel-deck/'+n,[n==='core.wasm'&&process.env.PARCEL_TEMP_WASM||folder+n,n.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path===base){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#1c2130;color:white}#root{min-height:100dvh;display:grid;align-content:center}.qa-tools{position:absolute;top:0;right:0;z-index:3}#back{position:absolute;top:0;left:0;z-index:3}</style><link rel="stylesheet" href="runner.css"><div id="root"></div><script type="module" src="runner.mjs"></script>');}
 try{const [f,m]=map.get(path);res.setHeader('Content-Type',m);res.end(await readFile(f));}catch{res.statusCode=404;res.end('Missing');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(proof)await mkdir(proof,{recursive:true});
 browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const url='http://127.0.0.1:'+server.address().port+base;
 const scenarios=[[1280,800,false,'all-routes'],[844,390,true,'owned-mute'],[568,320,true,'short-clear'],
  [390,844,true,'dock-without-scans'],[320,568,true,'real-crash'],[414,896,true,'host-clock'],[932,430,true,'brake-and-dash']];
 for(const [width,height,touch,kind] of scenarios){
  const trial=!['all-routes','owned-mute'].includes(kind),page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-03T12:00:00Z')});await page.clock.pauseAt(new Date('2026-12-03T12:00:04Z'));
  const urlForTest=url+(trial?'?trial':'?full')+(kind==='host-clock'?'&external':'');
  await page.goto(urlForTest,{waitUntil:'domcontentloaded'});
  const g=page.locator('.starlit-parcel-deck'),canvas=g.locator('canvas');
  const data=()=>page.evaluate(()=>window.parcelProof);
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),saveKey);
  const attr=k=>g.getAttribute('data-starlit-'+k),n=async k=>+(await attr(k)??-1);
  const clock=ms=>page.clock.runFor(ms);
  async function want(k,v){for(let i=0;i<110;i++){if(await attr(k)===String(v))return;await clock(17);}assert.equal(await attr(k),String(v),kind+' '+k);}
  async function shot(label){if(proof)await g.screenshot({path:join(proof,kind+'-'+width+'x'+height+'-'+label+'.png')});}
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
  async function hit(k){
   const a=g.locator('[data-starlit-control="'+k+'"]'),b=await a.boundingBox();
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
  async function steps(mask,total){
   const till=await n('ticks')+total,lift=await hold(mask);
   try{
    if(total>1)await clock((total-1)*1000/30);
    for(let i=0;i<7&&await n('ticks')<till&&await n('phase')===0;i++)await clock(16);
    assert.equal(await n('ticks'),till,kind+' clock accuracy for input '+mask);
   }finally{await lift();}
  }
  async function route(r){
   const init=await n('ticks'),path=plan(r,init);
   for(let i=0;i<path.length;){let j=i+1;while(j<path.length&&path[j]===path[i])j++;await steps(path[i],j-i);i=j;}
  }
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
   await shot('kana-in-play');await route(rooms[0]);await want('phase',1);await want('cargo',3);
   assert.equal((await saved()).open,2);assert((await saved()).best>240);
   if(kind==='owned-mute'){assert.deepEqual((await data()).voices,[]);console.log('PASS true touch full route muted');}
   else{
    assert((await data()).voices.some(v=>v.some(n=>Math.abs(n-.41)<1e-5)),'real cart route speaks through only game-owned bus');
    await page.reload({waitUntil:'domcontentloaded'});await want('scene','title');
    await press(16);await want('scene','routes');await want('stage',1);
    for(let i=1;i<8;i++){
     await press(16);await want('scene','field');await want('stage',i);
     await route(rooms[i]);await want('phase',1);await want('cargo',3);
    }
    await press(16);await want('scene','complete');assert.equal((await saved()).open,8);await shot('all-eight');
   }
  }else if(kind==='short-clear'){
   await shot('short');await route(rooms[8]);await want('phase',1);await want('cargo',3);
   const d=await data();assert.deepEqual(d.ends,[true]);assert.equal(d.found,1);assert.deepEqual(d.voices,[]);assert.equal(await saved(),null);await shot('short-clear');
  }else if(kind==='dock-without-scans'){
   await route({...rooms[8],bays:[17,17]});await want('x',116);await want('phase',0);await want('cargo',0);assert.equal((await data()).found,0);
   await shot('dock-without-parcels');await clock(12500);await want('phase',3);assert.deepEqual((await data()).ends,[false]);
  }else if(kind==='real-crash'){
   const lift=await hold(2);try{await clock(4800);}finally{await lift();}
   await want('phase',2);assert.deepEqual((await data()).ends,[false]);assert.equal((await data()).found,0);await shot('real-traffic-impact');
  }else if(kind==='host-clock'){
   await clock(12_600);await want('phase',0);assert.deepEqual((await data()).ends,[]);await steps(2,6);await want('x',14);
   await page.locator('#cut').click();await clock(70);await want('phase',3);await want('cut',1);assert.equal((await data()).found,0);await shot('host-cut');
  }else{
   await steps(2|32|16,7);await want('x',8);await want('bursts',0);
   await steps(2|16,3);await want('x',17);await want('bursts',1);assert((await n('charge'))>0);
   const holdR=await hold(2);await steps(0,2); // The existing pointer remains held.
   await page.locator('#freeze').click();await clock(70);
   const before=await n('x');await clock(800);assert.equal(await n('x'),before);
   await holdR();await page.locator('#freeze').click();await clock(100);assert.equal(await n('x'),before,'no stale held direction on resume');
   await shot('brake-dash-freeze');
  }
  assert.deepEqual(errors,[]);await page.close();
  console.log('PASS',kind,width,height,Math.round(lcd.width),Math.round(lcd.height));
 }
}finally{await browser?.close();server.close();await rm(work,{recursive:true,force:true});}
