import assert from 'node:assert/strict';
import {writeFile,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT??'tmp/pocket-third-wave-proof';

await mkdir(output,{recursive:true});
let wroteFixture=false,vite,browser;
const fixture='.pocket-third-wave-natural-'+Date.now()+'-'+process.pid+'.tsx';
try {
 await writeFile(fixture,`import React from 'react';
 import {createRoot} from 'react-dom/client';
 import Rush from './src/mini-games/after-school-rush/AfterSchoolRush';
 import {rushSpecial} from './src/mini-games/after-school-rush/rushRotation';
 import {actionDriver} from './scripts/fixtures/rush-action-driver';
 Object.assign(window,{__w3Driver:actionDriver,__w3Find:(id:string)=>Array.from({length:700},(_,seed)=>seed).find(seed=>rushSpecial(seed,0,1).key===id)});
 createRoot(document.getElementById('root')).render(<Rush onBack={()=>{document.body.dataset.back='yes';}}/>);`,{flag:'wx'});
 wroteFixture=true;
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(output,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'hopper-fixture',enforce:'pre',transform(code,id){
   if(id.endsWith('/pocket/cloudgarden/CloudGardenPilot.tsx'))return code.replace('const frame=cloudSnapshot(core);', 'const frame=cloudSnapshot(core); (window as any).__cloudNative={ticks:frame.ticks,phase:frame.phase,x:frame.x,charges:frame.cloudsLeft,sprouts:frame.sprouts};');
   if(!id.endsWith('/after-school-rush/AfterSchoolRush.tsx'))return;
   return code.replace('  const game = active ?', `  (window as any).__w3Stage=()=>stageRef.current;\n  const game = active ?`);
  },configureServer(server){server.middlewares.use('/hopper-pilot',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/hopper-pilot','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script></html>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/hopper-pilot';
 const save='learning-rogue:licensed-pocket-wave:v1';
 const modes=[
  {id:'yard/pocket-cloudgarden',chapter:/04/,shell:'.cloudgarden-pilot',type:'cloud',attr:'data-cloudgarden-',keys:{1:'ArrowLeft',2:'ArrowRight',16:'z',32:'x'},control:'data-cloudgarden-control',title:'[data-cloudgarden-phase="0"]'},
  {id:'roof/pocket-rooftop-rescue',chapter:/09/,shell:'.rr-pilot',type:'roof',attr:'data-rr-',keys:{1:'ArrowUp',2:'ArrowLeft',4:'ArrowDown',8:'ArrowRight',16:'z',32:'x'},control:'data-rr-key',title:'[data-rr-phase="ready"]'},
 ];
 for(const [width,height,touch,wins] of [[1280,800,false,true],[390,844,true,true],[568,320,true,true],[844,390,true,false]])for(const mode of modes){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  p.setDefaultTimeout(12500);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const act=locator=>touch?locator.tap():locator.click();
  const card=p.locator('[data-asr-library-entry="'+mode.id+'"]');
  const library=async()=>{await act(p.getByRole('button',{name:'お題図鑑'}));await act(p.getByRole('button',{name:mode.chapter}));};
  const saved=()=>p.evaluate(([key,id])=>JSON.parse(localStorage.getItem(key)||'{}').entries?.[id]??null,[save,mode.id]);
  await p.goto(url);await library();assert.equal(await card.count(),0,'undiscovered title must remain anonymous');
  assert(await p.locator('[data-asr-locked="true"]:disabled .asr-locked-thumb').count()>0);
  await act(p.getByRole('button',{name:/タイトルへ/}));
  const seed=await p.evaluate(id=>{
    const found=window.__w3Find(id); if(found===undefined)throw Error('No natural second-round rotation for '+id);
    // Choose only the initial Rush rotation so the unmodified second round is this port.
    // Restore the real RNG after launch, before providing any player input.
    window.__w3Rng=Math.random;Math.random=()=>found/2**32;return found;
  },mode.id);
  await act(p.getByRole('button',{name:/ミックスラッシュ/}));
  const state=()=>p.evaluate(()=>{const s=window.__w3Stage();return {tag:s.tag,number:s.run?.number,outcome:s.outcome,entry:s.round?.entry.key,seed:s.run?.seed};});
  for(let i=0;i<200&&(await state()).tag!=='play';i++)await p.clock.runFor(25);
  const first=await state();await p.evaluate(()=>{Math.random=window.__w3Rng;delete window.__w3Rng;});assert.equal(first.seed,seed);assert(first.entry&&first.entry!==mode.id&&first.tag==='play');
  assert.equal(await saved(),null);
  const soft=new Set();
  for(let n=0;n<430&&(await state()).tag==='play';n++){
   const a=await p.evaluate(()=>window.__w3Driver(window.__w3Stage()));
   const wanted=new Set();
   if(a.x<-.12)wanted.add('ArrowLeft');if(a.x>.12)wanted.add('ArrowRight');if(a.y<-.12)wanted.add('ArrowUp');if(a.y>.12)wanted.add('ArrowDown');
   for(const k of soft)if(!wanted.has(k)){await p.keyboard.up(k);soft.delete(k);}
   for(const k of wanted)if(!soft.has(k)){await p.keyboard.down(k);soft.add(k);}
   if(a.a)await p.keyboard.press('z');if(a.b)await p.keyboard.press('x');
   await p.clock.runFor(24);
  }
  for(const k of soft)await p.keyboard.up(k);
  const cleared=await state();
  assert.equal(cleared.tag,'feedback','genuine ordinary first round result');
  assert.equal(cleared.outcome,'clear','genuine first round must be cleared by player inputs, never forced');
  assert.equal(await saved(),null,'ordinary first round does not award native unlock');
  for(let i=0;i<300&&(await state()).entry!==mode.id;i++)await p.clock.runFor(25);
  const second=await state();
  assert.equal(second.tag,'ready');assert.equal(second.entry,mode.id);assert.equal(await saved(),null,'native READY has not been played');
  console.log('NATURAL',mode.type,'first real round',first.entry,'→',mode.id,'seed',seed,'goal',wins?'win':'miss');
  for(let i=0;i<120&&(await state()).tag!=='play';i++)await p.clock.runFor(25);
  const host=p.locator(mode.shell);await host.waitFor();
  const lcd=host.locator('.arduboy-display');await lcd.waitFor();
  const panel=await lcd.boundingBox();assert(panel);
  if(width>height)assert(Math.abs(panel.x+panel.width/2-width/2)<=1.5,'horizontal LCD center '+mode.type);
  const attr=n=>host.getAttribute(mode.attr+n);
  const reach=async(fn,label,threshold=780)=>{for(let i=0;i<threshold;i++){if(await fn())return;await p.clock.runFor(25);}throw Error(mode.type+' never reached '+label);};
  const cdp=touch?await p.context().newCDPSession(p):null;
  const hold=async n=>{
   if(!touch){await p.keyboard.down(mode.keys[n]);return ()=>p.keyboard.up(mode.keys[n]);}
   const target=host.locator('['+mode.control+'="'+n+'"]'), box=await target.boundingBox();
   assert(box&&box.width>=44&&box.height>=44,n+' true touch dimensions');
   const hit=await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));});assert(hit,'real controls must be hit-testable');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const tap=async(n,time=20)=>{const release=await hold(n);await p.clock.runFor(time);await release();};
  const proof=async suffix=>{
   if(!process.env.QA_OUTPUT)return;
   const path=join(output,mode.type+'-'+suffix+'-'+width+'x'+height+'.png');
   if(suffix.includes('miss'))await p.screenshot({path});else await host.screenshot({path});
  };
  if(mode.type==='cloud'){
   if(wins){
   const native=()=>p.evaluate(()=>window.__cloudNative);
   const advanceNative=async(count)=>{
    const target=(await native()).ticks+count;
    for(let i=0;i<(count+8)*25;i++){
     const left=target-(await native()).ticks;
     if(!left)return;
     assert(left>0,'fixture overshot a native update');
     await p.clock.runFor(left>4?Math.floor((left-3)*1000/60):1);
    }
    assert.fail('native garden clock did not advance to '+target);
   };
   await reach(async()=>(await native())?.phase===1,'source READY');
   assert.equal(await saved(),null,'READY does not grant the library game');
   let release=await hold(1);await advanceNative(3);await release();
   // The pinned source consumes exactly 121 ticks from reset to PLAY; observe the
   // actual simulation counter instead of inferring it from wall-clock delay.
   await advanceNative(121-(await native()).ticks);
   assert.equal((await native()).phase,2);assert.equal((await native()).x,59);
   for(let i=0;i<3;i++){
    release=await hold(32);await advanceNative(1);await release();await advanceNative(1);
   }
   assert.equal((await native()).charges,97,'three distinct native clouds');
   await advanceNative(83);
   release=await hold(2);await advanceNative(2);await release();
   await reach(async()=>(await native()).sprouts>=1,'real native germination');
   }else{
   await reach(async()=>(await p.evaluate(()=>window.__cloudNative))?.phase===2,'source PLAY');
   }
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:pocket-cloudgarden:best:v1')),null);
  }else{
   await reach(async()=>await attr('phase')==='ready','source title');assert.equal(await saved(),null,'title alone does not grant the game');
   await tap(16);await reach(async()=>await attr('phase')==='active','source active');
   if(wins){
   const survivor=host.locator('[data-rr-person][data-person-state="3"]').first();
   await reach(()=>survivor.isVisible(),'actual rooftop resident');const roof=await survivor.getAttribute('data-rr-person');assert.equal(roof,'1');
   let release=await hold(2);await reach(async()=>await attr('stop')===roof,'roof position');await release();
   await reach(async()=>await attr('moving')==='false','roof stop');
   await tap(4);
   await reach(async()=>await attr('grabbed')==='true','person on rope');
   release=await hold(1);await reach(async()=>await attr('onboard')==='1','person in aircraft');await release();
   release=await hold(8);await reach(async()=>await attr('stop')==='4','rightmost drop-off');await release();
   await reach(async()=>await host.locator('[data-rr-score]').innerText()==='1','score after actual drop-off');
   }
  }
  const verdict= p.locator(wins?'.asr-verdict[data-outcome="clear"]':'.asr-verdict:is([data-outcome="mistake"],[data-outcome="time"])');
  if(!wins){await reach(()=>verdict.isVisible(),'normal native or host time-limit failure',2000);}
  await verdict.waitFor();
  console.log('ACTUAL VERDICT',mode.type,await verdict.getAttribute('data-outcome'));assert.deepEqual(await saved(),{best:0});
  assert.deepEqual(await p.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem(k)||'{}').entries??{}),save),[mode.id]);
  await proof(wins?'genuine-win-kana':'genuine-miss-kana');
  await p.reload();await library();assert.equal(await card.isDisabled(),false);await act(card);
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  await reach(async()=>await host.locator(mode.title).count()+Number(await p.locator(mode.title).count())>0,'unlocked full title');
  await tap(16);await reach(async()=>await attr('phase')===(mode.type==='cloud'?'2':'active'),'full native rules');
  await proof('full-kana');
  await act(p.getByRole('button',{name:/^(戻る|もどる)$/}));await card.waitFor();assert.equal(await card.isDisabled(),false);
  assert.deepEqual(errors,[]);
  await cdp?.detach();await p.close();
  console.log('PASS',mode.type,width,height,wins?'actual preceding round then win':'actual preceding round then natural miss','reload, sole persistent discovery, full mode, menu return');
 }
}finally{
 await browser?.close();await vite?.close();if(wroteFixture)await rm(fixture,{force:true});
}

