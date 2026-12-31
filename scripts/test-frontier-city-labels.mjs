import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync,createReadStream,statSync,readFileSync} from 'node:fs';
import {createServer} from 'node:http';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {cityLayout,cityRoute,cityEntryGate} from './cityLayout';
import {cityVenueState,cityPeople,isCityVenue} from './cityVenueModel';
import {townDistricts} from './TownDistrictView';
import {BIOMES} from './content';
import {adventureTransition as play} from './engine';
import {freightOffer,freightHere,freightRecord,freightPay,FREIGHT_REGIONS} from './trailFreight';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {startAdventure,defaultCharacter} from './state';

import {ACADEMY_WORLD,addressKey,townAt,dayAt,atOffset,weatherIndexAt,residentsAt,DIRECTIONS} from './world';
import {landscape,neighbors,worldCell,fieldPoint} from './landscape';
import {saveAdventure,loadAdventures} from './save';
import {seasonAt} from './journeyContent';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let lang=1;const t=v=>v[lang]??v[0];
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Field study',portrait:'f1',deathRule:'return-town'},'shelter-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;return s;
}
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
let s,key=0;function render(){const active=lang;root.render(<WorldMap key={key} state={s} t={v=>v[active]??v[0]} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=l=>{lang=l;render()};
window.waitHours=n=>{for(let i=0;i<n;i++)if(!send({type:'town-wait-hour',revision:s.revision}))throw Error('real wait');return s.time;};
window.visualSeason=()=>{const old=seasonAt(s.time).name[1],weather=weatherIndexAt(s.location,s.time);let time=2*7*24+9;for(let i=0;i<14&&weatherIndexAt(s.location,time)===weather;i++)time+=24;const candidate=seasonAt(time).name[1];if(candidate===old)throw Error('different season required');s={...s,time};render();return {old,candidate,weather,nextWeather:weatherIndexAt(s.location,time)};};
window.restoreClock=()=>{s=loadAdventures()[0];render();return s.time;};
window.citySquarePath=pos=>cityRoute(cityLayout(s.location),pos,{x:0,y:0});
window.cityExpectedNPCs=pos=>{const map=cityLayout(s.location),roster=cityPeople(s),groups=townDistricts(s);return map.sites.filter(site=>!isCityVenue(site.id)&&Math.abs(((site.door.x-site.door.y)-(pos.x-pos.y))*36)<=465&&Math.abs(((site.door.x+site.door.y)-(pos.x+pos.y))*18)<=350).flatMap(site=>groups.find(g=>g.id===site.id)?.people.filter(p=>p.available&&roster.some(r=>r.resident.id===p.resident.id&&r.place===site.id)).map(p=>p.resident.id)??[]).sort();};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
window.guidePath=(a,b)=>{const map=landscape(townAt(s.location).biome,s.location.x,s.location.y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);return surfaceTrailPath(map,a,b,blocked)};
window.points=(cells)=>cells.map(c=>{const p=fieldPoint(c);return p.x+','+p.y}).join(' ');
window.gate=()=>worldCell(2,-10);window.neighbors=neighbors;
window.cityProof=()=>{
 const map=cityLayout(s.location),sites=BIOMES[townAt(s.location).biome].sites,people=residentsAt(s.location);
 // Independent oracle: the original regional proper names and specific
 // workplace of the named role, not the displayed select or renderer helper.
 const proper={square:['広場','Town square','ひろば'],market:['交易所','Trading post','こうえきじょ'],inn:['月灯りの宿','Moonlit Inn','つきあかりの やど'],dining:['食堂','Dining hall','しょくどう'],homes:['住居・休息','Homes and rest','すまい・きゅうそく'],'player-home':['売地','Land for sale','うりち']};
 const roles={smith:['工房','Workshop','こうぼう'],keeper:['依頼・旅支度','Commissions & supplies','いらい・たびじたく'],reader:['学習・研究','Study & research','がくしゅう・けんきゅう'],grower:['仕事受付','Work desk','しごと うけつけ']};
 const content=map.sites.map(site=>{
  const raw=site.id.startsWith('site-')?sites[Number(site.id.slice(5))]:proper[site.id],place=t(raw);
  const role=site.id.startsWith('site-')?people.find(p=>p.site[0]===raw[0]&&Object.hasOwn(roles,p.role))?.role:undefined;
  if(site.id.startsWith('site-')&&!role)throw Error('no assigned service at '+site.id);
  const service=role?t(roles[role]):null;
  return {id:site.id,door:site.door,path:cityRoute(map,{x:0,y:0},site.door),place,service,guide:place+(service?' · '+service:''),open:role?cityVenueState(s,site.id).open:null};
 });
 const gates=[0,1,2,3].map(direction=>{const id='gate-'+direction,door=cityEntryGate(direction),place=t(DIRECTIONS[(direction+2)%4])+t(['門',' gate','もん']);return {id,door,path:cityRoute(map,{x:0,y:0},door),place,service:null,guide:place,open:null}});
 const civic=[['well',0,-2,['町の井戸','Town well','まちの いど']],['bench',0,2,['休憩ベンチ','Rest bench','きゅうけいベンチ']],['garden',-10,0,['共同採集園','Community gathering garden','きょうどう さいしゅうえん']],['landmark',6,0,townAt(s.location).landmark],['ruins',0,-10,['遺跡の入口','Ruins entrance','いせきの いりぐち']],['fishing',10,0,['釣り場','Fishing spot','つりば']]].map(([id,x,y,title])=>{const door={x,y},place=t(title);return {id,door,path:cityRoute(map,{x:0,y:0},door),place,service:null,guide:place,open:null}});
 return [...content,...civic,...gates];
};window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});


// Same production React + cached offline HTTP fixture as the city services
// regression. Network interception had disabled the cache for every large
// quarter-view asset during repeated camera/locale changes.
const css=['adventure.css','frontierLayout.css','townPlaza.css','frontierCombat.css','frontierParameters.css','cityField.css','cityInterior.css'].map(f=>readFileSync(dir+'/'+f,'utf8')).join('\n');
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public,max-age=3600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/proof.css"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div><script src="/proof.js"></script>');
 if(path==='/proof.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript',outputFiles[0].text);
 const file='public'+path;if(existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Cache-Control':'public,max-age=3600','Content-Length':statSync(file).size});createReadStream(file).pipe(res);return}res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y,language] of [
  [320,568,0,0,0],[320,568,-1,0,1],[320,568,1,0,2],
  [390,844,0,-1,0],[390,844,0,1,1],[390,844,1,-1,2],
  [568,320,1,0,0],[568,320,0,1,1],[568,320,1,-1,2],
  [844,390,-1,0,0],[844,390,1,-1,1],[844,390,1,0,2],
  [1200,850,0,-1,0],[1200,850,0,0,1],[1200,850,0,1,2],
 ].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.waitForFunction(()=>typeof window.reset==='function');
  console.log('CHECK city label',width,height,x,y,language);

  const biome=await p.evaluate(([x,y,lang])=>{window.reset(x,y);window.locale(lang);return x+','+y},[x,y,language]);
  await p.locator('[data-map-city]').tap();
  const map=p.locator('[data-city-position="0,0"]');await map.waitFor();
  const region=await map.getAttribute('data-city-biome');
  let routes=await p.evaluate(()=>window.cityProof());assert.equal(routes.length,20);assert(routes.every(r=>r.path.length>0));assert.equal(new Set(routes.filter(r=>r.service).map(r=>r.service)).size,4);
  let expectedLabels=routes.map(r=>({id:r.id,place:r.place}));
  let expectedMenu=routes.map(r=>({id:r.id,place:r.place,service:r.service,guide:r.guide}));
  let seen=0,checked=0;
  const inspect=async tag=>{
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const result=await p.evaluate(()=>{
    const box=el=>{const b=el.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}};
    const stage=box(document.querySelector('.sa-city-map-labels'));
    const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    const contained=(a,b)=>a.left>=b.left-.5&&a.top>=b.top-.5&&a.right<=b.right+.5&&a.bottom<=b.bottom+.5;
    const labels=[...document.querySelectorAll('[data-city-label-visible=true]')];
    const controls=[...document.querySelectorAll('.sa-city-guide,.sa-city-controls>.sa-field-pad')].map(box);
    const problems=[],names=[];
    const small=matchMedia('(orientation: portrait) and (max-width:430px), (orientation: landscape) and (max-height:540px)').matches;
    const overview=document.querySelector('[data-city-overview]').getAttribute('aria-pressed')==='true';
    if(small&&!overview){const hero=box(document.querySelector('[data-city-hero-face]'));if(controls.some(c=>overlap(hero,c)))problems.push(['hero HUD overlap',hero,controls]);}
    for(const [i,label] of labels.entries()){
     const r=box(label),style=getComputedStyle(label),range=document.createRange();range.selectNodeContents(label);
     const text=range.getBoundingClientRect();names.push(label.dataset.cityMapLabel);
     if(!contained(r,stage)||!contained(text,r)||style.pointerEvents!=='none'||parseFloat(style.fontSize)<11||parseFloat(style.fontSize)>14||label.scrollWidth>label.clientWidth+1||label.scrollHeight>label.clientHeight+1)problems.push(['label',label.textContent,r,stage,text,style.fontSize]);
     if(controls.some(c=>overlap(r,c)))problems.push(['HUD',label.textContent,r,controls]);
     if(labels.slice(0,i).some(other=>overlap(r,box(other))))problems.push(['label overlap',label.textContent,r]);
    }
    const buttons=[...document.querySelectorAll('.sa-city-head button,.sa-city-controls button:not(:disabled),[data-city-guide]')];
    for(const b of buttons){if(b.disabled||b.getClientRects().length===0)continue;const r=box(b);const visible=r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1;
     // The guide's existing secondary actions may be scrolled intentionally;
     // all fixed compass, header and destination controls must be actionable.
     if(b.closest('.sa-city-guide')&&!b.matches('[data-city-guide]')&&!visible)continue;
     const hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
     if(!visible||!b.contains(hit))problems.push(['tap',b.outerHTML.slice(0,180),r,hit?.outerHTML?.slice(0,140)]);
    }
    const selected=document.querySelector('[data-city-guide]'),option=selected.selectedOptions[0];
    const mapNames=[...document.querySelectorAll('[data-city-map-label]')].map(n=>({id:n.dataset.cityMapLabel,place:n.textContent}));
    const menu=[...selected.options].filter(n=>n.value!=='').map(n=>({id:n.value,place:n.dataset.cityGuidePlace??null,service:n.dataset.cityGuideService??null,guide:n.textContent}));
    return {problems,names,selected:option.value,title:option.textContent,tooltip:selected.getAttribute('title'),stage,labels:labels.length,mapNames,menu};
   });
   if(!tag.startsWith('step '))assert(result.labels>=1,'no visible annotation '+tag+' '+JSON.stringify(result));else assert.equal(result.selected,'site-2');assert.deepEqual(result.problems,[],tag+' '+JSON.stringify(result));
   assert.deepEqual(result.mapNames,expectedLabels,tag+' exact proper names, including collision-hidden labels');
   assert.deepEqual(result.menu,expectedMenu,tag+' full independent guide labels');
   if(result.selected){const chosen=routes.find(r=>r.id===result.selected);assert.equal(result.title,chosen.guide);assert.equal(result.tooltip,chosen.guide);}
   seen+=result.labels;checked++;return result;
  };
  await inspect('initial');
  await p.locator('[data-city-overview]').tap();await inspect('overview');
  if(shots)await p.screenshot({path:shots+'/labels-overview-'+region+'-'+width+'x'+height+'-'+language+'.png'});
  await p.locator('[data-city-overview]').tap();
  const selected=routes.find(a=>a.id==='site-2');await p.locator('[data-city-guide]').selectOption(selected.id);
  const dataBefore=await p.evaluate(()=>window.data());await inspect('guide selected');
  if(shots)await p.screenshot({path:shots+'/labels-city-'+region+'-'+width+'x'+height+'-'+language+'.png'});
  for(let i=1;i<selected.path.length;i++){
   const a=selected.path[i-1],b=selected.path[i],dx=b.x-a.x,dy=b.y-a.y,dir=dy<0?0:dx>0?1:dy>0?2:3;
   await p.locator('[data-city-step="'+dir+'"]').tap();await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();await inspect('step '+i);
  }
  assert.equal(await p.locator('[data-city-route]').getAttribute('data-city-route'),'0');
  const finish=await inspect('arrived');assert(finish.names.includes(selected.id),'arrived selected site must remain legible: '+JSON.stringify(finish));
  assert.equal(await p.locator('[data-city-map-label="'+selected.id+'"]').innerText(),selected.place,'proper map title only');
  assert.equal(finish.title,selected.guide,'full guide title with actual role');
  assert.notEqual(selected.place,selected.guide,'do not silently drop the service suffix');
  assert.equal(await p.locator('.sa-city-near>strong').innerText(),selected.place,'arrived proper name');
  assert.equal(await p.locator('[data-city-service-name]').innerText(),selected.service,'arrived service separately');
  // The same actual building must retain its identity when the UI language
  // changes, including a closed building and collision-hidden annotations.
  for(const l of [0,1,2,language].filter((l,i,a)=>i===a.length-1||l!==language)){
   await p.evaluate(l=>window.locale(l),l);
   routes=await p.evaluate(()=>window.cityProof());const current=routes.find(r=>r.id===selected.id);
   expectedLabels=routes.map(r=>({id:r.id,place:r.place}));expectedMenu=routes.map(r=>({id:r.id,place:r.place,service:r.service,guide:r.guide}));
   try{await p.waitForFunction(({id,guide,place})=>document.querySelector('[data-city-guide]')?.selectedOptions[0]?.textContent===guide&&document.querySelector('[data-city-map-label="'+id+'"]')?.textContent===place,{id:selected.id,guide:current.guide,place:current.place},{timeout:20000});}
   catch(error){console.error('locale expected/displayed',l,current,await p.evaluate(id=>({guide:document.querySelector('[data-city-guide]')?.selectedOptions[0]?.textContent,place:document.querySelector('[data-city-map-label="'+id+'"]')?.textContent,position:document.querySelector('[data-city-position]')?.getAttribute('data-city-position')}),selected.id));throw error;}
   const localeView=await inspect('arrived language '+l);assert(localeView.names.includes(selected.id));
   assert.equal(await p.locator('.sa-city-near>strong').innerText(),current.place);
   assert.equal(await p.locator('[data-city-service-name]').innerText(),current.service);
  }
  assert.deepEqual(await p.evaluate(()=>window.data()),dataBefore,'moving and changing language in city must not change saved Adventure');
  if(shots)await p.screenshot({path:shots+'/labels-district-'+region+'-'+width+'x'+height+'-'+language+'.png'});
  await p.locator('[data-city-overview]').tap();const full=await inspect('arrived overview');assert(full.names.includes(selected.id));
  await p.locator('[data-city-overview]').tap();
  if((width===320||width===844)&&language===0){
   const flipped=width===320?{width:568,height:320}:{width:390,height:844};
   await p.setViewportSize(flipped);await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const rotated=await inspect('arrived rotated');assert(rotated.names.includes(selected.id));
   if(shots)await p.screenshot({path:shots+'/labels-rotated-'+region+'-'+width+'x'+height+'-'+language+'.png'});
   await p.setViewportSize({width,height});await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await inspect('arrived restored');
  }
  // The nearest service button and back controls retain their original action.
  const enter=p.locator('[data-city-enter=""][data-city-venue="'+selected.id+'"]');
  assert.equal(await enter.isEnabled(),selected.open,'real schedule, not a visual label');
  if(selected.open){await enter.tap();await p.locator('[data-city-interior="'+selected.id+'"]').waitFor();
   assert.equal(await p.locator('[data-city-interior-place-name]').innerText(),selected.place,'interior retains proper place name');
   assert.equal(await p.locator('[data-interior-service-name]').textContent(),selected.service+' · ','interior names actual function');
   if(shots)await p.screenshot({path:shots+'/labels-entered-'+region+'-'+width+'x'+height+'-'+language+'.png'});}

  // Keep the exact same mounted CityField while real waiting changes schedules,
  // sky and residents. A separate presentation-only seasonal snapshot changes
  // weather/season without inventing a saved time, then restores the real save.
  if(width===390&&language===1){
   const exit=p.locator('[data-interior-exit]');if(await exit.isVisible())await exit.tap();
   await p.locator('[data-city-position]').waitFor();
   const ground=await p.evaluate(()=>{const n=[...document.querySelectorAll('[data-city-ground]')];window.groundIdentity=n;return n.map(x=>x.outerHTML);});
   const npcs=async()=>{const [x,y]=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number);const displayed=(await p.locator('[data-city-resident]').evaluateAll(nodes=>nodes.map(n=>n.dataset.cityResident).sort()));assert.deepEqual(displayed,await p.evaluate(pos=>window.cityExpectedNPCs(pos),{x,y}),'visible NPCs match current live schedule');return displayed;};
   const dayNPCs=await npcs();const dynamicShots=process.env.DYNAMIC_SHOTS;if(dynamicShots){mkdirSync(dynamicShots,{recursive:true});await p.screenshot({path:dynamicShots+'/city-day-390x844.png'});}
   const saved=await p.evaluate(()=>window.data());assert.equal(saved.time,9);
   assert.equal(await p.locator('#city-sky stop').first().getAttribute('stop-color'),'#315965');
   const night=await p.evaluate(()=>window.waitHours(12));assert.equal(night,21);
   await p.waitForFunction(()=>document.querySelector('#city-sky stop')?.getAttribute('stop-color')==='#193345');
   const sameGround=await p.evaluate(()=>[...document.querySelectorAll('[data-city-ground]')].map((x,i)=>({same:x===window.groundIdentity[i],markup:x.outerHTML})));
   assert(sameGround.every(x=>x.same),'static ground nodes retain identity after actual time change');assert.deepEqual(sameGround.map(x=>x.markup),ground,'time independent ground data unchanged');
   const current=await p.evaluate(id=>window.cityProof().find(s=>s.id===id),selected.id);assert.equal(await p.locator('[data-city-hours]').getAttribute('data-city-hours'),current.open?'open':'closed');assert.equal(await p.locator('[data-city-enter]').isEnabled(),current.open);
   const atNight=await p.evaluate(()=>window.data());assert.equal(atNight.time,21);const nightNPCs=await npcs();if(dynamicShots)await p.screenshot({path:dynamicShots+'/city-night-390x844.png'});
   const seasons=await p.evaluate(()=>window.visualSeason());assert.notEqual(seasons.old,seasons.candidate);assert.notEqual(seasons.weather,seasons.nextWeather);
   await p.waitForFunction(()=>document.querySelector('#city-sky stop')?.getAttribute('stop-color')==='#315965');
   assert.deepEqual(await p.locator('[data-city-ground]').evaluateAll(n=>n.map(x=>x.outerHTML)),ground,'season/weather display leaves the original biome materials unchanged');const seasonalNPCs=await npcs();if(dynamicShots)await p.screenshot({path:dynamicShots+'/city-season-390x844.png'});
   assert.equal(await p.evaluate(()=>window.restoreClock()),21);
   await p.waitForFunction(()=>document.querySelector('#city-sky stop')?.getAttribute('stop-color')==='#193345');
   assert.deepEqual(await p.evaluate(()=>window.data()),atNight,'season display does not change real saved time/stock/gold');await inspect('arrived restored real night');
   // The district camera may legitimately contain no outdoor people. Walk
   // to the square, where the real 21:00 routines still include late residents,
   // and verify their disappearance when the clock advances to 23:00.
   const [sx,sy]=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number);
   const squarePath=await p.evaluate(pos=>window.citySquarePath(pos),{x:sx,y:sy});assert(squarePath.length>0);
   await p.locator('[data-city-guide]').selectOption('square');
   for(let i=1;i<squarePath.length;i++){const a=squarePath[i-1],b=squarePath[i],dir=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.locator('[data-city-step="'+dir+'"]').tap();await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();}
   await p.locator('[data-city-position="0,0"]').waitFor();const lateNPCs=await npcs();assert(lateNPCs.length>0,'late plaza displays actual outdoor residents');if(dynamicShots)await p.screenshot({path:dynamicShots+'/city-plaza-npcs-21.png'});
   assert.equal(await p.evaluate(()=>window.waitHours(2)),23);await p.waitForFunction(()=>document.querySelector('.sa-city-head h1 small')?.textContent.includes('23:00'));
   const homeNPCs=await npcs();assert(homeNPCs.length<lateNPCs.length,'real bedtimes remove outdoor residents');if(dynamicShots)await p.screenshot({path:dynamicShots+'/city-plaza-npcs-23.png'});
   console.log('PASS same mounted static ground, actual wait/day-night schedule, seasonal weather view and saved clock restoration',region,seasons,{ground:ground.length,dayNPCs,nightNPCs,seasonalNPCs,lateNPCs,homeNPCs});
  }
  assert(!errors.length,errors.join(' '));await p.close();
  console.log('PASS real city labels and HUD',region,width,height,language,'steps',selected.path.length-1,'views',checked,'labels',seen);
 }
}finally{await browser.close();server.close();}
