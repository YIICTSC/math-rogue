import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {INDIVIDUAL_RESIDENT_ART,individualResidentArt} from './residentIndividualArt';
import {fullBodyFrame} from './residentFullBody';
import {QuarterResidentSvg} from './quarterActors';
import {portraitInteriorViewBox,focusedInteriorViewBox,INTERIOR_VIEW_BOX} from './interiorCamera';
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
let s,key=0;function render(){const locale=lang;flushSync(()=>root.render(<WorldMap key={key} state={s} t={v=>v[locale]??v[0]} send={send}/>));}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0,h=9,slot)=>{clear();s=fresh(x,y);s.time=24+h;s.lastMealAt=s.time-1;s.frontier.hydration=9;const nearby=atOffset(s.location,0);s.knownTowns[addressKey(nearby)]=nearby;if(slot!==undefined){for(let day=2;day<=4;day++){s.time=(day-1)*24+h;if(marketGuest(s)?.slot===slot)break;}if(marketGuest(s)?.slot!==slot)throw Error('bad guest cycle');s.lastMealAt=s.time-1;}s.gold=200;s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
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
window.cameraModel=()=>{let count=0;const xy=i=>[290+40*(i%9-Math.floor(i/9)),92+20*(i%9+Math.floor(i/9))];
 const cases=[[288,488,215],[288,488,255],[288,488,340],[358,764,260],[358,764,400],[358,764,540]];
 for(const [w,h,safe] of cases)for(let cell=0;cell<63;cell++)for(const neighbour of [undefined,...[0,1,2,3].map(d=>interiorNeighbor(cell,d)).filter(i=>i>=0&&i<63)]){
  const [x,y]=xy(cell),selected=neighbour===undefined?undefined:xy(neighbour),view=portraitInteriorViewBox(w,h,safe,x,selected?.[0]).split(' ').map(Number),[l,t,vw,vh]=view;
  if(!(Math.abs(vw/vh-w/h)<.0001))throw Error('nonuniform portrait camera');
  for(const [cx,cy,dx,dy,dy2] of [[x,y,39,75,8],...(selected?[[selected[0],selected[1],44,90,8]]:[])]){
   const bounds=[(cx-dx-l)*w/vw,(cx+dx-l)*w/vw,(cy-dy-t)*h/vh,(cy+dy2-t)*h/vh];
   if(bounds[0]<-.01||bounds[1]>w+.01||bounds[2]<-.01||bounds[3]>safe-4)throw Error('unsafe model '+JSON.stringify({cell,selected,bounds,w,h,safe,view}));
  }count++;
 }
 if(INTERIOR_VIEW_BOX!=='5 0 660 430')throw Error('legacy overview changed');
 for(const [w,h,header] of [[320,520,60],[390,760,50],[568,320,100],[844,390,110],[1200,760,0]])for(let cell=0;cell<63;cell++)for(const next of [undefined,...[0,1,2,3].map(d=>interiorNeighbor(cell,d)).filter(i=>i>=0&&i<63)]){
  const [x,y]=xy(cell),q=next===undefined?undefined:xy(next),controls=[{left:6,top:h-95,right:110,bottom:h-6},{left:w*.60,top:h*.52,right:w-6,bottom:h-6}];
  const [l,t,vw,vh]=focusedInteriorViewBox(w,h,{x,y},q&&{x:q[0],y:q[1]},controls,header).split(' ').map(Number);
  if(Math.abs(vw/vh-w/h)>.0001)throw Error('nonuniform focused camera');
  for(const [cx,cy,dl,dr,dt,db] of [[x,y,39,117,75,81],...(q?[[q[0],q[1],44,112,90,80]]:[])]){
   const b={left:(cx-dl-l)*w/vw,right:(cx+dr-l)*w/vw,top:(cy-dt-t)*h/vh,bottom:(cy+db-t)*h/vh};
   if(b.left<0||b.right>w||b.top<header||b.bottom>h||controls.some(r=>b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top))throw Error('unsafe focus '+JSON.stringify({cell,next,w,h,b}));
  }count++;
 }return count;};
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const baseline=process.env.BASELINE==='1';
const sizes=[[320,568,0],[390,844,0],[568,320,1],[844,390,2],[1200,850,0]];
try{
 for(const [width,height,language] of sizes.filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').map(Number).includes(w))){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(45000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','townPlaza.css','frontierCombat.css','frontierParameters.css','cityField.css','cityInterior.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===320&&!baseline){const models=await p.evaluate(()=>window.cameraModel());assert(models>1300);console.log('portrait camera safe models',models)}
  await p.evaluate(l=>{window.reset(0,0,9,0);window.locale(l)},language);
  const cityPos=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
  const read=()=>p.evaluate(()=>window.contacts());
  const openCity=async()=>{await p.locator('[data-map-city]').tap();await p.locator('[data-city-position="0,0"]').waitFor()};
  const enter=async(id)=>{const venue=(await p.evaluate(()=>window.plan())).find(v=>v.id===id),[x,y]=(await cityPos()).split(',').map(Number),path=await p.evaluate(([x,y,d])=>window.route({x,y},d),[x,y,venue.door]);
    for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
    const door=await cityPos(),face=await p.locator('[data-city-hero-face]').getAttribute('data-city-hero-face');await p.locator('[data-city-enter]').tap();await p.locator('[data-city-interior="'+id+'"]').waitFor();return {door,face};
  };
  const settle=async()=>{await p.evaluate(()=>new Promise(resolve=>{let n=0;const tick=()=>++n>=5?resolve():requestAnimationFrame(tick);requestAnimationFrame(tick)}));};
  const geometry=async(active,tag)=>{
   await settle();
   const result=await p.evaluate(active=>{
    const map=document.querySelector('.sa-interior-map'),layout=document.querySelector('.sa-interior-layout'),room=map.querySelector('g[opacity]'),hero=map.querySelector('[data-interior-hero-face]'),pad=document.querySelector('.sa-interior-pad'),hud=document.querySelector('.sa-interior-actions');
    const actor=active?Array.from(map.querySelectorAll('[data-interior-resident]')).find(n=>n.getAttribute('data-interior-resident')===active):null;
    const rect=n=>{const b=n.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height}};
    const intersects=(a,b)=>a.x<b.right-1&&a.right>b.x+1&&a.y<b.bottom-1&&a.bottom>b.y+1;
    const m=rect(map),l=rect(layout),h=rect(hero),a=actor?rect(actor):null,d=rect(pad),u=rect(hud),r=rect(room);const primary=[...hud.querySelectorAll('[data-market-guest]>button')].map(rect);const guestActionsVisible=primary.every(q=>q.y>=u.y-1&&q.bottom<=u.bottom+1&&q.w>=28&&q.h>=29);
    return {map:m,layout:l,hero:h,actor:a,pad:d,hud:u,room:r,topGap:r.y-m.y,viewBox:map.getAttribute('viewBox'),scale:map.getScreenCTM().a,overlapHero:intersects(h,u)||intersects(h,d),overlapActor:a?intersects(a,u)||intersects(a,d):false,hudScroll:[hud.clientHeight,hud.scrollHeight],guestActionsVisible,primary,pageOverflow:document.documentElement.scrollWidth>innerWidth+1,
    heroVisible:h.x>=m.x-1&&h.right<=m.right+1&&h.y>=m.y-1&&h.bottom<=m.bottom+1,actorVisible:!a||a.x>=m.x-1&&a.right<=m.right+1&&a.y>=m.y-1&&a.bottom<=m.bottom+1};
   },active);
   const viewport=p.viewportSize();if(!baseline)assert.equal(await p.locator('[data-interior-rail-toggle]').isVisible(),viewport.width>viewport.height&&viewport.height<=440,'compact toggle appears only in short landscape');console.log(JSON.stringify({width,height,viewport,tag,...result}));
   if(shots)await p.screenshot({path:shots+'/'+width+'-'+tag+'.jpg',type:'jpeg',quality:90});
   if(!baseline){
    assert(!result.pageOverflow,'page has no horizontal spill');
    assert(result.map.w>=result.layout.w-2&&result.map.h>=result.layout.h-2,'full field viewport');
    assert(result.pad.x<=result.map.x+12&&result.pad.bottom>=result.map.bottom-12,'pad bottom-left fixed');
    const above=viewport.width<=359&&viewport.height>viewport.width&&tag.startsWith('services');
    assert(result.hud.bottom<=result.map.bottom,'HUD inside field');
    if(above){assert(result.hud.bottom<=result.pad.y-4&&result.hud.w>=result.map.w*.88,'narrow detailed HUD above pad and wide enough to read')}
    else assert(result.hud.x>=result.pad.right-1,'ordinary HUD stays on right, not over pad');
    if(viewport.height>viewport.width){
     assert(result.scale>=result.map.w/660*1.02||result.hudScroll[0]<=200,'portrait focused view enlarges the room when space permits');
     assert(result.heroVisible&&!result.overlapHero,'portrait walking hero visible outside HUD');
     assert(result.actorVisible&&!result.overlapActor,'selected resident visible outside HUD');
     if(tag.startsWith('guest'))assert(result.guestActionsVisible,'main guest actions visible before long biographies');
     if(active)assert(result.scale>=result.map.w/660*1.02||result.hudScroll[0]<=200,'portrait interaction camera uses available width without unsafe zoom');
    }else if(viewport.height<=440){
     assert(result.heroVisible&&!result.overlapHero,'short landscape hero visible outside controls');assert(result.scale>=.40,'short landscape room must not be a postage stamp');
     assert(result.actorVisible&&!result.overlapActor,'short landscape selected resident visible outside controls');
     if(tag.startsWith('guest'))assert(result.guestActionsVisible,'short landscape trade actions visible');
    }else{
     assert(result.heroVisible&&!result.overlapHero,'desktop hero visible outside controls');assert(result.actorVisible&&!result.overlapActor,'desktop selected resident visible outside controls');
     assert.notEqual(result.viewBox,'5 0 660 430','desktop camera follows the active room');
    }
   }
   return result;
  };
  const action=async(locator)=>{await locator.scrollIntoViewIfNeeded();await settle();const rect=await locator.boundingBox();assert(rect&&rect.width>=28&&rect.height>=29,'usable action target');assert(await locator.evaluate(n=>{const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit&&n.contains(hit)}),'action unobscured within scroll panel');await locator.tap()};
  await openCity();const market=await enter('market');const initial=await read();const focusStart=await geometry(null,'entry');
  if(!baseline){
   const switcher=p.locator('[data-interior-camera-toggle]');await switcher.tap();await p.locator('[data-interior-camera=overview]').waitFor();await settle();
   const overview=await p.locator('.sa-interior-map').evaluate(m=>{const r=m.getBoundingClientRect(),b=m.querySelector('g[opacity]').getBoundingClientRect();return {scale:m.getScreenCTM().a,all:b.x>=r.x-2&&b.right<=r.right+2&&b.y>=r.y-2&&b.bottom<=r.bottom+2}});
   assert(overview.all&&overview.scale<=focusStart.scale,'whole room overview remains visible and no larger than focus');assert.deepEqual(await read(),initial);
   if(shots)await p.screenshot({path:shots+'/'+width+'-overview.jpg',type:'jpeg',quality:90});
   await switcher.tap();await p.locator('[data-interior-camera=focus]').waitFor();assert.deepEqual(await read(),initial);
  }
  // Real D-pad route, no direct position assignment.
  await p.locator('[data-interior-step="0"]').tap();await p.locator('[data-interior-position="49"]').waitFor();await geometry(null,'step');
  await p.locator('[data-interior-step="2"]').tap();await p.locator('[data-interior-position="58"]').waitFor();
  const guest=await p.evaluate(()=>window.guest());const actor=p.locator('[data-market-guest-actor="true"]');await actor.waitFor();
  if(baseline)await actor.press('Enter');else{
   // Distant residents remain directly selectable with the overview, then
   // return to the bigger camera for the exact same conversation and trade.
   await p.locator('[data-interior-camera-toggle]').tap();await p.locator('[data-interior-camera=overview]').waitFor();await settle();await actor.tap();
  }
  const panel=p.locator('[data-market-guest]');await panel.waitFor();if(!baseline){await p.locator('[data-interior-camera-toggle]').tap();await p.locator('[data-interior-camera=focus]').waitFor();}
  for(let l=0;l<3;l++){await p.evaluate(v=>window.locale(v),l);await panel.locator('strong').filter({hasText:['親しさ','Trust','したしさ'][l]}).waitFor();await geometry(guest.guest.id,'guest-'+l)}
  await p.evaluate(l=>window.locale(l),language);
  if(!baseline&&width===390){const unchanged=await read();await p.setViewportSize({width:844,height:390});await p.waitForFunction(()=>document.querySelector('.sa-interior-map')?.getAttribute('viewBox')!=='5 0 660 430');await geometry(guest.guest.id,'rotated-landscape');await p.setViewportSize({width,height});await p.waitForFunction(()=>document.querySelector('.sa-interior-map')?.getAttribute('viewBox')!=='5 0 660 430');await geometry(guest.guest.id,'rotated-portrait');assert.deepEqual(await read(),unchanged,'rotation changes no game state');}
  if(baseline){await p.close();continue;}
  await action(panel.locator('[data-guest-talk]'));const talked=await read();assert.equal(talked.time,initial.time+1);assert.equal(talked.contacts[guest.guest.id].talks,1);
  const buy=await p.evaluate(()=>window.guest());await action(panel.locator('[data-guest-trade]'));const traded=await read();assert.equal(traded.gold,talked.gold-buy.price);assert.equal(traded.goods[buy.guest.good],talked.goods[buy.guest.good]+1);assert.equal(traded.contacts[guest.guest.id].trades,1);
  const staff=p.locator('[data-interior-staff="true"]').first();const staffId=await staff.getAttribute('data-interior-resident');
  if(width>height&&height<=440){const before=await read();const open=await geometry(guest.guest.id,'before-fold');await p.locator('[data-interior-rail-toggle]').tap();await p.locator('[data-interior-rail-collapsed="true"]').waitFor();const folded=await geometry(guest.guest.id,'folded');assert(folded.scale>=open.scale,'folding cannot shrink board');assert.deepEqual(await read(),before);await p.locator('[data-interior-rail-toggle]').tap();await p.locator('[data-interior-rail-collapsed="false"]').waitFor();await geometry(guest.guest.id,'expanded');}
  await p.locator('[data-interior-camera-toggle]').tap();await p.locator('[data-interior-camera=overview]').waitFor();await settle();await staff.locator('text').first().tap();await p.locator('[data-interior-service]').waitFor();await p.locator('[data-interior-camera-toggle]').tap();await p.locator('[data-interior-camera=focus]').waitFor();await action(p.locator('[data-interior-service]'));await p.locator('[data-interior-service-panel]').waitFor();
  for(let l=0;l<3;l++){await p.evaluate(v=>window.locale(v),l);await p.locator('[data-interior-service]').filter({hasText:['サービスを見る','View services','サービスを みる'][l]}).waitFor();const state=await geometry(staffId,'services-'+l);if(height>width&&width<=390)assert(state.hudScroll[1]>=state.hudScroll[0],'tall service details scroll inside HUD');}
  await p.evaluate(l=>window.locale(l),language);const before=await read();await action(p.locator('[data-good="grain"] button').first());const purchased=await read();assert.equal(purchased.goods.grain,before.goods.grain+1);assert(purchased.gold<before.gold);
  await p.locator('[data-interior-exit]').tap();await p.locator('[data-city-position="'+market.door+'"]').waitFor();assert.equal(await p.locator('[data-city-hero-face]').getAttribute('data-city-hero-face'),market.face);
  await p.evaluate(()=>window.reopen());assert.deepEqual(await read(),purchased);assert.deepEqual(errors,[]);await p.close();
  console.log('PASS full-size interior camera, entry, D-pad, three guest/service locales, transactions and save',width,height);
 }
}finally{await browser.close();}
