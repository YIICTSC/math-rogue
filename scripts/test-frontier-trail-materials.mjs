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
import {trailEdges} from './TrailLandscape';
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
 let count=0;for(const [x,y] of coords)for(let z=-3;z<=3;z++){
  const s=fresh(x,y),biome=townAt(s.location).biome,map=landscape(biome,x+z,y-z),edges=trailEdges(map),wet=new Set(map.pond),all=new Set(map.cells);
  const expected=map.pond.flatMap(cell=>neighbors(cell).flatMap((n,i)=>all.has(n)&&!wet.has(n)?[cell+':'+i]:[])).sort();
  check(JSON.stringify(expected)===JSON.stringify(edges.bankEntries.map(e=>e.cell+':'+e.side).sort()),'bank iff wet/dry cardinal edge');
  check(edges.shallows.length+edges.deepCells.length===wet.size&&edges.shallows.every(i=>edges.bankEntries.some(e=>e.cell===i))&&edges.deepCells.every(i=>!edges.bankEntries.some(e=>e.cell===i)),'depth partition');count++;
 }return count;
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({region:townAt(s.location).biome,pond:landscape(townAt(s.location).biome,s.location.x,s.location.y).pond,record:cacheRecord(s),site:dailyCache(s),location:addressKey(s.location),goods:s.goods,time:s.time});
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y] of [[390,844,-1,0],[844,390,1,0],[568,320,0,1],[1200,850,0,-1],[1200,850,0,0],[844,390,1,-1]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===1200?'no-preference':'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===390)assert.equal(await p.evaluate(()=>window.verify()),42);
  await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-cache-route]');
  assert.equal(await p.locator('[data-trail-materials]').getAttribute('data-trail-materials'),before.region);
  assert((await p.locator('[data-trail-bank]').getAttribute('d')).length>10);
  assert((await p.locator('[data-trail-water]').getAttribute('d')).length>10);
  const trail=p.locator('[data-trail]');
  const initialView=await trail.getAttribute('viewBox');
  await p.getByRole('button',{name:'Zoom out',exact:true}).tap();await p.locator('[data-trail][data-scale="2"]').waitFor();assert.notEqual(await trail.getAttribute('viewBox'),initialView);
  await p.getByRole('button',{name:'Zoom in',exact:true}).tap();await p.locator('[data-trail][data-scale="1"]').waitFor();
  const beforeView=await trail.getAttribute('viewBox');
  await target.tap();await p.locator('[data-trail="'+before.site.sign+'"]').waitFor();
  assert.notEqual(await trail.getAttribute('viewBox'),beforeView);
  const blocked=before.pond[0];const tile=p.locator('[data-step="'+blocked+'"]');if(await tile.count())assert.equal(await tile.getAttribute('aria-disabled'),'true');
  await target.tap();await p.locator('[data-cache-panel="sign"]').waitFor();
  await p.locator('[data-cache-choice="clue"]').tap();
  await p.waitForFunction(()=>window.data().site.stage==='cache');
  await p.evaluate(()=>window.reopen());await p.locator('[data-enter-trail]').tap();
  const found=await p.evaluate(()=>window.data());assert.equal(found.site.cell,before.site.cache);assert.deepEqual(found.pond,before.pond);
  await target.tap();await p.locator('[data-trail="'+found.site.cell+'"]').waitFor();
  if(shots){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(100);await p.screenshot({path:shots+'/trail-banks-'+before.region+'.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  await target.tap();await p.locator('[data-cache-panel="cache"]').waitFor();
  const choice=width===390?'record':'take';await p.locator('[data-cache-choice="'+choice+'"]').tap();await p.locator('[data-cache-complete]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.record.phase,choice);assert.equal(after.goods[before.site.site.good],before.goods[before.site.site.good]+(choice==='take'?2:0));
  assert.deepEqual(errors,[]);console.log('PASS connected trail terrain → zoom → walk → save',before.region,width,height);
  await p.close();
 }
}finally{await browser.close()}
