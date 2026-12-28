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
import {dailyShelter} from './shelter';
import {dailyCache} from './cacheTrail';
import {routeSurvey} from './routeSurvey';
import {rareSite,rareRecord,rareWindow,nextRareWindow,rareYield,rareRecovery,RARE_PATCHES} from './rareHarvest';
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
const setDay=(s,day,hour=9)=>{s.time=(day-1)*24+hour;s.lastMealAt=s.time;s.frontier.hydration=s.time};
 const findDay=s=>{for(let day=1;day<=56;day++){setDay(s,day);if(rareSite(s))return day}throw Error('no harvest day')};
window.verify=()=>{
 let count=0,active=0;for(const [x,y] of coords){
  let regional=0;
  for(let day=1;day<=28;day++){
   clear();const s=fresh(x,y);setDay(s,day);
   const site=rareSite(s);count++;
   if(!rareWindow(s)){check(!site,'outside weather/season window');continue}
   check(site,'real active site');active++;regional++;
   const hunt=dailySurface(s),map=landscape(site.biome,x,y),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
   const cache=dailyCache(s),route=routeSurvey(s);
   check(surfaceTrailPath(map,12,site.cell,blocked).length,'reachable patch');
   check([landmarkCell(s),dailyEcology(s)?.cell,dailyTraveler(s)?.cell,dailyShelter(s)?.cell,cache?.sign,cache?.cache,route?.cell].every(i=>i!==site.cell),'distinct patch');
   if(site.patch.habitat==='bank')check(neighbors(site.cell).some(n=>map.pond.includes(n)),'bank habitat');
   const action=(choice,cell=site.cell,dayNum=day)=>({type:'rare-harvest',choice,cell,day:dayNum});
   check(play(s,action('careful',12))===s&&play(s,action('full',site.cell,day+1))===s,'reject remote/stale');
   for(const choice of ['careful','full']){
    clear();const got=play(s,action(choice)),last=rareRecord(got);
    check(last.choice===choice&&last.recovery===day+rareRecovery(choice)&&got.goods[site.patch.good]===s.goods[site.patch.good]+rareYield(choice),'actual award and recovery');
    check(!rareSite(got)&&play(got,action(choice))===got,'no repeated harvest');
    check(saveAdventure(got,null)==='saved'&&rareRecord(loadAdventures()[0]).choice===choice,'persist');
    const forged=structuredClone(got);forged.fieldwork.rarePatches[site.biome].recovery=day;check(saveAdventure(forged,got.revision)==='unavailable','forged recovery rejected');
    const later=structuredClone(got);setDay(later,last.recovery-1);check(!rareSite(later),'regrowth before recovery denied');
    const next=nextRareWindow(later);check(next>=last.recovery,'forecast after recovery');setDay(later,next);check(rareSite(later),'seasonal regeneration');
    const nextSite=rareSite(later),again=play(later,{type:'rare-harvest',choice:'careful',cell:nextSite.cell,day:nextSite.day});
    check(rareRecord(again).visits===2&&again.goods[site.patch.good]===got.goods[site.patch.good]+2,'renewal after eligibility');
   }
  }
  check(regional>0,'every region has its own seasonal window');
 }return {count,active};
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);findDay(s);s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:rareRecord(s),site:rareSite(s),location:addressKey(s.location),goods:s.goods,time:s.time});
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
  if(width===390){const result=await p.evaluate(()=>window.verify());assert.equal(result.count,168);assert.ok(result.active>=6);console.log('PASS 168 model date/region patterns, eligible',result.active)}
  await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-rare-route]');
  await target.tap();await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();
  await target.tap();await p.locator('[data-rare-panel]').waitFor();
  await p.locator('[data-rare-panel] image').evaluateAll(n=>Promise.all(n.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  await p.evaluate(()=>window.locale(true));await p.waitForTimeout(100);
  if(shots)await p.screenshot({path:shots+'/rare-harvest-'+width+'-choice.jpg',type:'jpeg',quality:86});
  if(shots){await p.locator('[data-rare-marker]').scrollIntoViewIfNeeded();await p.screenshot({path:shots+'/rare-harvest-'+width+'-field.jpg',type:'jpeg',quality:86});}
  const choice=width===390?'careful':'full';
  await p.locator('[data-rare-choice="'+choice+'"]').tap();await p.locator('[data-rare-window]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.record.choice,choice);assert.equal(after.goods[before.site.patch.good],before.goods[before.site.patch.good]+(choice==='careful'?2:4));
  await p.evaluate(()=>window.reopen());await p.locator('[data-enter-trail]').tap();await p.locator('[data-rare-window]').waitFor();
  assert.deepEqual(await p.evaluate(()=>window.data().record),after.record);
  assert.deepEqual(errors,[]);console.log('PASS rare harvest walk → choice → cooldown → reload',width,height);
  await p.close();
 }
}finally{await browser.close()}
