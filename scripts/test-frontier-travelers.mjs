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
import {dailyTraveler,travelerRecord} from './traveler';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';

import {ACADEMY_WORLD,addressKey,townAt,dayAt,residentsAt} from './world';
import {landscape,neighbors} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let japanese=false;const t=v=>japanese?v[0]:v[1];
const check=(v,m)=>{if(!v)throw Error(m)};
const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'travelers-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
window.verify=()=>{
 let count=0;const regions=new Set();
 for(const [x,y] of coords){
  clear();let s=fresh(x,y);const biome=townAt(s.location).biome,location=addressKey(s.location);
  regions.add(biome);const map=landscape(biome,x,y),seen=new Set(),locations=new Set(),visitors=new Set();
  for(let day=1;day<=28;day++){
   const local={...s,time:(day-1)*24+9},site=dailyTraveler(local),hunt=dailySurface(local),ecology=dailyEcology(local);
   check(site,'traveler missing '+biome+' '+day);check(site.cell!==landmarkCell(local)&&site.cell!==ecology.cell&&site.cell!==hunt.cell,'field markers distinct');
   const blocked=new Set(surfaceEncounterMembers(hunt).map(m=>m.cell));
   check(!blocked.has(site.cell)&&surfaceTrailPath(map,12,site.cell,blocked).length,'reachable actual camp');
   check(residentsAt(site.origin).some(r=>r.id===site.resident.id)&&addressKey(site.origin)!==location,'existing neighboring citizen');
   check(dailyTraveler({...local,surfaceClears:{[location]:day},fieldwork:{...local.fieldwork,ecology:{[biome]:{through:day}}}}).cell===site.cell,'rewards do not reroll visitor');
   check(!dailyTraveler({...local,followers:[site.resident.id]}),'no double actor for active party');
   seen.add(site.variant);locations.add(site.cell);visitors.add(site.resident.id);count++;
  }
  check(seen.size===2&&locations.size>5&&visitors.size>=2,'biome daily/seasonal variance');
  check(saveAdventure(s,null)==='saved'&&!loadAdventures()[0].fieldwork.travelers,'legacy save');
  const site=dailyTraveler(s),action=(choice,cell=site.cell,day=site.day)=>({type:'traveler',cell,event:false,day,choice});
  check(play(s,action('guide',12))===s&&play(s,action('guide',site.cell,site.day+1))===s,'wrong cell / stale day rejected');
  const beforeGoods={...s.goods};s.goods[site.tale.good]=0;check(play(s,action('aid'))===s,'cannot aid without supplies');
  s.goods={...beforeGoods,[site.tale.good]:1};const odds=s.goods[site.tale.good],xp=s.xp;
  const aided=play(s,action('aid'));
  check(aided!==s&&aided.goods[site.tale.good]===odds-1&&aided.time===s.time+1&&aided.xp===xp+4,'real goods/time exchange');
  check(aided.friends[site.resident.id].trust===2&&aided.fieldwork.standing[biome]===1,'existing resident trust and faction');
  check(aided.journal.some(j=>j.copy?.[1]?.includes(site.resident.name[1])||JSON.stringify(j).includes(site.resident.name[1])),'named resident journal');
  check(play(aided,action('guide'))===aided&&play(aided,action('aid'))===aided&&!dailyTraveler(aided),'one daily reward');
  check(aided.travelerTrail.cell===site.cell&&addressKey(aided.location)===location&&!aided.surfaceClears&&!aided.fieldwork.ecology&&!aided.fieldwork.landmarks,'isolated exploration state');
  check(saveAdventure({...aided,travelerTrail:{...aided.travelerTrail,cell:12}},0)==='unavailable','invalid restore cell rejected');
  check(saveAdventure(aided,0)==='saved','aid save');const loaded=loadAdventures()[0];
  check(loaded.travelerTrail.cell===site.cell&&!dailyTraveler(loaded)&&loaded.friends[site.resident.id].trust===2,'same site and relationship reload');
  const nextDay={...loaded,time:24+9,lastMealAt:24+9,frontier:{...loaded.frontier,hydration:24+9}};
  const second=dailyTraveler(nextDay);check(second,'next day available');
  const priorTrust=nextDay.friends[second.resident.id]?.trust??0;
  const guided=play(nextDay,{type:'traveler',cell:second.cell,event:false,day:second.day,choice:'guide'});
  check(guided.fieldwork.travelers[biome].guided===1&&guided.fieldwork.travelers[biome].helped===1&&guided.time===nextDay.time+2&&guided.friends[second.resident.id].trust===priorTrust+1&&JSON.stringify(guided.goods)===JSON.stringify(nextDay.goods),'guidance actual trust choice');
  check(guided.frontier.rumors[addressKey(second.origin)]&&guided.fieldwork.standing[biome]===1,'guidance discovers real nearby town, no duplicate faction');
  const leave=play(guided,{type:'leave-traveler'});check(!leave.travelerTrail&&leave.fieldwork.travelers[biome].guided===1,'leave retains relationship');
  const dungeon=play(leave,{type:'enter'});check(dungeon.delve&&!dungeon.travelerTrail,'dungeon unchanged');
  const late=fresh(x,y);late.time=23;late.lastMealAt=23;late.frontier.hydration=23;
  const lateSite=dailyTraveler(late),lateDone=play(late,{type:'traveler',cell:lateSite.cell,event:true,day:lateSite.day,choice:'guide'});
  check(dayAt(lateDone.time)>lateSite.day&&lateDone.fieldwork.travelers[biome].through===dayAt(lateDone.time)&&!dailyTraveler(lateDone),'midnight no double reward');
 }
 check(regions.size===6,'six regions');
 for(let i=0;i<120;i++){
  const x=(i*17)%53-26,y=(i*29)%67-33,day=(i%28)+1;
  const local=fresh(x,y);local.location={world:'traveler-generated-proof',x,y};local.time=(day-1)*24+9;
  const site=dailyTraveler(local);check(site,'generated site '+x+','+y);
  const f=landscape(site.biome,x,y),hunt=dailySurface(local),ecology=dailyEcology(local),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
  check(site.cell!==ecology?.cell&&site.cell!==hunt?.cell&&site.cell!==landmarkCell(local)&&surfaceTrailPath(f,12,site.cell,blocked).length,'generated site path distinct');count++;
 }
 return count;
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);const site=dailyTraveler(s);s.goods[site.tale.good]=Math.max(2,s.goods[site.tale.good]);key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:travelerRecord(s),site:dailyTraveler(s),location:addressKey(s.location),region:townAt(s.location).biome,hunt:dailySurface(s),ecology:dailyEcology(s),return:s.travelerTrail?.cell,goods:s.goods,friends:s.friends});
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
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-traveler-route]');
  assert.equal(await target.getAttribute('data-traveler-route'),String(before.site.cell));await target.tap();
  await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();
  await p.locator('[data-traveler-marker]').waitFor();
  await p.locator('[data-trail]').evaluate(svg=>Promise.all([...svg.querySelectorAll('image')].map(el=>{const image=new Image();image.src=el.href.baseVal;return image.decode()})));
  const role=before.site.resident.art;
  if(role>=0&&role<6){
   const full=p.locator('[data-traveler-full-body]');await full.waitFor();assert((await full.getAttribute('href')).endsWith('cx-'+String(23+role).padStart(6,'0')+'.webp'));
   assert.equal(await p.locator('[data-resident-full-body]').getAttribute('data-resident-full-body'),before.site.resident.role);
  }else{
   const portrait=await p.locator('[data-traveler-portrait]').getAttribute('href');assert(portrait.endsWith('residents-atlas.png'));
   assert.equal(await p.locator('[data-traveler-role]').getAttribute('viewBox'),`${role%3} ${Math.floor(role/3)} 1 1`);
  }

  assert.equal(await p.locator('[data-traveler-marker]').getAttribute('data-traveler-marker'),before.site.resident.id);
  await target.tap();const panel=p.locator('[data-traveler-panel]');await panel.waitFor();
  assert.equal(await panel.getAttribute('data-traveler-panel'),before.region);
  if(shots&&width===1200){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(80);await p.screenshot({path:shots+'/traveler-alpine-camp.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  const choice=width===390?'guide':'aid';
  await p.locator('[data-traveler-choice="'+choice+'"]').tap();
  await p.locator('[data-traveler-complete="'+choice+'"]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.return,before.site.cell);assert.equal(after.location,before.location);assert.deepEqual(after.hunt,before.hunt);assert.deepEqual(after.ecology,before.ecology);
  assert.equal(after.friends[before.site.resident.id].trust,choice==='aid'?2:1);
  if(choice==='aid')assert.equal(after.goods[before.site.tale.good],before.goods[before.site.tale.good]-1);
  if(shots&&width===390){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(80);await p.screenshot({path:shots+'/traveler-grove-guided.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  await p.evaluate(()=>window.reopen());await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();
  await p.locator('[data-traveler-complete="'+choice+'"]').waitFor();assert.equal(await p.locator('[data-traveler-choice]').count(),0);
  await p.locator('[data-traveler-close]').tap();await p.locator('[data-leave-trail]').tap();await p.locator('[data-enter-trail]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS traveler actual trail → existing visitor → aid/guidance → reload',before.region,width,height);
  await p.close();
 }
}finally{await browser.close()}
