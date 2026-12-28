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
import {rareSite} from './rareHarvest';
import {freightOffer,freightHere,freightRecord,freightPay,FREIGHT_REGIONS} from './trailFreight';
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
 let count=0;for(const [x,y] of coords)for(let day=1;day<=7;day++){
  clear();const s=fresh(x,y);s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;
  const offer=freightOffer(s);check(offer,'offer');const hunt=dailySurface(s),map=landscape(offer.biome,x,y),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);
  const cache=dailyCache(s),survey=routeSurvey(s),rare=rareSite(s);
  const excluded=[landmarkCell(s),dailyEcology(s)?.cell,dailyTraveler(s)?.cell,dailyShelter(s)?.cell,cache?.sign,cache?.cache,survey?.cell,rare?.cell];
  check([offer.start,offer.destination].every(i=>!excluded.includes(i)),'distinct actual stations');
  const steps=surfaceTrailPath(map,offer.start,offer.destination,blocked);check(surfaceTrailPath(map,12,offer.start,blocked).length&&steps.length>=6&&steps.length<=14,'reachable path');
  s.goods[offer.spec.good]=1;const accept={type:'trail-freight',operation:'accept',cell:offer.start,day};const file={type:'trail-freight',operation:'deliver',cell:offer.destination,day};
  check(play(s,accept)===s&&play(s,file)===s,'missing goods and remote hand over rejected');s.goods[offer.spec.good]=5;
  const loaded=play(s,accept);check(loaded.goods[offer.spec.good]===3&&freightHere(loaded).steps===0&&loaded.time===s.time+1,'real cargo escrow');
  check(play(loaded,accept)===loaded&&play(loaded,file)===loaded,'no duplicate or invented delivery');
  check(play(loaded,{type:'trail-freight-step',from:offer.start,cell:offer.destination})===loaded,'no teleport');
  let state=loaded;
  for(const tile of steps){
   state=play(state,{type:'trail-freight-step',from:freightHere(state).cell,cell:tile});
   if(freightHere(state).steps===2){clear();check(saveAdventure(state,null)==='saved','save carried position');state=loadAdventures()[0];check(freightHere(state).cell===tile,'exact reload');const forged=structuredClone(state);forged.fieldwork.freights[offer.biome].steps=0;check(saveAdventure(forged,state.revision)==='unavailable','forged movement rejected');}
  }
  check(freightHere(state).steps===steps.length&&state.time===s.time+1+Math.floor(steps.length/4),'walk counts hours');
  const got=play(state,file);check(freightRecord(got).status==='delivered'&&got.gold===s.gold+freightPay(offer.spec)&&!freightOffer(got)&&play(got,file)===got,'paid only after actual route');
  const expires=structuredClone(loaded);expires.time=freightHere(expires).deadline;const missed=play(expires,{type:'rest',rest:'bench',hours:1});
  check(missed!==expires&&freightRecord(missed).status==='expired'&&missed.gold===expires.gold,'deadline has actual consequence');
  count++;
 }return count;
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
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
  if(width===390)assert.equal(await p.evaluate(()=>window.verify()),42);
  await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-freight-route]');
  await target.tap();await p.locator('[data-trail="'+before.site.start+'"]').waitFor();
  await target.tap();await p.locator('[data-freight-panel="depot"]').waitFor();
  await p.locator('[data-freight-marker] image').evaluateAll(n=>Promise.all(n.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  await p.evaluate(()=>window.locale(true));await p.waitForTimeout(100);
  if(shots)await p.screenshot({path:shots+'/freight-'+width+'-depot.jpg',type:'jpeg',quality:86});
  await p.locator('[data-freight-accept]').tap();await p.locator('[data-freight-carrying]').waitFor();
  await p.evaluate(()=>window.reopen());await p.locator('[data-trail="'+before.site.start+'"]').waitFor();
  await target.tap();
  if(width===1200){
   await p.waitForFunction(()=>window.data().record.steps>=2&&window.data().record.cell!==window.data().record.destination);
   const savedCell=await p.evaluate(()=>{const cell=window.data().record.cell;window.reopen();return cell});
   await p.locator('[data-trail="'+savedCell+'"]').waitFor();
   assert.equal(await p.evaluate(()=>window.data().record.cell),savedCell);
   await target.tap();
  }
  await p.locator('[data-trail="'+before.site.destination+'"]').waitFor();await target.tap();
  await p.locator('[data-freight-panel="receiver"]').waitFor();
  await p.locator('[data-freight-marker] image').evaluateAll(n=>Promise.all(n.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  const carried=await p.evaluate(()=>window.data());assert.ok(carried.record.steps>=6);
  if(shots)await p.screenshot({path:shots+'/freight-'+width+'-receiver.jpg',type:'jpeg',quality:86});
  await p.locator('[data-freight-deliver]').tap();await p.locator('[data-freight-done]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.record.status,'delivered');assert.ok(after.gold>before.gold);assert.equal(after.goods[before.site.spec.good],before.goods[before.site.spec.good]-2);
  assert.deepEqual(errors,[]);console.log('PASS local freight load → persisted walk → deliver',width,height);
  await p.close();
 }
}finally{await browser.close()}
