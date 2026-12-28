import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {adventureTransition as play} from './engine';
import {landmarkCell} from './landmarks';
import {dailyEcology,ecologyRecord} from './ecology';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';
import {canActivity} from './life';
import {ACADEMY_WORLD,addressKey,townAt,dayAt} from './world';
import {landscape,neighbors} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let japanese=false;const t=v=>japanese?v[0]:v[1];
const check=(v,m)=>{if(!v)throw Error(m)};
const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'ecology-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
window.verify=()=>{
 let count=0;const regions=new Set();
 for(const [x,y] of coords){
  clear();let s=fresh(x,y);const biome=townAt(s.location).biome,location=addressKey(s.location);
  regions.add(biome);const map=landscape(biome,x,y),seen=new Set(),locations=new Set();
  for(let day=1;day<=28;day++){
   const local={...s,time:(day-1)*24+9},site=dailyEcology(local),hunt=dailySurface(local);
   check(site,'site missing '+biome+' '+day);check(site.cell!==landmarkCell(local),'landmark must remain distinct');
   const blocked=new Set(surfaceEncounterMembers(hunt).map(m=>m.cell));
   check(!blocked.has(site.cell)&&surfaceTrailPath(map,12,site.cell,blocked).length,'reachable actual site');
   if(site.resource.activity==='fish')check(neighbors(site.cell).some(n=>map.pond.includes(n)),'fish site at real bank');
   check(dailyEcology({...local,surfaceClears:{[location]:day}}).cell===site.cell,'battle victory does not reroll site');
   seen.add(site.variant);locations.add(site.cell);count++;
  }
  check(seen.size===2&&locations.size>5,'biome daily/seasonal variety');
  check(saveAdventure(s,null)==='saved'&&!loadAdventures()[0].fieldwork.ecology,'legacy save');
  const site=dailyEcology(s),action=(choice,cell=site.cell,day=site.day)=>({type:'ecology',cell,event:false,day,choice});
  check(play(s,action('record',12))===s&&play(s,action('record',site.cell,site.day+1))===s,'wrong cell / stale day rejected');
  const normal=play(s,{type:'life',activity:site.resource.activity});
  check(normal!==s,'ordinary gathering available');
  let gather=play(s,action('harvest'));
  check(gather!==s&&gather.goods[site.resource.good]===normal.goods[site.resource.good]+site.bonus&&gather.time===normal.time&&gather.xp===normal.xp,'uses native gathering plus site bonus');
  check(gather.lastGather.time===normal.lastGather.time&&!canActivity(gather,site.resource.activity)&&!dailyEcology(gather),'one daily and normal cooldown');
  check(play(gather,action('record'))===gather&&play(gather,action('harvest'))===gather,'no second choice');
  check(gather.ecologyTrail.cell===site.cell&&addressKey(gather.location)===location&&!gather.surfaceClears&&!gather.fieldwork.landmarks,'field systems isolated');
  check(saveAdventure({...gather,ecologyTrail:{...gather.ecologyTrail,cell:12}},0)==='unavailable','invalid restore cell rejected');
  check(saveAdventure(gather,0)==='saved','harvest save');gather=loadAdventures()[0];check(gather.ecologyTrail.cell===site.cell&&!dailyEcology(gather),'harvest reload');
  const nextDay={...gather,time:24+9,lastMealAt:24+9,frontier:{...gather.frontier,hydration:24+9}};
  check(dailyEcology(nextDay),'next day available');const second=dailyEcology(nextDay);
  nextDay.frontier.skills[second.resource.skill]=true;
  check(dailyEcology(nextDay).bonus===second.bonus+1,'skill improves bonus');
  const observed=play(nextDay,{type:'ecology',cell:second.cell,event:false,day:second.day,choice:'record'});
  check(observed.fieldwork.ecology[biome].observed===1&&observed.fieldwork.ecology[biome].harvested===1&&observed.fieldwork.standing[biome]===1&&JSON.stringify(observed.goods)===JSON.stringify(nextDay.goods),'preservation distinct reward');
  const cooldown=play(normal,action('harvest'));check(cooldown===normal,'native cooldown rejects harvest');
  check(play(normal,action('record'))!==normal,'can preserve during cooldown');
  const leave=play(observed,{type:'leave-ecology'});check(!leave.ecologyTrail&&leave.fieldwork.ecology[biome].observed===1,'exit retains record');
  const dungeon=play(leave,{type:'enter'});check(dungeon.delve&&!dungeon.ecologyTrail,'dungeon unchanged');
  // Starting late must consume through the day on which gathering completes.
  const late=fresh(x,y);late.time=23;late.lastMealAt=23;late.frontier.hydration=23;
  const lateSite=dailyEcology(late),lateDone=play(late,{type:'ecology',cell:lateSite.cell,event:true,day:lateSite.day,choice:'harvest'});
  check(dayAt(lateDone.time)>lateSite.day&&lateDone.fieldwork.ecology[biome].through===dayAt(lateDone.time)&&!dailyEcology(lateDone),'midnight no double reward');
 }
 check(regions.size===6,'six regions');
 for(let i=0;i<120;i++){
  const x=(i*17)%53-26,y=(i*29)%67-33,day=(i%28)+1;
  const local=fresh(x,y);local.location={world:'ecology-generated-proof',x,y};local.time=(day-1)*24+9;
  const site=dailyEcology(local);check(site,'generated site '+x+','+y);
  const f=landscape(site.biome,x,y),hunt=dailySurface(local),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
  check(surfaceTrailPath(f,12,site.cell,blocked).length,'generated site path');count++;
 }
 const quest=fresh(-1,0),destination={...quest.location},site=dailyEcology(quest);
 quest.journey.expedition={id:'grove-orchard',rank:1,source:destination,station:destination,stage:'task',approach:'test',advantage:false,progress:0,target:2,floor:1};
 check(play(quest,{type:'ecology',cell:site.cell,event:false,day:site.day,choice:'harvest'}).journey.expedition.progress===1,'special harvest advances existing fieldwork expedition');
 check(play(quest,{type:'ecology',cell:site.cell,event:false,day:site.day,choice:'record'}).journey.expedition.progress===0,'observing does not fake gathering objective');
 return count;
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:ecologyRecord(s),site:dailyEcology(s),location:addressKey(s.location),region:townAt(s.location).biome,hunt:dailySurface(s),return:s.ecologyTrail?.cell,goods:s.goods});
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y] of [[390,844,-1,0],[844,390,1,0],[568,320,0,1],[1200,850,0,-1]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===1200?'no-preference':'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===390)assert.equal(await p.evaluate(()=>window.verify()),288);
  await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-ecology-route]');
  assert.equal(await target.getAttribute('data-ecology-route'),String(before.site.cell));await target.tap();
  await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();
  await p.locator('[data-ecology-marker]').waitFor();
  await p.locator('[data-trail]').evaluate(svg=>Promise.all([...svg.querySelectorAll('image')].map(el=>{const image=new Image();image.src=el.href.baseVal;return image.decode()})));
  const markerSrc=await p.locator('[data-ecology-marker] image').getAttribute('href');
  assert(markerSrc.endsWith(String(before.site.resource.file).padStart(6,'0')+'.webp'));
  await target.tap();
  const panel=p.locator('[data-ecology-panel]');await panel.waitFor();
  assert.equal(await panel.getAttribute('data-ecology-panel'),before.region);
  if(shots&&width===1200){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(80);await p.screenshot({path:shots+'/ecology-alpine-choices.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  const choice=width===390?'record':'harvest';
  await p.locator('[data-ecology-choice="'+choice+'"]').tap();
  await p.locator('[data-ecology-complete="'+choice+'"]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.return,before.site.cell);assert.equal(after.location,before.location);assert.deepEqual(after.hunt,before.hunt);
  if(choice==='harvest')assert(after.goods[before.site.resource.good]>before.goods[before.site.resource.good]);
  if(shots&&width===390){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(80);await p.screenshot({path:shots+'/ecology-grove-observation.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  await p.evaluate(()=>window.reopen());await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();
  await p.locator('[data-ecology-complete="'+choice+'"]').waitFor();assert.equal(await p.locator('[data-ecology-choice]').count(),0);
  await p.locator('[data-ecology-close]').tap();await p.locator('[data-leave-trail]').tap();await p.locator('[data-enter-trail]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS seasonal ecology actual route → resource → choice → reload',before.region,width,height);
  await p.close();
 }
}finally{await browser.close()}
