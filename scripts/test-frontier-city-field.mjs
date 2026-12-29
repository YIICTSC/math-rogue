import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {cityLayout,cityRoute} from './cityLayout';
import {adventureTransition as play} from './engine';
import {freightOffer,freightHere,freightRecord,freightPay,FREIGHT_REGIONS} from './trailFreight';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';

import {ACADEMY_WORLD,addressKey,townAt,dayAt,atOffset,weatherIndexAt} from './world';
import {landscape,neighbors,worldCell,fieldPoint} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let lang=1;const t=v=>v[lang]??v[0];
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'shelter-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
let s,key=0;function render(){root.render(<WorldMap key={key} state={s} t={t} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=l=>{lang=l;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
window.guidePath=(a,b)=>{const map=landscape(townAt(s.location).biome,s.location.x,s.location.y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);return surfaceTrailPath(map,a,b,blocked)};
window.points=(cells)=>cells.map(c=>{const p=fieldPoint(c);return p.x+','+p.y}).join(' ');
window.gate=()=>worldCell(2,-10);window.neighbors=neighbors;
window.cityProof=()=>{const map=cityLayout(s.location);return map.sites.map(site=>({id:site.id,door:site.door,path:cityRoute(map,{x:0,y:0},site.door)}))};window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});


const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y,language] of [[390,844,-1,0,0],[844,390,1,0,2],[568,320,0,1,1],[1200,850,0,-1,0]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','townPlaza.css','frontierCombat.css','frontierParameters.css','cityField.css','cityInterior.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-open-continent]').tap();
  await p.locator('[data-continent] canvas').waitFor();
  await p.locator('[data-continent] button').first().tap();
  await p.locator('[data-road-step]').first().waitFor();
  await p.locator('[data-map-city]').tap();
  const position=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
  await p.locator('[data-city-position="0,0"]').waitFor();
  await p.keyboard.press('ArrowUp');
  await p.locator('[data-city-position="0,-1"]').waitFor();
  await p.locator('[data-city-step="2"]').tap();
  await p.locator('[data-city-position="0,0"]').waitFor();
  for(let i=0;i<4;i++)await p.keyboard.press('ArrowLeft');
  await p.locator('[data-city-position="-3,0"]').waitFor();
  assert.equal(await position(),'-3,0');
  await p.locator('[data-city-enter]').tap();
  await p.locator('[data-plaza="market"]').waitFor();
  await p.locator('[data-plaza-back]').tap();
  await p.locator('[data-city-position="-3,0"]').waitFor();
  for(let i=0;i<6;i++)await p.keyboard.press('d');
  await p.locator('[data-city-position="3,0"]').waitFor();
  await p.locator('[data-city-enter]').tap();
  await p.locator('[data-city-interior="inn"]').waitFor();
  await p.locator('[data-interior-guide]').tap();
  await p.locator('[data-interior-service]').tap();
  await p.locator('[data-sleep]').waitFor();

  await p.locator('[data-plaza-back]').tap();
  await p.evaluate(([x,y,lang])=>{window.reset(x,y);window.locale(lang)},[x,y,language]);
  await p.locator('[data-map-city]').tap();
  await p.locator('[data-city-position="0,0"]').waitFor();
  const routes=await p.evaluate(()=>window.cityProof());assert.equal(routes.length,10);assert(routes.every(r=>r.path.length>0));
  const selected=routes.find(a=>a.id==='site-2');
  await p.locator('[data-city-guide]').selectOption(selected.id);
  assert.equal(Number(await p.locator('[data-city-route]').getAttribute('data-city-route')),selected.path.length-1);
  if(shots)await p.screenshot({path:shots+'/city-'+width+'x'+height+'.png'});
  // Walk along the exact guide, making every real step through visible streets.
  const headings=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
  for(let i=1;i<selected.path.length;i++){const a=selected.path[i-1],b=selected.path[i],dx=b.x-a.x,dy=b.y-a.y;await p.keyboard.press(headings[dy<0?0:dx>0?1:dy>0?2:3]);await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
  assert.equal(await p.locator('[data-city-route]').getAttribute('data-city-route'),'0');
  if(shots)await p.screenshot({path:shots+'/district-'+width+'x'+height+'.png'});
  await p.locator('[data-city-overview]').tap();
  if(shots)await p.screenshot({path:shots+'/overview-'+width+'x'+height+'.png'});
  assert(!errors.length,errors.join(' '));
  await p.close();console.log('city path proof',width,height,selected.path.length);
 }
}finally{await browser.close();}
