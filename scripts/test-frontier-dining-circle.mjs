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
import {diningCircleView,validCircleHistory} from './diningCircle';
import {residentIdentity} from './residentIdentity';
import {residentsAt} from './world';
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
window.reset=(x=0,y=0,h=9)=>{clear();s=fresh(x,y);s.time=24+h;s.lastMealAt=s.time-1;s.frontier.hydration=9;const nearby=atOffset(s.location,0);s.knownTowns[addressKey(nearby)]=nearby;s.gold=200;s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=5;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=l=>{lang=l;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
window.guidePath=(a,b)=>{const map=landscape(townAt(s.location).biome,s.location.x,s.location.y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);return surfaceTrailPath(map,a,b,blocked)};
window.points=(cells)=>cells.map(c=>{const p=fieldPoint(c);return p.x+','+p.y}).join(' ');
window.snapshot=()=>({gold:s.gold,time:s.time,grain:s.goods.grain,trust:s.friends,goods:s.goods,lastMeal:s.lastMealAt,bed:innRestPrice(s),meal:innMealPrice(s),grainBuy:marketPrice(s,'grain',false),grainSell:marketPrice(s,'grain',true)});
window.plan=()=>{const m=cityLayout(s.location);const venues=['inn','market','dining','site-0','site-1','site-2','site-3'];return venues.map(id=>({id,...cityVenueState(s,id),door:m.sites.find(v=>v.id===id).door}))};
window.route=(from,to)=>cityRoute(cityLayout(s.location),from,to);
window.interiorCross=(id)=>{const map=cityInteriorLayout(s,id);const path=Array.from({length:INTERIOR_WIDTH*INTERIOR_HEIGHT},(_,c)=>c).filter(c=>map.can(c)&&[0,1,2,3].every(d=>map.can(interiorNeighbor(c,d)))).map(c=>interiorRoute(map,INTERIOR_ENTRY,c)).filter(p=>p.length).sort((a,b)=>a.length-b.length)[0];return path};


window.circleModel=()=>{let n=0;
 for(const [x,y] of [[0,0],[-1,0],[1,0],[0,1],[0,-1],[1,-1]])for(let day=2;day<=8;day++){
  const a=fresh(x,y);a.time=(day-1)*24+12;a.goods.ration=2;a.lastMealAt=a.time-1;
  const v=diningCircleView(a),p=v.patrons.filter(p=>p.ready),actual=cityVenueState(a,'dining').patrons;
  if(!v.allowed||p.length<3||p.some(x=>!actual.some(r=>r.id===x.resident.id)))throw Error('dining roster discrepancy');
  const members=p.slice(0,2).map(p=>p.resident.id),topic=p[0].topic[1],act={type:'dining-circle',members,topic,revision:a.revision};
  if(play(a,{...act,topic:'not-an-interest'})!==a||play(a,{...act,members:[members[0],members[0]]})!==a||play(a,{...act,revision:a.revision-1})!==a)throw Error('invalid action accepted');
  const b=play(a,act);if(b===a||b.time!==a.time+1||b.goods.ration!==1||!validCircleHistory(b.circleHistory,b.knownTowns,b.time)||play(b,{...act,revision:b.revision})!==b||members.some(id=>play(b,{type:'social',id,verb:'talk'})!==b))throw Error('circle action failure');
  const noFood=structuredClone(a);noFood.goods.ration=0;if(play(noFood,act)!==noFood)throw Error('no food accepted');
  const used=structuredClone(a);used.friends[members[0]]={resident:p[0].resident,trust:1,visitedDay:day,offeredDay:0};if(play(used,act)!==used)throw Error('double conversation');
  n++;
 }return n};
window.circle=()=>diningCircleView(s);
window.read=()=>({time:s.time,gold:s.gold,goods:s.goods,contacts:s.circleHistory,revision:s.revision,friends:s.friends});
window.bad=(a)=>send({...a,type:'dining-circle'});
window.validCircle=()=>{const clone=structuredClone(s.circleHistory),id=Object.keys(clone)[0];clone[id].count=999;return [validCircleHistory(s.circleHistory,s.knownTowns,s.time),validCircleHistory(clone,s.knownTowns,s.time)]};
window.nextLunch=()=>{const day=dayAt(s.time)+1,target=(day-1)*24+12;while(s.time<target){let d=target-s.time;const a=s.time-s.lastMealAt>=18&&s.goods.ration>2?{type:'use',good:'ration'}:d>=8?{type:'rest',rest:'bench',hours:8}:d>=4?{type:'rest',rest:'bench',hours:4}:d>=2?{type:'rest',rest:'bench',hours:2}:{type:'lesson',correct:1};if(!send(a))throw Error('wait')}}
window.reset();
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
  if(width===390){const model=await p.evaluate(()=>window.circleModel());assert.equal(model,42);console.log('circle models',model)}


  const position=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
  const read=()=>p.evaluate(()=>window.read());
  const openCity=async()=>{await p.locator('[data-map-city]').tap();await p.locator('[data-city-position="0,0"]').waitFor()};
  const dining=async()=>{const venue=(await p.evaluate(()=>window.plan())).find(v=>v.id==='dining'),[x,y]=(await position()).split(',').map(Number),path=await p.evaluate(([x,y,d])=>window.route({x,y},d),[x,y,venue.door]);
   for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
   await p.locator('[data-city-enter]').tap();await p.locator('[data-city-interior="dining"]').waitFor();
  };
  await p.evaluate(([x,y,l])=>{window.reset(x,y,12);window.locale(l)},[x,y,language]);await openCity();await dining();
  await p.locator('svg.sa-interior-map image').evaluateAll(el=>Promise.all(el.map(img=>{const i=new Image();i.src=img.href.baseVal;return i.decode()})));
  const guide=p.locator('[data-interior-guide]');if(await guide.count())await guide.tap();await p.locator('[data-interior-service]').waitFor();
  await p.locator('[data-interior-service]').tap();await p.locator('[data-circle-open]').tap();const panel=p.locator('[data-dining-circle]');await panel.waitFor();
  const view=await p.evaluate(()=>window.circle()),people=view.patrons.filter(p=>p.ready),a=people[0],b=people.find(p=>p.resident.id!==a.resident.id&&p.topic[1]!==a.topic[1])??people[1];
  const clickPerson=async id=>{const btn=panel.locator('[data-circle-person='+JSON.stringify(id)+']');await btn.scrollIntoViewIfNeeded();await btn.tap();assert.equal(await btn.getAttribute('aria-pressed'),'true')};
  await clickPerson(a.resident.id);await clickPerson(b.resident.id);await panel.locator('[data-circle-topic]').selectOption(a.topic[1]);
  const before=await read();if(shots)await p.screenshot({path:shots+'/circle-'+width+'.jpg',type:'jpeg',quality:87});
  await panel.locator('[data-circle-share]').tap();const after=await read();
  assert.equal(after.time,before.time+1);assert.equal(after.goods.ration,before.goods.ration-1);assert.equal(after.gold,before.gold);
  assert.equal(after.friends[a.resident.id].trust,2);assert.equal(after.friends[b.resident.id].trust,b.topic[1]===a.topic[1]?2:1);
  assert.equal(after.friends[a.resident.id].visitedDay,2);assert.equal(after.friends[b.resident.id].visitedDay,2);
  assert.equal(Object.values(after.contacts)[0].count,1);
  assert.deepEqual(await p.evaluate(()=>window.validCircle()),[true,false]);assert.equal(await p.evaluate(([a,b,topic,revision])=>window.bad({members:[a,b],topic,revision}),[a.resident.id,b.resident.id,a.topic[1],after.revision]),false);
  await p.locator('[data-interior-exit]').tap();await p.evaluate(()=>window.reopen());assert.deepEqual(await read(),after);
  await p.evaluate(()=>window.nextLunch());const again=await p.evaluate(()=>window.circle());assert.equal(again.allowed,true);assert.equal(again.record.count,1);assert(again.patrons.find(p=>p.resident.id===a.resident.id).ready);
  await openCity();await dining();if(await p.locator('[data-interior-guide]').count())await p.locator('[data-interior-guide]').tap();await p.locator('[data-interior-service]').tap();await p.locator('[data-circle-open]').tap();
  await clickPerson(a.resident.id);await clickPerson(b.resident.id);await panel.locator('[data-circle-topic]').selectOption(a.topic[1]);const day2=await read();await panel.locator('[data-circle-share]').tap();const done=await read();assert.equal(done.time,day2.time+1);assert.equal(done.goods.ration,day2.goods.ration-1);assert.equal(Object.values(done.contacts)[0].count,2);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);await p.close();console.log('PASS shared hobby meal, daily slots, trust, save and next day',width,height);
 }
}finally{await browser.close()}
