import {selectInteriorActor} from './frontier-interior-camera-fixture.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {INDIVIDUAL_RESIDENT_ART,individualResidentArt} from './residentIndividualArt';
import {fullBodyFrame} from './residentFullBody';
import {QuarterResidentSvg,QuarterCompanion} from './quarterActors';
import {ResidentPortrait,CompanionPortrait} from './ui';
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
window.individualRegistry=()=>INDIVIDUAL_RESIDENT_ART;
window.individualCheck=()=>{const seen=new Set(),required=new Set(['[\"bellreach\",0,0]/market-guest/0','[\"bellreach\",0,0]/market-guest/1','[\"bellreach\",0,0]/market-guest/2','[\"bellreach\",-1,0]/market-guest/0','[\"bellreach\",-1,0]/market-guest/1','[\"bellreach\",-1,0]/market-guest/2']);let dirs=0;
 const jobs={'harbor trader':'Harbor trader','cartographer':'Map merchant','map merchant':'Map merchant','peddler':'Road peddler','road peddler':'Road peddler','spice seller':'Spice merchant','spice merchant':'Spice merchant','seed merchant':'Seed merchant','traveling repairer':'Traveling repairer'};
 const ages={adult:'Adult',elder:'Older adult',young:'Young adult'},folk={'lantern horns':'Lantern-horn folk','star ears':'Star-eared folk',human:'Human folk'};
 for(const art of INDIVIDUAL_RESIDENT_ART){if(seen.has(art.id))throw Error('duplicate individual art ID');seen.add(art.id);const requiredGuest=required.delete(art.id),m=art.id.match(/^(.*)\\/market-guest\\/([0-2])$/);
 if(requiredGuest&&!m)throw Error('required guest identity');
 if(m){const [world,x,y]=JSON.parse(m[1]);const g=marketGuestAt({world,x,y},Number(m[2]));
 if(g.id!==art.id||g.resident.role!==art.role||g.origin!==art.origin||g.profession[1]!==jobs[art.profile[0]]||g.profile.generation[1]!==ages[art.profile[1]]||g.profile.people[1]!==folk[art.profile[2]]||g.origin!==art.profile[3])throw Error('manifest mismatches actual marketGuestAt '+JSON.stringify({g,art}));}
 if(!m){const slash=art.id.lastIndexOf('/'),[world,x,y]=JSON.parse(art.id.slice(0,slash)),address={world,x,y};const person=residentsAt(address).find(r=>r.id===art.id);if(!person)throw Error('missing existing recruitable resident '+art.id);const profile=residentIdentity(person,address);if(person.role!==art.role||art.profile[0]!==art.role||townAt(address).biome!==art.origin||profile.generation[1]!==ages[art.profile[1]]||profile.people[1]!==folk[art.profile[2]]||art.origin!==art.profile[3])throw Error('resident manifest mismatches actual resident '+art.id);}
 if(individualResidentArt(art.id,art.role)!==art||individualResidentArt(art.id,'other'))throw Error('individual art routing');
 for(let dir=0;dir<4;dir++){const frame=fullBodyFrame(art.role,dir,art.id);if(frame.individualId!==art.id||frame.direction!==dir||frame.url!=='/sprites/frontier-quarter/resident-individual/'+art.file+'.webp'||JSON.stringify(frame.foot)!==JSON.stringify(art.feet[dir]))throw Error('actual direction routing');dirs++;}
 const role=fullBodyFrame(art.role,1);if(role.individualId||!role.url.includes('/codex/webp/codex/'))throw Error('role fallback');
 }
 if(required.size)throw Error('missing stable identity '+JSON.stringify([...required]));
 const other=marketGuestAt({world:ACADEMY_WORLD,x:1,y:0},0);
 const unregistered=other.id+'/unregistered-probe';if(individualResidentArt(unregistered,other.resident.role)||fullBodyFrame(other.resident.role,0,unregistered).individualId)throw Error('unregistered resident art leakage');
 return {registered:seen.size,dirs};
};
window.poseProof=()=>flushSync(()=>root.render(<svg data-all-personal-poses="" viewBox={'-38 -75 480 '+Math.max(600,INDIVIDUAL_RESIDENT_ART.length*85+20)} width="100%" height="600">{INDIVIDUAL_RESIDENT_ART.map((a,i)=>Array.from({length:4},(_,dir)=><g key={a.id+dir} transform={'translate('+(dir*98)+' '+(i*85)+')'} data-proof={a.id+':'+dir}><QuarterResidentSvg role={a.role} residentId={a.id} direction={dir} carrier={76}/></g>))}</svg>));
window.localProof=()=>flushSync(()=>root.render(<div>{INDIVIDUAL_RESIDENT_ART.filter(a=>!a.id.includes('/market-guest/')).map(a=>{const slash=a.id.lastIndexOf('/'),[world,x,y]=JSON.parse(a.id.slice(0,slash)),resident=residentsAt({world,x,y}).find(r=>r.id===a.id);const state=fresh(x,y);state.friends[a.id]={resident};return <div key={a.id} data-local-proof={a.id}><ResidentPortrait role={a.role} residentId={a.id}/><CompanionPortrait s={state} id={a.id}/><QuarterCompanion s={state} id={a.id}/></div>})}</div>));
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});


const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y,language,slot] of [[390,844,0,0,0,0],[844,390,0,0,2,1],[568,320,0,0,1,2],[1200,850,-1,0,0,0],[390,844,-1,0,1,1],[844,390,-1,0,2,2],[568,320,1,0,0,0],[390,844,1,0,1,1],[1200,850,1,0,2,2],[390,844,0,-1,0,0],[844,390,0,-1,2,1],[568,320,0,-1,1,2],[390,844,0,1,0,0],[844,390,1,-1,1,1]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','townPlaza.css','frontierCombat.css','frontierParameters.css','cityField.css','cityInterior.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===390&&x===0){
    const model=await p.evaluate(()=>window.guestCheck());assert.equal(model.n,126);assert(model.types>=3&&model.cultures===6);
    const checked=await p.evaluate(()=>window.individualCheck());assert.equal(checked.registered,48);assert.equal(checked.dirs,192);console.log('individual registry models',checked);
    const registry=await p.evaluate(()=>window.individualRegistry());
    assert.equal(registry.filter(a=>a.id.includes('/market-guest/')).length,12);assert.equal(registry.filter(a=>!a.id.includes('/market-guest/')).length,36);assert.equal(new Set(registry.map(a=>a.sha256)).size,48);
    for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]])for(const role of ['host','broker','smith','keeper','reader','grower'])assert(registry.some(a=>a.id===JSON.stringify(['bellreach',x,y])+'/'+role&&a.role===role),'missing individual core resident '+[x,y,role].join('/'));
    for(const a of registry){const file='public/sprites/frontier-quarter/resident-individual/'+a.file+'.webp',raw=readFileSync(file);assert.equal(createHash('sha256').update(raw).digest('hex'),a.sha256);const {data,info}=await sharp(raw).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(info.width,512);assert.equal(info.height,512);assert.equal(info.channels,4);
      for(let k=0;k<4;k++){const ox=k%2*256,oy=Math.floor(k/2)*256;let top=256,bottom=-1,alpha=(x,y)=>data[((oy+y)*512+ox+x)*4+3];for(let yy=0;yy<256;yy++)for(let xx=0;xx<256;xx++){const v=alpha(xx,yy);if(xx===0||xx===255||yy===0||yy===255)assert(v<=1,'no clipped edge alpha');if(v>16){top=Math.min(top,yy);bottom=Math.max(bottom,yy)}}assert(top<bottom&&bottom<255);if(['Frontier_Bellreach_guests_3.zip','Frontier_Grove_guests_3.zip','Frontier_Bellreach_residents_6.zip','Frontier_Grove_residents_6.zip','Frontier_Coast_residents_6.zip','Frontier_Alpine_residents_6.zip','Frontier_Ember_residents_6.zip','Frontier_Sky_residents_6.zip'].includes(a.archive))assert.equal(bottom,228);const pts=[];for(let yy=bottom-3;yy<=bottom;yy++)for(let xx=0;xx<256;xx++)if(alpha(xx,yy)>96)pts.push(xx);assert(Math.abs(a.feet[k][0]-(Math.min(...pts)+Math.max(...pts))/2*100/256)<.0001);assert(Math.abs(a.feet[k][1]-bottom*100/256)<.0001)}
    }
    await p.evaluate(()=>window.poseProof());const poses=p.locator('[data-proof] [data-resident-individual]');assert.equal(await poses.count(),checked.dirs);
    const native=await poses.evaluateAll(nodes=>Promise.all(nodes.map(async n=>{const img=n.querySelector('image');const probe=new Image();probe.src=img.href.baseVal;await probe.decode();return [n.getAttribute('data-resident-individual'),Number(n.getAttribute('data-resident-direction')),n.getAttribute('viewBox'),n.getAttribute('data-quarter-ground-anchor'),probe.naturalWidth,probe.naturalHeight,Number(n.getAttribute('x')),Number(n.getAttribute('y')),Number(n.getAttribute('width'))]})));
    for(const [id,d,v,feet,w,h,x,y,size] of native){const a=registry.find(a=>a.id===id);assert.equal(v,(d%2)+' '+Math.floor(d/2)+' 1 1');assert.equal(feet,a.feet[d].join(','));assert.equal(w,512);assert.equal(h,512);assert(Math.abs(x+size*a.feet[d][0]/100)<1e-5);assert(Math.abs(y+size*a.feet[d][1]/100)<1e-5)}
    if(shots)await p.screenshot({path:shots+'/all-personal-poses.jpg',type:'jpeg',quality:91});
    await p.evaluate(()=>window.localProof());for(const a of registry.filter(a=>!a.id.includes('/market-guest/'))){const proof=await p.locator('[data-local-proof]').evaluateAll(nodes=>nodes.map(n=>[n.getAttribute('data-local-proof'),Array.from(n.querySelectorAll('[data-resident-portrait]')).map(e=>e.getAttribute('data-resident-portrait')),n.querySelector('[data-resident-individual]')?.getAttribute('data-resident-individual'),Array.from(n.querySelectorAll('[data-resident-portrait], [data-resident-individual] span')).map(e=>e.style.backgroundImage)]));const row=proof.find(r=>r[0]===a.id);assert.deepEqual(row[1],[a.id,a.id]);assert.equal(row[2],a.id);assert.equal(row[3].length,3);assert(row[3].every(url=>url.includes(a.file+'.webp')));}
    if(shots)await p.screenshot({path:shots+'/local-companion-portraits.jpg',type:'jpeg',quality:91});console.log('PASS full native RGBA, exact content, 4-direction SVG render and contact anchors',checked);
  }

  const position=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
  const read=()=>p.evaluate(()=>window.contacts());
  const openCity=async()=>{await p.locator('[data-map-city]').tap();await p.locator('[data-city-position="0,0"]').waitFor()};
  const market=async()=>{const venue=(await p.evaluate(()=>window.plan())).find(v=>v.id==='market'),[x,y]=(await position()).split(',').map(Number),path=await p.evaluate(([x,y,d])=>window.route({x,y},d),[x,y,venue.door]);
   for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
   await p.locator('[data-city-enter]').tap();await p.locator('[data-city-interior="market"]').waitFor();
  };
  await p.evaluate(([x,y,l,slot])=>{window.reset(x,y,9,slot);window.locale(l)},[x,y,language,slot]);await openCity();await market();
  const actor=p.locator('[data-market-guest-actor="true"]');await actor.waitFor();await p.locator('svg.sa-interior-map image').evaluateAll(el=>Promise.all(el.map(img=>{const i=new Image();i.src=img.href.baseVal;return i.decode()})));const guest=await p.evaluate(()=>window.guest());assert.equal(await actor.getAttribute('data-interior-resident'),guest.guest.id);assert.equal(guest.guest.slot,slot);
  const personal=(await p.evaluate(()=>window.individualRegistry())).find(g=>g.id===guest.guest.id);
  const body=actor.locator('[data-resident-full-body]');assert.equal(await body.getAttribute('data-resident-full-body'),guest.guest.resident.role);
  assert.equal(await body.getAttribute('data-resident-individual'),personal?.id??null);
  const image=body.locator('image');if(personal)assert.equal(await image.getAttribute('href'),'/sprites/frontier-quarter/resident-individual/'+personal.file+'.webp');else assert((await image.getAttribute('href')).includes('/codex/webp/codex/'));
  const ordinary=p.locator('[data-interior-resident]:not([data-market-guest-actor="true"]) [data-resident-full-body]');assert(await ordinary.count()>0);const ordinaryArt=await ordinary.evaluateAll(nodes=>nodes.map(n=>[n.closest('[data-interior-resident]').getAttribute('data-interior-resident'),n.getAttribute('data-resident-full-body'),n.getAttribute('data-resident-individual')]));const registry=await p.evaluate(()=>window.individualRegistry());for(const [id,role,individualId] of ordinaryArt){assert.equal(individualId,registry.find(a=>a.id===id&&a.role===role)?.id??null);}
  const label=x+'_'+y+'_'+slot;
  if(shots)await p.screenshot({path:shots+'/guest-actor-'+label+'-'+width+'.jpg',type:'jpeg',quality:87});await selectInteriorActor(p,actor);const panel=p.locator('[data-market-guest]');await panel.waitFor();
  assert.equal(await panel.locator('[data-resident-identity]').getAttribute('data-resident-identity'),guest.guest.id);
  const preview=panel.locator('[data-market-guest-preview]');assert.equal(await preview.count(),personal?1:0);if(personal){assert.equal(await preview.getAttribute('data-market-guest-preview'),guest.guest.id);assert.equal(await preview.locator('[data-resident-individual]').getAttribute('data-resident-individual'),personal.id);assert.equal(await preview.locator('image').getAttribute('href'),await image.getAttribute('href'));await preview.locator('image').evaluate(async n=>{const i=new Image();i.src=n.href.baseVal;await i.decode();if(i.naturalWidth!==512)throw Error('native preview');});}
  if(shots)await p.screenshot({path:shots+'/guest-profile-'+label+'-'+width+'.jpg',type:'jpeg',quality:87});
  const original=await read();await panel.locator('[data-guest-talk]').tap();const talked=await read();assert.equal(talked.time,original.time+1);assert.equal(talked.contacts[guest.guest.id].talks,1);
  assert.equal(await panel.locator('[data-guest-talk]').isDisabled(),true);
  const buy=await p.evaluate(()=>window.guest());await panel.locator('[data-guest-trade]').tap();const traded=await read();assert.equal(traded.gold,talked.gold-buy.price);assert.equal(traded.goods[buy.guest.good],talked.goods[buy.guest.good]+1);assert.equal(traded.contacts[guest.guest.id].trades,1);
  assert.deepEqual(traded.friends,talked.friends);assert.equal(await panel.locator('[data-guest-trade]').isDisabled(),true);
  assert.equal(await p.evaluate(([id,q,r])=>window.bad(id,q,r),[guest.guest.id,buy.price,traded.revision-1]),false);
  assert.deepEqual(await p.evaluate(()=>window.validContacts()),[true,false]);
  if(shots)await p.screenshot({path:shots+'/guest-'+label+'-'+width+'.jpg',type:'jpeg',quality:87});
  await p.locator('[data-interior-exit]').tap();await p.evaluate(()=>window.reopen());assert.deepEqual(await read(),traded);
  await openCity();await market();const returnedActor=p.locator('[data-market-guest-actor="true"]');await returnedActor.waitFor();assert.equal(await returnedActor.getAttribute('data-interior-resident'),guest.guest.id);assert.equal(await returnedActor.locator('[data-resident-full-body]').getAttribute('data-resident-individual'),personal?.id??null);await selectInteriorActor(p,returnedActor);await panel.waitFor();assert.equal(await panel.locator('[data-market-guest-preview]').count(),personal?1:0);assert.equal(await panel.locator('[data-guest-talk]').isDisabled(),true);assert.equal(await panel.locator('[data-guest-trade]').isDisabled(),true);await p.locator('[data-interior-exit]').tap();
  await p.evaluate(()=>window.waitDay());const returned=await p.evaluate(()=>window.guest());assert.equal(returned.guest.id,guest.guest.id);assert.equal(returned.trust,2);assert(returned.canTalk&&returned.canTrade);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);await p.close();console.log('PASS individual market guest, native art or exact shared fallback, story, trade, saved contact and return',guest.guest.id,personal?'personal':'shared',width,height);
 }
}finally{await browser.close();}
