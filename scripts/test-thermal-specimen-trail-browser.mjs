import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename,join} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import sharp from 'sharp';
import {thermalDriver,thermalThumbRecipe,MASK} from './fixtures/rush-cohort121-thermal.mjs';
const out=process.env.THERMAL_PROOF||'tmp/thermal-specimen-proof',scratch=await mkdtemp(join(tmpdir(),'thermal-proof-'));
const path='/thermal-specimen-proof',entry='.thermal-specimen-proof-'+basename(scratch)+'.tsx';
const save='learning-rogue:thermal-specimen-trail:v1';
const proof=[];
let vite,browser;
const copy=`import React from 'react';
import {createRoot} from 'react-dom/client';
import {ThermalSpecimenTrail} from './src/mini-games/after-school-rush/pocket/thermal-specimen-trail/ThermalSpecimenTrail';
import './src/mini-games/after-school-rush/arcade.css';
import './src/mini-games/after-school-rush/pocket/pocketOnly.css';
const root=createRoot(document.getElementById('root')!);
let mode='full',hostTimedOut=false,locale='JAPANESE',palette='pocket',seed=0,gain=1;
const result={play:0,end:[],score:[]};
Object.assign(window,{thermalResult:result,openThermal:(m:string,l:string,p:string)=>{mode=m;locale=l;palette=p;hostTimedOut=false;gain=1;seed++;result.play=0;result.end=[];result.score=[];render();},
 cutoff:()=>{hostTimedOut=true;render();},master:(g:number)=>{gain=g;render();}});
function render(){root.render(<div className="asr-root"><div className="asr-native-cabinet"><div className="asr-cabinet-content"><ThermalSpecimenTrail key={seed} embedded={mode!=='full'} untimedTrial={mode==='jikkuri'} hostOwnsDeadline={mode!=='full'} hostTimedOut={hostTimedOut} languageMode={locale} palette={palette as 'pocket'|'original'} getSfxLevel={()=>gain} onPlayable={()=>result.play++} onTrialEnd={mode==='full'?undefined:(w:boolean)=>result.end.push(w as never)} onScore={n=>result.score.push(n as never)}/></div></div></div>);}
render();`;
async function boot(p,mode='jikkuri',locale='JAPANESE',palette='pocket'){
 await p.evaluate(([m,l,pl])=>window.openThermal(m,l,pl),[mode,locale,palette]);
 const actor=p.locator('.thermal-specimen-trail');
 await p.clock.runFor(80);
 for(let i=0;i<125;i++){
  if(await actor.getAttribute('data-thermal-scene')===(mode==='full'?'title':'field'))break;
  await p.clock.runFor(52);await new Promise(r=>setTimeout(r,12));
 }
 assert.equal(await actor.getAttribute('data-thermal-scene'),mode==='full'?'title':'field');
 await actor.focus();
 return actor;
}
const sound=page=>page.evaluate(()=>window.thermalSounds);
const results=p=>p.evaluate(()=>window.thermalResult);
const png=actor=>actor.locator('canvas').evaluate(c=>c.toDataURL('image/png')).then(s=>Buffer.from(s.split(',')[1],'base64'));
const measure=actor=>actor.getAttribute('data-thermal-cells');
const h=b=>createHash('sha256').update(b).digest('hex');
try{
 await mkdir(out,{recursive:true});await writeFile(entry,copy,{flag:'wx'});
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},logLevel:'error',cacheDir:join(scratch,'vite-cache'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'thermal-proof-route',configureServer(s){
  s.middlewares.use(path,(_req,res)=>{res.setHeader('content-type','text/html');res.end('<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0;background:#102328}button{font-family:inherit}</style><div id="root"></div><script type="module" src="/'+entry+'"></script></html>');});
 }}]});
 await vite.listen();browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
 args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--no-proxy-server']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+path;
 for(const [width,height] of [[1120,760],[320,568],[568,320],[390,844],[844,390]]){
  const mobile=width<1000;
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{window.thermalSounds=0;const old=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.thermalSounds++;return old.apply(this,a);};});
  await p.clock.install({time:new Date('2026-12-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  for(let i=0;!await p.evaluate(()=>typeof window.openThermal==='function')&&i<180;i++){
   await p.clock.runFor(35);await new Promise(r=>setTimeout(r,20));
  }
  let actor;
  const advance=ms=>p.clock.runFor(ms);
  const hit=async key=>{
   if(mobile)await actor.locator('[data-thermal-control="'+MASK[key]+'"]').tap();
   else await p.keyboard.press(key);
  };
  const read=k=>actor.getAttribute('data-thermal-'+k);
  const d=thermalDriver({hit,advance,read});
  actor=await boot(p,'jikkuri');
  assert.equal(await read('untimed'),'1');
  assert.equal(await p.locator('[data-thermal-control]').count(),6);
  const ratios=await actor.locator('canvas').evaluate(c=>({width:c.width,height:c.height}));
  assert.deepEqual(ratios,{width:128,height:64});
  const laid=await actor.locator('canvas').boundingBox();assert(laid&&laid.width>80&&Math.abs(laid.width/laid.height-2)<.09);
  for(const elem of await actor.locator('[data-thermal-control]').all()){
   const b=await elem.boundingBox();assert(b&&b.width>=44&&b.height>=44,'six controls remain touch-sized '+width+'x'+height+' '+JSON.stringify(b));
   assert(b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'controls remain visible');
  }
  const preview=await png(actor);if(width===1120){
   // Exact shared capture recipe: only approved keyboard inputs, stable native witness.
   for(const {keys,ms,after} of thermalThumbRecipe.input){for(const key of keys)await p.keyboard.down(key);
    await advance(ms);for(const key of keys)await p.keyboard.up(key);await advance(after);}
   assert.equal(await read('calibration'),'1');assert.equal(await read('phase'),'0');assert.deepEqual((await results(p)).end,[]);
   const actual=await png(actor);assert.notEqual(h(actual),h(preview));await writeFile(join(out,'action-frame.png'),actual);
   let webp=await sharp(actual).resize(256,128,{fit:'fill',kernel:'nearest'}).webp({quality:83,effort:4}).toBuffer();
   if(webp.length>11000)webp=await sharp(actual).resize(224,112,{fit:'fill',kernel:'nearest'}).webp({quality:76,effort:4}).toBuffer();
   const md=await sharp(webp).metadata();assert(webp.length>240&&webp.length<=11000&&md.width===2*md.height);
   const file='lab--pocket-thermal-specimen-trail.webp';
   await writeFile(join(out,file),webp);
   await writeFile(join(out,'thermal-image-evidence.json'),JSON.stringify({[thermalThumbRecipe.id]:{file,digest:h(webp),bytes:webp.length,evidence:thermalThumbRecipe.evidence}},null,2)+'\n');
   if(process.env.THERMAL_CAPTURE_PRODUCT==='1'){
    const gallery='public/sprites/after-school-rush/gameplay-thumbs';await mkdir(gallery,{recursive:true});await writeFile(join(gallery,file),webp);
   }
   actor=await boot(p,'jikkuri');
  }
  const live=await measure(actor);
  if(width===1120){
   await advance(44000);assert.equal(await measure(actor),live);assert.deepEqual(await results(p),{play:0,end:[],score:[]});
   await d.tape(-1,'connectWithoutSweep');assert.equal(await read('beacons'),'2');assert.equal(await read('calibration'),'0');
   assert.deepEqual(await results(p),{play:0,end:[],score:[]});
   await d.tape(-1,'lateSweep');
  }else await d.tape(-1,'solve');
  assert.equal(await read('phase'),'1');assert.equal(await read('beacons'),'2');assert.equal(await read('calibration'),'1');assert.equal(await read('heat'),'0');
  const val=await results(p);assert.equal(val.play,1);assert.deepEqual(val.end,[true]);assert(val.score[0]>160);
  await p.screenshot({path:join(out,'thermal-clear-'+width+'x'+height+'.png')});
  proof.push({width,height,mode:'jikkuri',lcd:laid,score:val.score[0],via:mobile?'real touch':'real keyboard'});
  if(width===1120){
   actor=await boot(p,'jikkuri');await p.evaluate(()=>window.cutoff());await advance(61000);
   assert.equal(await read('host-cut'),'0');await d.tape(-1,'twoHeat');assert.equal(await read('phase'),'2');assert.equal(await read('heat'),'2');assert.deepEqual(await results(p),{play:0,end:[false],score:[]});
   actor=await boot(p,'timed');await p.evaluate(()=>window.cutoff());await advance(80);
   assert.equal(await read('host-cut'),'1');assert.equal(await read('phase'),'3');assert.deepEqual(await results(p),{play:0,end:[],score:[]});
   actor=await boot(p,'timed');await d.tape(-1,'disconnected');assert.equal(await read('beacons'),'0');assert.deepEqual((await results(p)).end,[]);
   actor=await boot(p,'timed');await d.tape(-1,'solve');assert.deepEqual((await results(p)).end,[true]);assert.equal(await read('host-cut'),'0');
   actor=await boot(p,'full','HIRAGANA','original');assert.equal(await actor.getAttribute('aria-label'),'ゆけむりの ひょうほんみち');
   await hit('z');await advance(65);assert.equal(await read('scene'),'levels');
   await hit('z');await advance(65);assert.equal(await read('scene'),'field');
   const initial=await sound(p);
   await d.tape(0,'survey');assert.equal(await read('calibration'),'1');
   await p.waitForFunction(n=>window.thermalSounds>n,initial,{timeout:4000});assert((await sound(p))>initial);
   await p.evaluate(()=>window.master(0));await advance(100);
   const zero=await sound(p);await hit('ArrowLeft');await advance(66);await hit('z');await advance(65);assert.equal(await sound(p),zero,'master silent');
   await p.evaluate(()=>window.master(1));await advance(65);
   const mute=actor.getByRole('button',{name:'ゲームのおと',exact:true});await mute.click();assert.equal(await mute.getAttribute('aria-pressed'),'false');
   const quiet=await sound(p);
   actor=await boot(p,'full','ENGLISH','original');assert.equal(await actor.getAttribute('aria-label'),'Thermal Specimen Trail');
   await hit('z');await advance(65);await hit('z');await advance(66);await d.tape(0,'solve');
   assert.equal(await read('phase'),'1');assert.equal(await sound(p),quiet,'persistent local mute');
   const stored=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);
   assert.equal(stored.open,2);assert(stored.best>160);
   await p.reload({waitUntil:'domcontentloaded'});
   for(let i=0;!await p.evaluate(()=>typeof window.openThermal==='function')&&i<180;i++){await advance(35);await new Promise(r=>setTimeout(r,20));}
   actor=await boot(p,'full');await hit('z');await advance(65);assert.equal(await read('scene'),'levels');
   assert.equal(await read('room'),'1');assert.equal(await read('open'),'2');
   await hit('z');await advance(65);assert.equal(await read('scene'),'field');assert.equal(await read('room'),'1');
   await p.screenshot({path:join(out,'thermal-full-reloaded.png')});
  }
  assert.deepEqual(errs,[]);await p.close();
 }
 await writeFile(join(out,'thermal-layout-evidence.json'),JSON.stringify(proof,null,2)+'\n');
 console.log('THERMAL_BROWSER: 5 layouts; real keyboard+touch win; 44s no-cut and >60s real heat failure; deep route+calibration; normal host cutoff; persistent full save and sound/mute; real 2:1 frame.');
}finally{await browser?.close();await vite?.close();await rm(scratch,{recursive:true,force:true});await rm(entry,{force:true});}
