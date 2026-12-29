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
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','townPlaza.css','frontierCombat.css','frontierParameters.css','cityField.css','cityInterior.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});

  const biome=await p.evaluate(([x,y,lang])=>{window.reset(x,y);window.locale(lang);return x+','+y},[x,y,language]);
  await p.locator('[data-map-city]').tap();
  const map=p.locator('[data-city-position="0,0"]');await map.waitFor();
  const region=await map.getAttribute('data-city-biome');
  let seen=0,checked=0;
  const inspect=async tag=>{
   const result=await p.evaluate(()=>{
    const box=el=>{const b=el.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}};
    const stage=box(document.querySelector('.sa-city-map-labels'));
    const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    const contained=(a,b)=>a.left>=b.left-.5&&a.top>=b.top-.5&&a.right<=b.right+.5&&a.bottom<=b.bottom+.5;
    const labels=[...document.querySelectorAll('[data-city-label-visible=true]')];
    const controls=[...document.querySelectorAll('.sa-city-guide,.sa-city-controls>.sa-field-pad')].map(box);
    const problems=[],names=[];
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
    return {problems,names,selected:option.value,title:option.textContent,stage,labels:labels.length};
   });
   if(!tag.startsWith('step '))assert(result.labels>=1,'no visible annotation '+tag+' '+JSON.stringify(result));else assert.equal(result.selected,'site-2');assert.deepEqual(result.problems,[],tag+' '+JSON.stringify(result));
   seen+=result.labels;checked++;return result;
  };
  await inspect('initial');
  await p.locator('[data-city-overview]').tap();await inspect('overview');
  if(shots)await p.screenshot({path:shots+'/labels-overview-'+region+'-'+width+'x'+height+'-'+language+'.png'});
  await p.locator('[data-city-overview]').tap();
  const routes=await p.evaluate(()=>window.cityProof());assert(routes.every(r=>r.path.length>0));
  const selected=routes.find(a=>a.id==='site-2');await p.locator('[data-city-guide]').selectOption(selected.id);
  const dataBefore=await p.evaluate(()=>window.data());await inspect('guide selected');
  if(shots)await p.screenshot({path:shots+'/labels-city-'+region+'-'+width+'x'+height+'-'+language+'.png'});
  for(let i=1;i<selected.path.length;i++){
   const a=selected.path[i-1],b=selected.path[i],dx=b.x-a.x,dy=b.y-a.y,dir=dy<0?0:dx>0?1:dy>0?2:3;
   await p.locator('[data-city-step="'+dir+'"]').tap();await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();await inspect('step '+i);
  }
  assert.equal(await p.locator('[data-city-route]').getAttribute('data-city-route'),'0');
  const finish=await inspect('arrived');assert(finish.names.includes(selected.id),'arrived selected site must remain legible: '+JSON.stringify(finish));
  assert.equal(await p.locator('[data-city-map-label="'+selected.id+'"]').innerText(),finish.title);
  assert.deepEqual(await p.evaluate(()=>window.data()),dataBefore,'moving in city must not change saved Adventure');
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
  if(await enter.isEnabled()){await enter.tap();await p.locator('[data-city-interior]').waitFor();if(shots)await p.screenshot({path:shots+'/labels-entered-'+region+'-'+width+'x'+height+'-'+language+'.png'});}
  assert(!errors.length,errors.join(' '));await p.close();
  console.log('PASS real city labels and HUD',region,width,height,language,'steps',selected.path.length-1,'views',checked,'labels',seen);
 }
}finally{await browser.close();}
