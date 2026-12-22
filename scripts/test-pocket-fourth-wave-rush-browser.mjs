import assert from 'node:assert/strict';
import {writeFile,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT??'tmp/pocket-fourth-wave-proof';

await mkdir(output,{recursive:true});
let wroteFixture=false,vite,browser;
const fixture='.pocket-fourth-wave-natural-'+Date.now()+'-'+process.pid+'.tsx';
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
  {id:'yard/pocket-maze-rider',chapter:/04/,shell:'.mr-pilot',type:'maze',attr:'data-mr-',keys:{1:'ArrowUp',2:'ArrowLeft',4:'ArrowDown',8:'ArrowRight',16:'z',32:'x'},control:'data-mr-key',title:'[data-mr-phase="title"]'},
  {id:'lab/pocket-joinery',chapter:/06/,shell:'.joinery-pilot',type:'joinery',attr:'data-joinery-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-joinery-control',title:'[data-joinery-phase="0"]'},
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
  const reach=async(fn,label,threshold=160)=>{for(let i=0;i<threshold;i++){if(await fn())return;await p.clock.runFor(25);}throw Error(mode.type+' never reached '+label);};
  const cdp=touch?await p.context().newCDPSession(p):null;
  const tap=async(mask,time=45)=>{
   const buttons=Object.keys(mode.keys).map(Number).filter(n=>mask&n);
   if(!touch){
    for(const n of buttons)await p.keyboard.down(mode.keys[n]);
    await p.clock.runFor(time);
    for(const n of buttons.toReversed())await p.keyboard.up(mode.keys[n]);
   }else{
    const points=[];
    for(const n of buttons){
     const target=host.locator('['+mode.control+'="'+n+'"]'),box=await target.boundingBox();
     assert(box&&box.width>=44&&box.height>=44,n+' true touch dimensions');
     assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));}),'real controls must be reachable');
     points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:n});
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    await p.clock.runFor(time);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   await p.clock.runFor(38);
  };
  const proof=async suffix=>{
   if(!process.env.QA_OUTPUT)return;
   const path=join(output,mode.type+'-'+suffix+'-'+width+'x'+height+'.png');
   if(suffix.includes('miss'))await p.screenshot({path});else await host.screenshot({path});
  };
  if(mode.type==='maze'){
   await reach(async()=>await attr('phase')==='select','initial native stage select');assert.equal(await saved(),null,'select alone is not play');
   await tap(16);await reach(async()=>await attr('phase')==='active','active source maze');
   if(wins){
    for(const n of [8,8,4,8,8,1,8,4,8])await tap(n);
    await reach(async()=>await attr('clears')==='1','the fifth part and source level completion');
   }
  }else{
   await reach(async()=>await attr('phase')==='2','actual assembly board');
   const n=async k=>Number(await attr(k));
   const expect=async(k,v)=>reach(async()=>await n(k)===v,'board '+k+' = '+v);
   const seek=async(x,y)=>{
    while(await n('x')!==x){const old=await n('x'),d=old<x?1:-1;await tap(d===1?2:1);await expect('x',old+d);}
    while(await n('y')!==y){const old=await n('y'),d=old<y?1:-1;await tap(d===1?8:4);await expect('y',old+d);}
   };
   if(wins){
   await seek(2,2);await tap(32);await expect('holding',3);
   await tap(16|2);await expect('moves',1);
   await seek(8,3);await tap(32);await expect('phase',2);
   await seek(14,2);await tap(32);await expect('holding',4);
   const moves=await n('moves');await tap(16|2);await expect('moves',moves+1);await tap(16|2);await expect('moves',moves+2);
   await seek(6,4);await tap(32);await expect('phase',5);await expect('filled',10);
   }
  }
  const verdict=p.locator(wins?'.asr-verdict[data-outcome="clear"]':'.asr-verdict:is([data-outcome="mistake"],[data-outcome="time"])');
  if(!wins)await reach(()=>verdict.isVisible(),'ordinary time-limit failure',2100);
  await verdict.waitFor();
  assert.deepEqual(await saved(),{best:0});
  assert.deepEqual(await p.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem(k)||'{}').entries??{}),save),[mode.id]);
  await proof(wins?'rush-kana':'rush-miss-kana');
  await p.reload();await library();assert.equal(await card.isDisabled(),false);await act(card);
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  await reach(async()=>await p.locator(mode.title).count()>0,'unlocked full title');
  if(mode.type==='maze'){await tap(16);await reach(async()=>await attr('phase')==='select','full stage selection');await tap(16);}
  else{await tap(32);}
  await reach(async()=>await attr('phase')===(mode.type==='maze'?'active':'2'),'full native rules');
  await proof('full-kana');
  await act(p.getByRole('button',{name:/^(戻る|もどる)$/}));await card.waitFor();assert.equal(await card.isDisabled(),false);
  assert.deepEqual(errors,[]);
  await cdp?.detach();await p.close();
  console.log('PASS',mode.type,width,height,wins?'natural Rush win, reload, persistent discovery, full native path':'natural Rush miss, reload, persistent discovery, full native path');
 }
}finally{
 await browser?.close();await vite?.close();if(wroteFixture)await rm(fixture,{force:true});
}
