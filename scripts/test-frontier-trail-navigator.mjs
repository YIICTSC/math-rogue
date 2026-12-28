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
import {freightOffer,freightHere,freightRecord,freightPay,FREIGHT_REGIONS} from './trailFreight';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';

import {ACADEMY_WORLD,addressKey,townAt,dayAt,atOffset,weatherIndexAt} from './world';
import {landscape,neighbors,worldCell,fieldPoint} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let japanese=false;const t=v=>japanese?v[0]:v[1];
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'shelter-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=ja=>{japanese=ja;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
window.guidePath=(a,b)=>{const map=landscape(townAt(s.location).biome,s.location.x,s.location.y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);return surfaceTrailPath(map,a,b,blocked)};
window.points=(cells)=>cells.map(c=>{const p=fieldPoint(c);return p.x+','+p.y}).join(' ');
window.gate=()=>worldCell(2,-10);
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
  await p.evaluate(([x,y])=>{window.reset(x,y);window.locale(true)},[x,y]);await p.locator('[data-enter-trail]').tap();
  const before=await p.evaluate(()=>window.data()),gate=await p.evaluate(()=>window.gate()),route=await p.evaluate(g=>window.guidePath(12,g),gate);
  assert.ok(route.length>=12);
  const select=p.locator('[data-trail-destination]'),trail=p.locator('[data-trail]');
  await select.selectOption(String(gate));
  await p.locator('[data-trail-route-line="preview"]').waitFor();
  assert.equal(await trail.getAttribute('data-trail'),'12');
  assert.equal(await trail.getAttribute('data-scale'),'3');
  assert.equal(await p.locator('[data-trail-route-line] polyline').first().getAttribute('points'),await p.evaluate(r=>window.points([12,...r]),route));
  assert.deepEqual(await p.evaluate(()=>window.data()),before);
  await p.locator('[data-trail-navigator]').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  const bounds=await p.locator('[data-trail-navigator]').evaluate(el=>({w:el.clientWidth,scroll:el.scrollWidth}));
  assert.ok(bounds.scroll<=bounds.w+2);
  if(shots)await p.screenshot({path:shots+'/route-'+width+'-preview.jpg',type:'jpeg',quality:86});
  await p.evaluate(()=>{const trail=document.querySelector('[data-trail]');window.walked=[]; new MutationObserver(()=>{const c=Number(trail.getAttribute('data-trail')); if(window.walked.at(-1)!==c)window.walked.push(c)}).observe(trail,{attributes:true,attributeFilter:['data-trail']})});
  await p.locator('[data-trail-follow]').tap();
  await p.waitForFunction(()=>window.walked.length>=2);
  await p.locator('[data-trail-guide-stop]').click();
  const halted=Number(await trail.getAttribute('data-trail'));
  assert.ok(route.includes(halted)&&halted!==gate);
  await p.waitForTimeout(250);
  assert.equal(await trail.getAttribute('data-trail'),String(halted));
  assert.equal(await p.locator('[data-trail-guide-status]').getAttribute('data-trail-guide-status'),'preview');
  await p.locator('[data-trail-follow]').tap();
  await p.locator('[data-trail="'+gate+'"]').waitFor();
  assert.equal(await p.locator('[data-trail-guide-status]').getAttribute('data-trail-guide-status'),'arrived');
  assert.deepEqual(await p.evaluate(()=>window.walked),route);
  assert.ok(await p.locator('[data-exit-road="0"]').count());
  assert.deepEqual(await p.evaluate(()=>window.data()),before);
  if(shots)await p.screenshot({path:shots+'/route-'+width+'-arrived.jpg',type:'jpeg',quality:86});
  assert.deepEqual(errors,[]);console.log('PASS actual route preview, stop, resume, all adjacent steps, gate and unchanged save',width,height,route.length);
  await p.close();
 }
}finally{await browser.close()}
