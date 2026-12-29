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
import {dailyEcology} from './ecology';
import {dailyTraveler} from './traveler';
import {dailyShelter,shelterPlan,shelterRecord,shelterDiscount,preparedShelterRoute} from './shelter';
import {travelHours} from './life';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';

import {ACADEMY_WORLD,addressKey,townAt,dayAt,atOffset,weatherIndexAt} from './world';
import {landscape,neighbors} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let japanese=false;const t=v=>japanese?v[0]:v[1];
const check=(v,m)=>{if(!v)throw Error(m)};
const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'shelter-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
window.verify=()=>{
 let count=0;const regions=new Set();
 for(const [x,y] of coords){
  clear();let s=fresh(x,y);const biome=townAt(s.location).biome,location=addressKey(s.location);
  regions.add(biome);const map=landscape(biome,x,y),locations=new Set();
  for(let day=1;day<=28;day++){
   const local={...s,time:(day-1)*24+9},site=dailyShelter(local),hunt=dailySurface(local),ecology=dailyEcology(local),visitor=dailyTraveler(local);
   check(site,'shelter missing '+biome+' '+day);check(site.cell!==landmarkCell(local)&&site.cell!==ecology.cell&&site.cell!==visitor.cell&&site.cell!==hunt.cell,'all field markers distinct');
   const blocked=new Set(surfaceEncounterMembers(hunt).map(m=>m.cell));
   check(!blocked.has(site.cell)&&surfaceTrailPath(map,12,site.cell,blocked).length,'reachable actual shelter');
   check(dailyShelter({...local,surfaceClears:{[location]:day},fieldwork:{...local.fieldwork,ecology:{[biome]:{through:day}},travelers:{[biome]:{through:day}}}}).cell===site.cell,'prior rewards do not reroll shelter');
   locations.add(site.cell);count++;
  }
  check(locations.size>5,'daily camp geography');
  check(saveAdventure(s,null)==='saved'&&!loadAdventures()[0].fieldwork.shelters,'legacy save');
  s.hp-=8;s.focus-=3;s.fatigue=4;s.goods.fieldKit=1;s.goods.ration=1;s.goods.lantern=1;s.frontier.liquids.water=1;
  const site=dailyShelter(s),action=(choice,cell=site.cell,day=site.day,direction)=>({type:'shelter',cell,event:false,day,choice,direction});
  const plan=shelterPlan(s);
  check(play(s,action('rest',12))===s&&play(s,action('rest',site.cell,site.day+1))===s,'wrong cell or stale day');
  const empty={...s,goods:{...s.goods,fieldKit:0}};check(play(empty,action('rest'))===empty,'no free kit rest');
  const rest=play(s,action('rest'));
  check(rest!==s&&rest.goods.fieldKit===0&&rest.hp>s.hp&&rest.focus>s.focus&&rest.fatigue===1&&rest.time===s.time+plan.restHours,'real kit rest');
  check(!dailyShelter(rest)&&play(rest,action('meal'))===rest,'one shelter use per day');
  check(rest.shelterTrail.cell===site.cell&&addressKey(rest.location)===location&&!rest.fieldwork.landmarks&&!rest.fieldwork.ecology&&!rest.fieldwork.travelers,'isolated exploration state');
  check(saveAdventure({...rest,shelterTrail:{...rest.shelterTrail,cell:12}},0)==='unavailable','invalid restore cell rejected');
  check(saveAdventure(rest,0)==='saved','rest save');const loaded=loadAdventures()[0];
  check(loaded.shelterTrail.cell===site.cell&&!dailyShelter(loaded),'same exact site load');
  const meal=play(s,action('meal'));
  check(meal!==s&&meal.goods.ration===0&&meal.frontier.liquids.water===0&&meal.lastMealAt===s.time&&meal.frontier.hydration===s.time&&meal.time===s.time+plan.mealHours,'native meal and hydration');
  const noWater={...s,frontier:{...s.frontier,liquids:{...s.frontier.liquids,water:0}}};check(play(noWater,action('meal'))===noWater,'meal requires water');
  const route=atOffset(s.location,1),scout=play(s,action('scout',site.cell,site.day,1));
  check(scout!==s&&scout.goods.lantern===0&&scout.time===s.time+plan.scoutHours&&preparedShelterRoute(scout,route)?.discount===shelterDiscount(s,route),'lantern route plan and actual destination');
  const without={...scout,fieldwork:{...scout.fieldwork,shelters:undefined}},time=travelHours(scout,route);
  check(time===Math.max(1,travelHours(without,route)-shelterDiscount(s,route))&&!preparedShelterRoute(scout,atOffset(s.location,0)),'discount only matching exit');
  clear();check(saveAdventure(scout,null)==='saved','route plan save');const reloaded=loadAdventures()[0];check(preparedShelterRoute(reloaded,route),'prepared route after reload');
  const traveled=play(reloaded,{type:'travel',direction:1});check(addressKey(traveled.location)===addressKey(route)&&traveled.time===reloaded.time+time&&traveled.fieldwork.shelters[biome].used&&!traveled.shelterTrail,'actual route travel reduced, consumed, correct location');
  const elsewhere=play(scout,{type:'travel',direction:0});check(elsewhere.fieldwork.shelters[biome].used,'alternate departure invalidates pass');
  const home=play(scout,{type:'gate',world:'other-shelter-proof'});check(home.fieldwork.shelters[biome].used,'gate invalidates pass');
  const expired={...scout,time:scout.time+24};check(!preparedShelterRoute(expired,route)&&dailyShelter(expired),'day expiry and new camp');
  const nextDay={...loaded,time:24+9,lastMealAt:24+9,frontier:{...loaded.frontier,hydration:24+9}};check(dailyShelter(nextDay),'next day new site');
  const leave=play(loaded,{type:'leave-shelter'});check(!leave.shelterTrail&&leave.fieldwork.shelters[biome].visits===1,'leave retains ledger');
  const dungeon=play(leave,{type:'enter'});check(dungeon.delve&&!dungeon.shelterTrail,'dungeon unchanged');
  const late=fresh(x,y);late.time=23;late.lastMealAt=23;late.frontier.hydration=23;late.goods.lantern=1;
  const lateSite=dailyShelter(late),lateDone=play(late,{type:'shelter',cell:lateSite.cell,event:true,day:lateSite.day,choice:'scout',direction:1});
  check(dayAt(lateDone.time)>lateSite.day&&lateDone.fieldwork.shelters[biome].through===dayAt(lateDone.time)&&!dailyShelter(lateDone),'midnight no double camp');
  const skill=structuredClone(s);skill.frontier.skills.wayfinding=true;check(shelterPlan(skill).scoutHours===1,'wayfinding improves scout time');
  const harsh=structuredClone(s);harsh.time=21*24+9;harsh.lastMealAt=harsh.time;harsh.frontier.hydration=harsh.time;harsh.frontier.rules.weather=true;
  check(shelterPlan(harsh).harsh&&shelterPlan(harsh).restHours===4&&shelterPlan(harsh).mealHours===2,'seasonal shelter time');
 }
 check(regions.size===6,'six regions');
 for(let i=0;i<120;i++){
  const x=(i*17)%53-26,y=(i*29)%67-33,day=(i%28)+1;
  const local=fresh(x,y);local.location={world:'shelter-generated-proof',x,y};local.time=(day-1)*24+9;
  const site=dailyShelter(local);check(site,'generated shelter '+x+','+y);
  const f=landscape(site.biome,x,y),hunt=dailySurface(local),ecology=dailyEcology(local),visitor=dailyTraveler(local),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
  check(site.cell!==ecology?.cell&&site.cell!==visitor?.cell&&site.cell!==hunt?.cell&&site.cell!==landmarkCell(local)&&surfaceTrailPath(f,12,site.cell,blocked).length,'generated shelter distinct path');count++;
 }
 // Find a real night-rain destination and use the route preparation to
 // prevent the existing lost condition, rather than simply claiming safety.
 let trial=fresh();trial.frontier.rules.weather=true;trial.goods.lantern=1;trial.time=19;trial.lastMealAt=19;trial.frontier.hydration=19;
 let direction=[0,1,2,3].find(d=>weatherIndexAt(atOffset(trial.location,d),trial.time)===1);
 if(direction===undefined)for(let day=2;day<=28;day++){trial.time=(day-1)*24+19;trial.lastMealAt=trial.time;trial.frontier.hydration=trial.time;direction=[0,1,2,3].find(d=>weatherIndexAt(atOffset(trial.location,d),trial.time)===1);if(direction!==undefined)break;}
 check(direction!==undefined,'night rain fixture');
 const trialSite=dailyShelter(trial),prepared=play(trial,{type:'shelter',cell:trialSite.cell,event:false,day:trialSite.day,choice:'scout',direction});
 const ordinary={...prepared,fieldwork:{...prepared.fieldwork,shelters:undefined}};
 check(play(ordinary,{type:'travel',direction}).frontier.conditions.lost,'ordinary night rain still causes lost');
 check(!play(prepared,{type:'travel',direction}).frontier.conditions.lost,'prepared route prevents night-rain lost');
 return count;
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:shelterRecord(s),site:dailyShelter(s),location:addressKey(s.location),region:townAt(s.location).biome,hunt:dailySurface(s),ecology:dailyEcology(s),traveler:dailyTraveler(s),return:s.shelterTrail?.cell,goods:s.goods,hp:s.hp,time:s.time,water:s.frontier.liquids.water,hydration:s.frontier.hydration,records:s.fieldwork.shelters,roadHours:shelterRecord(s)?.route?travelHours(s,shelterRecord(s).route):null,routeKey:shelterRecord(s)?.route?addressKey(shelterRecord(s).route):null});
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
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-shelter-route]');
  assert.equal(await target.getAttribute('data-shelter-route'),String(before.site.cell));await target.tap();
  await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();
  await p.locator('[data-shelter-marker]').waitFor();
  await p.locator('[data-trail]').evaluate(svg=>Promise.all([...svg.querySelectorAll('image')].map(el=>{const image=new Image();image.src=el.href.baseVal;return image.decode()})));
  const images=await p.locator('[data-shelter-marker] image').evaluateAll(n=>n.map(v=>v.getAttribute('href')));
  assert(images.some(src=>src.endsWith('wt-000009.webp')));
  assert.equal(await p.locator('[data-shelter-marker]').getAttribute('data-shelter-marker'),before.region);
  await target.tap();const panel=p.locator('[data-shelter-panel]');await panel.waitFor();
  assert.equal(await panel.getAttribute('data-shelter-panel'),before.region);
  if(shots&&width===1200){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(80);await p.screenshot({path:shots+'/shelter-alpine-choices.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  const choice=width===390?'meal':width===1200?'scout':'rest';
  if(choice==='scout')await p.locator('[data-shelter-direction]').selectOption('1');
  await p.locator('[data-shelter-choice="'+choice+'"]').tap();
  await p.locator('[data-shelter-complete]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.return,before.site.cell);assert.equal(after.location,before.location);assert.deepEqual(after.hunt,before.hunt);assert.deepEqual(after.ecology,before.ecology);assert.deepEqual(after.traveler,before.traveler);
  assert.equal(after.record.choice,choice);
  if(choice==='rest')assert(after.hp>before.hp&&after.goods.fieldKit===before.goods.fieldKit-1);
  if(choice==='meal')assert(after.water===before.water-1&&after.goods.ration===before.goods.ration-1&&after.hydration===before.time);
  if(choice==='scout')assert(after.goods.lantern===before.goods.lantern-1&&after.record.route);
  if(shots&&width===390){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(80);await p.screenshot({path:shots+'/shelter-grove-meal.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  await p.evaluate(()=>window.reopen());await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();
  await p.locator('[data-shelter-complete]').waitFor();assert.equal(await p.locator('[data-shelter-choice]').count(),0);
  const sheet=p.locator('[data-trail-actions]'),back=p.locator('[data-leave-trail]');
  await sheet.locator('[data-shelter-panel]').waitFor();
  assert.equal(await sheet.getAttribute('data-trail-details-expanded'),'true','restored shelter opens activity sheet');
  const physicalBack=()=>back.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>0&&r.height>0&&!!hit&&(hit===el||el.contains(hit))});
  assert(await physicalBack(),'expanded activity sheet must not obscure the permanent Back to map button');
  if(shots)await p.screenshot({path:shots+'/shelter-restored-'+width+'x'+height+'.jpg',type:'jpeg',quality:82});
  await p.locator('[data-shelter-close]').tap();
  await p.locator('[data-trail-actions]:not([data-trail-details-expanded])').waitFor();
  assert.equal(await sheet.getAttribute('data-trail-details-expanded'),null,'the contextual Close returns directly to walking');
  assert(await physicalBack(),'Back to map remains physically reachable after closing shelter');
  if(choice==='scout'){
   await p.locator('[data-center-trail]').tap();await p.locator('[data-trail="12"]').waitFor();
   await p.locator('[data-step="14"]').tap();await p.locator('[data-trail="14"]').waitFor();
   const road=p.locator('[data-exit-road="1"]');await road.waitFor();
   const previous=await p.evaluate(()=>window.data());
   assert((await road.textContent()).includes(previous.roadHours+'h'),'real exit displays discounted time');
   await road.tap();await p.waitForFunction(key=>window.data().location===key,previous.routeKey);
   const arrival=await p.evaluate(()=>window.data());
   assert.equal(arrival.time,previous.time+previous.roadHours);assert(arrival.records[before.region].used);
  }else{
   // Exercise the permanent return control even with the detail reader left open.
   await p.locator('[data-trail-details-toggle]').tap();
   await p.locator('[data-trail-details-expanded=true]').waitFor();
   assert.equal(await sheet.getAttribute('data-trail-details-expanded'),'true');
   assert(await physicalBack(),'Back to map must remain a real tap target while activities are open');
   await back.tap();await p.locator('[data-enter-trail]').waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS shelter actual trail → camp → rest/meal/scout → reload',before.region,width,height);
  await p.close();
 }
}finally{await browser.close()}
