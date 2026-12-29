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
import {weatherStudySites,weatherStudyQuote,weatherRecord} from './weatherStudy';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,townAt,dayAt,weatherIndexAt} from './world';
import {landscape,neighbors} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
const check=(v,m)=>{if(!v)throw Error(m)};
const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
const fresh=(x,y,day=1)=>{const s=startAdventure({...defaultCharacter(),name:'Weather study',portrait:'f1',deathRule:'return-town'},'weather-proof');s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;s.goods.thread=3;s.fatigue=2;return s};
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
window.verify=()=>{let choices=0;for(const [x,y] of coords)for(let day=1;day<=7;day++){const s=fresh(x,y,day),sites=weatherStudySites(s),field=landscape(townAt(s.location).biome,x,y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(v=>v.cell):[]);check(sites.length===2,'two sites '+x+','+y+' day '+day);for(const site of sites){check(surfaceTrailPath(field,12,site.cell,blocked).length,'reachable');check(neighbors(site.cell).some(n=>field.trees.includes(n))===(site.method==='shelter'),'actual habitat');if(day>2)continue;for(const secured of [false,true]){const q=weatherStudyQuote(s.location,s.time,site.method,secured),a={type:'weather-study',...site,time:s.time,secured};const next=play(s,a);if(!q.allowed){check(next===s,'invalid equipment');continue}choices++;check(next!==s,'action');check(next.goods[q.good]===s.goods[q.good]+q.amount-(q.good==='thread'?q.cost:0)&&next.goods.thread===s.goods.thread-q.cost+(q.good==='thread'?q.amount:0),'exact material transaction');check(next.fatigue===s.fatigue+q.fatigue&&next.time===s.time+q.hours,'actual time and fatigue');check(weatherStudySites(next).length===0&&play(next,{...a,time:next.time})===next,'daily cap');check(play(s,{...a,cell:12})===s&&play(s,{...a,time:s.time-1})===s,'wrong coordinate/stale');clear();check(saveAdventure(next,null)==='saved','save valid');check(JSON.stringify(weatherRecord(loadAdventures()[0]))===JSON.stringify(weatherRecord(next)),'record restoration');const invalid=structuredClone(next);invalid.fieldwork.weatherStudies[townAt(s.location).biome].amount=99;check(saveAdventure(invalid,next.revision)==='unavailable','forged reward rejected')}}}return choices};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={v=>v[1]} send={send}/>)};function send(a){const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save failed');render();return true}
window.reset=(x,y)=>{clear();let day=1;while(!weatherStudyQuote(fresh(x,y,day).location,fresh(x,y,day).time,'exposure',true).allowed)day++;s=fresh(x,y,day);key++;saveAdventure(s,null);render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:weatherRecord(s),sites:weatherStudySites(s),goods:s.goods,time:s.time,fatigue:s.fatigue});window.reset(0,0);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y] of [[390,844,-1,0],[844,390,1,0],[568,320,0,1],[1200,850,0,-1]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===390){const count=await p.evaluate(()=>window.verify());assert.equal(count,30);console.log('PASS 42 site/day cases and model choices',count)}
  await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),method=width===390?'shelter':'exposure',site=before.sites.find(v=>v.method===method);
  await p.locator('[data-trail-details-toggle]').tap();
  await p.locator('[data-weather-study-route="'+method+'"]').tap();
  await p.locator('[data-trail="'+site.cell+'"]').waitFor();
  if(shots){await p.locator('[data-weather-study-marker="'+method+'"]').waitFor();await p.screenshot({path:shots+'/weather-'+width+'-arrived.jpg',type:'jpeg',quality:86});}
  if(!await p.locator('[data-trail-actions]').getAttribute('data-trail-details-expanded'))await p.locator('[data-trail-details-toggle]').tap();
  const action=p.locator('[data-weather-study-choice="'+(method==='exposure'?'secured':'plain')+'"]');
  await action.waitFor();await action.scrollIntoViewIfNeeded();if(shots)await p.screenshot({path:shots+'/weather-'+width+'-choice.jpg',type:'jpeg',quality:86});
  await action.tap();
  const after=await p.evaluate(()=>window.data());assert.equal(after.record.method,method);assert.equal(after.record.secured,method==='exposure');assert.equal(after.sites.length,0);
  await p.evaluate(()=>window.reopen());await p.locator('[data-enter-trail]').tap();assert.deepEqual(await p.evaluate(()=>window.data().record),after.record);
  if(shots)await p.screenshot({path:shots+'/weather-'+width+'-field.jpg',type:'jpeg',quality:86});
  assert.deepEqual(errors,[]);console.log('PASS weather study walk → read → save',width,height);await p.close();
 }
}finally{await browser.close()}
