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
import {cityVenueState,cityInteriorLayout,interiorFurnitureCells,interiorFurnitureAccess,interiorFurnitureSpan,interiorFrontFor,cityPeople,interiorNeighbor,interiorRoute,INTERIOR_ENTRY,INTERIOR_WIDTH,INTERIOR_HEIGHT} from './cityVenueModel';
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
window.furniturePlan=(id)=>{const m=cityInteriorLayout(s,id);return m.props.map(p=>({...p,cells:interiorFurnitureCells(p),span:interiorFurnitureSpan(p),frame:propFor(p.id).order?.[p.dir]??p.dir,access:interiorFurnitureAccess(p)}))};
window.openHour=(x,y,id)=>{const a=fresh(x,y);return Array.from({length:24},(_,i)=>(i+8)%24).find(h=>{a.time=h;return cityVenueState(a,id).open})};
window.orientationModel=()=>{
 let rooms=0,objects=0,turned=0,seats=0,wall=0;
 for(const [x,y] of [[0,0],[-1,0],[1,0],[0,1],[0,-1],[1,-1]])for(let time=0;time<24;time++){
  const a=fresh(x,y);a.time=time;
  for(const id of ['inn','market','dining','site-0','site-1','site-2','site-3']){
   const m=cityInteriorLayout(a,id),used=new Set();
   for(const p of m.props){
    const cells=interiorFurnitureCells(p),[w,h]=interiorFurnitureSpan(p),access=interiorFurnitureAccess(p);
    if(!propFor(p.id)||!cells.length||cells.length!==w*h||cells.some(c=>used.has(c)||m.can(c)))throw Error('invalid oriented footprint '+JSON.stringify([id,p,cells]));
    cells.forEach(c=>used.add(c));objects++;if(p.dir)turned++;
    if(p.front!==undefined&&interiorFrontFor(p.id,p.dir)!==p.front)throw Error('incorrect checked sprite front '+JSON.stringify(p));
    if(p.backWall!==undefined){
      wall++;
      if((p.front+2)%4!==p.backWall||cells.some(c=>interiorNeighbor(c,p.backWall)>=0))throw Error('cabinet/seat back not flush against wall '+JSON.stringify(p));
    }
    if(p.headWall!==undefined&&(!cells.some(c=>interiorNeighbor(c,p.headWall)<0)||p.id!==10000184||[3,0,2,1][p.dir]!==p.headWall))throw Error('bed head not against wall '+JSON.stringify(p));
    if(p.table!==undefined){
      seats++;
      const table=m.props.find(q=>q.cell===p.table);
      if(!table||!interiorFurnitureCells(table).includes(interiorNeighbor(p.cell,p.front)))throw Error('chair not facing table '+JSON.stringify(p));
    }
    if(!access.some(c=>interiorRoute(m,INTERIOR_ENTRY,c).length))throw Error('furniture front/side inaccessible '+JSON.stringify([x,y,time,id,p,access]));
   }
   if(!m.can(INTERIOR_ENTRY)||!m.can(31)||m.actors.some(n=>m.can(n.cell)||![0,1,2,3].some(d=>interiorRoute(m,INTERIOR_ENTRY,interiorNeighbor(n.cell,d)).length>0)))throw Error('entry or staff path blocked '+JSON.stringify([x,y,time,id]));
   rooms++;
  }
 }
 return {rooms,objects,turned,seats,wall};
};
window.gate=()=>worldCell(2,-10);window.neighbors=neighbors;
window.cityProof=()=>{const map=cityLayout(s.location);return map.sites.map(site=>({id:site.id,door:site.door,path:cityRoute(map,{x:0,y:0},site.door)}))};window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});



const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const regions=[[0,0,320,568,1],[-1,0,390,844,0],[1,0,568,320,1],[0,1,844,390,2],[0,-1,1200,850,0],[1,-1,390,844,1]];
try{
 for(const [x,y,width,height,language] of regions.filter((r,index)=>!process.env.REGION||process.env.REGION.split(',').map(Number).includes(index))){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','townPlaza.css','frontierCombat.css','frontierParameters.css','cityField.css','cityInterior.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(x===0&&y===0){
   const model=await p.evaluate(()=>window.orientationModel());assert.equal(model.rooms,1008);assert(model.turned>0&&model.wall>0&&model.seats>0);console.log('Orientation model',model);
  }
  for(const id of ['inn','market','dining','site-0','site-1','site-2','site-3']){
   const hour=await p.evaluate(([x,y,id])=>window.openHour(x,y,id),[x,y,id]);assert.notEqual(hour,undefined,id+' never opens');
   await p.evaluate(([x,y,l,h])=>{window.reset(x,y,h);window.locale(l)},[x,y,language,hour]);await p.locator('[data-map-city]').tap();await p.locator('[data-city-position="0,0"]').waitFor();
   const venue=(await p.evaluate(()=>window.plan())).find(v=>v.id===id);assert(venue.open);
   await p.locator('[data-city-guide]').selectOption(id);
   const path=await p.evaluate(d=>window.route({x:0,y:0},d),venue.door);assert(path.length);
   for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();}
   await p.locator('[data-city-enter]').tap();
   const inside=p.locator('[data-city-interior="'+id+'"]');await inside.waitFor();
   const expected=await p.evaluate(id=>window.furniturePlan(id),id);
   const rendered=await inside.locator('[data-interior-furniture]').evaluateAll(nodes=>nodes.map(el=>{
    const svg=el.querySelector('svg'),img=svg.querySelector('image'),size=Number(svg.getAttribute('width'));
    return {id:Number(el.getAttribute('data-interior-furniture')),cell:Number(el.getAttribute('data-interior-furniture-cell')),dir:Number(el.getAttribute('data-interior-furniture-dir')),span:el.getAttribute('data-interior-furniture-span'),frame:svg.getAttribute('viewBox'),href:img.href.baseVal,size,x:Number(svg.getAttribute('x')),y:Number(svg.getAttribute('y')),depth:el.parentElement.getAttribute('transform')};
   }));
   assert.equal(rendered.length,expected.length);
   for(const q of expected){
    const r=rendered.find(r=>r.cell===q.cell);assert(r);assert.equal(r.id,q.id);assert.equal(r.dir,q.dir);assert.equal(r.span,q.span.join('x'));assert.equal(r.frame,q.frame%2+' '+Math.floor(q.frame/2)+' 1 1');
    const last=q.cells.at(-1),x=290+40*(last%9-Math.floor(last/9)),y=92+20*(last%9+Math.floor(last/9));
    assert.equal(r.depth,'translate('+x+' '+y+')');assert(r.size>0&&Number.isFinite(r.x)&&Number.isFinite(r.y));
   }
   // Decode actual ordered assets; don't accept blank sprites.
   await inside.locator('svg.sa-interior-map image').evaluateAll(nodes=>Promise.all(nodes.map(node=>{const img=new Image();img.src=node.href.baseVal;return img.decode()})));
   if(shots)await inside.locator('svg.sa-interior-map').screenshot({path:shots+'/venue-'+x+'_'+y+'-'+id+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:92});
   await p.locator('[data-interior-guide]').tap();
   await p.locator('[data-interior-nearby]').waitFor();assert(await p.locator('[data-interior-talk]').count()>0);
   await p.locator('[data-interior-exit]').tap();await p.locator('[data-city-position="'+venue.door.x+','+venue.door.y+'"]').waitFor();
   console.log('PASS real interior',x,y,id,width,height,rendered.length);
  }
  assert.deepEqual(errors,[]);await p.close();
 }
}finally{await browser.close()}
