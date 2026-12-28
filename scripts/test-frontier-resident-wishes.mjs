import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PeoplePanel} from './Town';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure,maxHp,maxFocus} from './state';
import {residentWish,validResidentWish,wishReady} from './residentWishes';
import {residentRoutine,residentsAt,addressKey} from './world';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
const check=(b,m)=>{if(!b)throw Error(m)};
const make=(location={world:'bellreach',x:0,y:0})=>{const s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'wish-test');s.location=location;s.knownTowns[addressKey(location)]=location;return s;};
const setClock=(s,time)=>({...s,time,lastMealAt:time,frontier:{...s.frontier,hydration:time}});
const act=(s,id,operation)=>({type:'resident-wish',id,operation,revision:s.revision});
const hours=r=>Array.from({length:24},(_,h)=>h).filter(h=>residentRoutine(r,h).working);
const mealHour=r=>r.role==='reader'?19:12;
function ready(s,r){const h=hours(r)[0];for(let i=0;i<4;i++){s=setClock(s,24*i+h);s=play(s,{type:'social',id:r.id,verb:'talk'});}return s}
const addresses=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:'bellreach',x,y}));
for(const location of addresses)for(const r of residentsAt(location)){
 const id=r.id,w=residentWish(location,r);let s=setClock(make(location),hours(r)[0]);
 check(play(s,act(s,id,'promise'))===s,'locked initial');s=ready(s,r);
 check(wishReady(s.friends[id]),'unlocked via four actual talks');
 const old=s;let accepted=play(s,act(s,id,'promise'));
 check(accepted!==s&&accepted.friends[id].wish.acceptedAt===s.time&&accepted.time===s.time+1,'promise actual');
 check(play(accepted,act(accepted,id,'promise'))===accepted,'only one promise');
 check(play(accepted,{...act(accepted,id,'deliver'),revision:s.revision})===accepted,'stale quote denied');
 check(play(accepted,act(accepted,id+'x','deliver'))===accepted,'wrong resident denied');
 accepted=setClock(accepted,96+mealHour(r));
 check(play(accepted,act(accepted,id,'deliver'))===accepted,'meal hand delivery denied');
 accepted=setClock(accepted,120+hours(r)[0]);
 for(const [g,n] of w.costs)accepted.goods[g]=n;
 const missing={...accepted,goods:{...accepted.goods,[w.costs[0][0]]:0}};
 check(play(missing,act(missing,id,'deliver'))===missing,'insufficient stock unchanged');
 const away={...accepted,location:{...accepted.location,x:accepted.location.x+1}};
 check(play(away,act(away,id,'deliver'))===away,'actual home town required');
 check(saveAdventure(accepted,null)==='saved','save pending');
 accepted=loadAdventures().find(x=>x.id===accepted.id);
 check(accepted.friends[id].wish.completedAt===undefined,'pending restored');
 const done=play(accepted,act(accepted,id,'deliver'));
 check(done!==accepted&&done.friends[id].wish.completedAt===accepted.time&&done.friends[id].trust===Math.min(8,accepted.friends[id].trust+2),'exact trust and record');
 check(done.gold===accepted.gold&&w.costs.every(([g,n])=>done.goods[g]===accepted.goods[g]-n),'exact material use no gold');
 check(play(done,act(done,id,'deliver'))===done,'same day done no repeat');
 check(play(setClock(done,144+hours(r)[0]),act(setClock(done,144+hours(r)[0]),id,'deliver')).revision===done.revision,'new day no repeat');
 check(saveAdventure(done,accepted.revision)==='saved','save completed');
 const restored=loadAdventures().find(x=>x.id===done.id);
 check(restored.friends[id].wish.completedAt===accepted.time,'restore completed');
 const broken={...restored.friends[id],wish:{...restored.friends[id].wish,completedAt:restored.time+100}};
 check(!validResidentWish(broken,id,restored.knownTowns,restored.time),'future forged completion');
 check(!validResidentWish({...restored.friends[id],wish:{...restored.friends[id].wish,completedAt:restored.friends[id].wish.acceptedAt}},id,restored.knownTowns,restored.time),'inverted timestamps');
 check(!validResidentWish(restored.friends[id],id+'wrong',restored.knownTowns,restored.time),'forged resident id');
 const meal=setClock({...restored,hp:1,focus:1},144+mealHour(r));
 const visited=play(meal,{type:'social',id,verb:'talk'});
 check(visited.hp===1+w.hp&&visited.focus===1+w.focus,'real contextual recovery');
 check(play(visited,{type:'social',id,verb:'talk'})===visited,'daily recovery limited');
 const working=setClock({...visited,hp:1,focus:1},168+hours(r)[0]);
 const workTalk=play(working,{type:'social',id,verb:'talk'});
 check(workTalk.hp===1&&workTalk.focus===1,'work talk no recovery');
 check(validResidentWish(old.friends[id],id,old.knownTowns,old.time),'legacy unchanged');
 deleteAdventure(s.id);
}
const titles=new Set(addresses.flatMap(a=>residentsAt(a).map(r=>residentWish(a,r).title[0])));
check(titles.size===12,'12 regional wishes and 36 named residents');
let current=ready(make(),residentsAt(make().location)[0]),resident=residentsAt(current.location)[0];
current.goods.vegetable=2;current.goods.ration=0;current.goods.grain=3;current.goods.fish=3;
const root=createRoot(document.querySelector('main'));
const send=a=>{current=play(current,a);render()};
function render(){root.render(<PeoplePanel state={current} send={send} t={v=>v[0]}/>)}
window.model=()=>current;
window.craftMeal=()=>{const next=play(current,{type:'craft',recipe:'ration'});check(next!==current,'actual cooking');current=next;render()};
window.reload=()=>{const expected=loadAdventures().find(x=>x.id===current.id)?.revision??null;check(saveAdventure(current,expected)==='saved','ui save');current=loadAdventures().find(x=>x.id===current.id);render()};
window.shift=h=>{current=setClock(current,h);render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();});
  await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-wish-promise]').waitFor();
  const img=await p.locator('.sa-resident-portrait').evaluate(async el=>{const img=new Image();img.src=getComputedStyle(el).backgroundImage.slice(5,-2);await img.decode();return img.naturalWidth});
  assert.ok(img>0,'real portrait loaded');
  await p.locator('[data-wish-promise]').tap();
  await p.locator('[data-wish-deliver]').waitFor();
  assert.equal(await p.locator('[data-wish-deliver]').isDisabled(),true);
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-resident-wish]').screenshot({path:process.env.SHOTS+'/wish-pending-'+width+'.jpg',type:'jpeg'});}
  await p.evaluate(()=>window.craftMeal());
  await p.evaluate(()=>window.shift(104));
  await p.evaluate(()=>window.reload());
  // React's asynchronous render can still show the pre-craft disabled button
  // immediately after reload. Wait for the actual enabled DOM state, not a sleep.
  await p.waitForFunction(()=>document.querySelector('[data-wish-deliver]')?.disabled===false);
  assert.equal(await p.locator('[data-wish-deliver]').isDisabled(),false);
  await p.locator('[data-wish-deliver]').tap();
  await p.locator('[data-wish-complete]').waitFor();
  await p.evaluate(()=>window.reload());
  await p.locator('[data-wish-complete]').waitFor();
  assert.equal(await p.locator('[data-wish-deliver]').count(),0);
  if(process.env.SHOTS){await p.locator('[data-resident-wish]').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/wish-done-'+width+'.jpg',type:'jpeg'});}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
  await p.close();console.log('Resident wishes '+width+'x'+height+' passed');
 }
}finally{await browser.close();}
