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
import {landmarkCell,landmarkHere} from './landmarks';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,townAt,dayAt} from './world';
import {landscape} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let japanese=false;const t=v=>japanese?v[0]:v[1];
const check=(v,m)=>{if(!v)throw Error(m)};
const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'landmarks-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
window.verify=()=>{
 const studied=new Set();
 for(const [x,y] of coords){
  clear();let s=fresh(x,y);const biome=townAt(s.location).biome,landmark=landmarkHere(s),cell=landmarkCell(s),location=addressKey(s.location),initialXp=s.xp,standing=s.fieldwork.standing[biome]??0,goods=s.goods[landmark.goods],initialFloors=JSON.stringify(s.floors);
  studied.add(biome);const field=landscape(biome,x,y),hunt=dailySurface(s),blocked=new Set(surfaceEncounterMembers(hunt).map(m=>m.cell));
  check(surfaceTrailPath(field,12,cell,blocked).length>0,'reachable site '+biome);
  check(saveAdventure(s,null)==='saved'&&!loadAdventures()[0].fieldwork.landmarks,'legacy optional field');
  const action=(operation,answer,at=cell)=>({type:'landmark',cell:at,event:false,operation,answer});
  check(play(s,action('observe',undefined,12))===s,'wrong tile rejected');
  check(play(s,action('answer',landmark.correct))===s,'cannot answer unobserved');
  check(play(s,action('supplies'))===s,'cannot claim unobserved');
  s=play(s,action('observe'));
  check(s.fieldwork.landmarks[biome].observed===dayAt(s.time)&&s.landmarkTrail.cell===cell&&addressKey(s.landmarkTrail.location)===location,'actual discovery');
  check(play(s,action('observe'))===s,'duplicate discovery');
  const wrong=(landmark.correct+1)%3;
  s=play(s,action('answer',wrong));
  check(!s.fieldwork.landmarks[biome].solved&&play(s,action('answer',landmark.correct))===s,'wrong response lockout');
  check(s.xp===initialXp&&s.goods[landmark.goods]===goods,'no wrong-answer rewards');
  s.time+=24;s.lastMealAt=s.time;s.frontier.hydration=s.time;
  s=play(s,action('answer',landmark.correct));
  check(s.fieldwork.landmarks[biome].solved===dayAt(s.time)&&s.xp===initialXp+5,'knowledge earns reward');
  const isGuild=x!==0; const choice=isGuild?'guild':'supplies';
  if(!isGuild)s.frontier.skills.appraisal=true;
  s=play(s,action(choice));
  check(s.fieldwork.landmarks[biome].choice===choice&&s.gold===fresh(x,y).gold,'no arbitrary gold');
  check(isGuild?s.fieldwork.standing[biome]===standing+2:s.goods[landmark.goods]===goods+3,'region-specific reward');
  check(play(s,action('guild'))===s&&play(s,action('supplies'))===s,'no repeat or alternate reward');
  check(s.landmarkTrail.cell===cell&&JSON.stringify(s.floors)===initialFloors&&addressKey(s.location)===location&&!s.surfaceClears,'exact trail and dungeon unaffected');
  check(saveAdventure(s,0)==='saved','new saved record');
  s=loadAdventures()[0];check(s.landmarkTrail.cell===cell&&s.fieldwork.landmarks[biome].choice===choice,'reload completed site');
  s=play(s,{type:'leave-landmark'});check(!s.landmarkTrail&&s.fieldwork.landmarks[biome].choice===choice,'exit retains discoveries');
  check(play(s,action(choice))===s,'exit cannot reset reward');
  const next=play(s,{type:'enter'});check(next.delve&&!next.landmarkTrail,'dungeon path intact');
 }
 check(studied.size===6,'six regions');
 return studied.size;
};
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:s.fieldwork.landmarks?.[townAt(s.location).biome],cell:landmarkCell(s),location:addressKey(s.location),correct:landmarkHere(s).correct,region:townAt(s.location).biome,hunt:dailySurface(s),return:s.landmarkTrail?.cell});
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
  if(width===390)assert.equal(await p.evaluate(()=>window.verify()),6);
  await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),target=p.locator('[data-landmark-route]');
  assert.equal(await target.getAttribute('data-landmark-route'),String(before.cell));await target.tap();
  await p.locator('[data-trail="'+before.cell+'"]').waitFor();
  await p.locator('[data-landmark-marker]').waitFor();
  await p.locator('[data-trail]').evaluate(svg=>Promise.all([...svg.querySelectorAll('image')].map(el=>{const image=new Image();image.src=el.href.baseVal;return image.decode()})));
  await target.tap();
  const panel=p.locator('[data-landmark-panel]');await panel.waitFor();
  assert.equal(await panel.getAttribute('data-landmark-panel'),before.region);
  await p.locator('[data-landmark-observe]').tap();
  assert(await p.locator('[data-landmark-answer]').count()===3);
  if(shots&&width===1200){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(80);await p.screenshot({path:shots+'/landmark-alpine-question.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  await p.evaluate(()=>window.reopen());await p.locator('[data-trail="'+before.cell+'"]').waitFor();
  await p.locator('[data-landmark-answer="'+before.correct+'"]').tap();
  await p.locator('[data-landmark-explain]').waitFor();
  await p.locator('[data-landmark-choice="'+(x===0?'supplies':'guild')+'"]').tap();
  await p.locator('[data-landmark-complete]').waitFor();
  const after=await p.evaluate(()=>window.data());assert.equal(after.return,before.cell);assert.equal(after.location,before.location);assert.deepEqual(after.hunt,before.hunt);
  if(shots&&width===390){await p.evaluate(()=>window.locale(true));await p.waitForTimeout(80);await p.screenshot({path:shots+'/landmark-grove-complete.jpg',type:'jpeg',quality:82});await p.evaluate(()=>window.locale(false))}
  await p.evaluate(()=>window.reopen());await p.locator('[data-trail="'+before.cell+'"]').waitFor();
  await p.locator('[data-landmark-complete]').waitFor();assert.equal(await p.locator('[data-landmark-choice]').count(),0);
  await p.locator('[data-landmark-close]').tap();await p.locator('[data-leave-trail]').tap();await p.locator('[data-enter-trail]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS landmark actual route → study → choice → reload',before.region,width,height);
  await p.close();
 }
}finally{await browser.close()}
