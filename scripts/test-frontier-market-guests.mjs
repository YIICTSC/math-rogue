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
import {marketGuest,marketGuestAt,guestView,validGuestContacts} from './marketGuests';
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
window.reset=(x=0,y=0,h=9)=>{clear();s=fresh(x,y);s.time=24+h;s.lastMealAt=s.time-1;s.frontier.hydration=9;const nearby=atOffset(s.location,0);s.knownTowns[addressKey(nearby)]=nearby;s.gold=200;s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=l=>{lang=l;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
window.guidePath=(a,b)=>{const map=landscape(townAt(s.location).biome,s.location.x,s.location.y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);return surfaceTrailPath(map,a,b,blocked)};
window.points=(cells)=>cells.map(c=>{const p=fieldPoint(c);return p.x+','+p.y}).join(' ');
window.snapshot=()=>({gold:s.gold,time:s.time,grain:s.goods.grain,trust:s.friends,goods:s.goods,lastMeal:s.lastMealAt,bed:innRestPrice(s),meal:innMealPrice(s),grainBuy:marketPrice(s,'grain',false),grainSell:marketPrice(s,'grain',true)});
window.plan=()=>{const m=cityLayout(s.location);const venues=['inn','market','dining','site-0','site-1','site-2','site-3'];return venues.map(id=>({id,...cityVenueState(s,id),door:m.sites.find(v=>v.id===id).door}))};
window.route=(from,to)=>cityRoute(cityLayout(s.location),from,to);
window.interiorCross=(id)=>{const map=cityInteriorLayout(s,id);const path=Array.from({length:INTERIOR_WIDTH*INTERIOR_HEIGHT},(_,c)=>c).filter(c=>map.can(c)&&[0,1,2,3].every(d=>map.can(interiorNeighbor(c,d)))).map(c=>interiorRoute(map,INTERIOR_ENTRY,c)).filter(p=>p.length).sort((a,b)=>a.length-b.length)[0];return path};

window.guestCheck=()=>{let n=0,types=new Set(),cultures=new Set();
 for(const [x,y] of [[0,0],[-1,0],[1,0],[0,1],[0,-1],[1,-1]]){const a=fresh(x,y),nearby=atOffset(a.location,0);a.knownTowns[addressKey(nearby)]=nearby;
  const roster=residentsAt(a.location),ids=new Set(roster.map(r=>r.id));
  for(let slot=0;slot<3;slot++){const g=marketGuestAt(a.location,slot);if(ids.has(g.id))throw Error('duplicate');ids.add(g.id);if(g.origin===townAt(a.location).biome)throw Error('local origin');types.add(g.profession[1]);cultures.add(g.profile.culture[1])}
  for(let day=2;day<=4;day++)for(let hour=8;hour<16;hour++){a.time=(day-1)*24+hour;const g=marketGuest(a),map=cityInteriorLayout(a,'market');if(hour===12){if(g)throw Error('lunch guest');continue}if(!g)throw Error('missing guest');
   if(map.actors.some(n=>map.can(n.cell)||![0,1,2,3].some(d=>interiorRoute(map,INTERIOR_ENTRY,interiorNeighbor(n.cell,d)).length>0)))throw Error('unreachable actor '+JSON.stringify([x,y,day,hour,map.actors]));
   if(!map.actors.some(a=>a.resident.id===g.id))throw Error('guest invisible');n++;
  }
 }return {n,types:types.size,cultures:cultures.size}};
window.guest=()=>guestView(s,marketPrice);
window.contacts=()=>({time:s.time,location:s.location,gold:s.gold,goods:s.goods,contacts:s.guestContacts,revision:s.revision,friends:s.friends});
window.bad=(id,quote,revision)=>send({type:'market-guest',id,operation:'trade',quote,revision});
window.validContacts=()=>{const clone=structuredClone(s.guestContacts),id=Object.keys(clone)[0];clone[id].trades=999;return [validGuestContacts(s.guestContacts,s.knownTowns,s.time),validGuestContacts(clone,s.knownTowns,s.time)]};
window.waitDay=()=>{const day=dayAt(s.time)+3,target=(day-1)*24+9;while(s.time<target){let d=target-s.time;const a=s.time-s.lastMealAt>=18&&s.goods.ration?{type:'use',good:'ration'}:d>=8?{type:'rest',rest:'bench',hours:8}:d>=4?{type:'rest',rest:'bench',hours:4}:d>=2?{type:'rest',rest:'bench',hours:2}:{type:'lesson',correct:1};if(!send(a))throw Error('wait')}}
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
  if(width===390){const model=await p.evaluate(()=>window.guestCheck());assert.equal(model.n,126);assert(model.types>=3&&model.cultures===6);console.log('guest models',model)}

  const position=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
  const read=()=>p.evaluate(()=>window.contacts());
  const openCity=async()=>{await p.locator('[data-map-city]').tap();await p.locator('[data-city-position="0,0"]').waitFor()};
  const market=async()=>{const venue=(await p.evaluate(()=>window.plan())).find(v=>v.id==='market'),[x,y]=(await position()).split(',').map(Number),path=await p.evaluate(([x,y,d])=>window.route({x,y},d),[x,y,venue.door]);
   for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
   await p.locator('[data-city-enter]').tap();await p.locator('[data-city-interior="market"]').waitFor();
  };
  await p.evaluate(([x,y,l])=>{window.reset(x,y,9);window.locale(l)},[x,y,language]);await openCity();await market();
  const actor=p.locator('[data-market-guest-actor="true"]');await actor.waitFor();await p.locator('svg.sa-interior-map image').evaluateAll(el=>Promise.all(el.map(img=>{const i=new Image();i.src=img.href.baseVal;return i.decode()})));const guest=await p.evaluate(()=>window.guest());assert.equal(await actor.getAttribute('data-interior-resident'),guest.guest.id);
  if(shots)await p.screenshot({path:shots+'/guest-actor-'+width+'.jpg',type:'jpeg',quality:87});await selectInteriorActor(p,actor);const panel=p.locator('[data-market-guest]');await panel.waitFor();
  assert.equal(await panel.locator('[data-resident-identity]').getAttribute('data-resident-identity'),guest.guest.id);
  const original=await read();await panel.locator('[data-guest-talk]').tap();const talked=await read();assert.equal(talked.time,original.time+1);assert.equal(talked.contacts[guest.guest.id].talks,1);
  assert.equal(await panel.locator('[data-guest-talk]').isDisabled(),true);
  const buy=await p.evaluate(()=>window.guest());await panel.locator('[data-guest-trade]').tap();const traded=await read();assert.equal(traded.gold,talked.gold-buy.price);assert.equal(traded.goods[buy.guest.good],talked.goods[buy.guest.good]+1);assert.equal(traded.contacts[guest.guest.id].trades,1);
  assert.deepEqual(traded.friends,talked.friends);assert.equal(await panel.locator('[data-guest-trade]').isDisabled(),true);
  assert.equal(await p.evaluate(([id,q,r])=>window.bad(id,q,r),[guest.guest.id,buy.price,traded.revision-1]),false);
  assert.deepEqual(await p.evaluate(()=>window.validContacts()),[true,false]);
  if(shots)await p.screenshot({path:shots+'/guest-'+width+'.jpg',type:'jpeg',quality:87});
  await p.locator('[data-interior-exit]').tap();await p.evaluate(()=>window.reopen());assert.deepEqual(await read(),traded);
  await p.evaluate(()=>window.waitDay());const returned=await p.evaluate(()=>window.guest());assert.equal(returned.guest.id,guest.guest.id);assert.equal(returned.trust,2);assert(returned.canTalk&&returned.canTrade);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);await p.close();console.log('PASS physical market guest, story, trade, saved contact and return',width,height);
 }
}finally{await browser.close();}
