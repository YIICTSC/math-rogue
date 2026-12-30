import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync} from 'node:fs';
import sharp from 'sharp';
import {setTimeout as delay} from 'node:timers/promises';
const fixtureBytes=await sharp('public/sprites/frontier-quarter/f1_walk.webp').resize(1024,1024,{kernel:'nearest'}).webp({lossless:true}).toBuffer();
const singleFixture=await sharp(fixtureBytes).extract({left:0,top:0,width:256,height:1024}).webp({lossless:true}).toBuffer();
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';
import {HeroActionSprite} from './HeroActionSprite';
import {HERO_ACTIONS,HERO_ACTION_ATLASES,validHeroActionAtlas,registeredHeroAction,heroActionDirectionAvailable,heroActionPhysicalRow,heroActionPlan,activeHeroAction,heroActionFrame} from './heroActionArt';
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
 for(const broken of [{...a,file:'https://example.com/a.webp'},{...a,sha256:'not-a-hash'},{...a,frames:[0,50]},{...a,frames:Array(4)},{...a,frames:Array(1),feet:a.feet.map(row=>[row[0]])},{...a,feet:Array(4)},{...a,feet:a.feet.map(row=>Array(4))},{...a,standingFeet:Array(4)},{...a,standingFeet:[Array(2),...a.standingFeet.slice(1)]},{...a,feet:a.feet.slice(0,3)},{...a,standingFeet:[[-1,1],[.5,1],[.5,1],[.5,1]]},{...a,cell:999},{...a,feet:a.feet.map(row=>row.slice(1))},{...a,directions:[]},{...a,directions:[1,1]},{...a,directions:[4]},{...a,directions:[1.5]},{...a,directions:null},{...a,rows:[0,1,1,3]},{...a,rows:[0,1,2,4]},{...a,rows:[0,1,2]},{...a,rows:null},{...a,rows:[0,1,,3]}]){
  check(!validHeroActionAtlas('f1',action,broken),'reject malformed');cases++;
 }
 for(let row=0;row<4;row++){
  const c={action,facing:row,start:50,end:250,event:0};
  const first=heroActionFrame(a,c,50),last=heroActionFrame(a,c,249.9);
  const fixed=['strike','cast','special','evade'].includes(action)?2:action==='hurt'?1:action==='down'?3:undefined;
  check(first.col===(fixed??0)&&last.col===(fixed??3)&&first.row===row&&last.row===row,'frame bounds');
  for(let ms=50;ms<250;ms++){
   const f=heroActionFrame(a,c,ms);
   check(fixed===undefined||f.col===fixed,'legacy atlas retains one contact pose for entire clip');cases++;
  }
  const one={...a,frames:[40],feet:a.feet.map(v=>[v[0]])};
  check(validHeroActionAtlas('f1',action,one),'accept a native one-column atlas');
  check(!validHeroActionAtlas('f1',action,{...one,feet:a.feet}),'reject one-column metadata paired with four foot anchors');
  for(const ms of [50,100,249.9]){
   const f=heroActionFrame(one,c,ms);check(f.col===0&&f.row===row&&f.width===256&&f.height===1024,'true single column coordinates');cases++;
  }
  check(Math.abs(first.x-2.56)<.001&&Math.abs(first.y-5.12)<.001,'foot anchor');cases++;
 }
 check(!registeredHeroAction('f1',action,{}),'missing art fallback');cases++;
}
for(const [id,entries] of Object.entries(HERO_ACTION_ATLASES))for(const [action,atlas] of Object.entries(entries)){
 check(validHeroActionAtlas(id,action,atlas),'invalid production registration');
 const n=atlas.frames.length,fixed=action==='down'?n-1:action==='hurt'?Math.min(1,n-1):Math.min(2,n-1);
 for(let d=0;d<4;d++)for(const ms of [0,64,128,169]){
  const f=heroActionFrame(atlas,{action,facing:d,start:0,end:170,event:0},ms);
  check(f.row===(atlas.rows?.[d]??d)&&f.width===n*atlas.cell&&f.height===4*atlas.cell,'production crop/dimensions');
  if(['strike','cast','special','evade','hurt','down'].includes(action))check(f.col===fixed,'production fixed pose');
  check(heroActionDirectionAvailable(atlas,d)===(!atlas.directions||atlas.directions.includes(d)),'production direction mask');
 }
}
for(const id of ['f1','m1','f2','m2','f3','m3'])for(const a of ['strike','cast','special','evade','hurt','down'])check(registeredHeroAction(id,a),'missing '+id+' '+a);
// Historical verified four-column metadata is kept solely as a synthetic browser fixture, so newly registered one-column production art cannot erase the legacy direction/foot/fallback regression proof.
const legacy={"m5":{"evade":{"file":"sprites/frontier-quarter/hero-actions/m5/evade.webp","sha256":"121b2375dcc082041c8b28f414099341b3d813b2c5f5f9417aaf21a3ff55e292","cell":256,"frames":[32,43,62,39],"standingFeet":[[0.56640625,0.9140625],[0.4375,0.9140625],[0.546875,0.9140625],[0.4140625,0.9140625]],"feet":[[[0.56640625,0.90234375],[0.5625,0.90234375],[0.5625,0.90234375],[0.56640625,0.90234375]],[[0.51171875,0.90234375],[0.484375,0.90625],[0.578125,0.90625],[0.53125,0.90625]],[[0.50390625,0.90625],[0.4921875,0.90625],[0.3984375,0.90625],[0.5078125,0.90625]],[[0.5390625,0.90625],[0.421875,0.90234375],[0.39453125,0.91015625],[0.4609375,0.90625]]]},"cast":{"file":"sprites/frontier-quarter/hero-actions/m5/cast.webp","rows":[3,0,2,1],"sha256":"766cac85c63b5e0d392c3289bb6f3916c22daeaad0b109302de67f276e93b564","cell":256,"frames":[42,44,49,45],"standingFeet":[[0.56640625,0.9140625],[0.4375,0.9140625],[0.546875,0.9140625],[0.4140625,0.9140625]],"feet":[[[0.47265625,0.90625],[0.3984375,0.91015625],[0.3984375,0.91015625],[0.37109375,0.90625]],[[0.41015625,0.90234375],[0.41015625,0.90234375],[0.41015625,0.90234375],[0.41015625,0.90234375]],[[0.5,0.90625],[0.57421875,0.91015625],[0.58203125,0.90625],[0.609375,0.90625]],[[0.53515625,0.90625],[0.5078125,0.90625],[0.4765625,0.90625],[0.45703125,0.90625]]]},"hurt":{"file":"sprites/frontier-quarter/hero-actions/m5/hurt.webp","rows":[3,0,1,2],"directions":[0,1,2],"sha256":"a34e9bc85493cd799dd4a517c50e68fce05f326859968d4a955db79049836227","cell":256,"frames":[34,46,52,38],"standingFeet":[[0.56640625,0.9140625],[0.4375,0.9140625],[0.546875,0.9140625],[0.4140625,0.9140625]],"feet":[[[0.4375,0.92578125],[0.40625,0.9296875],[0.3984375,0.9296875],[0.4296875,0.9296875]],[[0.5546875,0.9296875],[0.35546875,0.9296875],[0.625,0.9296875],[0.5625,0.9296875]],[[0.40625,0.9296875],[0.359375,0.92578125],[0.609375,0.9296875],[0.40625,0.9296875]],[[0.5625,0.9296875],[0.578125,0.9296875],[0.59375,0.9296875],[0.57421875,0.9296875]]]},"down":{"file":"sprites/frontier-quarter/hero-actions/m5/down.webp","rows":[3,0,1,2],"directions":[0,1,3],"sha256":"15f5f21776e398a2956d7b648fcef8f1af3c83dd8adbfabd9d4a8a7d7f44b806","cell":256,"frames":[38,45,55,75],"standingFeet":[[0.56640625,0.9140625],[0.4375,0.9140625],[0.546875,0.9140625],[0.4140625,0.9140625]],"feet":[[[0.36328125,0.9296875],[0.36328125,0.9296875],[0.296875,0.9296875],[0.36328125,0.92578125]],[[0.33203125,0.9296875],[0.4296875,0.92578125],[0.69921875,0.92578125],[0.6015625,0.92578125]],[[0.375,0.92578125],[0.40234375,0.9296875],[0.31640625,0.9296875],[0.49609375,0.9296875]],[[0.5859375,0.9296875],[0.3515625,0.92578125],[0.453125,0.92578125],[0.46875,0.9296875]]]}},"m6":{"strike":{"file":"sprites/frontier-quarter/hero-actions/m6/strike.webp","rows":[1,0,2,3],"sha256":"b01d4d532d0e3f169939660f6f81d29a5a06f90ebe0a1b7bbc408f747d5d4d20","cell":256,"frames":[46,48,71,45],"standingFeet":[[0.546875,0.93359375],[0.4453125,0.93359375],[0.5546875,0.93359375],[0.421875,0.93359375]],"feet":[[[0.41796875,0.9296875],[0.390625,0.9296875],[0.3671875,0.9296875],[0.421875,0.9296875]],[[0.53515625,0.9296875],[0.48828125,0.9296875],[0.45703125,0.9296875],[0.5390625,0.9296875]],[[0.578125,0.9296875],[0.6015625,0.9296875],[0.640625,0.9296875],[0.5859375,0.9296875]],[[0.4140625,0.9296875],[0.45703125,0.9296875],[0.49609375,0.9296875],[0.390625,0.9296875]]]},"cast":{"file":"sprites/frontier-quarter/hero-actions/m6/cast.webp","rows":[1,0,2,3],"directions":[1,2,3],"sha256":"0402ecc9f2e7fc929f442230b264dbc4cc5183338d24f93ed058bd7a4e100c66","cell":256,"frames":[42,44,49,45],"standingFeet":[[0.546875,0.93359375],[0.4453125,0.93359375],[0.5546875,0.93359375],[0.421875,0.93359375]],"feet":[[[0.42578125,0.9296875],[0.39453125,0.9296875],[0.375,0.9296875],[0.390625,0.9296875]],[[0.45703125,0.9296875],[0.390625,0.9296875],[0.390625,0.9296875],[0.3984375,0.9296875]],[[0.57421875,0.9296875],[0.60546875,0.9296875],[0.62890625,0.9296875],[0.6015625,0.9296875]],[[0.40234375,0.9296875],[0.46875,0.9296875],[0.4765625,0.9296875],[0.45703125,0.9296875]]]}}};
const fullEvade=legacy.m5.evade;
check(fullEvade&&[0,1,2,3].every(d=>heroActionDirectionAvailable(fullEvade,d)),'retaken NE evade is registered');
const partial={...fullEvade,directions:[1,2,3]};
check(partial&&[0,1,2,3].map(d=>heroActionDirectionAvailable(partial,d)).join(',')==='false,true,true,true','held NE never a registered presentation direction');
const fullCast=legacy.m5.cast;
check(fullCast&&[0,1,2,3].every(d=>heroActionDirectionAvailable(fullCast,d)),'retaken NW cast is registered');
const partialCast={...fullCast,directions:[0,1,2]};
check([0,1,2,3].map(d=>heroActionDirectionAvailable(partialCast,d)).join(',')==='true,true,true,false','cast NW held');
for(const d of [0,1,2,3]){
 const row=[3,0,2,1][d];check(heroActionPhysicalRow(partialCast,d)===row,'cast physical row remap');
 const f=heroActionFrame(partialCast,{action:'cast',facing:d,start:0,end:170,event:0},0);
 check(f.row===row&&Math.abs(f.x-(partialCast.standingFeet[d][0]-partialCast.feet[row][2][0])*256)<.001,'cast logical foot ground');
}
const partialHurt=legacy.m5.hurt;
check(partialHurt&&[0,1,2,3].map(d=>heroActionDirectionAvailable(partialHurt,d)).join(',')==='true,true,true,false','m5 NW hurt held only');
for(const d of [0,1,2,3]){
 const row=[3,0,1,2][d];check(heroActionPhysicalRow(partialHurt,d)===row,'hurt physical row remap');
 const f=heroActionFrame(partialHurt,{action:'hurt',facing:d,start:0,end:176,event:0},0);
 check(f.row===row&&Math.abs(f.x-(partialHurt.standingFeet[d][0]-partialHurt.feet[row][1][0])*256)<.001,'hurt logical foot ground');
}
const partialDown=legacy.m5.down;
check(partialDown&&[0,1,2,3].map(d=>heroActionDirectionAvailable(partialDown,d)).join(',')==='true,true,false,true','m5 SW down held only');
for(const d of [0,1,2,3]){
 const row=[3,0,1,2][d];check(heroActionPhysicalRow(partialDown,d)===row,'down physical row remap');
 const f=heroActionFrame(partialDown,{action:'down',facing:d,start:0,end:640,event:0},0);
 check(f.row===row&&Math.abs(f.x-(partialDown.standingFeet[d][0]-partialDown.feet[row][3][0])*256)<.001,'down logical foot ground');
}
const m6Strike=legacy.m6.strike,m6Cast=legacy.m6.cast;
check(m6Strike&&[0,1,2,3].every(d=>heroActionDirectionAvailable(m6Strike,d)),'m6 complete strike');
check(m6Cast&&[0,1,2,3].map(d=>heroActionDirectionAvailable(m6Cast,d)).join(',')==='false,true,true,true','m6 NE cast held only');
for(const a of [m6Strike,m6Cast])for(const d of [0,1,2,3]){
 const row=[1,0,2,3][d];check(heroActionPhysicalRow(a,d)===row,'m6 physical row remap');
 const f=heroActionFrame(a,{action:'strike',facing:d,start:0,end:210,event:0},0);
 check(f.row===row&&Math.abs(f.x-(a.standingFeet[d][0]-a.feet[row][2][0])*256)<.001,'m6 logical foot ground');
}
for(const id of ['f1','m1','f2','m2','f3','m3'])for(const a of ['strike','cast','special','evade','hurt','down'])check([0,1,2,3].every(d=>heroActionDirectionAvailable(registeredHeroAction(id,a),d)),'existing complete action remains four directions');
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
window.loads=[];window.failures=[];
const NativeImage=window.Image;
window.Image=function(...args){const image=new NativeImage(...args);image.addEventListener('load',()=>window.loads.push([image.naturalWidth,image.naturalHeight]));image.addEventListener('error',()=>window.failures.push(image.src));return image;};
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
const catalogs={valid:{f1:{strike:assets}},invalid:{f1:{strike:{...assets,cell:384}}},broken:{f1:{strike:{...assets,sha256:'b'.repeat(64)}}},pending:{f1:{strike:{...assets,sha256:'c'.repeat(64)}}},alternate:{m1:{strike:{...assets,file:'sprites/frontier-quarter/hero-actions/m1/strike.webp',sha256:'d'.repeat(64)}}},switching:{f1:{strike:{...assets,sha256:'e'.repeat(64)}}},single:{f2:{strike:{...assets,file:assets.file.replace('/f1/','/f2/'),sha256:'f'.repeat(64),frames:[40],feet:assets.feet.map(row=>[row[0]])}}},stand:{}};
const root=createRoot(document.querySelector('main'));
let lastCue;
window.run=(mode,motion=true,revision=100,portrait='f1')=>{
 const atlasCue=lastCue?.revision===revision?lastCue:{revision,events:[{art:'slash',from:hero,to:foe,outcome:'hit',hp:-2}],delays:[0],duration:640,alliesAct:false};
 lastCue=atlasCue;const catalog=catalogs[mode];
 flushSync(()=>root.render(<div className="sa-quarter-combat" style={{width:220,height:180,position:'relative'}}><HeroActionSprite portrait={portrait} direction={0} motion={motion} cue={atlasCue} point={point} hp={9} catalog={catalog}/></div>));
};
window.runPartial=(row,cast=false,full=false)=>{
 const positions=[{x:40,y:-20},{x:40,y:20},{x:-40,y:20},{x:-40,y:-20}];
 const partialCue={revision:(full?400:0)+(cast?300:200)+row,events:cast?[{art:'arcane',from:hero,to:foe,outcome:'hit',hp:-1}]:[{art:'slash',from:foe,to:hero,outcome:'miss'}],delays:[0],duration:640,alliesAct:false};
 const actualPoint=p=>p.side==='hero'?{x:0,y:0}:positions[row];
 flushSync(()=>root.render(<div className="sa-quarter-combat" style={{width:220,height:180,position:'relative'}}><HeroActionSprite portrait="m5" direction={cast?0:row===0?2:row} motion={true} cue={partialCue} point={actualPoint} hp={9} catalog={cast?{m5:{cast:full?fullCast:partialCast}}:{m5:{evade:full?fullEvade:partial}}}/></div>));
};
window.runHurt=row=>{
 const positions=[{x:40,y:-20},{x:40,y:20},{x:-40,y:20},{x:-40,y:-20}];
 const c={revision:600+row,events:[{art:'slash',from:foe,to:hero,outcome:'hit',hp:-1}],delays:[0],duration:640,alliesAct:false};
 const locate=p=>p.side==='hero'?{x:0,y:0}:positions[row];
 flushSync(()=>root.render(<div className="sa-quarter-combat" style={{width:220,height:180,position:'relative'}}><HeroActionSprite portrait="m5" direction={0} motion={true} cue={c} point={locate} hp={9} catalog={{m5:{hurt:partialHurt}}}/></div>));
};
window.runDown=row=>{
 const positions=[{x:40,y:-20},{x:40,y:20},{x:-40,y:20},{x:-40,y:-20}];
 const c={revision:700+row,events:[{art:'slash',from:foe,to:hero,outcome:'hit',hp:-1}],delays:[0],duration:640,alliesAct:false,ending:{hp:1}};
 const locate=p=>p.side==='hero'?{x:0,y:0}:positions[row];
 flushSync(()=>root.render(<div className="sa-quarter-combat" style={{width:220,height:180,position:'relative'}}><HeroActionSprite portrait="m5" direction={0} motion={true} cue={c} point={locate} hp={0} catalog={{m5:{down:partialDown}}}/></div>));
};
window.runM6=(row,kind)=>{
 const positions=[{x:40,y:-20},{x:40,y:20},{x:-40,y:20},{x:-40,y:-20}];
 const c={revision:800+row+(kind==='cast'?4:0),events:[{art:kind==='cast'?'arcane':'slash',from:hero,to:foe,outcome:'hit',hp:-1}],delays:[0],duration:640,alliesAct:false};
 const locate=p=>p.side==='hero'?{x:0,y:0}:positions[row];
 flushSync(()=>root.render(<div className="sa-quarter-combat" style={{width:220,height:180,position:'relative'}}><HeroActionSprite portrait="m6" direction={2} motion={true} cue={c} point={locate} hp={9} catalog={{m6:kind==='cast'?{cast:m6Cast}:{strike:m6Strike}}}/></div>));
};
window.run('stand');
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'}),errors=[],requests=[];let failImage=false,holdImage=false,heldRoute;
  if(process.env.HERO_ACTION_CPU_THROTTLE){const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.HERO_ACTION_CPU_THROTTLE)});}
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const path=new URL(r.request().url()).pathname;
   if(path==='/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'});
   if(path.includes('hero-actions/')){requests.push(path);if(failImage)return r.abort();if(holdImage){heldRoute=r;return;}return r.fulfill({body:path.includes('/hero-actions/f2/strike.webp')?singleFixture:fixtureBytes,contentType:'image/webp'});}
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
  const standing=async(id='f1')=>{
   assert.equal(await action(),null);
   assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/'+id+'.webp');
  };
  // Test-only registration uses the existing walking atlas. Native requests
  // must be absent when either switch disables motion, even in a cold page.
  const quiet=async(label)=>{await delay(120);await standing();assert.equal(requests.length,0,label);assert.equal(await page.evaluate(()=>window.loads.length),0);};
  await page.evaluate(()=>window.run('valid',false,101));await quiet('motion OFF cold: no atlas HTTP');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>window.run('valid',true,102));await quiet('OS reduced cold: no atlas HTTP');
  console.log('Cold action atlas requests',width,height,'motion OFF=0, OS reduced=0');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>window.run('valid',true,103));
  await until(()=>page.evaluate(()=>window.loads.length===1),'valid enabled native decode');
  await until(async()=>await action()==='strike','first enabled strike visible at cue start');
  assert.equal(await hero.getAttribute('data-hero-action-row'),'1');
  assert.equal(await hero.getAttribute('data-hero-action-frame'),'2');
  assert(Math.abs(Number(await hero.locator('svg').getAttribute('x'))-2.56)<.001);
  // The fixed contact pose must remain unchanged, including re-enable
  // during the very same cue without rewinding the combat clock.
  await page.clock.runFor(112);
  await until(async()=>await hero.getAttribute('data-hero-action-frame')==='2','strike frame 2 at 112ms');
  await page.evaluate(()=>window.run('valid',false,103));await standing();
  const warmRequests=requests.length;
  await page.clock.runFor(96);await standing();assert.equal(requests.length,warmRequests,'disabled warm state makes no requests');
  await page.evaluate(()=>window.run('valid',true,103));
  await until(async()=>await hero.getAttribute('data-hero-action-frame')==='2','same cue retains contact pose at 208ms');
  assert.equal(await page.evaluate(()=>window.loads.length),1,'same selected catalog reuses validated decode');
  await page.clock.runFor(32);
  await until(async()=>await action()===null,'strike ended after 210ms window');await standing();
  await page.evaluate(()=>window.run('valid',false,103));await page.clock.runFor(96);
  await page.evaluate(()=>window.run('valid',true,103));await standing();
  await page.evaluate(()=>window.run('invalid',true,104));
  await until(()=>page.evaluate(()=>window.loads.length===2),'invalid dimensions native decode');
  await page.clock.runFor(64);await standing();
  await page.evaluate(()=>window.run('valid',false,105));const beforeDisabled=requests.length;
  await page.clock.runFor(64);await standing();assert.equal(requests.length,beforeDisabled);
  await page.evaluate(()=>window.run('valid',true,106));
  await until(()=>page.evaluate(()=>window.loads.length===3),'return to a different catalog validates its current atlas');
  await until(async()=>await action()==='strike','valid current atlas after catalog replacement');
  await page.evaluate(()=>{window.deferMedia=true;});
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
  // Start a fresh cue immediately after the browser preference changes:
  // the current preference must be used even before its change event.
  await page.evaluate(()=>window.run('broken',true,107));await standing();
  const beforeOs=requests.length;await page.clock.runFor(96);await standing();assert.equal(requests.length,beforeOs);
  await page.evaluate(()=>window.releaseMedia());
  // An enabled but failed image stays on the standing atlas, not an older
  // successful atlas with the same URL and different declared identity.
  failImage=true;await page.emulateMedia({reducedMotion:'no-preference'});
  await until(()=>page.evaluate(()=>window.failures.length===1),'real failed atlas request');
  await standing();await page.evaluate(()=>window.run('broken',false,107));
  const beforeErrorDisabled=requests.length;await page.clock.runFor(32);await standing();assert.equal(requests.length,beforeErrorDisabled);
  failImage=false;await page.evaluate(()=>window.run('broken',true,108));
  await until(()=>page.evaluate(()=>window.loads.length===4),'failed atlas can retry when enabled again');
  await until(async()=>await action()==='strike','retry is actual current cue');
  // In-flight response while disabled cannot publish stale readiness. The
  // request was issued while enabled; no additional requests while OFF.
  holdImage=true;await page.evaluate(()=>window.run('pending',true,109));
  await until(()=>Boolean(heldRoute),'real pending atlas request');await standing();
  await page.evaluate(()=>window.run('pending',false,109));await standing();
  const beforePending=requests.length;holdImage=false;await heldRoute.fulfill({body:fixtureBytes,contentType:'image/webp'});heldRoute=undefined;
  await until(()=>page.evaluate(()=>window.loads.length===5),'old request completes natively');
  await page.clock.runFor(112);await standing();assert.equal(requests.length,beforePending);
  await page.evaluate(()=>window.run('pending',true,109));
  await until(()=>page.evaluate(()=>window.loads.length===6),'new enabled generation validates its own image');
  await until(async()=>await hero.getAttribute('data-hero-action-frame')==='2','pending image resumes elapsed frame 2');
  await page.emulateMedia({reducedMotion:'reduce'});await page.clock.runFor(32);
  await until(async()=>await action()===null,'live cue suppressed while within strike window');await standing();
  // Switch portrait while an enabled atlas request is outstanding. Its
  // response must not replace the other portrait's ready key or displayed art.
  await page.emulateMedia({reducedMotion:'no-preference'});
  holdImage=true;await page.evaluate(()=>window.run('switching',true,110,'f1'));
  await until(()=>Boolean(heldRoute),'old portrait request pending');await standing();
  holdImage=false;await page.evaluate(()=>window.run('alternate',true,111,'m1'));
  await until(async()=>await hero.locator('image').getAttribute('href')==='/sprites/frontier-quarter/hero-actions/m1/strike.webp','other portrait displays only its own decoded atlas');
  const priorSwitchLoads=await page.evaluate(()=>window.loads.length);
  await heldRoute.fulfill({body:fixtureBytes,contentType:'image/webp'});heldRoute=undefined;
  await until(()=>page.evaluate(n=>window.loads.length===n+1,priorSwitchLoads),'old portrait response completes');
  assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/hero-actions/m1/strike.webp');
  await page.evaluate(()=>window.run('alternate',false,111,'m1'));await standing('m1');
  const beforeSwitchDisabled=requests.length;await page.clock.runFor(32);await standing('m1');assert.equal(requests.length,beforeSwitchDisabled);

  await page.evaluate(()=>window.run('single',true,112,'f2'));
  await until(async()=>await action()==='strike','one-column native fixture decodes and displays');
  assert.equal(await hero.getAttribute('data-hero-action-frame'),'0');
  assert.equal(await hero.locator('svg').getAttribute('viewBox'),'0 256 256 256');
  assert.equal(await hero.locator('svg image').getAttribute('width'),'256');
  for(const elapsed of [48,48,64]){
   await page.clock.runFor(elapsed);
   await until(async()=>await hero.getAttribute('data-hero-action-frame')==='0','one-column native fixed throughout active cue');
  }
  await page.clock.runFor(80);await standing('f2');
  // The actual production partial-atlas metadata is exercised in all four
  // directions. The test route serves a valid stand-in decoded WebP; native
  // combat covers the real m5 file and naturally resolved misses.
  for(const row of [0,1,2,3]){
   const prior=await page.evaluate(()=>window.loads.length);await page.evaluate(r=>window.runPartial(r),row);
   if(row===0)await until(()=>page.evaluate(n=>window.loads.length>n,prior),'partial atlas native decode');
   await page.clock.runFor(128);
   if(row===0){await standing('m5');assert.equal(await hero.getAttribute('viewBox'),'0 0 256 256');}
   else{await until(async()=>await action()==='evade','verified direction renders native evade');assert.equal(await hero.getAttribute('data-hero-action-row'),String(row));assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/hero-actions/m5/evade.webp');}
   await page.clock.runFor(320);await standing('m5');if(row===0)assert.equal(await hero.getAttribute('viewBox'),'0 256 256 256','held cue restores original standing orientation after it expires');
  }
  for(const row of [0,1,2,3]){
   const prior=await page.evaluate(()=>window.loads.length);await page.evaluate(r=>window.runPartial(r,true),row);
   if(row===0)await until(()=>page.evaluate(n=>window.loads.length>n,prior),'cast atlas native decode');
   await page.clock.runFor(64);
   if(row===3){await standing('m5');assert.equal(await hero.getAttribute('viewBox'),'256 256 256 256');}
   else{await until(async()=>await action()==='cast','verified cast direction renders native cast');assert.equal(await hero.getAttribute('data-hero-action-row'),String([3,0,2][row]));assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/hero-actions/m5/cast.webp');}
   await page.clock.runFor(320);await standing('m5');if(row===3)assert.equal(await hero.getAttribute('viewBox'),'0 0 256 256','held NW cue restores standing orientation');
  }
  for(const cast of [false,true])for(const row of [0,1,2,3]){
   await page.evaluate(([r,c])=>window.runPartial(r,c,true),[row,cast]);await page.clock.runFor(cast?64:128);
   await until(async()=>await action()===(cast?'cast':'evade'),'complete retaken atlas renders every direction '+cast+'/'+row);
   assert.equal(await hero.getAttribute('data-hero-action-row'),String(cast?[3,0,2,1][row]:row));
   await page.clock.runFor(320);await standing('m5');
  }
  for(const row of [0,1,2,3]){
   const prior=await page.evaluate(()=>window.loads.length);await page.evaluate(r=>window.runHurt(r),row);
   if(row===0)await until(()=>page.evaluate(n=>window.loads.length>n,prior),'m5 hurt fixture decode');
   await page.clock.runFor(128);
   if(row===3){await standing('m5');assert.equal(await hero.getAttribute('viewBox'),'256 256 256 256');}
   else{await until(async()=>await action()==='hurt','verified hurt direction');assert.equal(await hero.getAttribute('data-hero-action-row'),String([3,0,1][row]));assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/hero-actions/m5/hurt.webp');}
   await page.clock.runFor(320);await standing('m5');
  }
  for(const row of [0,1,2,3]){
   const prior=await page.evaluate(()=>window.loads.length);await page.evaluate(r=>window.runDown(r),row);
   if(row===0)await until(()=>page.evaluate(n=>window.loads.length>n,prior),'m5 down fixture decode');
   await page.clock.runFor(128);
   if(row===2){await standing('m5');assert.equal(await hero.getAttribute('viewBox'),'0 256 256 256');}
   else{await until(async()=>await action()==='down','verified down direction');assert.equal(await hero.getAttribute('data-hero-action-row'),String([3,0,1,2][row]));assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/hero-actions/m5/down.webp');}
   await page.clock.runFor(640);await standing('m5');
  }
  for(const kind of ['strike','cast'])for(const row of [0,1,2,3]){
   const prior=await page.evaluate(()=>window.loads.length);await page.evaluate(([r,k])=>window.runM6(r,k),[row,kind]);
   if(row===0)await until(()=>page.evaluate(n=>window.loads.length>n,prior),'m6 fixture decode');
   await page.clock.runFor(64);
   if(kind==='cast'&&row===0){await standing('m6');assert.equal(await hero.getAttribute('viewBox'),'0 0 256 256');}
   else{await until(async()=>await action()===kind,'verified m6 direction');assert.equal(await hero.getAttribute('data-hero-action-row'),String([1,0,2,3][row]));assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/hero-actions/m6/'+kind+'.webp');}
   await page.clock.runFor(320);await standing('m6');
  }
  console.log('m6 strike four directions, cast NE held, SE/SW/NW native',width,height,'PASS');
  console.log('m5 down remap NE row3, SE row0, SW standing, NW row2',width,height,'PASS');
  console.log('m5 hurt remap NE row3, SE row0, SW row1, NW standing',width,height,'PASS');
  console.log('m5 retake complete, all four directions and restored held-fixture regressions',width,height,'PASS');
  console.log('m5 cast direction remap: NE row3, SE row0, SW row2, NW standing',width,height,'PASS');
  console.log('m5 partial direction presentation: NE standing, SE/SW/NW evade',width,height,'PASS');
  assert.deepEqual(errors,[]);await page.close();
  console.log('Hero action art validation, cold no-request, fixture playback/orientation, bad dimensions, failed/pending image and reduced-motion',width,height,'PASS');
 }
}finally{await browser.close()}
