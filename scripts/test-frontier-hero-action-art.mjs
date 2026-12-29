import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import sharp from 'sharp';
import {setTimeout as delay} from 'node:timers/promises';
const fixtureBytes=await sharp('public/sprites/frontier-quarter/f1_walk.webp').resize(1024,1024,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';
import {HeroActionSprite} from './HeroActionSprite';
import {HERO_ACTIONS,HERO_ACTION_ATLASES,validHeroActionAtlas,registeredHeroAction,heroActionPlan,activeHeroAction,heroActionFrame} from './heroActionArt';
import {battleTiming} from './battleFeedback';
const hero={side:'hero',cell:1},foe={side:'foe',index:0,cell:2},other={side:'foe',index:1,cell:3};
const point=p=>p.cell===1?{x:0,y:0}:p.cell===2?{x:50,y:25}:{x:-50,y:25};
const events=[{art:'slash',from:hero,to:foe,outcome:'hit',hp:-2},{art:'slash',from:hero,to:other,outcome:'hit',hp:-2,sharedStep:true},{art:'arcane',from:foe,to:hero,outcome:'miss'},{art:'guard',from:hero,to:hero,outcome:'power'},{art:'slash',from:foe,to:hero,outcome:'block',hp:-1},{art:'slash',from:other,to:hero,outcome:'hit',hp:-2}];
const cue={revision:82,events,...battleTiming(events)};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const assets={file:'sprites/frontier-quarter/hero-actions/f1/strike.webp',sha256:'a'.repeat(64),cell:256,frames:[40,70,120,30],feet:Array.from({length:4},()=>Array.from({length:4},()=>[.49,.9])),standingFeet:Array.from({length:4},()=>[.5,.92])};
let cases=0;
for(const action of HERO_ACTIONS){
 const a={...assets,file:assets.file.replace('strike',action)};
 check(validHeroActionAtlas('f1',action,a),'valid '+action);cases++;
 for(const broken of [{...a,file:'https://example.com/a.webp'},{...a,sha256:'not-a-hash'},{...a,frames:[0,50]},{...a,feet:a.feet.slice(0,3)},{...a,standingFeet:[[-1,1],[.5,1],[.5,1],[.5,1]]},{...a,cell:999},{...a,feet:a.feet.map(row=>row.slice(1))}]){
  check(!validHeroActionAtlas('f1',action,broken),'reject malformed');cases++;
 }
 for(let row=0;row<4;row++){
  const c={action,facing:row,start:50,end:250,event:0};
  const first=heroActionFrame(a,c,50),last=heroActionFrame(a,c,249.9);
  check(first.col===0&&last.col===3&&first.row===row&&last.row===row,'frame bounds');
  check(Math.abs(first.x-2.56)<.001&&Math.abs(first.y-5.12)<.001,'foot anchor');cases++;
 }
 check(!registeredHeroAction('f1',action,{}),'missing art fallback');cases++;
}
for(const [id,entries] of Object.entries(HERO_ACTION_ATLASES))for(const [action,atlas] of Object.entries(entries))check(validHeroActionAtlas(id,action,atlas),'invalid production registration');
for(const id of ['f1','m1','f2','m2','f3','m3'])for(const a of ['strike','cast','special','evade','hurt','down'])check(registeredHeroAction(id,a),'missing '+id+' '+a);
check(heroActionPlan({...cue,events:[{art:'cometfall',from:hero,to:foe,outcome:'hit',hp:-2}]},0,point,7)[0]?.action==='special','finisher presentation');
const clips=heroActionPlan(cue,0,point,7);
check(clips.filter(c=>c.action==='strike').length===1,'shared step does not replay attack');
check(clips.some(c=>c.action==='evade')&&clips.some(c=>c.action==='guard')&&clips.some(c=>c.action==='hurt'),'incoming reactions');
check(clips[0].facing===1,'attack actual target facing');
const cast={revision:83,events:[{art:'arcane',from:hero,to:other,outcome:'hit',hp:-1}],delays:[0],duration:640,alliesAct:false};
check(heroActionPlan(cast,0,point,8)[0].action==='cast'&&heroActionPlan(cast,0,point,8)[0].facing===2,'cast actual direction');
const fatal={revision:84,events:[{art:'slash',from:foe,to:hero,outcome:'hit',hp:-3}],delays:[0],duration:640,alliesAct:false,ending:{hp:3}};
const loss=heroActionPlan(fatal,2,point,9);
check(loss[0].action==='down'&&loss[0].end===640,'fatal pre-defeat HP');
check(activeHeroAction(loss,640)===undefined&&activeHeroAction(loss,200)?.action==='down','clip ends with cue');
const moved={revision:85,events:[{art:'wind',from:hero,to:{...hero,cell:2},outcome:'move'}],delays:[0],duration:640,alliesAct:false};
check(heroActionPlan(moved,0,point,9)[0].action==='move','move real cue');
check(heroActionPlan({...cue,events:[{art:'slash',from:foe,to:other,outcome:'hit',hp:-5}],delays:[0]},0,point,9).length===0,'no hero animation for unrelated actor');
check(activeHeroAction([{action:'strike',facing:0,start:0,end:200,event:0},{action:'hurt',facing:0,start:80,end:250,event:1}],100)?.action==='hurt','hurt priority');
window.cases=cases+9;
// Observe actual native image decode (not just request completion).
window.loads=[];
const NativeImage=window.Image;
window.Image=function(...args){const image=new NativeImage(...args);image.addEventListener('load',()=>window.loads.push([image.naturalWidth,image.naturalHeight]));return image;};
// Reproduce the real race deterministically: browser preference is already
// updated, but subscription delivery may lag behind the subsequent cue.
window.deferMedia=false;window.queuedMedia=[];
const nativeMatchMedia=window.matchMedia.bind(window);
window.matchMedia=query=>{
 const media=nativeMatchMedia(query);
 if(query!=='(prefers-reduced-motion: reduce)')return media;
 const add=media.addEventListener.bind(media),remove=media.removeEventListener.bind(media),wrappers=new Map();
 media.addEventListener=(type,fn,...opts)=>{
  if(type!=='change')return add(type,fn,...opts);
  const wrapped=event=>window.deferMedia?window.queuedMedia.push(()=>fn(event)):fn(event);
  wrappers.set(fn,wrapped);return add(type,wrapped,...opts);
 };
 media.removeEventListener=(type,fn,...opts)=>remove(type,wrappers.get(fn)??fn,...opts);
 return media;
};
window.releaseMedia=()=>{window.deferMedia=false;for(const run of window.queuedMedia.splice(0))run();};
const catalogs={valid:{f1:{strike:assets}},invalid:{f1:{strike:{...assets,cell:384}}},stand:{}};
const root=createRoot(document.querySelector('main'));
window.run=(mode,motion=true,revision=100)=>{
 const atlasCue={revision,events:[{art:'slash',from:hero,to:foe,outcome:'hit',hp:-2}],delays:[0],duration:640,alliesAct:false};
 const catalog=catalogs[mode];
 flushSync(()=>root.render(<div className="sa-quarter-combat" style={{width:220,height:180,position:'relative'}}><HeroActionSprite portrait="f1" direction={0} motion={motion} cue={atlasCue} point={point} hp={9} catalog={catalog}/></div>));
};
window.run('stand');
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'}),errors=[],requests=[];
  if(process.env.HERO_ACTION_CPU_THROTTLE){const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.HERO_ACTION_CPU_THROTTLE)});}
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const path=new URL(r.request().url()).pathname;
   if(path==='/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'});
   if(path.includes('hero-actions/')){requests.push(path);return r.fulfill({body:fixtureBytes,contentType:'image/webp'});}
   const file='public'+path;return existsSync(file)?r.fulfill({path:file}):r.abort();
  });
  const origin=new Date(2026,0,1);
  await page.clock.install({time:origin});
  await page.clock.pauseAt(new Date(origin.getTime()+1000));
  await page.goto('http://localhost/');await page.addScriptTag({content:outputFiles[0].text});
  const hero=page.locator('.sa-quarter-hero');await hero.waitFor();
  assert.equal(await hero.getAttribute('viewBox'),'0 0 256 256');
  assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/f1.webp');
  assert.equal(requests.length,0);
  assert((await page.evaluate(()=>window.cases))>=90);
  // Poll React commits and native image decoding with real Node time while
  // animation time stays frozen. Do not advance the combat clock to wait for
  // browser/CI scheduling, and do not weaken the exact frame boundaries.
  const until=async(check,label)=>{
   for(let i=0;i<200;i++){if(await check())return;await delay(25);}
   assert.fail(label);
  };
  const action=()=>hero.getAttribute('data-hero-action');
  const standing=async()=>{
   assert.equal(await action(),null);
   assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/f1.webp');
  };
  // Test-only registration points to the existing walking atlas. Never publish
  // this as genuine action artwork. Preload while motion is off.
  await page.evaluate(()=>window.run('valid',false,101));
  await until(()=>page.evaluate(()=>window.loads.length===1),'valid fixture native decode');
  await standing();
  await page.evaluate(()=>window.run('valid',true,102));
  await until(async()=>await action()==='strike','strike visible at cue start');
  assert.equal(await hero.getAttribute('data-hero-action-row'),'1');
  assert.equal(await hero.getAttribute('data-hero-action-frame'),'0');
  assert(Math.abs(Number(await hero.locator('svg').getAttribute('x'))-2.56)<.001);
  // At elapsed 112ms the native rAF frame is in weighted frame 2; at
  // elapsed 208ms it's in the final frame. 240ms must be standing.
  await page.clock.runFor(112);
  await until(async()=>await hero.getAttribute('data-hero-action-frame')==='2','strike frame 2 at 112ms');
  await page.clock.runFor(96);
  await until(async()=>await hero.getAttribute('data-hero-action-frame')==='3','strike last frame at 208ms');
  await page.clock.runFor(32);
  await until(async()=>await action()===null,'strike ended after 210ms window');
  await standing();
  await page.evaluate(()=>window.run('invalid',true,103));
  await until(()=>page.evaluate(()=>window.loads.length===2),'invalid dimensions native decode');
  await page.clock.runFor(64);await standing();
  await page.evaluate(()=>window.run('valid',false,104));
  await until(()=>page.evaluate(()=>window.loads.length===3),'valid fixture reloaded');
  await page.clock.runFor(64);await standing();
  await page.evaluate(()=>window.run('valid',true,105));
  await until(async()=>await action()==='strike','strike before media change');
  await page.evaluate(()=>{window.deferMedia=true;});
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
  // Start a fresh cue immediately after the browser preference changes:
  // the current preference must be used even before its change event.
  await page.evaluate(()=>window.run('valid',true,106));await standing();
  await page.clock.runFor(96);await standing();
  await page.evaluate(()=>window.releaseMedia());
  // Re-enable; the interrupted cue can resume only within its own window.
  await page.emulateMedia({reducedMotion:'no-preference'});
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),false);
  await page.evaluate(()=>window.run('valid',true,107));
  await until(async()=>await action()==='strike','strike before live media change');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.runFor(32);
  await until(async()=>await action()===null,'live cue suppressed while within strike window');
  await standing();
  assert.deepEqual(errors,[]);await page.close();
  console.log('Hero action art validation, empty release fallback, fixture playback/orientation, bad dimensions and reduced-motion',width,height,'PASS');
 }
}finally{await browser.close()}
