import { startRushMix } from './fixtures/rush-title-navigation.mjs';
import assert from 'node:assert/strict';
import {writeFile,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const output=process.env.QA_OUTPUT??'tmp/pocket-fifth-wave-proof';

await mkdir(output,{recursive:true});
let wroteFixture=false,vite,browser;
const fixture='.pocket-fifth-wave-natural-'+Date.now()+'-'+process.pid+'.tsx';
try {
 await writeFile(fixture,`import React from 'react';
 import {createRoot} from 'react-dom/client';
 import Rush from './src/mini-games/after-school-rush/AfterSchoolRush';
 import {pocketRound} from './src/mini-games/after-school-rush/pocket/genreCatalog';
 import {NATURAL_RUSH_SEED_LIMIT} from './scripts/fixtures/pocket-native-expectations.mjs';
 import './src/styles.css';
 const first='yard/pocket-cloudgarden';
 Object.assign(window,{__w3Find:(id:string)=>{
  // Match the larger natural suite's search window as the licensed catalog grows.
  // We still select a genuine unmodified Cloud Garden → target rotation only.
  for(let seed=0;seed<NATURAL_RUSH_SEED_LIMIT;seed++)if(pocketRound(seed,1).key===first&&pocketRound(seed,2).key===id)return seed;
 }});
 createRoot(document.getElementById('root')).render(<Rush onBack={()=>{document.body.dataset.back='yes';}}/>);`,{flag:'wx'});
 wroteFixture=true;
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(output,'vite-cache'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'hopper-fixture',enforce:'pre',transform(code,id){
   if(!id.endsWith('/pocket/cloudgarden/CloudGardenPilot.tsx'))return;
   const anchor='const frame=cloudSnapshot(core);';
   if(!code.includes(anchor))throw Error('Original garden observations need Native snapshot');
   return code.replace(anchor,anchor+' Object.assign(window,{__cloudNative:{ticks:frame.ticks,phase:frame.phase,x:frame.x,charges:frame.cloudsLeft,sprouts:frame.sprouts}});');
  },configureServer(server){server.middlewares.use('/hopper-pilot',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/hopper-pilot','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script></html>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/hopper-pilot';
 const save='learning-rogue:licensed-pocket-wave:v1';
 const cloud='yard/pocket-cloudgarden';
 const modes=[
  {id:'lab/pocket-light-greenhouse',shell:'.lg-pilot',titleName:'Laser Maze',author:'Frank van de Ven',type:'greenhouse',attr:'data-lg-',keys:{1:'ArrowUp',2:'ArrowLeft',4:'ArrowDown',8:'ArrowRight',16:'z',32:'x'},control:'data-lg-button',title:'[data-lg-phase="ready"]'},
  {id:'roof/pocket-starcross',shell:'.starcross-pilot',titleName:'PiCross',author:'Press Play On Tape',type:'starcross',attr:'data-starcross-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'},control:'data-starcross-button',title:'[data-starcross-phase="0"]'},
  {id:'yard/pocket-research-rally',shell:'.ar-pilot',titleName:'ArduRacer',author:'Tony Mamacos',type:'rally',attr:'data-ar-',keys:{1:'ArrowLeft',2:'ArrowRight',4:'z',8:'x',16:'ArrowUp',32:'ArrowDown'},control:'data-ar-button',title:'[data-ar-mode="intro"]'},
 ];
 for(const [width,height,touch,wins] of [[1280,800,false,true],[390,844,true,true],[568,320,true,true],[844,390,true,false]])for(const mode of modes){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  p.setDefaultTimeout(12500);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-12-01T00:00:03Z'));
  const act=locator=>touch?locator.tap():locator.click();
  const card=p.locator('[data-asr-library-entry="'+mode.id+'"]');
  const library=async()=>{await act(p.getByRole('button',{name:'図鑑',exact:true}));};
  const saved=()=>p.evaluate(([key,id])=>JSON.parse(localStorage.getItem(key)||'{}').entries?.[id]??null,[save,mode.id]);
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90_000});
  await p.getByRole('heading',{name:'ミニゲームラッシュ',exact:true}).waitFor({timeout:90_000});
  await library();
  assert.equal(await card.count(),0,'locked cabinet has no title-specific library entry');
  assert(await p.locator('[data-asr-locked="true"]:disabled .asr-locked-thumb').count()>0,'anonymous locked placeholders remain in the catalog');
  await act(p.getByRole('button',{name:/タイトルへ/}));
  const seed=await p.evaluate(id=>{
    const found=window.__w3Find(id); if(found===undefined)throw Error('No natural second-round rotation for '+id);
    // Choose only the initial Rush rotation so the unmodified second round is this port.
    // Restore the real RNG after launch, before providing any player input.
    window.__w3Rng=Math.random;Math.random=()=>found/2**32;return found;
  },mode.id);
  await startRushMix(p,act);
  const cabinet=p.locator('.asr-native-cabinet'),firstHost=p.locator('.cloudgarden-pilot');
  const native=()=>p.evaluate(()=>window.__cloudNative);
  const state=async()=>{
   if(!await cabinet.count())return {tag:null,number:null,entry:null,outcome:null};
   return cabinet.evaluate(e=>({tag:e.dataset.asrPhase,number:Number(e.dataset.asrRound),entry:e.dataset.asrEntry,outcome:e.dataset.asrOutcome}));
  };
  const cdp=touch?await p.context().newCDPSession(p):null;
  const reach=async(fn,label,threshold=240)=>{for(let i=0;i<threshold;i++){if(await fn())return;await p.clock.runFor(25);}throw Error(mode.type+' never reached '+label);};
  await p.evaluate(()=>{Math.random=window.__w3Rng;delete window.__w3Rng;});
  await reach(async()=>await firstHost.isVisible()&&(await native())?.phase===1,'first genuine garden READY');
  const first=await state();assert.equal(first.number,1);assert.equal(first.entry,cloud);assert.equal(first.tag,'play');
  assert.equal(await saved(),null);
  async function holdGarden(mask){
   const key={1:'ArrowLeft',2:'ArrowRight',32:'x'}[mask];
   if(!touch){await p.keyboard.down(key);return ()=>p.keyboard.up(key);}
   const target=firstHost.locator('[data-cloudgarden-control="'+mask+'"]');
   assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'live ≥44px native control');
   const r=await target.boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:mask}]});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function ticks(count){
   const target=(await native()).ticks+count;
   for(let i=0;i<(count+8)*25;i++){
    const left=target-(await native()).ticks;if(!left)return;
    assert(left>0,'Native tick observer overshot');
    await p.clock.runFor(left>4?Math.floor((left-3)*1000/60):1);
   }
   throw Error('Native renderer never processed '+target);
  }

  let release=await holdGarden(1);await ticks(3);await release();
  await ticks(121-(await native()).ticks);assert.equal((await native()).x,59);
  for(let i=0;i<3;i++){release=await holdGarden(32);await ticks(1);await release();await ticks(1);}
  assert.equal((await native()).charges,97);
  await ticks(83);
  release=await holdGarden(2);await ticks(2);await release();
  await reach(async()=>(await state()).outcome==='clear','real first native success');
  assert.equal(await saved(),null,'first native trial cannot unlock another game');
  await reach(async()=>(await state()).number===2,'natural second native trial');
  const second=await state();
  assert.equal(second.tag,'ready');assert.equal(second.entry,mode.id);assert.equal(await saved(),null,'native READY has not been played');
  assert.equal(await p.locator('.asr-action-stage,.asr-original,.asr-chapter-menu').count(),0);
  console.log('NATURAL',mode.type,'first real native game',first.entry,'→',mode.id,'seed',seed,'goal',wins?'win':'miss');
  await reach(async()=>(await state()).tag==='play','second native PLAY');
  const host=p.locator(mode.shell);await host.waitFor();
  const lcd=host.locator('.arduboy-display');await lcd.waitFor();
  const panel=await lcd.boundingBox();assert(panel);
  if(width>height)assert(Math.abs(panel.x+panel.width/2-width/2)<=1.5,'horizontal LCD center '+mode.type);
  const attr=n=>host.getAttribute(mode.attr+n);
  const hold=async mask=>{
   const buttons=Object.keys(mode.keys).map(Number).filter(n=>mask&n);
   if(!touch){
    for(const n of buttons)await p.keyboard.down(mode.keys[n]);
    return async()=>{for(const n of buttons.toReversed())await p.keyboard.up(mode.keys[n]);};
   }
   const points=[];
   for(const n of buttons){
    const target=host.locator('['+mode.control+'="'+n+'"]'),box=await target.boundingBox();
    assert(box&&box.width>=44&&box.height>=44,n+' true touch dimensions');
    assert(await target.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));}),'real controls must be reachable');
    points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:n});
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
   return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const tap=async(mask,time=45)=>{const release=await hold(mask);await p.clock.runFor(time);await release();await p.clock.runFor(38);};
  const proof=async suffix=>{
   if(!process.env.QA_OUTPUT)return;
   const path=join(output,mode.type+'-'+suffix+'-'+width+'x'+height+'.png');
   if(suffix.includes('miss'))await p.screenshot({path});else await host.screenshot({path});
  };
  if(mode.type==='greenhouse'){
   await reach(async()=>await attr('phase')==='ready','native greenhouse title');assert.equal(await saved(),null);
   await tap(16);await reach(async()=>await attr('phase')==='active','actual mirror board');
   if(wins){
    for(const n of [2,4,2,4,16,16,32])await tap(n);
    await reach(async()=>await attr('remaining')==='0'&&await attr('clear')==='true','native ray lights every seedling');
   }
  }else if(mode.type==='starcross'){
   await reach(async()=>await attr('phase')==='2','actual star board');
   if(wins){
    const n=async k=>Number(await attr(k));
    const expect=async(k,v)=>reach(async()=>await n(k)===v,'native board '+k+' = '+v);
    const rows=['..#..','.###.','####.','..###','.#.#.'];
    let lit=0;
    for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){
     if(rows[y][x]!=='#')continue;
     while(await n('x')!==x){const old=await n('x'),d=x>old?1:-1;await tap(d===1?2:1);await expect('x',old+d);}
     while(await n('y')!==y){const old=await n('y'),d=y>old?1:-1;await tap(d===1?8:4);await expect('y',old+d);}
     await tap(16);await expect('lit',++lit);
    }
    await expect('phase',4);await expect('matched',10);
   }
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:starcross:v1')),null,'Rush must not write campaign state');
  }else{
   await reach(async()=>await attr('mode')==='intro','native race intro');assert.equal(await saved(),null);
   await tap(4);await reach(async()=>await attr('mode')==='count','start countdown');
   assert.equal(await saved(),null,'countdown does not unlock the full game');
   await reach(async()=>await attr('mode')==='drive','real native GO');
   if(wins){
    let release=await hold(4);
    await reach(async()=>Number(await attr('ms'))>=960,'32 native acceleration ticks');
    assert.equal(await attr('gates'),'1');await release();
    release=await hold(4|1);
    await reach(async()=>Number(await attr('ms'))>=1140,'six native steering ticks');await release();
    release=await hold(4);
    await reach(async()=>await attr('gates')==='2','second directional native gate');await release();
   }
  }
  const verdict=p.locator(wins?'.asr-verdict[data-outcome="clear"]':'.asr-verdict:is([data-outcome="mistake"],[data-outcome="time"])');
  if(!wins)await reach(()=>verdict.isVisible(),'ordinary time-limit failure',2600);
  await verdict.waitFor();
  assert.deepEqual(await saved(),{best:0});
  assert.deepEqual(await p.evaluate(k=>Object.keys(JSON.parse(localStorage.getItem(k)||'{}').entries??{}),save),[cloud,mode.id]);
  await proof(wins?'rush-kana':'rush-miss-kana');
  await p.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();assert.equal(await card.isDisabled(),false);
  const discoveredName=await card.innerText();assert(discoveredName.includes(mode.titleName)&&discoveredName.includes(mode.author),'authentic author and origin are disclosed only after entitlement');
  await act(card);
  assert.equal(await p.locator('[data-licensed-embedded]').count(),0);
  await reach(async()=>await p.locator(mode.title).count()>0,'unlocked full title');
  if(mode.type==='greenhouse'){
   await tap(16);await reach(async()=>await attr('phase')==='active','full native greenhouse');
  }else if(mode.type==='starcross'){
   await tap(16);await reach(async()=>await attr('phase')==='1','full constellation menu');
   await tap(16);await reach(async()=>await attr('phase')==='2','full native nonogram');
  }else{
   await tap(4);await reach(async()=>await attr('mode')==='select','full course selector');
   await tap(4);await reach(async()=>await attr('mode')==='drive','full native rally');
  }
  await proof('full-kana');
  await act(p.locator('[data-asr-library-back]'));await card.waitFor();assert.equal(await card.isDisabled(),false);
  assert.deepEqual(errors,[]);
  await cdp?.detach();await p.close();
  console.log('PASS',mode.type,width,height,wins?'natural Rush win, reload, persistent discovery, full native path':'natural Rush miss, reload, persistent discovery, full native path');
 }
}finally{
 await browser?.close();await vite?.close();if(wroteFixture)await rm(fixture,{force:true});
}
