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
import {dailyCache,cacheRecord,cacheHours} from './cacheTrail';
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
 let count=0;for(const [x,y] of coords)for(let day=1;day<=28;day++){
  clear();const s=fresh(x,y);s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;
  const site=dailyCache(s),hunt=dailySurface(s),map=landscape(site.biome,x,y);
  const blocked=new Set(surfaceEncounterMembers(hunt).map(m=>m.cell));
  check(site.sign!==site.cache&&surfaceTrailPath(map,12,site.sign,blocked).length&&surfaceTrailPath(map,site.sign,site.cache,blocked).length,'reachable both stages');
  check([landmarkCell(s),dailyEcology(s)?.cell,dailyTraveler(s)?.cell,dailyShelter(s)?.cell].every(i=>i!==site.sign&&i!==site.cache),'distinct sites');
  const action=(choice,cell)=>({type:'cache-trail',choice,cell,day});
  check(play(s,action('take',site.cache))===s,'no unobserved cache');
  const found=play(s,action('clue',site.sign));check(found!==s&&dailyCache(found).stage==='cache'&&found.time===s.time+cacheHours(s),'clue');
  check(saveAdventure(found,null)==='saved','save clue');
  check(dailyCache(loadAdventures()[0]).cell===site.cache,'reload clue');
  const forged=structuredClone(found);forged.fieldwork.caches[site.biome].cache=site.sign;check(saveAdventure(forged,found.revision)==='unavailable','forged coordinates rejected');
  const got=play(found,action('take',site.cache));check(got.goods[site.site.good]===s.goods[site.site.good]+2&&!dailyCache(got)&&play(got,action('take',site.cache))===got,'reward exactly once');
  const rec=play(found,action('record',site.cache));check(rec.goods[site.site.good]===s.goods[site.site.good]&&cacheRecord(rec).phase==='record'&&!dailyCache(rec),'alternative record');
  count++;
 }return count;
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:cacheRecord(s),site:dailyCache(s),location:addressKey(s.location),goods:s.goods,time:s.time});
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
  if(width===390)assert.equal(await p.evaluate(()=>window.verify()),168);
  await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-cache-route]');
  await target.tap();await p.locator('[data-trail="'+before.site.sign+'"]').waitFor();
  await target.tap();await p.locator('[data-cache-panel="sign"]').waitFor();
  await p.locator('[data-cache-choice="clue"]').tap();
  await p.waitForFunction(()=>window.data().site.stage==='cache');
  await p.evaluate(()=>window.reopen());await p.locator('[data-enter-trail]').tap();
  const found=await p.evaluate(()=>window.data());assert.equal(found.site.cell,before.site.cache);
  await target.tap();await p.locator('[data-trail="'+found.site.cell+'"]').waitFor();await target.tap();
  await p.locator('[data-cache-panel="cache"]').waitFor();
  await p.locator('[data-cache-marker] image').evaluateAll(n=>Promise.all(n.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  if(shots&&(width===1200||width===390)){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(100);await p.screenshot({path:shots+'/cache-trail-'+width+'.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  const choice=width===390?'record':'take';await p.locator('[data-cache-choice="'+choice+'"]').tap();await p.locator('[data-cache-complete]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.record.phase,choice);assert.equal(after.goods[before.site.site.good],before.goods[before.site.site.good]+(choice==='take'?2:0));
  assert.deepEqual(errors,[]);console.log('PASS cache two-stage trace → walk → reward → save',width,height);
  await p.close();
 }
}finally{await browser.close()}
