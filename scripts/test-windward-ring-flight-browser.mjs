import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {windwardDriver,windwardSave} from './fixtures/windward-flight-rush-driver.mjs';
const out=process.env.WINDWARD_PROOF??null;
const scratch=await mkdtemp(join(tmpdir(),'windward-ring-flight-browser-'));
const base='/math-rogue/',bundle=join(scratch,'workshop.mjs'),assets='public/arcade/windward-ring-flight/',store=windwardSave;
const fixture=`
 import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {WindwardRingFlight} from './src/mini-games/after-school-rush/pocket/windward-ring-flight/WindwardRingFlight';
 import {PocketNativeAudio,PocketNativeAudioContext} from './src/mini-games/after-school-rush/pocket/nativeAudio';
 const trial=new URLSearchParams(location.search).has('trial');
 window.gameStats={plays:0,results:[],scores:[],volume:.41};
 const scope=new PocketNativeAudio(()=>({sfx:window.gameStats.volume,bgm:.61}));scope.setAudible(true);
 function Game(){const [language,lang]=useState('HIRAGANA'),[palette,ink]=useState('pocket'),[paused,setPause]=useState(false);
 return <><div style={{position:'absolute',top:0,left:0,zIndex:1}}>
 <button id="locale" onClick={()=>lang(language==='ENGLISH'?'HIRAGANA':'ENGLISH')}>EN</button>
 <button id="japanese" onClick={()=>lang(language==='JAPANESE'?'HIRAGANA':'JAPANESE')}>JP</button>
 <button id="palette" onClick={()=>ink(palette==='pocket'?'original':'pocket')}>INK</button>
 <button id="freeze" onClick={()=>setPause(!paused)}>FREEZE</button>
 <button id="mute" onClick={()=>{window.gameStats.volume=0;scope.refresh();}}>MUTE</button>
 </div><PocketNativeAudioContext.Provider value={scope}><WindwardRingFlight embedded={trial} paused={paused} palette={palette} languageMode={language}
 onPlayable={()=>window.gameStats.plays++} onTrialEnd={trial?won=>window.gameStats.results.push(won):undefined}
 onScore={n=>window.gameStats.scores.push(n)} /></PocketNativeAudioContext.Provider></>;}
 createRoot(document.getElementById('root')).render(<Game/>);
`;
await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()},outfile:bundle,platform:'browser',bundle:true,format:'esm',jsx:'automatic',
 define:{'import.meta.env.BASE_URL':JSON.stringify(base)},logLevel:'warning'});
const routes=new Map([[base+'workshop.mjs',[bundle,'text/javascript']],[base+'workshop.css',[join(scratch,'workshop.css'),'text/css']],
 ...['core.wasm','COPYING.txt','SOURCE.txt','BUILD.txt'].map(f=>[base+'arcade/windward-ring-flight/'+f,[assets+f,f.endsWith('wasm')?'application/wasm':'text/plain']])]);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname===base){res.setHeader('content-type','text/html');res.end('<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#181824}</style><link rel="stylesheet" href="workshop.css"><div id="root"></div><script type="module" src="workshop.mjs"></script>');return;}
 const file=routes.get(url.pathname);
 try{if(!file)throw Error('missing');res.setHeader('Content-Type',file[1]);res.end(await readFile(file[0]));}
 catch{res.statusCode=404;res.end('not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 if(out)await mkdir(out,{recursive:true});
 const expectedOrigin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 for(const [width,height,touch,type] of [[1280,800,false,'full'],[844,390,true,'full'],[390,844,true,'clear'],[568,320,true,'wrong'],[320,568,true,'turn-only'],[414,896,true,'time']]){
  const trial=type!=='full';
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});page.setDefaultTimeout(9500);
  const errors=[],seen=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>seen.push(r.url()));
  const cdp=touch?await page.context().newCDPSession(page):null;
  await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const url=expectedOrigin+base+(trial?'?trial=1':'');
  await page.addInitScript(()=>{
   const edges=new WeakMap();window.flightTones=[];
   const con=AudioNode.prototype.connect;AudioNode.prototype.connect=function(dst,...rest){edges.set(this,dst);return con.call(this,dst,...rest);};
   const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){
    const bus=edges.get(edges.get(this));window.flightTones.push([this.frequency.value,bus instanceof GainNode?bus.gain.value:-1,this.context.state]);return start.apply(this,args);
   };
  });
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const host=page.locator('.windward-ring-flight'),lcd=host.locator('canvas');
  await host.waitFor();
  async function reach(fn,label,count=185){
   for(let i=0;i<count;i++){if(await fn())return;await page.clock.runFor(17);}
   throw Error('No '+label+' '+width+'×'+height+' '+await host.evaluate(e=>JSON.stringify({...e.dataset})));
  }
  const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  async function hold(mask){
   const bits=[1,2,4,8,16,32].filter(n=>mask&n);
   if(!touch){
    for(const n of bits)await page.keyboard.down(key[n]);
    return async()=>{for(const n of [...bits].reverse())await page.keyboard.up(key[n]);};
   }
   const points=[];
   for(const n of bits){
    const el=host.locator('[data-wind-control="'+n+'"]'),r=await el.boundingBox();
    assert(r&&r.width>=44&&r.height>=44,'finger-sized ' +n+' @'+width);
    assert(await el.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));}));
    points.push({x:r.x+r.width/2,y:r.y+r.height/2,id:n});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const d=windwardDriver({host,hold,reach,advance:ms=>page.clock.runFor(ms)});
  const game=()=>page.evaluate(()=>window.gameStats);
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),store);
  const shot=async name=>{if(out)await page.screenshot({path:join(out,name+'-'+width+'x'+height+'.png')});};
  async function cap(kana,en,ja){
   const el=host.locator('figcaption');
   await reach(async()=>await el.innerText()===kana,'exact kana label');
   await page.locator('#locale').click();await reach(async()=>await el.innerText()===en,'exact English label');
   await page.locator('#locale').click();await reach(async()=>await el.innerText()===kana,'kana restored');
   await page.locator('#japanese').click();await reach(async()=>await el.innerText()===ja,'exact Japanese label');
   await page.locator('#japanese').click();await reach(async()=>await el.innerText()===kana,'kana restored twice');
  }
  async function begin(level=1){
   await reach(()=>host.locator('[data-wind-control="16"]').isEnabled(),'fully loaded flight',460);
   await d.want('scene','cover');await host.focus();await d.press(16);await d.want('scene','select');
   if(level>1){await d.press(2);await d.want('stage',level-1);}
   await d.press(16,435,90);await d.want('scene','air');await d.want('phase',0);await d.want('stage',level-1);
   await d.want('angle',0);await d.want('turns',0);await d.want('boosts',0);
  }
  await reach(()=>host.locator('[data-wind-control="16"]').isEnabled(),'native flight ready',460);
  await d.want('scene',trial?'air':'cover');
  const box=await lcd.boundingBox();
  assert(box&&Math.abs(box.width/box.height-2)<.02,'true 128×64 canvas');
  if(width>height)assert(Math.abs(box.x+box.width/2-width/2)<2.25,'centered landscape');
  assert.deepEqual(await host.locator('[data-wind-control="16"],[data-wind-control="32"]').allTextContents(),['A','B']);
  const pixels=()=>lcd.evaluate(c=>Array.from(c.getContext('2d').getImageData(5,24,110,22).data).join(','));
  const audio=()=>page.evaluate(()=>window.flightTones);
  let best=-1;
  if(!trial){
   await shot('windward-title-kana');const prior=await pixels();
   await page.locator('#locale').click();await page.clock.runFor(50);assert.notEqual(await pixels(),prior,'printed English LCD differs from Japanese pixels');await shot('windward-title-english');
   await page.locator('#locale').click();await page.clock.runFor(50);assert.equal(await pixels(),prior);
   await page.locator('#palette').click();await page.clock.runFor(50);assert.notEqual(await pixels(),prior,'pocket ink visibly changes');
   await page.locator('#palette').click();await page.clock.runFor(50);assert.equal(await pixels(),prior);
   for(const file of ['COPYING.txt','SOURCE.txt','BUILD.txt']){
    assert.equal(await host.locator('footer a[href$="'+file+'"]').count(),1);const fetched=await page.request.get(expectedOrigin+base+'arcade/windward-ring-flight/'+file);
    assert(fetched.ok());assert.deepEqual(await fetched.body(),await readFile(assets+file));
   }
   await begin();await d.want('trial',0);await d.want('limit',0);await d.want('goal',3);
   await d.ring();await d.want('passed',1);await shot('windward-genuine-oriented-crossing');
   await reach(async()=>(await audio()).some(x=>Math.abs(x[1]-.41)<.001&&x[2]==='running'),'only the owned signal bus plays');
   if(!touch){
    await page.locator('#mute').click();const before=(await audio()).length;await host.focus();await d.ring();
    assert((await audio()).slice(before).every(x=>x[1]===0),'a true muted crossing remains silent');
   }else await d.ring();
   await d.ring();await d.want('phase',1);
   await cap('ついたよ。Aで つぎへ、Bで こうろを えらぶ。','Landed! A continues, B picks a route.','着きました。Aで次へ、Bで航路を選ぶ。');
   best=await d.n('score');assert.deepEqual(await save(),{unlocked:2,best});
   await host.focus();await d.press(16,435,90);await d.want('scene','air');await d.want('stage',1);await d.want('phase',0);await d.want('turns',0);await shot('windward-full-next-route');
   await page.reload({waitUntil:'domcontentloaded'});await d.want('unlocked',2);await begin(2);await d.want('passed',0);
   assert.deepEqual(await save(),{unlocked:2,best});
  }else{
   await d.want('trial',1);await d.want('limit',750);await d.want('goal',2);await host.focus();
   if(type==='turn-only'){
    await d.press(16,44,42);await d.press(16,44,205);
    assert.equal(await d.n('turns'),8);assert.equal(await d.n('boosts'),0);assert.equal(await d.n('passed'),0);
    await page.clock.runFor(26_000);await d.want('phase',3);assert.equal((await game()).plays,0);
    await cap('じかんぎれ。','Time is up.','時間切れです。');
   }else if(type==='wrong'){
    await d.press(32,2600,5);await reach(async()=>await d.n('errors')>=1,'genuine wrong angle rejects ring');
    assert.equal(await d.n('passed'),0);assert.equal((await game()).plays,0);await shot('windward-wrong-angle');
    for(let i=0;i<5&&await d.n('phase')===0;i++)await d.press(32,1500,140);
    await d.want('phase',2);await d.want('errors',4);
    await cap('むきや たかさが あわず、きかんしたよ。','Returned after missing the ring alignment.','向きや高さが合わず、帰還しました。');
   }else{
    await d.aim();assert.equal((await game()).plays,0,'aiming is not passing a ring');
    await d.ring();await d.want('passed',1);assert.equal((await game()).plays,1);await shot('windward-qualifying-crossing');
    if(type==='clear'){
     await d.ring();await d.want('phase',1);assert.deepEqual((await game()).results,[true]);
     await cap('わを 2つ とおったよ！','Both rings passed!','2つの輪を通過しました！');
    }else{
     await page.clock.runFor(26_000);await d.want('phase',3);await d.want('passed',1);assert.deepEqual((await game()).results,[false]);
     await cap('じかんぎれ。','Time is up.','時間切れです。');
    }
   }
   assert.equal(await save(),null,'no trial writes full save');
   await shot('windward-trial-'+type);
  }
  assert.deepEqual(errors,[]);
  assert(seen.some(x=>x.endsWith(base+'arcade/windward-ring-flight/core.wasm'))&&seen.every(u=>u.startsWith(expectedOrigin+'/')));
  await cdp?.detach();await page.close();
  console.log('PASS Windward Ring Flight',width,height,touch?'true CDP touch':'true keyboard',type);
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));await rm(scratch,{recursive:true,force:true});}
