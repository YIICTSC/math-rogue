import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {solveLibrary,controlKey} from './fixtures/library-book-relay-driver.mjs';
const out=process.env.LIBRARY_PROOF,scratch=await mkdtemp(join(tmpdir(),'library-relay-'));
const base='/math-rogue/',bundle=join(scratch,'library.mjs'),assets='public/arcade/library-book-relay/',store='learning-rogue:library-book-relay:v1';
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {LibraryBookRelay} from './src/mini-games/after-school-rush/pocket/library-book-relay/LibraryBookRelay';
 import {allLibraryKana} from './src/mini-games/after-school-rush/pocket/library-book-relay/libraryVisual';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const qp=new URLSearchParams(location.search),trial=qp.has('trial');
 window.stats={kana:allLibraryKana(),qualified:0,results:[],scores:[],back:0,tones:0,buses:[]};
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
 </div><LibraryBookRelay embedded={trial} paused={paused} palette={palette} languageMode={language} onBack={()=>{window.stats.back++;document.getElementById('locale').focus();}}
 onPlayable={()=>window.stats.qualified++} onTrialEnd={trial?won=>window.stats.results.push(won):undefined}
 onScore={n=>window.stats.scores.push(n)} getSfxLevel={()=>level}/></PocketNativeAudioContext.Provider>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'library.mjs',[bundle,'text/javascript']],[base+'library.css',[join(scratch,'library.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/library-book-relay/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===base){res.setHeader('content-type','text/html');res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#181824}</style><link rel="stylesheet" href="library.css"><div id="root"></div><script type="module" src="library.mjs"></script>');return;}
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
 for(const [width,height,touch,type] of [[1280,800,false,'full'],[844,390,true,'full'],[390,844,true,'clear'],[568,320,true,'partial'],[320,568,true,'wrong'],[414,896,true,'steps']]){
  const trial=type!=='full';
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});page.setDefaultTimeout(8500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});await page.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  const url=address+base+(trial?'?trial=1':'');await page.goto(url,{waitUntil:'domcontentloaded'});
  const host=page.locator('.library-book-relay'),lcd=host.locator('canvas');await host.waitFor();
  const attr=n=>host.getAttribute('data-ll-'+n), num=async n=>Number(await attr(n));
  const settle=async(pred,what,count=125)=>{for(let i=0;i<count;i++){if(await pred())return;await page.clock.runFor(24);}throw Error(what+' '+width+'×'+height+' '+await host.evaluate(e=>JSON.stringify({...e.dataset})));};
  const want=(n,x)=>settle(async()=>await attr(n)===String(x),n+' '+x);
  const stat=()=>page.evaluate(()=>({kana:window.stats.kana,qualified:window.stats.qualified,results:window.stats.results,scores:window.stats.scores,back:window.stats.back,tones:window.stats.tones,buses:window.stats.buses.map(n=>n.gain.value)}));
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async name=>{if(out)await page.screenshot({path:join(out,name+'-'+width+'x'+height+'.png'),style:'#fixture { visibility:hidden }'});};
  async function push(n){
   if(touch){
    const el=host.locator('[data-ll-control="'+n+'"]'),r=await el.boundingBox();
    assert(r&&r.width>=44&&r.height>=44,'target 44 '+n+' @'+width);
    assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}),'control unobscured '+n);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:n}]});
    await page.clock.runFor(48);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{await page.keyboard.down(controlKey[n]);await page.clock.runFor(48);await page.keyboard.up(controlKey[n]);}
   await page.clock.runFor(49);
  }
  async function start(room=0){
   await settle(()=>host.locator('[data-ll-control="16"]').isEnabled(),'core loaded');
   await host.focus();await want('scene','cover');await push(16);await want('scene','select');
   for(let i=0;i<room;i++){await push(2);await want('stage',i+1);}
   await push(16);await want('scene','aisles');await want('phase',0);
  }
  async function route(useAll=true){
   const m=await attr('tiles'),n=await num('capacity'),pos=await num('x')+12*await num('y');
   const plan=solveLibrary(m,n,{pos,bag:await num('cargo'),done:await num('done')});
   for(const k of plan.path){await push(k);if(!useAll&&await num('done')>0)return;}
   await want('phase',1);
  }
  const label=(s)=>settle(async()=>await host.locator('figcaption').innerText()===s,'caption '+s);
  await settle(()=>host.locator('[data-ll-control="16"]').isEnabled(),'native core ready');
  if(trial)await want('scene','aisles');else await want('scene','cover');
  const r=await lcd.boundingBox();assert(r&&Math.abs(r.width/r.height-2)<.02, 'LCD 2:1');if(width>height)assert(Math.abs(r.x+r.width/2-width/2)<2.5,'LCD centered');
  assert.deepEqual(await host.locator('[data-ll-control="16"],[data-ll-control="32"]').allTextContents(),['A','B']);
  assert((await stat()).kana,'all Japanese glyphs present');
  assert.equal(await save(),null);
  const pix=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(7,6,110,28).data).join(','));
  const phaseTime=async()=>{await page.clock.runFor(26500);await want('phase',3);await want('tick',750);};
  if(!trial){
   const old=await pix(); await page.locator('#locale').click();await page.clock.runFor(50);assert.notEqual(await pix(),old,'LCD English differs');
   await page.locator('#locale').click();await page.clock.runFor(50);
   const color=await pix();await page.locator('#palette').click();await page.clock.runFor(50);assert.notEqual(await pix(),color,'LCD palette differs');
   for(const file of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
    const a=host.locator('a[href$="'+file+'"]');assert.equal(await a.count(),1);
    assert.deepEqual(await(await page.request.get(address+await a.evaluate(e=>new URL(e.href).pathname))).body(),await readFile(assets+file));
   }
   await shot('library-title');await start();await route();assert.equal((await save()).unlocked,2);
   assert((await stat()).scores[0]>50);assert((await stat()).tones>0);assert((await stat()).buses.some(g=>Math.abs(g-.42)<.001));
   await shot('library-first-clear');
   await host.locator('header button').click();assert.equal((await stat()).back,1);
   assert.equal(await page.locator('#locale').evaluate(e=>e===document.activeElement),true);
   await page.reload({waitUntil:'domcontentloaded'});await start(1);await want('stage',1);await want('capacity',1);await want('limit',0);
   await page.locator('#mute').click();await host.focus();await route();
   assert((await stat()).buses.some(g=>g===0),'global zero native bus');assert((await stat()).tones>0,'muted gameplay still calls own sink');
   assert.equal((await save()).unlocked,3);await shot('library-resumed-next-room');
  }else{
   await host.focus();await want('phase',0);await want('limit',750);
   if(type==='wrong'){
    await push(2);await push(16);await want('cargo',1);await want('pickups',1);assert.equal((await stat()).qualified,0);
    // Carry book A to desk b through a real walk. None of the rejected actions consume the book.
    for(const k of [8,8,2,2,16])await push(k);
    await want('denied',1);await want('cargo',1);await want('done',0);
    assert.equal((await stat()).qualified,0);await shot('library-wrong-desk');await phaseTime();
    assert.deepEqual((await stat()).results,[false]);await label('じかんぎれ。');
   }else if(type==='steps'){
    for(let i=0;i<15;i++)await push(i%2?1:2);
    await want('phase',2);assert.equal((await stat()).qualified,0);assert.deepEqual((await stat()).results,[false]);
    await label('もう あるけないよ。');await shot('library-route-budget');
   }else{
    await route(type==='clear');
    if(type==='partial'){assert.equal((await stat()).qualified,1);assert.equal((await stat()).results.length,0);await phaseTime();assert.deepEqual((await stat()).results,[false]);await label('じかんぎれ。');}
    else{assert.equal((await stat()).qualified,1);assert.deepEqual((await stat()).results,[true]);await label('2さつとも かえしたよ！');
      await page.locator('#locale').click();await page.clock.runFor(60);await label('Both books returned!');}
    await shot(type==='clear'?'library-short-clear':'library-qualified-time');
   }
   assert.equal(await save(),null,'short never changes full save');
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({width,height,type,stat:await stat()}));await page.close();
 }
}finally{await browser?.close();server.close();await rm(scratch,{recursive:true,force:true});}
