import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const contents=`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {RegionDeparture,RegionExpeditionView} from './RegionExpedition';
import {REGION_ENTRY,REGION_DEFS,SKY_SITES,regionCell,regionSide,regionAdjacency,regionEntry,canDepartRegion,regionCanStep,regionSecureReady,regionObserveReady,regionLowTide,regionVentHot,regionGlacierWarmReady,regionSporeFilterReady,validRegionState} from './expeditionRegions';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,townAt} from './world';
import {saveAdventure,loadAdventures} from './save';
import {SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY} from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let s,n=0;
const check=(v,m)=>{if(!v)throw Error(m)};
const t=v=>v[n]??v[0];
function create(biome){
 let location;for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++){const p={world:ACADEMY_WORLD,x,y};if(townAt(p).biome===biome)location=p}
 const a=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'region-proof');
 a.location=location;a.knownTowns[addressKey(location)]={...location};a.homeGate={...location};a.frontier.anchor={...location};
 a.time=9;a.lastMealAt=a.time;a.frontier.hydration=a.time;a.goods.lantern=3;return a;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
function render(){root.render(s.regionExpedition?<RegionExpeditionView s={s} t={t} send={send}/>:<RegionDeparture s={s} t={t} send={send}/>)}
function send(a){const prior=s;s=play(s,a);if(s===prior)return false;check(saveAdventure(s,prior.revision)==='saved','runtime save');render();return true}
function path(kind,from,to,secured=[],avoidSpore=false){const found=new Map([[from,-1]]);for(const a of found.keys())for(let b=0;b<regionSide(kind)**2;b++)if(regionAdjacency(kind,a,b)&&regionCell(kind,b)!=='#'&&(!avoidSpore||kind!=='sporegrove'||regionCell(kind,b)!=='f')&&(kind!=='wetland'||regionCell(kind,b)!=='w')&&(kind!=='skyreach'||regionCell(kind,b)!=='b'||secured.includes(b))&&!found.has(b))found.set(b,a);check(found.has(to),'reachable');const trail=[];for(let i=to;i!==from;i=found.get(i))trail.unshift(i);return trail;}
const starters={desert:'coast',cave:'grove',wetland:'coast',volcano:'alpine',skyreach:'sky',glacier:'alpine',sporegrove:'grove'};
function walk(a,to){const kind=a.regionExpedition.kind;for(const cell of path(kind,a.regionExpedition.cell,to,a.regionExpedition.secured)){if(kind==='volcano'&&regionCell(kind,cell)==='v')while(regionVentHot(a.time))a=play(a,{type:'region-wait'});a=play(a,{type:'region-step',from:a.regionExpedition.cell,cell})}return a}
window.reset=(kind,locale)=>{clear();n=locale;s=create(starters[kind]);check(saveAdventure(s,null)==='saved','initial save');render()};
window.data=()=>s;
window.road=(to,avoidSpore=false)=>path(s.regionExpedition.kind,s.regionExpedition.cell,to,s.regionExpedition.secured,avoidSpore);
window.reopen=()=>{s=loadAdventures()[0];render()};
window.verify=()=>{
 for(const [kind,biomes] of [['desert',['coast','ember']],['cave',['grove','alpine']],['wetland',['grove','coast']],['volcano',['ember','alpine']]]){
  for(const b of biomes){
  let a=create(b);const original=JSON.stringify(a.location),oil=a.goods.lantern;
  check(canDepartRegion(a,kind),'regional entry');const busy=structuredClone(a);busy.journey.expedition={stage:'task'};check(!canDepartRegion(busy,kind)&&play(busy,{type:'region-enter',kind})===busy,'active expedition blocks departure');a=play(a,{type:'region-enter',kind});check(a.regionExpedition?.kind===kind&&JSON.stringify(a.location)===original,'independent location');
  check(a.goods.lantern===oil-(kind==='cave'?1:0),'cost');
  check(play(a,{type:'region-return'}).regionExpedition===undefined,'return at entrance');
  check(play(a,{type:'travel',direction:0})===a,'no travel from expedition');
  check(play(a,{type:'region-step',from:45,cell:0})===a,'no teleport');
  check(play(a,{type:'region-step',from:4,cell:38})===a,'stale step');
  const target=REGION_DEFS[kind].terrain.join('').indexOf('g');
  a=walk(a,target);
  check(a.regionExpedition.cell===target,'resource reachable');check(play(a,{type:'region-return'})===a,'no remote town exit');
  const before=a.goods[REGION_DEFS[kind].good];
  a=play(a,{type:'region-gather'});check(a.goods[REGION_DEFS[kind].good]===before+REGION_DEFS[kind].quantity,'real resource');
  check(play(a,{type:'region-gather'})===a,'no duplicate');
  check(validRegionState(a),'valid current');const mixed=structuredClone(a);mixed.journey.expedition={stage:'task'};check(!validRegionState(mixed),'reject mixed expeditions');clear();check(saveAdventure(a,null)==='saved','save active expedition');check(JSON.stringify(loadAdventures()[0].regionExpedition)===JSON.stringify(a.regionExpedition),'reload active expedition');const bad=structuredClone(a);bad.regionExpedition.visited=[45,target];check(!validRegionState(bad),'reject disconnected visit');
  a=walk(a,45);
  check(play(a,{type:'region-return'}).regionExpedition===undefined,'walk home');
  check(validRegionState(create(b)),'legacy save valid');
  }
 }
 let c=create('grove');c.goods.lantern=0;check(!canDepartRegion(c,'cave'),'oil required');
 c=create('grove');c=play(c,{type:'region-enter',kind:'cave'});c=play(c,{type:'region-step',from:45,cell:38});c.regionExpedition.light=0;
 check(play(c,{type:'region-step',from:38,cell:37})===c,'dark cannot explore new tile');
 check(play(c,{type:'region-step',from:38,cell:45})!==c,'dark can retrace');
 const oil=c.goods.lantern;c=play(c,{type:'region-refill'});check(c.goods.lantern===oil-1&&c.regionExpedition.light===18,'refill real oil');
 let d=create('coast');d=play(d,{type:'region-enter',kind:'desert'});const hot=REGION_DEFS.desert.terrain.join('').indexOf('h');
 for(const cell of path('desert',45,hot))d=play(d,{type:'region-step',from:d.regionExpedition.cell,cell});check(d.fatigue>0,'hot fatigue');
 const oasis=REGION_DEFS.desert.terrain.join('').indexOf('o');for(const cell of path('desert',hot,oasis))d=play(d,{type:'region-step',from:d.regionExpedition.cell,cell});
 d=play(d,{type:'region-rest'});check(d.regionExpedition.rested&&d.frontier.hydration===d.time,'oasis hydration');check(play(d,{type:'region-rest'})===d,'rest once');
 let w=create('coast');w=play(w,{type:'region-enter',kind:'wetland'});
 const mud=REGION_DEFS.wetland.terrain.join('').indexOf('m');const near=path('wetland',45,mud).at(-2);w=walk(w,near);
 const tm=w.time,fa=w.fatigue;w=play(w,{type:'region-step',from:near,cell:mud});check(w.time===tm+2&&w.fatigue===fa+1,'mud costs extra time and fatigue');
 const ford=REGION_DEFS.wetland.terrain.join('').lastIndexOf('w');const approach=ford-1;w=walk(w,approach);
 while(regionLowTide(w.time))w=play(w,{type:'region-wait'});
 check(!regionCanStep(w,ford)&&play(w,{type:'region-step',from:approach,cell:ford})===w,'high tide causes real collision');
 while(!regionLowTide(w.time))w=play(w,{type:'region-wait'});
 check(regionCanStep(w,ford),'low tide opens causeway');
 w=play(w,{type:'region-step',from:approach,cell:ford});check(w.regionExpedition.cell===ford,'actual ford crossing');
 check(play(w,{type:'region-step',from:ford,cell:approach})!==w,'safe retreat from ford');
 let v=create('ember');v=play(v,{type:'region-enter',kind:'volcano'});while(!regionVentHot(v.time))v=play(v,{type:'region-wait'});
 const hp=v.hp;v=play(v,{type:'region-step',from:45,cell:38});check(v.hp===hp-3,'glowing vent damage');
 const safe=v.hp;v=play(v,{type:'region-step',from:38,cell:45});check(v.hp===safe,'escape vent');
 while(regionVentHot(v.time))v=play(v,{type:'region-wait'});
 const safeHP=v.hp;v=play(v,{type:'region-step',from:45,cell:38});check(v.hp===safeHP,'dormant vent safe');
 const shelter=REGION_DEFS.volcano.terrain.join('').indexOf('c');v=walk(v,shelter);const oldFatigue=v.fatigue;v=play(v,{type:'region-rest'});check(v.regionExpedition.rested&&v.fatigue===Math.max(0,oldFatigue-2),'cool shelter rest');check(play(v,{type:'region-rest'})===v,'cool rest once');

 for(const biome of ['sky','alpine']){
  let sky=create(biome);sky.goods.timber=1;sky.goods.ration=2;check(regionSide('skyreach')===11&&regionEntry('skyreach')===115,'large map dimensions');
  for(const old of ['desert','cave','wetland','volcano'])check(regionSide(old)===7&&regionEntry(old)===45,'old coordinate contract');
  sky=play(sky,{type:'region-enter',kind:'skyreach'});check(sky.regionExpedition.cell===115&&sky.regionExpedition.secured.length===0,'large start');
  check(play(sky,{type:'region-step',from:115,cell:108})===sky,'legacy delta is not legal in large map');
  check(regionCanStep(sky,104),'large north step');
  // Every observation and summit remains reachable without any repaired bridge.
  for(const target of [5,34,38,63,14,49,78,103])check(path('skyreach',115,target).length>0,'all sites reachable without timber');
  sky=walk(sky,78);sky=play(sky,{type:'region-rest'});check(sky.regionExpedition.rested&&sky.frontier.hydration===sky.time,'spring hydration');
  sky=walk(sky,34);const q=sky.xp;sky=play(sky,{type:'region-observe'});check(sky.xp===q+6&&sky.regionDiscoveries.skyreach.includes(34),'actual survey reward');
  check(play(sky,{type:'region-observe'})===sky,'no repeated survey reward');
  sky=walk(sky,14);const meal=sky.time;sky=play(sky,{type:'region-camp'});check(sky.goods.ration===1&&sky.lastMealAt===meal&&sky.frontier.hydration===meal,'camp consumes meal');
  sky=walk(sky,5);const thread=sky.goods.thread;sky=play(sky,{type:'region-gather'});check(sky.goods.thread===thread+3,'summit thread reward');
  sky=walk(sky,16);check(!regionCanStep(sky,17),'unsecured bridge blocks');check(regionSecureReady(sky,17),'repair from adjacent');
  check(play(sky,{type:'region-secure',cell:58})===sky,'cannot remotely build bridge');
  const before=path('skyreach',5,38).length;sky=play(sky,{type:'region-secure',cell:17});check(sky.goods.timber===0&&sky.regionExpedition.secured.includes(17),'repair pays timber');check(path('skyreach',5,38,sky.regionExpedition.secured).length<before,'genuine shortcut');
  check(play(sky,{type:'region-secure',cell:17})===sky,'no double cost');
  sky=play(sky,{type:'region-step',from:16,cell:17});check(sky.regionExpedition.cell===17,'cross repaired bridge');
  clear();check(saveAdventure(sky,null)==='saved','active large save');check(JSON.stringify(loadAdventures()[0].regionExpedition)===JSON.stringify(sky.regionExpedition),'large reload exact');
  const bad=structuredClone(sky);bad.regionExpedition.secured.push(83);check(!validRegionState(bad),'reject remote bridge');const invalid=structuredClone(sky);invalid.regionDiscoveries.skyreach.push(34);check(!validRegionState(invalid),'reject duplicate discovery');
  sky=walk(sky,38);check(regionObserveReady(sky),'observatory site');sky=play(sky,{type:'region-observe'});sky=walk(sky,49);sky=play(sky,{type:'region-camp'});check(sky.goods.ration===0,'second camp meal paid');
  sky=walk(sky,63);sky=play(sky,{type:'region-observe'});check(sky.regionDiscoveries.skyreach.length===3,'all distinct surveys');
  sky=walk(sky,115);sky=play(sky,{type:'region-return'});check(!sky.regionExpedition&&sky.regionDiscoveries.skyreach.length===3,'return preserves permanent discovery');
  clear();check(saveAdventure(sky,null)==='saved'&&loadAdventures()[0].regionDiscoveries.skyreach.length===3,'persistent survey rewards');
  sky.lastMealAt=sky.time;sky.frontier.hydration=sky.time;sky=play(sky,{type:'region-enter',kind:'skyreach'});sky=walk(sky,34);check(play(sky,{type:'region-observe'})===sky,'survey cannot be repeated after reentry');
 }
 let bare=create('sky');bare.goods.timber=0;bare.goods.ration=2;bare=play(bare,{type:'region-enter',kind:'skyreach'});
 bare=walk(bare,78);bare=play(bare,{type:'region-rest'});bare=walk(bare,14);bare=play(bare,{type:'region-camp'});bare=walk(bare,5);bare=play(bare,{type:'region-gather'});
 bare=walk(bare,78);bare=play(bare,{type:'region-camp'});bare=walk(bare,115);bare=play(bare,{type:'region-return'});
 check(!bare.regionExpedition&&bare.defeats===0&&bare.goods.timber===0,'complete safe return with zero timber; no deadlock');
 for(const biome of ['sky','alpine']){
  let ice=create(biome);ice.goods.timber=1;
  ice=play(ice,{type:'region-enter',kind:'glacier'});check(ice.regionExpedition.cell===76&&ice.regionExpedition.warmth===8,'glacier dimensions/start');
  ice=walk(ice,67);check(ice.regionExpedition.warmth===7,'snow costs one warmth');
  ice=walk(ice,49);check(ice.regionExpedition.warmth<=4,'ice costs three warmth');
  check(!regionGlacierWarmReady(ice),'cannot warm in open ice');
  const focus=ice.focus;ice=walk(ice,48);ice=walk(ice,49);ice=walk(ice,46);check(ice.regionExpedition.warmth===0&&ice.focus<focus,'exposure exhausted reduces focus');
  check(regionGlacierWarmReady(ice),'shelter warm');ice=play(ice,{type:'region-rest'});check(ice.regionExpedition.warmth===8&&ice.goods.timber===1,'first free warming');
  check(play(ice,{type:'region-rest'})===ice,'reject full warmth repeat');
  ice=walk(ice,47);ice=walk(ice,46);ice=play(ice,{type:'region-rest'});check(ice.regionExpedition.warmth===8&&ice.goods.timber===0,'next warming pays timber');
  ice=walk(ice,47);ice=walk(ice,46);check(!regionGlacierWarmReady(ice),'no timber no repeat');
  ice=walk(ice,4);const ore=ice.goods.ore;ice=play(ice,{type:'region-gather'});check(ice.goods.ore===ore+4,'real crystal reward');
  check(validRegionState(ice),'valid glacier');clear();check(saveAdventure(ice,null)==='saved','active glacier save');check(JSON.stringify(loadAdventures()[0].regionExpedition)===JSON.stringify(ice.regionExpedition),'exact glacier reload');
  const bad=structuredClone(ice);bad.regionExpedition.warmth=9;check(!validRegionState(bad),'reject impossible warmth');
  ice=walk(ice,76);ice=play(ice,{type:'region-return'});check(!ice.regionExpedition,'return at zero warmth possible');
 }
 for(const biome of ['grove','academy']){
  let sp=create(biome);sp.goods.herb=2;
  sp=play(sp,{type:'region-enter',kind:'sporegrove'});check(sp.regionExpedition.cell===76&&sp.regionExpedition.filter===0,'fungal entry');
  const direct=path('sporegrove',76,4),detour=path('sporegrove',76,4,[],true);check(direct.length===8&&detour.length>direct.length&&detour.every(c=>regionCell('sporegrove',c)!=='f'),'real safe longer route');
  check(regionSporeFilterReady(sp),'filter allowed at safe entry');sp=play(sp,{type:'region-refill'});check(sp.goods.herb===1&&sp.regionExpedition.filter===3,'craft consumes herb');
  check(play(sp,{type:'region-refill'})===sp,'no overfill');
  sp=walk(sp,67);const focus=sp.focus;sp=walk(sp,58);check(sp.regionExpedition.filter===2&&sp.focus===focus,'first cloud blocked');
  sp=walk(sp,49);sp=walk(sp,40);check(sp.regionExpedition.filter===0,'third protection spent');
  check(!regionSporeFilterReady(sp)&&play(sp,{type:'region-refill'})===sp,'no filter in spores');
  const exposed=sp.focus;sp=walk(sp,31);check(sp.focus===Math.max(0,exposed-2)&&sp.fatigue>0,'unprotected spore penalty');
  clear();check(saveAdventure(sp,null)==='saved'&&JSON.stringify(loadAdventures()[0].regionExpedition)===JSON.stringify(sp.regionExpedition),'exact spent filter save');
  sp=walk(sp,46);const fatigue=sp.fatigue;sp=play(sp,{type:'region-rest'});check(sp.regionExpedition.rested&&sp.fatigue===Math.max(0,fatigue-2),'clearwater heals fatigue');check(play(sp,{type:'region-rest'})===sp,'spring once');
  sp=play(sp,{type:'region-refill'});check(sp.regionExpedition.filter===3&&sp.goods.herb===0,'second filter paid');
  sp=walk(sp,4);const herbs=sp.goods.herb;sp=play(sp,{type:'region-gather'});check(sp.goods.herb===herbs+5,'real herb reward');check(play(sp,{type:'region-gather'})===sp,'no repeated same day harvest');
  check(validRegionState(sp),'valid fungal save');const bad=structuredClone(sp);bad.regionExpedition.filter=4;check(!validRegionState(bad),'reject overcap filter');
  for(const cell of path('sporegrove',4,76,[],true))sp=play(sp,{type:'region-step',from:sp.regionExpedition.cell,cell});sp=play(sp,{type:'region-return'});check(!sp.regionExpedition,'safe detour return');
 }
 let bareSp=create('grove');bareSp.goods.herb=0;bareSp=play(bareSp,{type:'region-enter',kind:'sporegrove'});
 for(const cell of path('sporegrove',76,4,[],true))bareSp=play(bareSp,{type:'region-step',from:bareSp.regionExpedition.cell,cell});
 check(bareSp.regionExpedition.cell===4&&bareSp.goods.herb===0,'resource no prerequisite via safe path');
 return true;
};
`;
if(process.env.MODEL_ONLY){
 const model=contents.replace("const root=createRoot(document.querySelector('main'));","globalThis.window=globalThis;const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};const root=null;");
 const code=model+"\nif(!window.verify())throw Error('model checks'); console.log('PASS fourteen regional model routes, guards, and legacy state');";
 const result=await build({stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:code},resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],bundle:true,write:false,platform:'node',loader:{'.css':'empty'},define:{'import.meta.env':'{\"BASE_URL\":\"/\"}'}});
 Function(result.outputFiles[0].text)();process.exit(0);
}
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const kind of (['skyreach','glacier','sporegrove'].includes(process.env.REGION_ONLY)?[]:process.env.REGION_ONLY==='volcano'?['volcano']:['desert','cave','wetland','volcano']))for(const [width,height,locale] of [[390,844,0],[844,390,0],[568,320,2],[1200,850,1]]){
  if(process.env.REGION_WIDTH&&width!==Number(process.env.REGION_WIDTH))continue;
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  await p.addStyleTag({path:dir+'/adventure.css'});await p.addStyleTag({path:dir+'/frontierLayout.css'});await p.addStyleTag({path:dir+'/regionExpedition.css'});await p.addScriptTag({content:outputFiles[0].text});
  if(kind==='desert'&&width===390)assert.equal(await p.evaluate(()=>window.verify()),true);
  await p.evaluate(([k,l])=>window.reset(k,l),[kind,locale]);
  await p.locator('.sa-region-departure [data-region="'+kind+'"] button').tap();
  await p.locator('.sa-region-view').waitFor();
  const target=kind==='desert'?4:3;
  const good={desert:'seed',cave:'ore',wetland:'herb',volcano:'relic'}[kind],quantity=kind==='volcano'?1:3;
  const move=async cell=>{if(kind==='volcano'&&await p.locator('[data-region-cell="'+cell+'"]').getAttribute('data-tile')==='v'){while((await p.evaluate(()=>window.data().time))%4>=2)await p.locator('[data-region-wait]').tap();}await p.locator('[data-region-cell="'+cell+'"] [data-region-hit]').tap();await p.waitForFunction(c=>window.data().regionExpedition.cell===c,cell);};
  if(kind==='wetland'&&width===390){
   for(const cell of await p.evaluate(()=>window.road(23)))await move(cell);
   while((await p.evaluate(()=>window.data().time))%6<3)await p.locator('[data-region-wait]').tap();
   assert.equal(await p.locator('[data-region-cell="24"] [data-region-hit]').count(),0,'high tide physically closes the ford');
   if(shots)await p.screenshot({path:shots+'/wetland-high-tide.jpg',type:'jpeg',quality:84});
   while((await p.evaluate(()=>window.data().time))%6>=3)await p.locator('[data-region-wait]').tap();
   assert.equal(await p.locator('[data-region-cell="24"] [data-region-hit]').count(),1,'low tide opens the ford');
   if(shots)await p.screenshot({path:shots+'/wetland-low-tide.jpg',type:'jpeg',quality:84});
   await move(24);
  }
  if(kind==='volcano'&&width===390){
   while((await p.evaluate(()=>window.data().time))%4<2)await p.locator('[data-region-wait]').tap();
   if(shots)await p.screenshot({path:shots+'/volcano-active-vent.jpg',type:'jpeg',quality:84});
   const hp=await p.evaluate(()=>window.data().hp);
   await p.locator('[data-region-cell="38"] [data-region-hit]').tap();
   await p.waitForFunction(()=>window.data().regionExpedition.cell===38);
   assert.equal(await p.evaluate(()=>window.data().hp),hp-3,'visible glowing vent damage');
   await move(45);
  }
  const road=await p.evaluate(to=>window.road(to),target);
  for(const cell of road)await move(cell);
  const state=await p.evaluate(()=>window.data());assert.equal(state.regionExpedition.cell,target);
  await p.locator('.sa-region-board image').evaluateAll(nodes=>Promise.all([...new Set(nodes.map(el=>el.href.baseVal))].map(src=>{const image=new Image();image.src=src;return image.decode()})));
  assert.equal(await p.locator('[data-region-prop="'+({desert:'cactus',cave:'rock',wetland:'reed',volcano:'basalt'}[kind])+'"]').count()>0,true);
  if(shots)await p.screenshot({path:shots+'/independent-'+kind+'-'+width+'.jpg',quality:84,type:'jpeg'});
  await p.locator('[data-region-gather]').tap();
  const after=await p.evaluate(()=>window.data());assert.equal(after.goods[good],state.goods[good]+quantity);
  await p.evaluate(()=>window.reopen());assert.equal((await p.evaluate(()=>window.data())).regionExpedition.cell,target);
  assert.equal(await p.locator('[data-region-gather]').isDisabled(),true);
  const back=await p.evaluate(()=>window.road(45));for(const cell of back)await move(cell);
  await p.locator('[data-region-return]').tap();
  await p.locator('.sa-region-departure').waitFor();
  assert.deepEqual(errors,[]);console.log('PASS',kind,width,height,'actual region movement, resources, save/reload, return');await p.close();
 }
 for(const [width,height,locale] of (['old','glacier','volcano','sporegrove'].includes(process.env.REGION_ONLY)?[]:[[390,844,0],[844,390,0],[568,320,2],[1200,850,1]])){
  if(process.env.REGION_WIDTH&&width!==Number(process.env.REGION_WIDTH))continue;
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  await p.addStyleTag({path:dir+'/adventure.css'});await p.addStyleTag({path:dir+'/frontierLayout.css'});await p.addStyleTag({path:dir+'/regionExpedition.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.evaluate(l=>window.reset('skyreach',l),locale);await p.locator('.sa-region-departure [data-region="skyreach"] button').tap();await p.locator('.sa-region-view[data-region="skyreach"]').waitFor();
  assert.equal(await p.locator('[data-region-cell]').count(),121);
  for(const [kind,file] of [['spruce','050'],['cairn','048'],['juniper','051'],['crystal','049'],['compass','052']]){const images=p.locator('[data-region-prop="'+kind+'"] image');assert.ok(await images.count()>0,kind);for(const href of await images.evaluateAll(nodes=>nodes.map(el=>el.href.baseVal)))assert.ok(href.endsWith('cx-000'+file+'.webp'),href);}
  const view=p.locator('.sa-region-board>svg'),data=()=>p.evaluate(()=>window.data());
  const move=async cell=>{await p.locator('[data-region-cell="'+cell+'"] [data-region-hit]').tap();await p.waitForFunction(c=>window.data().regionExpedition.cell===c,cell);};
  const walk=async to=>{for(const cell of await p.evaluate(to=>window.road(to),to))await move(cell);};
  const shot=async name=>{await p.locator('.sa-region-board image').evaluateAll(nodes=>Promise.all([...new Set(nodes.map(el=>el.href.baseVal))].map(src=>{const image=new Image();image.src=src;return image.decode()})));if(shots)await p.screenshot({path:shots+'/skyreach-'+name+'-'+width+'.jpg',type:'jpeg',quality:88});};
  const follow=await view.getAttribute('viewBox');await p.locator('[data-region-overview]').tap();assert.notEqual(await view.getAttribute('viewBox'),follow);await shot('overview');
  const bounds=await view.boundingBox(),ret=await p.locator('[data-region-return]').boundingBox();assert(bounds&&ret&&ret.x>=0&&ret.y>=0&&ret.x+ret.width<=width+1&&ret.y+ret.height<=height+1,'return controls remain inside viewport');
  if(width===1200){assert.ok(bounds.width>=1000&&bounds.height>=500,'large desktop overview uses spacious panel');console.log('Desktop overview bounds',bounds.width,bounds.height);}
  await p.locator('[data-region-overview]').tap();
  await walk(78);await p.locator('[data-region-spring]').tap();await walk(34);await p.locator('[data-region-observe]').tap();assert.deepEqual((await data()).regionDiscoveries.skyreach,[34]);assert(await p.locator('[data-region-observe]').isDisabled());await shot('cairn');await walk(14);const meals=(await data()).goods.ration;await p.locator('[data-region-camp]').tap();assert.equal((await data()).goods.ration,meals-1);
  await walk(5);const thread=(await data()).goods.thread;await p.locator('[data-region-gather]').tap();assert.equal((await data()).goods.thread,thread+3);await shot('summit');
  await walk(16);assert.equal(await p.locator('[data-region-cell="17"] [data-region-hit]').count(),0);const timber=(await data()).goods.timber;await p.locator('[data-region-secure="17"]').tap();assert.equal((await data()).goods.timber,timber-1);await move(17);await shot('bridge');
  const before=await data();await p.evaluate(()=>window.reopen());assert.deepEqual((await data()).regionExpedition,before.regionExpedition);
  await walk(38);await p.locator('[data-region-observe]').tap();await shot('observatory');await walk(49);await p.locator('[data-region-camp]').tap();await walk(63);await p.locator('[data-region-observe]').tap();assert.deepEqual((await data()).regionDiscoveries.skyreach,[34,38,63]);await shot('lookout');
  await walk(115);await p.locator('[data-region-return]').tap();await p.locator('.sa-region-departure').waitFor();assert.equal((await data()).regionExpedition,undefined);assert.deepEqual((await data()).regionDiscoveries.skyreach,[34,38,63]);
  assert.deepEqual(errors,[]);console.log('PASS skyreach',width,height,'121 cells, camera, camps, bridge, 3 surveys, thread, exact reload and return');await p.close();
 }

 for(const [width,height,locale] of (process.env.REGION_ONLY&&process.env.REGION_ONLY!=='glacier'?[]:[[390,844,0],[844,390,0],[568,320,2],[1200,850,1]])){
  if(process.env.REGION_WIDTH&&width!==Number(process.env.REGION_WIDTH))continue;
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addStyleTag({path:dir+'/frontierLayout.css'});await p.addStyleTag({path:dir+'/regionExpedition.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.evaluate(l=>window.reset('glacier',l),locale);await p.locator('.sa-region-departure [data-region="glacier"] button').tap();await p.locator('.sa-region-view[data-region="glacier"]').waitFor();
  assert.equal(await p.locator('[data-region-cell]').count(),81);
  const data=()=>p.evaluate(()=>window.data());
  const move=async cell=>{await p.locator('[data-region-cell="'+cell+'"] [data-region-hit]').tap();await p.waitForFunction(c=>window.data().regionExpedition.cell===c,cell);};
  const walk=async to=>{for(const cell of await p.evaluate(to=>window.road(to),to))await move(cell);};
  const shot=async name=>{await p.locator('.sa-region-board image').evaluateAll(nodes=>Promise.all([...new Set(nodes.map(el=>el.href.baseVal))].map(src=>{const image=new Image();image.src=src;return image.decode()})));if(shots)await p.screenshot({path:shots+'/glacier-'+name+'-'+width+'.jpg',type:'jpeg',quality:85});};
  for(const [kind,file] of [['iceboulder','054'],['icestool','053']]){const images=p.locator('[data-region-prop="'+kind+'"] image');assert.ok(await images.count()>0,kind);for(const href of await images.evaluateAll(nodes=>nodes.map(el=>el.href.baseVal)))assert.ok(href.endsWith('cx-000'+file+'.webp'),href);}
  const view=p.locator('.sa-region-board>svg'),follow=await view.getAttribute('viewBox');await p.locator('[data-region-overview]').tap();assert.notEqual(await view.getAttribute('viewBox'),follow);await shot('overview');
  const bounds=await view.boundingBox(),ret=await p.locator('[data-region-return]').boundingBox();assert(bounds&&ret&&ret.x>=0&&ret.y>=0&&ret.x+ret.width<=width+1&&ret.y+ret.height<=height+1,'return controls remain inside viewport');
  if(width===1200){assert.ok(bounds.width>=1000&&bounds.height>=500,'large desktop overview uses spacious panel');console.log('Desktop overview bounds',bounds.width,bounds.height);}
  await p.locator('[data-region-overview]').tap();
  await move(67);assert.equal((await data()).regionExpedition.warmth,7);await walk(49);assert.ok((await data()).regionExpedition.warmth<=4);await walk(48);await walk(49);await walk(46);assert.equal((await data()).regionExpedition.warmth,0);await shot('cold');
  const timber=(await data()).goods.timber;await p.locator('[data-region-warm]').tap();assert.equal((await data()).regionExpedition.warmth,8);assert.equal((await data()).goods.timber,timber);await shot('windbreak');
  const before=await data();await p.evaluate(()=>window.reopen());assert.deepEqual((await data()).regionExpedition,before.regionExpedition);
  await walk(4);const ore=(await data()).goods.ore;await p.locator('[data-region-gather]').tap();assert.equal((await data()).goods.ore,ore+4);await shot('crystals');
  await walk(76);await p.locator('[data-region-return]').tap();await p.locator('.sa-region-departure').waitFor();assert.equal((await data()).regionExpedition,undefined);assert.deepEqual(errors,[]);
  console.log('PASS glacier',width,height,'81 tiles, warmth, shelter, resource, exact reload, return');await p.close();
 }

 for(const [width,height,locale] of (process.env.REGION_ONLY&&process.env.REGION_ONLY!=='sporegrove'?[]:[[390,844,0],[844,390,0],[568,320,2],[1200,850,1]])){
  if(process.env.REGION_WIDTH&&width!==Number(process.env.REGION_WIDTH))continue;
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');for(const name of ['adventure','frontierLayout','regionExpedition'])await p.addStyleTag({path:dir+'/'+name+'.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.evaluate(l=>window.reset('sporegrove',l),locale);await p.locator('.sa-region-departure [data-region="sporegrove"] button').tap();await p.locator('.sa-region-view[data-region="sporegrove"]').waitFor();assert.equal(await p.locator('[data-region-cell]').count(),81);
  for(const [kind,file] of [['sporemushroom','058'],['springshrine','059']]){const images=p.locator('[data-region-prop="'+kind+'"] image');assert.ok(await images.count()>0,kind);for(const href of await images.evaluateAll(nodes=>nodes.map(el=>el.href.baseVal)))assert.ok(href.endsWith('cx-000'+file+'.webp'),href);}
  const data=()=>p.evaluate(()=>window.data());
  const move=async cell=>{await p.locator('[data-region-cell="'+cell+'"] [data-region-hit]').tap();await p.waitForFunction(c=>window.data().regionExpedition.cell===c,cell);};
  const walk=async(to,safe=false)=>{for(const cell of await p.evaluate(([to,safe])=>window.road(to,safe),[to,safe]))await move(cell)};
  const shot=async name=>{await p.locator('.sa-region-board image').evaluateAll(nodes=>Promise.all([...new Set(nodes.map(el=>el.href.baseVal))].map(src=>{const image=new Image();image.src=src;return image.decode()})));if(shots)await p.screenshot({path:shots+'/sporegrove-'+name+'-'+width+'.jpg',type:'jpeg',quality:85});};
  const view=p.locator('.sa-region-board>svg'),follow=await view.getAttribute('viewBox');await p.locator('[data-region-overview]').tap();assert.notEqual(await view.getAttribute('viewBox'),follow);await shot('overview');
  assert(Number((await view.getAttribute('viewBox')).split(' ')[1])<=-20,'top margin prevents clipped tallest fungi');
  const bounds=await view.boundingBox(),ret=await p.locator('[data-region-return]').boundingBox();assert(bounds&&ret&&ret.x>=0&&ret.y>=0&&ret.x+ret.width<=width+1&&ret.y+ret.height<=height+1,'return controls in viewport');if(width===1200)assert(bounds.width>=1000&&bounds.height>=500);
  await p.locator('[data-region-overview]').tap();const herbs=(await data()).goods.herb;assert(herbs>0);
  await p.locator('[data-region-filter]').tap();assert.equal((await data()).goods.herb,herbs-1);assert.equal((await data()).regionExpedition.filter,3);
  await move(67);await move(58);assert.equal((await data()).regionExpedition.filter,2);await shot('filtered');await move(49);await move(40);
  assert.equal((await data()).regionExpedition.filter,0);assert(await p.locator('[data-region-filter]').isDisabled());const focus=(await data()).focus;await move(31);assert.equal((await data()).focus,Math.max(0,focus-2));await shot('exposure');
  const spent=await data();await p.evaluate(()=>window.reopen());assert.deepEqual((await data()).regionExpedition,spent.regionExpedition);
  await walk(46);await p.locator('[data-region-spore-rest]').tap();assert((await data()).regionExpedition.rested);assert(await p.locator('[data-region-spore-rest]').isDisabled());await shot('spring');
  await walk(4,true);const before=(await data()).goods.herb;await p.locator('[data-region-gather]').tap();assert.equal((await data()).goods.herb,before+5);await shot('harvest');
  await walk(76,true);await p.locator('[data-region-return]').tap();await p.locator('.sa-region-departure').waitFor();assert.equal((await data()).regionExpedition,undefined);assert.deepEqual(errors,[]);
  console.log('PASS sporegrove',width,height,'filter charges, danger, spring, safe detour, herbs, exact reload and return');await p.close();
 }
}finally{await browser.close()}
