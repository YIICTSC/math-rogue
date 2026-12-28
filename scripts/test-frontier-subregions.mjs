import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {FrontierGraphicsProvider,FRONTIER_GRAPHICS_KEY,useFrontierGraphics} from './graphicsQuality';
import {adventureTransition as play} from './engine';
import {SUBREGIONS,subregionSite,subregionRecord,terrainPatch} from './subregions';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,townAt,dayAt,hourAt,weatherIndexAt} from './world';
import {landscape,neighbors} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let locale=1;const t=v=>v[locale]??v[0];const check=(v,m)=>{if(!v)throw Error(m)};
function create(x,y,day=1,hour=9){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'subregion-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=(day-1)*24+hour;s.lastMealAt=s.time;s.frontier.hydration=s.time;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
function samples(){const found={coast:[],alpine:[],grove:[],ember:[]};for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++){const p={world:ACADEMY_WORLD,x,y},b=townAt(p).biome;if(found[b]&&found[b].length<6)found[b].push([x,y]);}return found}
const readyHour=b=>b==='ember'?18:9;
const rule=(s,b,time)=>{
 const h=hourAt(time),weather=weatherIndexAt(s.location,time);
 if(b==='coast')return h>=6&&h+1<=10||h>=18&&h+1<=22;
 if(b==='alpine')return h>=8&&h+2<=16&&weather!==1;
 if(b==='grove')return h>=5&&h+1<=11&&weather!==0;
 return h>=17&&h+2<=22&&weather!==1;
};
function ready(b){for(const [x,y] of samples()[b])for(let day=1;day<8;day++){const s=create(x,y,day,readyHour(b));if(subregionSite(s)?.open)return s}throw Error('no open '+b)}
window.verify=()=>{
 let mapCases=0,success=0,weatherRejected=0,clockRejected=0,counts={coast:0,alpine:0,grove:0,ember:0};
 for(const [biome,places] of Object.entries(samples()))for(const [x,y] of places){
  const field=landscape(biome,x,y),tiles=terrainPatch(field,biome);check(tiles.length>=3,'visible footprint');
  check(tiles.every(c=>field.available(c)&&c>=25),'original walkable outer tiles');
  if(biome==='coast')check(tiles.every(c=>neighbors(c).some(n=>field.pond.includes(n))),'coastal site follows bank');
  if(biome==='grove')check(tiles.every(c=>neighbors(c).some(n=>field.trees.includes(n))&&!neighbors(c).some(n=>field.pond.includes(n))),'woodland roots, not flooded');
  if(biome==='ember')check(tiles.every(c=>neighbors(c).filter(field.available).length>=3&&!neighbors(c).some(n=>field.pond.includes(n))),'dry exposed ledge, no impassable tile');
  for(const day of [1,2,3,5,7]){
   clear();const s=create(x,y,day,readyHour(biome)),site=subregionSite(s);mapCases++;check(site,'site exists');
   check(JSON.stringify(tiles)===JSON.stringify(site.cells),'fixed terrain footprint');
   check(site.open===rule(s,biome,s.time),'local clock and weather checked');
   const wrongClock=create(x,y,day,biome==='ember'?15:biome==='alpine'?17:14),closed=subregionSite(wrongClock);
   check(!closed.open&&play(wrongClock,{type:'subregion-harvest',cell:closed.cell,time:wrongClock.time})===wrongClock,'closed time rejects');clockRejected++;
   if(closed.next!==null){check(rule(wrongClock,biome,closed.next),'forecast satisfies local weather and clock');for(let h=wrongClock.time;h<closed.next;h++)check(!rule(wrongClock,biome,h),'forecast earliest valid hour')}

   const hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
   check(surfaceTrailPath(field,12,site.cell,blocked).length===site.distance,'real path');
   const action={type:'subregion-harvest',cell:site.cell,time:s.time};
   check(play(s,{...action,cell:12})===s&&play(s,{...action,time:s.time+1})===s,'reject wrong cell/stale');
   if(!site.open){check(play(s,action)===s,'bad weather blocks harvest');weatherRejected++;continue}
   if(site.spec.fatigue){const tired=structuredClone(s);tired.fatigue=10-site.spec.fatigue;check(play(tired,action)===tired,'fatigue gate')}
   const got=play(s,action),r=subregionRecord(got);counts[biome]++;check(r.visits===1&&got.goods[site.spec.good]===s.goods[site.spec.good]+3&&got.fatigue===s.fatigue+site.spec.fatigue&&got.time===s.time+site.spec.hours,'actual payment and costs');
   check(subregionSite(got).done&&play(got,{...action,time:got.time})===got,'daily limit');const next=subregionSite(got).next;check(next!==null&&dayAt(next)>dayAt(got.time),'forecast next day');
   check(saveAdventure(got,null)==='saved'&&subregionRecord(loadAdventures()[0]).cell===site.cell,'record survives save/reload');
   const forged=structuredClone(got);forged.fieldwork.subregions[biome].yield=999;check(saveAdventure(forged,got.revision)==='unavailable','invalid yield rejected');
   const highTide=create(x,y,day,12);const c=subregionSite(highTide);if(biome==='coast'){check(!c.open&&c.next===highTide.time+6&&play(highTide,{type:'subregion-harvest',cell:c.cell,time:highTide.time})===highTide,'flood tide closed and forecast 18h')}
   const later=structuredClone(got);later.time+=24;later.lastMealAt=later.time;later.frontier.hydration=later.time;later.fatigue=0;check(!subregionSite(later).done,'new day');
   success++;
  }
 }
 return {mapCases,success,counts,weatherRejected,clockRejected};
};
let s,key=0;
function ProofView(){const {quality,setQuality}=useFrontierGraphics();window.chooseQuality=setQuality;return <><span hidden data-subregion-proof-epoch={key} data-proof-quality={quality}/><WorldMap state={s} t={t} send={send}/></>}
function render(){root.render(<FrontierGraphicsProvider key={key}><ProofView/></FrontierGraphicsProvider>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(b,quality='standard',closed=false)=>{clear();localStorage.setItem(FRONTIER_GRAPHICS_KEY,quality);s=ready(b);if(closed){s.time=(dayAt(s.time)-1)*24+14;s.lastMealAt=s.time;s.frontier.hydration=s.time;}key++;saveAdventure(s,null);render();return key};
window.locale=n=>{locale=n;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render();return key};
window.data=()=>({record:subregionRecord(s),site:subregionSite(s),goods:s.goods,time:s.time,fatigue:s.fatigue});
window.reset('coast');
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,biome,locale] of [[390,844,'coast',0],[844,390,'alpine',0],[568,320,'coast',2],[1200,850,'alpine',1],[390,844,'grove',0],[844,390,'ember',0],[568,320,'grove',2],[1200,850,'ember',1]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===1200?'no-preference':'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===390&&biome==='coast'){const result=await p.evaluate(()=>window.verify());assert.equal(result.mapCases,120);assert.equal(result.clockRejected,120);assert.ok(result.success>=55&&result.weatherRejected>0&&result.counts.grove>0&&result.counts.ember>0);console.log('PASS 120 map/date combinations',result)}
  const quality=biome==='grove'&&width===568||biome==='ember'&&width===1200?'low':'standard';
  const epoch=await p.evaluate(([b,l,q])=>{const k=window.reset(b,q);window.locale(l);return k},[biome,locale,quality]);
  await p.locator('[data-subregion-proof-epoch="'+epoch+'"]').waitFor({state:'attached'});
  await p.evaluate(q=>window.chooseQuality(q),quality);await p.locator('[data-proof-quality="'+quality+'"]').waitFor({state:'attached'});
  await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-subregion-route]');
  await target.tap();await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();
  await p.locator('[data-subregion-panel]').waitFor();
  const markers=p.locator('[data-subregion-marker] image');assert.equal(await markers.count(),1);await markers.evaluateAll(n=>Promise.all(n.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  assert.equal(await p.locator('[data-subregion-terrain="'+biome+'"]').count(),1);
  assert.equal(await p.locator('[data-trail-materials]').getAttribute('data-render-quality'),quality);
  if(biome==='grove'||biome==='ember'){
   assert.equal(await p.locator('[data-subregion-habitat]').count(),quality==='low'?0:1);
   const patch=await p.locator('[data-subregion-terrain] > path').first().getAttribute('d');
   assert.equal((patch.match(/M/g)||[]).length,before.site.cells.length);
  }
  if(shots){await p.locator('[data-trail]').evaluate(el=>el.scrollIntoView({block:'center'}));await p.screenshot({path:shots+'/subregion-'+biome+'-'+width+'-field.jpg',type:'jpeg',quality:86});await p.locator('[data-subregion-panel]').scrollIntoViewIfNeeded();await p.screenshot({path:shots+'/subregion-'+biome+'-'+width+'-collect.jpg',type:'jpeg',quality:86});}
  const label=await p.locator('[data-subregion-collect]').innerText();
  assert.ok(label.includes(before.site.spec.goodLabel[locale]),'localized actual resource label');
  await p.locator('[data-subregion-collect]').tap();await p.waitForFunction(()=>document.querySelector('[data-subregion-collect]')?.disabled===true);
  const after=await p.evaluate(()=>window.data());assert.equal(after.record.cell,before.site.cell);assert.equal(after.goods[before.site.spec.good],before.goods[before.site.spec.good]+3);
  const resumed=await p.evaluate(()=>window.reopen());await p.locator('[data-subregion-proof-epoch="'+resumed+'"]').waitFor({state:'attached'});await p.locator('[data-enter-trail]').tap();
  assert.deepEqual(await p.evaluate(()=>window.data().record),after.record);assert.equal(after.fatigue,before.fatigue+before.site.spec.fatigue);assert.equal(after.time,before.time+before.site.spec.hours);
  // Re-enter each new habitat in the actual closed afternoon. A real map
  // route still works, but the harvest button is disabled and next time shown.
  if((biome==='grove'||biome==='ember')&&locale===0){
   const nextEpoch=await p.evaluate(([b,q])=>window.reset(b,q,true),[biome,quality]);await p.locator('[data-subregion-proof-epoch="'+nextEpoch+'"]').waitFor({state:'attached'});await p.locator('[data-enter-trail]').tap();
   const initial=await p.evaluate(()=>window.data());assert(!initial.site.open&&initial.site.next>initial.time);
   await p.locator('[data-subregion-route]').tap();await p.locator('[data-trail="'+initial.site.cell+'"]').waitFor();await p.locator('[data-subregion-panel]').waitFor();
   const button=p.locator('[data-subregion-collect]');assert(await button.isDisabled());assert.equal(await button.innerText(),'条件外');
   assert((await p.locator('[data-subregion-panel]').innerText()).includes('次の採集'));
   assert.equal((await p.evaluate(()=>window.data())).time,initial.time);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS real walk → subregion harvest → reload',width,height,biome);await p.close();
 }
}finally{await browser.close()}
