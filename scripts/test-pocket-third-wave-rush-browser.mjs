import assert from 'node:assert/strict';
import {writeFile,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT??'tmp/pocket-third-wave-proof';

await mkdir(output,{recursive:true});
let wroteFixture=false,vite,browser;
const fixture='.pocket-third-wave-proof-'+process.pid+'.tsx';
try {
 await writeFile(fixture,`import React from 'react';
 import {createRoot} from 'react-dom/client';
 import Rush from './src/mini-games/after-school-rush/AfterSchoolRush';
 createRoot(document.getElementById('root')).render(<Rush onBack={()=>{document.body.dataset.back='yes';}}/>);`,{flag:'wx'});
 wroteFixture=true;
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(output,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'hopper-fixture',enforce:'pre',transform(code,id){
   if(!id.endsWith('/after-school-rush/AfterSchoolRush.tsx'))return;
   return code.replace("import { rushCategory } from './rushRotation';","import { rushCategory,rushSpecial } from './rushRotation';")
    .replace('  const game = active ?', `  (window as any).__seekLicensed=(key:string)=>{ const boot=stageRef.current; if((boot.tag!=='ready'&&boot.tag!=='play')||boot.run.mode.kind!=='rush')throw Error('Start normal Mix Rush before seeking.'); const picks=[1,3,5] as const; const seed=Array.from({length:500},(_,i)=>Math.imul(i,2654435761)>>>0).find(x=>picks.some(slot=>rushSpecial(x,0,slot).key===key)); if(seed===undefined)throw Error('No real scheduled Pocket trial'); const t=performance.now();let session=start({kind:'rush'},t,seed);for(let round=1;round<8;round++){ if(session.tag!=='ready')throw Error('Expected a real ready round');if(session.round.entry.key===key){show(session);return;}session=step({...session,tag:'feedback',outcome:'clear',since:t-2000},t); }throw Error('Real scheduled Pocket trial was not reached'); };\n  const game = active ?`);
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
 for(const [width,height,touch] of [[1280,800,false],[390,844,true],[568,320,true]])for(const mode of modes){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  p.setDefaultTimeout(12500);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const act=locator=>touch?locator.tap():locator.click();
  const card=p.locator('[data-asr-library-entry="'+mode.id+'"]');
  const library=async()=>{await act(p.getByRole('button',{name:'お題図鑑'}));await act(p.getByRole('button',{name:mode.chapter}));};
  const saved=()=>p.evaluate(([key,id])=>JSON.parse(localStorage.getItem(key)||'{}').entries?.[id]??null,[save,mode.id]);
  await p.goto(url);await library();assert(await card.isDisabled());
  await act(p.getByRole('button',{name:/タイトルへ/}));await act(p.getByRole('button',{name:/ミックスラッシュ/}));
  await p.evaluate(k=>window.__seekLicensed(k),mode.id);
  const host=p.locator(mode.shell);
  for(let i=0;i<100&&!await host.count();i++)await p.clock.runFor(25);
  await host.waitFor();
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
  const proof=async suffix=>{if(process.env.QA_OUTPUT)await host.screenshot({path:join(output,mode.type+'-'+suffix+'-'+width+'x'+height+'.png')});};
  if(mode.type==='cloud'){
   await reach(async()=>await attr('phase')==='1','source READY');assert.equal(await saved(),null,'READY does not grant the library game');
   let release=await hold(1);await p.clock.runFor(52);await release();
   await reach(async()=>await attr('phase')==='2','source PLAY');
   for(let i=0;i<3;i++){await tap(32,18);await p.clock.runFor(17);}
   await p.clock.runFor(1380);
   release=await hold(2);await p.clock.runFor(42);await release();
   await reach(async()=>Number(await attr('sprouts'))>=1,'real native germination');
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:pocket-cloudgarden:best:v1')),null);
  }else{
   await reach(async()=>await attr('phase')==='ready','source title');assert.equal(await saved(),null,'title alone does not grant the game');
   await tap(16);await reach(async()=>await attr('phase')==='active','source active');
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
  await p.locator('.asr-verdict[data-outcome="clear"]').waitFor();
  assert.deepEqual(await saved(),{best:0});await proof('rush-kana');
  await p.reload();await library();assert.equal(await card.isDisabled(),false);await act(card);
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  await reach(async()=>await p.locator(mode.title).count()>0,'unlocked full title');
  await tap(16);await reach(async()=>await attr('phase')===(mode.type==='cloud'?'2':'active'),'full native rules');
  await proof('full-kana');
  await act(p.getByRole('button',{name:/^(戻る|もどる)$/}));await card.waitFor();assert.equal(await card.isDisabled(),false);
  assert.deepEqual(errors,[]);
  await cdp?.detach();await p.close();
  console.log('PASS',mode.type,width,height,'Rush win, reload, persistent discovery, full native path');
 }
}finally{
 await browser?.close();await vite?.close();if(wroteFixture)await rm(fixture,{force:true});
}
