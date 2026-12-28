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
import {routeSurvey,routeRecord,routeAnswers} from './routeSurvey';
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
 let count=0;for(const [x,y] of coords)for(let day=1;day<=14;day++){
  clear();const s=fresh(x,y);s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;
  const site=routeSurvey(s),hunt=dailySurface(s),map=landscape(site.biome,x,y);
  const blocked=new Set(surfaceEncounterMembers(hunt).map(m=>m.cell));
  const cache=dailyCache(s);
  check(site.station!==site.destination&&surfaceTrailPath(map,12,site.station,blocked).length&&surfaceTrailPath(map,site.station,site.destination,blocked).length,'reachable two stages');
  check([landmarkCell(s),dailyEcology(s)?.cell,dailyTraveler(s)?.cell,dailyShelter(s)?.cell,cache?.sign,cache?.cache].every(i=>i!==site.station),'distinct site');
  const answer=(answer,cell=site.station)=>({type:'route-survey',operation:'answer',answer,cell}),file={type:'route-survey',operation:'file',cell:site.destination};
  const correct=site.dx+site.dy,wrong=routeAnswers(site).find(n=>n!==correct);
  check(play(s,file)===s&&play(s,answer(correct,site.destination))===s,'no remote or unearned file');
  const missed=play(s,answer(wrong));check(routeRecord(missed).phase==='miss'&&!routeSurvey(missed)&&play(missed,answer(correct))===missed,'wrong answer and retry lock');
  const tomorrow=structuredClone(missed);tomorrow.time+=24;check(routeSurvey(tomorrow)?.stage==='answer','next day retry');
  const ready=play(s,answer(correct));check(ready!==s&&routeSurvey(ready).stage==='file'&&ready.time===s.time+1,'calculated');
  check(saveAdventure(ready,null)==='saved','save answer');
  check(routeSurvey(loadAdventures()[0]).cell===site.destination,'reload file');
  const forged=structuredClone(ready);forged.fieldwork.routeSurveys[site.biome].station=site.destination;check(saveAdventure(forged,ready.revision)==='unavailable','forged coordinates rejected');
  const got=play(ready,file);check(routeRecord(got).phase==='done'&&!routeSurvey(got)&&play(got,file)===got,'reward exactly once');
  check(got.fieldwork.standing[site.biome]===2&&got.time===ready.time+1,'true reward');
  const later=structuredClone(got);later.time+=24;check(!routeSurvey(later),'never farm');
  count++;
 }return count;
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:routeRecord(s),site:routeSurvey(s),location:addressKey(s.location),goods:s.goods,time:s.time});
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
  if(width===390)assert.equal(await p.evaluate(()=>window.verify()),84);
  await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-route-survey]');
  await target.tap();await p.locator('[data-trail="'+before.site.station+'"]').waitFor();
  await target.tap();await p.locator('[data-route-survey-panel="answer"]').waitFor();
  await p.evaluate(()=>window.locale(true));await p.waitForTimeout(100);
  if(shots)await p.screenshot({path:shots+'/route-survey-'+width+'-question.jpg',type:'jpeg',quality:86});
  await p.evaluate(()=>window.locale(false));
  await p.locator('[data-route-survey-answer="'+(before.site.dx+before.site.dy)+'"]').tap();
  await p.waitForFunction(()=>window.data().site.stage==='file');
  await p.evaluate(()=>window.reopen());await p.locator('[data-enter-trail]').tap();
  const found=await p.evaluate(()=>window.data());assert.equal(found.site.cell,before.site.destination);
  await target.tap();await p.locator('[data-trail="'+found.site.cell+'"]').waitFor();await target.tap();
  await p.locator('[data-route-survey-panel="file"]').waitFor();
  if(shots){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(100);await p.screenshot({path:shots+'/route-survey-'+width+'-file.jpg',type:'jpeg',quality:86})}
  await p.locator('[data-route-survey-file]').tap();await p.locator('[data-route-survey-complete]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.record.phase,'done');
  assert.deepEqual(errors,[]);console.log('PASS route survey calculation → walk → file → save',width,height);
  await p.close();
 }
}finally{await browser.close()}
