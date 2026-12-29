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
 for(const [width,height,x,y,language] of [[390,844,-1,0,0],[844,390,1,0,2],[568,320,0,1,1],[1200,850,0,-1,0],[1200,850,0,0,0],[844,390,1,-1,1]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','townPlaza.css','frontierCombat.css','frontierParameters.css','cityField.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});

  const biome=await p.evaluate(([x,y,lang])=>{window.reset(x,y);window.locale(lang);return x+','+y},[x,y,language]);
  await p.locator('[data-map-city]').tap();
  const map=p.locator('[data-city-position="0,0"]');await map.waitFor();
  const region=await map.getAttribute('data-city-biome');
  const assertArt=async()=>{
   const proof=await p.evaluate(async()=>{
    const links=[...new Set([...document.querySelectorAll('[data-city-prop] image')].map(e=>e.getAttribute('href')))];
    const loaded=await Promise.all(links.map(async href=>{const image=new Image();image.src=href;try{await image.decode();return [href,image.naturalWidth,image.naturalHeight]}catch{return [href,0,0]}}));
    const wall=[...new Set([...document.querySelectorAll('[data-city-wall]')].map(e=>e.dataset.cityWall))];const roof=[...new Set([...document.querySelectorAll('[data-city-roof]')].map(e=>e.dataset.cityRoof))];
    const floor=[...new Set([...document.querySelectorAll('[data-city-floor]')].map(e=>e.dataset.cityFloor))];
    return {loaded,wall,roof,floor};
   });
   assert(proof.loaded.length>=3,JSON.stringify(proof));assert(proof.loaded.every(([,w,h])=>w>=32&&h>=32),JSON.stringify(proof));
   assert(proof.wall.length>=2);assert(proof.roof.length>=2);assert(proof.floor.length>=2);return proof;
  };
  await p.locator('[data-city-overview]').tap();
  const proof=await assertArt();
  const facilities=p.locator('[data-city-district] [data-facility-art] image');
  assert.equal(await facilities.count(),4);
  await facilities.evaluateAll(images=>Promise.all(images.map(async el=>{
   const img=new Image();img.src=el.href.baseVal;await img.decode();
   if(img.naturalWidth!==512||img.naturalHeight!==512)throw Error(img.src);
  })));
  if(shots)await p.screenshot({path:shots+'/architecture-overview-'+region+'-'+width+'x'+height+'.png'});
  await p.locator('[data-city-overview]').tap();
  const routes=await p.evaluate(()=>window.cityProof());assert(routes.every(r=>r.path.length>0));
  const selected=routes.find(a=>a.id==='site-2');await p.locator('[data-city-guide]').selectOption(selected.id);
  const dataBefore=await p.evaluate(()=>window.data());
  if(shots)await p.screenshot({path:shots+'/architecture-city-'+region+'-'+width+'x'+height+'.png'});
  const headings=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
  for(let i=1;i<selected.path.length;i++){
   const a=selected.path[i-1],b=selected.path[i],dx=b.x-a.x,dy=b.y-a.y;
   await p.keyboard.press(headings[dy<0?0:dx>0?1:dy>0?2:3]);
   await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();
  }
  assert.equal(await p.locator('[data-city-route]').getAttribute('data-city-route'),'0');
  assert.deepEqual(await p.evaluate(()=>window.data()),dataBefore,'moving in the city mutated saved Adventure');
  if(shots)await p.screenshot({path:shots+'/architecture-district-'+region+'-'+width+'x'+height+'.png'});
  assert(!errors.length,errors.join(' '));await p.close();
  console.log(region,width,height,'model districts',routes.length,'decoded',proof.loaded.length,proof.floor,proof.wall,proof.roof);
 }
}finally{await browser.close();}
