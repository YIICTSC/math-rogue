import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {FrontierGraphicsProvider} from './graphicsQuality';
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
let s,key=0;function render(){root.render(<FrontierGraphicsProvider key={key}><WorldMap state={s} t={t} send={send}/></FrontierGraphicsProvider>);}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('runtime save');render();return true}
window.reset=(x=0,y=0)=>{clear();s=fresh(x,y);s.goods[FREIGHT_REGIONS[townAt(s.location).biome].good]=5;s.goods.fieldKit=2;s.goods.ration=2;s.goods.lantern=2;s.frontier.liquids.water=2;s.hp-=8;s.focus-=3;s.fatigue=4;key++;saveAdventure(s,null);render()};
window.locale=l=>{lang=l;render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.data=()=>({record:freightRecord(s),site:freightOffer(s),location:addressKey(s.location),goods:s.goods,time:s.time,gold:s.gold});
window.guidePath=(a,b)=>{const map=landscape(townAt(s.location).biome,s.location.x,s.location.y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(m=>m.cell):[]);return surfaceTrailPath(map,a,b,blocked)};
window.points=(cells)=>cells.map(c=>{const p=fieldPoint(c);return p.x+','+p.y}).join(' ');
window.gate=()=>worldCell(2,-10);window.neighbors=neighbors;
window.reset();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});



// Headless Chromium, measured renderer/JS only. It is not a physical low-end
// device or real-world FPS certification. Repeated real UI clicks on an ordinary
// unlocked trail keep the map/save unchanged while exercising rendering.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const metrics=async session=>Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(v=>[v.name,v.value]));
const q=(a,p)=>{const sorted=[...a].sort((a,b)=>a-b);return Math.round(sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))]*10)/10;};
try{
 const quality=process.env.FRONTIER_PERF_QUALITY??'standard';assert(['low','standard','high'].includes(quality));
 for(const [width,height,x,y,language,rate] of [[568,320,0,1,1,4],[1200,850,0,-1,0,1]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:''});});
  const session=await p.context().newCDPSession(p);
  await session.send('Performance.enable');await session.send('Emulation.setCPUThrottlingRate',{rate});
  await p.goto('http://localhost/');await p.evaluate(q=>localStorage.setItem('learning-rogue:frontier:graphics-quality:v1',q),quality);
  for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  await p.evaluate(([x,y,lang])=>{window.reset(x,y);window.locale(lang)},[x,y,language]);await p.locator('[data-enter-trail]').tap();
  const trail=p.locator('[data-trail]');await trail.waitFor();
  assert.equal(await p.locator('[data-trail-materials]').getAttribute('data-render-quality'),quality);
  await p.addStyleTag({content:'.sa-main{margin-top:'+ (height<541?104:94)+'px;margin-bottom:36px}'});
  const before=await p.evaluate(()=>window.data());
  const initialBox=await trail.boundingBox();assert(initialBox&&initialBox.width>140&&initialBox.height>69);
  // Measure input to second animation frame. Separately sample all frame gaps
  // during sustained real input, removing startup/warm-up from the interval.
  await p.evaluate(()=>{window.perfProof={latency:[],frame:[],running:true};let last=performance.now();const sample=now=>{if(!window.perfProof.running)return;window.perfProof.frame.push(now-last);last=now;requestAnimationFrame(sample);};requestAnimationFrame(sample);
   document.addEventListener('click',e=>{if(!e.target.closest('[data-trail-move]'))return;const now=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>window.perfProof.latency.push(performance.now()-now)));},true);});
  const pair=async()=>{const start=Number(await trail.getAttribute('data-trail'));
   // Pick an actual legal step. Return to its exact origin via legal direction.
   const move=p.locator('[data-trail-move]:enabled').first(),dir=Number(await move.getAttribute('data-trail-move'));
   const destination=await p.evaluate(([a,d])=>window.neighbors(a)[d],[start,dir]);assert(destination!=null);
   await move.tap();await p.locator('[data-trail="'+destination+'"]').waitFor();
   const back=await p.evaluate(([a,b])=>window.neighbors(a).indexOf(b),[destination,start]);assert(back>=0 && back<4);
   const backButton=p.locator('[data-trail-move="'+back+'"]');assert(await backButton.isEnabled());await backButton.tap();await p.locator('[data-trail="'+start+'"]').waitFor();
  };
  // Warm up the renderer and then sample retained heap after explicit collection.
  for(let n=0;n<5;n++)await pair();await p.waitForTimeout(100);
  await session.send('HeapProfiler.collectGarbage');const baseline=await metrics(session);
  await p.evaluate(()=>{window.perfProof.latency.length=0;window.perfProof.frame.length=0});
  const count=Number(process.env.FRONTIER_PERF_PAIRS??60);assert(count>=10);
  const begin=Date.now();for(let n=0;n<count;n++)await pair();await p.waitForTimeout(100);
  const elapsed=(Date.now()-begin)/1000;
  const proof=await p.evaluate(()=>{window.perfProof.running=false;return window.perfProof;});
  await session.send('HeapProfiler.collectGarbage');const end=await metrics(session);
  assert.deepEqual(await p.evaluate(()=>window.data()),before,'movement changed saved game');
  assert.deepEqual(await trail.boundingBox(),initialBox,'long play displaced the board');
  assert(proof.latency.length>=count*2-2&&proof.frame.length>count,'input/frame samples missing');
  assert.deepEqual(errors,[]);
  const report={quality,width,height,cpuThrottling:rate,realMoves:count*2,elapsedSeconds:Math.round(elapsed*10)/10,inputTo2RafMs:{p50:q(proof.latency,.5),p95:q(proof.latency,.95),p99:q(proof.latency,.99)},rafGapMs:{p50:q(proof.frame,.5),p95:q(proof.frame,.95),p99:q(proof.frame,.99),samples:proof.frame.length},heapAfterGcMiB:[baseline.JSHeapUsedSize,end.JSHeapUsedSize].map(v=>Math.round(v/1048576*100)/100),rendererNodes:[baseline.Nodes,end.Nodes]};
  console.log('FRONTIER_PERF',JSON.stringify(report));if(shots)await p.screenshot({path:shots+'/frontier-perf-'+quality+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});
  await session.detach();await p.close();
 }
}finally{await browser.close()}
