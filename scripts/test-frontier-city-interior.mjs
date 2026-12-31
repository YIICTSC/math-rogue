import {selectInteriorActor} from './frontier-interior-camera-fixture.mjs';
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
import {cityVenueState,cityInteriorLayout,interiorFurnitureCells,cityPeople,interiorNeighbor,interiorRoute,INTERIOR_ENTRY,INTERIOR_WIDTH,INTERIOR_HEIGHT} from './cityVenueModel';
import {propFor} from './plot';
import {innRestPrice,innMealPrice,marketPrice} from './life';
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
window.reset=(x=0,y=0,h=9)=>{clear();s=fresh(x,y);s.time=h;s.lastMealAt=0;s.frontier.hydration=h;s.gold=200;s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=l=>{lang=l;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
window.guidePath=(a,b)=>{const map=landscape(townAt(s.location).biome,s.location.x,s.location.y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);return surfaceTrailPath(map,a,b,blocked)};
window.points=(cells)=>cells.map(c=>{const p=fieldPoint(c);return p.x+','+p.y}).join(' ');
window.snapshot=()=>({gold:s.gold,time:s.time,grain:s.goods.grain,trust:s.friends,goods:s.goods,lastMeal:s.lastMealAt,bed:innRestPrice(s),meal:innMealPrice(s),grainBuy:marketPrice(s,'grain',false),grainSell:marketPrice(s,'grain',true)});
window.plan=()=>{const m=cityLayout(s.location);const venues=['inn','market','dining','site-0','site-1','site-2','site-3'];return venues.map(id=>({id,...cityVenueState(s,id),door:m.sites.find(v=>v.id===id).door}))};
window.route=(from,to)=>cityRoute(cityLayout(s.location),from,to);
window.interiorCross=(id)=>{const map=cityInteriorLayout(s,id);const path=Array.from({length:INTERIOR_WIDTH*INTERIOR_HEIGHT},(_,c)=>c).filter(c=>map.can(c)&&[0,1,2,3].every(d=>map.can(interiorNeighbor(c,d)))).map(c=>interiorRoute(map,INTERIOR_ENTRY,c)).filter(p=>p.length).sort((a,b)=>a.length-b.length)[0];return path};
window.checkModel=()=>{
 let count=0;
 for(const [x,y] of [[0,0],[-1,0],[1,0],[0,1],[0,-1],[1,-1]])for(let time=0;time<24;time++){
  const a=fresh(x,y);a.time=time;
  const people=cityPeople(a);if(new Set(people.map(p=>p.resident.id)).size!==6)throw Error('duplicate roster');
  for(const id of ['inn','market','dining','site-0','site-1','site-2','site-3']){
   const q=cityVenueState(a,id),m=cityInteriorLayout(a,id);
   if(q.open!==(q.staff.length>0)||!m.can(INTERIOR_ENTRY)||m.actors.length!==q.staff.length+q.patrons.length)throw Error(JSON.stringify([x,y,time,id,q,m.actors]));
   const used=new Set();for(const p of m.props){const cells=interiorFurnitureCells(p);if(!propFor(p.id)||!cells.length||cells.some(c=>used.has(c)||m.can(c)))throw Error('invalid prop footprint '+JSON.stringify([id,p,cells]));cells.forEach(c=>used.add(c))}
   if(m.actors.some(n=>m.can(n.cell)||![0,1,2,3].some(d=>interiorRoute(m,INTERIOR_ENTRY,interiorNeighbor(n.cell,d)).length>0)))throw Error('unreachable resident '+JSON.stringify([x,y,time,id,m.actors]));
   count++;
  }
 }
 return count;
};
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
  if(width===390)assert.equal(await p.evaluate(()=>window.checkModel()),6*24*7);
  const position=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
  const face=async(kind,d)=>{const hero=p.locator('[data-'+kind+'-hero-face]');assert.equal(await hero.getAttribute('data-'+kind+'-hero-face'),String(d));assert.equal(await hero.getAttribute('viewBox'),(d%2)+' '+Math.floor(d/2)+' 1 1');};
  const direction=(a,b,w)=>b===a-w?0:b===a+1?1:b===a+w?2:3;
  const openCity=async(h=9)=>{await p.evaluate(([x,y,l,h])=>{window.reset(x,y,h);window.locale(l)},[x,y,language,h]);await p.locator('[data-map-city]').tap();await p.locator('[data-city-position="0,0"]').waitFor()};
  const approach=async(id)=>{
   const venue=(await p.evaluate(()=>window.plan())).find(v=>v.id===id),[x,y]=(await position()).split(',').map(Number),path=await p.evaluate(([x,y,d])=>window.route({x,y},d),[x,y,venue.door]);
   assert(path.length);await p.locator('[data-city-guide]').selectOption(id);
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y;
    const d=dy<0?0:dx>0?1:dy>0?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);
    const map=p.locator('[data-city-position="'+b.x+','+b.y+'"]');await map.waitFor();await face('city',d);assert.equal(await map.getAttribute('viewBox'),[(b.x-b.y)*36-342,(b.x+b.y)*18-225,684,420].join(' '));
   }
   assert.equal(await p.locator('[data-city-hours]').getAttribute('data-city-hours'),venue.open?'open':'closed');
   assert.equal(await p.locator('[data-city-enter]').isEnabled(),venue.open);
   return venue;
  };
  let outsideFacing=1;
  const enter=async(id)=>{
   const v=await approach(id);assert(v.open,id+' closed at expected opening time');
   const door=await position();outsideFacing=Number(await p.locator('[data-city-hero-face]').getAttribute('data-city-hero-face'));await p.locator('[data-city-enter]').tap();
   const inside=p.locator('[data-city-interior="'+id+'"]');await inside.waitFor();
   assert.equal(Number(await inside.getAttribute('data-interior-width')),9);assert.equal(Number(await inside.getAttribute('data-interior-height')),7);
   assert.equal(Number(await inside.getAttribute('data-interior-position')),58);
   assert.equal(await inside.locator('[data-interior-resident]').count(),v.staff.length+v.patrons.length);
   assert(await inside.locator('[data-interior-staff="true"]').count()>=1);
   assert.equal(await inside.locator('[data-interior-service-panel]').count(),0);
   await inside.locator('svg.sa-interior-map image').evaluateAll(el=>Promise.all(el.map(img=>{const i=new Image();i.src=img.href.baseVal;return i.decode()})));
   await p.keyboard.press('ArrowUp');await p.locator('[data-interior-position="49"]').waitFor();await face('interior',0);
   await p.locator('[data-interior-step="2"]').tap();await p.locator('[data-interior-position="58"]').waitFor();await face('interior',2);
   if(id==='market'){const cross=await p.evaluate(id=>window.interiorCross(id),id);assert(cross?.length,'unreachable four-way interior cross');
    const step=async(d,position)=>{await p.locator('[data-interior-step='+JSON.stringify(String(d))+']').tap();await p.locator('[data-interior-position='+JSON.stringify(String(position))+']').waitFor();await face('interior',d)};
    for(let i=1;i<cross.length;i++)await step(direction(cross[i-1],cross[i],9),cross[i]);
    const c=cross.at(-1),adj=[c-9,c+1,c+9,c-1];for(let d=0;d<4;d++){await step(d,adj[d]);await p.waitForTimeout(150);await face('interior',d);if(shots)await p.screenshot({path:shots+'/facing-interior-'+d+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:87});await step((d+2)%4,c)}
    for(let i=cross.length-1;i>0;i--)await step(direction(cross[i],cross[i-1],9),cross[i-1]);
   }
   await p.locator('[data-interior-guide]').tap();
   await p.locator('[data-interior-nearby]').waitFor();
   return {inside,door,v};
  };
  const leave=async(door)=>{await p.locator('[data-interior-exit]').tap();await p.locator('[data-city-position="'+door+'"]').waitFor();assert.equal(await position(),door);await face('city',outsideFacing)};
  const read=()=>p.evaluate(()=>window.snapshot());
  const screen=async(name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:87});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)};
  await openCity();
  const around=[[0,-1],[1,0],[0,1],[-1,0]];for(let d=0;d<4;d++){const [x,y]=around[d];await p.locator('[data-city-step='+JSON.stringify(String(d))+']').tap();await p.locator('[data-city-position='+JSON.stringify(x+','+y)+']').waitFor();await face('city',d);await p.waitForTimeout(150);await face('city',d);if(shots)await p.screenshot({path:shots+'/facing-city-'+d+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:87});await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][(d+2)%4]);await p.locator('[data-city-position="0,0"]').waitFor();await face('city',(d+2)%4)}
  const market=await enter('market');await screen('market');
  const initial=await read();await p.locator('[data-interior-service]').tap();
  const grain=p.locator('[data-good="grain"] button');await grain.first().tap();const bought=await read();
  assert.equal(bought.grain,initial.grain+1);assert.equal(bought.gold,initial.gold-initial.grainBuy);
  await grain.last().tap();const sold=await read();assert.equal(sold.grain,initial.grain);assert.equal(sold.gold,bought.gold+bought.grainSell);
  // Same person as the real roster; the normal social reducer advances time / trust.
  await p.locator('[data-interior-talk]').tap();const spoken=await read(),staff=market.v.staff[0].id;
  assert(spoken.trust[staff]?.trust>(sold.trust[staff]?.trust??0));assert.equal(spoken.time,sold.time+1);
  await p.locator('[data-interior-profile]').tap();assert.equal(await p.locator('[data-interior-profile-panel] .sa-resident-picker').count(),0);await screen('conversation');
  if(market.v.patrons.length){
   const visitor=market.v.patrons[0],npc=p.locator('[data-interior-resident='+JSON.stringify(visitor.id)+']');
   await selectInteriorActor(p,npc);await p.locator('[data-interior-select="'+visitor.role+'"][aria-pressed="true"]').waitFor();
   const beforeVisitor=await read();await p.locator('[data-interior-talk]').tap();const afterVisitor=await read();
   assert(afterVisitor.trust[visitor.id]?.trust>(beforeVisitor.trust[visitor.id]?.trust??0));assert.equal(afterVisitor.time,beforeVisitor.time+1);
   await screen('patron');
  }
  await leave(market.door);
  const inn=await enter('inn');await screen('inn');await p.locator('[data-interior-service]').tap();
  const beforeSleep=await read();await p.locator('[data-sleep]').tap();const slept=await read();assert.equal(slept.gold,beforeSleep.gold-beforeSleep.bed);assert.equal(slept.time,beforeSleep.time+8);await leave(inn.door);
  // In the evening the same market is closed, entry can no longer happen.
  const closing=await approach('market');assert(!closing.open);await screen('closed');assert.equal(await p.locator('[data-city-enter]').isDisabled(),true);
  const saved=await read();await p.evaluate(()=>window.reopen());assert.deepEqual(await read(),saved);
  await openCity(12);
  const dining=await enter('dining');await p.locator('[data-interior-service]').tap();await screen('dining');const beforeMeal=await read();
  await p.locator('[data-inn-meal-price]').tap();const fed=await read();assert.equal(fed.gold,beforeMeal.gold-beforeMeal.meal);assert.equal(fed.time,beforeMeal.time+1);
  await p.locator('[data-interior-closed]').waitFor();assert.equal(await p.locator('[data-interior-service-panel]').count(),0);await leave(dining.door);
  await openCity(9);
  const active=(await p.evaluate(()=>window.plan())).find(v=>v.open&&v.id.startsWith('site-'));
  const district=await enter(active.id);await screen('workshop');const beforeGift=await read();await p.locator('[data-interior-talk]').tap();const afterGift=await read();assert(afterGift.trust[district.v.staff[0].id]?.trust>0);assert.equal(afterGift.time,beforeGift.time+1);
  await leave(district.door);assert.deepEqual(errors,[]);await p.close();console.log('PASS actual city venue hours/9x7 walk/staff & assets/transactions/closed/save-return',width,height);
 }
}finally{await browser.close();}
