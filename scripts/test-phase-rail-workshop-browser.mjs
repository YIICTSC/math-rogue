import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {phaseRailDriver,phaseKeys,phaseRailSave} from './fixtures/phase-rail-workshop-driver.mjs';
const out=process.env.PHASE_PROOF,scratch=await mkdtemp(join(tmpdir(),'phase-rail-'));
const base='/math-rogue/',bundle=join(scratch,'rails.mjs'),assets='public/arcade/phase-rail-workshop/',store='learning-rogue:phase-rail-workshop:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {PhaseRailWorkshop} from './src/mini-games/after-school-rush/pocket/phase-rail-workshop/PhaseRailWorkshop';
 import {allPhaseKana} from './src/mini-games/after-school-rush/pocket/phase-rail-workshop/phaseVisual';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const qp=new URLSearchParams(location.search),trial=qp.has('trial');
 window.stats={kana:allPhaseKana(),qualified:0,results:[],scores:[],back:0,tones:0,buses:[]};
 const start=OscillatorNode.prototype.start, connect=AudioNode.prototype.connect;
 OscillatorNode.prototype.start=function(){window.stats.tones++;return start.apply(this,arguments);};
 AudioNode.prototype.connect=function(other){if(this instanceof GainNode&&other instanceof AudioDestinationNode)window.stats.buses.push(this);return connect.apply(this,arguments);};
 let level=.42;const scope=new PocketNativeAudio(()=>({sfx:level,bgm:0}));scope.setAudible(true,false);
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,freeze]=useState(false);
 return <PocketNativeAudioContext.Provider value={scope}>
 <div id="fixture" style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="mute" onClick={()=>{level=level?0:.42;scope.refresh();}}>MUTE</button>
 <button id="freeze" onClick={()=>freeze(!paused)}>FREEZE</button>
 </div><PhaseRailWorkshop embedded={trial} paused={paused} palette={palette} languageMode={language} onBack={()=>{window.stats.back++;document.getElementById('locale').focus();}}
 onPlayable={()=>window.stats.qualified++} onTrialEnd={trial?won=>window.stats.results.push(won):undefined}
 onScore={n=>window.stats.scores.push(n)} getSfxLevel={()=>level}/></PocketNativeAudioContext.Provider>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'rails.mjs',[bundle,'text/javascript']],[base+'rails.css',[join(scratch,'rails.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/phase-rail-workshop/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===base){res.setHeader('content-type','text/html');res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#181824}</style><link rel="stylesheet" href="rails.css"><div id="root"></div><script type="module" src="rails.mjs"></script>');return;}
 const file=routes.get(url.pathname);
 try{if(!file)throw Error('missing');res.setHeader('Content-Type',file[1]);res.end(await readFile(file[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(out)await mkdir(out,{recursive:true});
 const address='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const cases=[[1280,800,false,'full'],[844,390,true,'full'],[390,844,true,'clear'],[568,320,true,'partial'],[320,568,true,'switch-only'],[414,896,true,'falls']];
 for(const [width,height,touch,type] of cases){
  const trial=type!=='full';
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});page.setDefaultTimeout(9000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  const url=address+base+(trial?'?trial=1':'');await page.goto(url,{waitUntil:'domcontentloaded'});
  const host=page.locator('.phase-rail-workshop'),lcd=host.locator('canvas');await host.waitFor();
  const advance=ms=>page.clock.runFor(ms);
  const reach=async(pred,what,count=150)=>{for(let i=0;i<count;i++){if(await pred())return;await advance(24);}throw Error(what+' '+width+'×'+height+' '+await host.evaluate(e=>JSON.stringify({...e.dataset})));};
  const stat=()=>page.evaluate(()=>({kana:window.stats.kana,qualified:window.stats.qualified,results:window.stats.results,scores:window.stats.scores,back:window.stats.back,tones:window.stats.tones,buses:window.stats.buses.map(n=>n.gain.value)}));
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),phaseRailSave);
  const shot=async name=>{if(out)await page.screenshot({path:join(out,name+'-'+width+'x'+height+'.png'),style:'#fixture { visibility:hidden }'});};
  async function hold(mask){
   const bits=Object.keys(phaseKeys).map(Number).filter(n=>mask&n);
   if(!touch){for(const n of bits)await page.keyboard.down(phaseKeys[n]);return async()=>{for(const n of bits.toReversed())await page.keyboard.up(phaseKeys[n]);};}
   const points=[];
   for(const n of bits){const el=host.locator('[data-ph-control="'+n+'"]'),r=await el.boundingBox();
    assert(r&&r.width>=44&&r.height>=44,'target '+n+' @'+width);
    assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}));
    points.push({x:r.x+r.width/2,y:r.y+r.height/2,id:n});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const d=phaseRailDriver({host,hold,advance,reach});
  const label=(s)=>reach(async()=>await host.locator('figcaption').innerText()===s,'caption '+s);
  async function start(room=0){
   await reach(()=>host.locator('[data-ph-control="16"]').isEnabled(),'native core');
   await host.focus();await d.want('scene','cover');await d.press(16);await d.want('scene','select');
   for(let i=0;i<room;i++){await d.press(2);await d.want('stage',i+1);}
   const release=await hold(16);
   await advance(560);await d.want('scene','rails');await d.want('phase',0);
   await d.want('x',32);await d.want('jumps',0);
   await release();await advance(95);
  }
  await reach(()=>host.locator('[data-ph-control="16"]').isEnabled(),'native core');
  await d.want('scene',trial?'rails':'cover');
  const r=await lcd.boundingBox();assert(r&&Math.abs(r.width/r.height-2)<.02);if(width>height)assert(Math.abs(r.x+r.width/2-width/2)<2.5,'LCD horizontal center');
  assert.deepEqual(await host.locator('[data-ph-control="16"],[data-ph-control="32"]').allTextContents(),['A','B']);
  assert((await stat()).kana,'all actual kana glyphs present');assert.equal(await save(),null);
  const pix=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(14,8,96,30).data).join(','));
  if(!trial){
   const orig=await pix();await page.locator('#locale').click();await advance(55);assert.notEqual(await pix(),orig);
   await page.locator('#locale').click();await advance(55);const col=await pix();await page.locator('#palette').click();await advance(55);assert.notEqual(await pix(),col);
   for(const file of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
    const a=host.locator('a[href$="'+file+'"]');assert.equal(await a.count(),1);
    assert.deepEqual(await(await page.request.get(address+await a.evaluate(e=>new URL(e.href).pathname))).body(),await readFile(assets+file));
   }
   await shot('phase-title');await start();await d.want('limit',0);
   await d.switchAt(0);await d.want('crossed',0);await d.press(32);await d.want('flags',0);
   assert.equal((await stat()).qualified,0);
   await d.finish();await d.want('crossed',3);assert((await d.num('jumps'))>=2);assert.equal((await save()).unlocked,2);
   assert((await stat()).scores[0]>=140);assert((await stat()).tones>0);assert((await stat()).buses.some(g=>Math.abs(g-.42)<.001));
   await shot('phase-first-clear');
   await host.locator('header button').click();assert.equal((await stat()).back,1);
   assert.equal(await page.locator('#locale').evaluate(e=>e===document.activeElement),true);
   await page.reload({waitUntil:'domcontentloaded'});await start(1);await d.want('stage',1);await d.want('room',2);
   await page.locator('#mute').click();await host.focus();await d.finish();
   assert((await stat()).buses.some(g=>g===0));assert((await stat()).tones>0,'muted native route still runs');
   assert.equal((await save()).unlocked,3);await shot('phase-resumed-next-room');
  }else{
   await host.focus();await d.want('phase',0);await d.want('limit',720);
   const timeout=async()=>{await advance(25200);await d.want('phase',3);await d.want('tick',720);await label('じかんぎれ。');};
   if(type==='switch-only'){
    await d.press(32);await d.want('denied',1);await d.switchAt(0);await d.want('crossed',0);assert.equal((await stat()).qualified,0);
    await shot('phase-switched-without-crossing');await timeout();assert.deepEqual((await stat()).results,[false]);
   }else if(type==='falls'){
    for(let i=0;i<3;i++)await d.fallOnce();await d.want('phase',2);await d.want('falls',3);await label('あしばから おちたよ。');
    assert.equal((await stat()).qualified,0);assert.deepEqual((await stat()).results,[false]);await shot('phase-actual-falls');
   }else{
    await d.one();await d.want('flags',1);await d.want('crossed',1);assert.equal((await stat()).qualified,1);
    if(type==='partial'){await timeout();assert.deepEqual((await stat()).results,[false]);}
    else{
     await d.finish();await d.want('crossed',3);assert.deepEqual((await stat()).results,[true]);await label('ふたつの はしを わたったよ！');
     await page.locator('#locale').click();await advance(60);await label('Both bridges crossed!');
    }
    await shot(type==='clear'?'phase-short-clear':'phase-qualified-time');
   }
   assert.equal(await save(),null,'short has no full save side effect');
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({width,height,type,stat:await stat()}));await page.close();
 }
}finally{await browser?.close();server.close();await rm(scratch,{recursive:true,force:true});}
