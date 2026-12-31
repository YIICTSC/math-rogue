import {selectInteriorActor} from './frontier-interior-camera-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {loadAdventures} from './src/mini-games/school-trpg/adventure/save';
import {adventureTransition as play} from './src/mini-games/school-trpg/adventure/engine';
import {startAdventure,defaultCharacter} from './src/mini-games/school-trpg/adventure/state';
import {saveAdventure} from './src/mini-games/school-trpg/adventure/save';
import {correspondenceDestinations,correspondenceGood} from './src/mini-games/school-trpg/adventure/residentCorrespondence';
import {addressKey,atOffset,residentsAt,dayAt,ENTRY_CELL,neighbor,floorKey,townAt} from './src/mini-games/school-trpg/adventure/world';
import {audioService} from './src/services/audioService';

import {fieldFloor,terrainAt} from './src/mini-games/school-trpg/adventure/frontierWorld';
import {revisitBranches,revisitOptions,revisitRecord,revisitSample} from './src/mini-games/school-trpg/adventure/dungeonRevisit';
import {cropPlan,cropYield} from './src/mini-games/school-trpg/adventure/crops';
import {cityLayout,cityRoute} from './src/mini-games/school-trpg/adventure/cityLayout';
import {marketPrice} from './src/mini-games/school-trpg/adventure/life';
import {seasonAt,SEASONS} from './src/mini-games/school-trpg/adventure/journeyContent';
import {dailyPracticeBonusReady} from './src/mini-games/school-trpg/adventure/lifePractice';
import {guestView} from './src/mini-games/school-trpg/adventure/marketGuests';
import {startOneBlock,saveOneBlock,ONE_BLOCK_KEY} from './src/mini-games/school-trpg/adventure/oneBlockState';
const check=(n,m)=>{if(!n)throw Error(m)};
function step(s,a){const n=play(s,a);check(n!==s,'fixture operation '+JSON.stringify(a));return n}
function choose(s){
 const floor=fieldFloor(s),version=s.floors[floorKey(s.location,s.delve.floor)]?.layoutVersion,paths=new Map([[ENTRY_CELL,[]]]),queue=[ENTRY_CELL];
 for(const cell of queue)for(let d=0;d<4;d++){const n=neighbor(cell,d);if(!floor.open.has(n)||floor.features[n]||paths.has(n))continue;const path=[...paths.get(cell),n];if(path.length<=5){paths.set(n,path);queue.push(n)}}
 const branchesAt=cell=>revisitBranches(s.location,s.delve.floor,cell,[...floor.open],version).filter(q=>terrainAt(s,q.target,s.delve.floor)==='floor');
 const opts=[...paths].filter(([cell,path])=>path.length&&terrainAt(s,cell,s.delve.floor)==='floor'&&branchesAt(cell).length>=2).sort((a,b)=>a[1].length-b[1].length);
 if(!opts.length)return null;const [source,path]=opts[0],branches=branchesAt(source).slice(0,2);
 return {source,path,branches,prepare:[...path,...branches.flatMap(q=>[q.target,source])]};
}
window.seed=seasonal=>{
 const character={...defaultCharacter(),name:'Aoi',calling:'envoy',deathRule:'return-town'};
 let s=startAdventure(character,'long-life-journey',false);const from=s.location,source=residentsAt(from).find(r=>r.role==='host');
 const key=addressKey(from);s.frontier.rules.weather=false;s.gold=180;
 for(const g of Object.keys(s.goods))s.goods[g]=40;
 s.goods.vegetable=0;
 // Form the garden with genuine build actions before the scenario starts.
 s.workshop[key]={level:2,planted:[]};
 for(const [cell,piece] of [[0,10000040],[7,10000140],[8,10000140],[12,10000076],[14,10000060],[17,10000068],[19,10000052],[10,10000056]]) s=step(s,{type:'plot',cell,piece});
 for(const direction of [1,0,2,3]){
  const target=atOffset(from,direction);
  if(correspondenceGood(target)===correspondenceGood(from))continue;
  const visited=step(step(s,{type:'travel',direction}),{type:'travel',direction:(direction+2)%4});
  const route=correspondenceDestinations(visited,source).find(q=>addressKey(q.target)===addressKey(target));if(!route)continue;s=visited;
  s=step(s,{type:'social',verb:'talk',id:source.id});s=step(s,{type:'social',verb:'gift',id:source.id});
  check(s.friends[source.id]?.trust>=3,'known resident trust');
  const preview=step(s,{type:'enter',layoutVersion:2}),choice=choose(preview);check(choice,'fixture has real physical revisit branch');
  if(seasonal){s.time=390;s.lastMealAt=390;s.frontier.hydration=390;s.gold=120;}
  check(saveAdventure(s,null)==='saved','old format starting save');
  const island=startOneBlock(character,'long-life-independent-island');check(island&&saveOneBlock(island,null)==='saved','independent island save');
  return {direction,from,target,source:source.id,recipient:route.recipient.id,cost:route.cost,reward:route.reward,key,choice,islandRaw:localStorage.getItem(ONE_BLOCK_KEY)};
 }
 throw Error('no neighbor');
};
window.inspect=()=>{const s=loadAdventures()[0];return {s,crop:s.workshop[addressKey(s.homeGate)]?.crops?.find(c=>c.kind==='vegetable'),seed:s.workshop[addressKey(s.homeGate)]?.seedBank?.vegetable,options:s.delve?revisitOptions(s):null,choice:s.delve?choose(s):null,record:s.floors[floorKey(s.homeGate,1)]?.revisit,plan:s.workshop[addressKey(s.homeGate)]&&cropPlan(s,s.workshop[addressKey(s.homeGate)],'vegetable'),sample:revisitSample(s),islandRaw:localStorage.getItem(ONE_BLOCK_KEY)}};
window.economy=()=>{
 const s=loadAdventures()[0];
 return {biome:townAt(s.location).biome,guest:guestView(s,marketPrice),cropYield:s.workshop[addressKey(s.homeGate)]?.crops?.find(c=>c.kind==='vegetable')?cropYield(s.workshop[addressKey(s.homeGate)].crops.find(c=>c.kind==='vegetable'))+Number(dailyPracticeBonusReady(s,'farmer')):null,
  vegetableSell:marketPrice(s,'vegetable',true),vegetableBuy:marketPrice(s,'vegetable',false),seedBuy:marketPrice(s,'seed',false),season:SEASONS.indexOf(seasonAt(s.time))};
};
window.cityMarketRoute=from=>{const s=loadAdventures()[0],map=cityLayout(s.location);return cityRoute(map,from,map.sites.find(v=>v.id==='market').door)};
window.direction=n=>{const s=loadAdventures()[0];return [0,1,2,3].find(d=>neighbor(s.delve.cell,d)===n)};
window.mount=()=>{audioService.setVoiceVolume(0);createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="ENGLISH" onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
// Serve the full real entry bundle without repeatedly transferring the large JS
// source as a Playwright protocol payload. Each browser context has independent
// localStorage; only static project assets and the two compiled files are served.
const origin='http://127.0.0.1';
const csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public, max-age=3600','Content-Security-Policy':csp});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test-journey.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test-journey.js"></script><script>window.mount()</script>');
 if(path==='/test-journey.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/test-journey.css')return send('text/css; charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'};
 const type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){
  res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size,'Cache-Control':'public, max-age=3600'});
  createReadStream(file).pipe(res);return;
 }
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});


try{
 for(const [width,height] of [[1200,850],[390,844]].filter(([w])=>!process.env.WIDTH||process.env.WIDTH===String(w))){
 const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
 const errors=[];
 const openPage=async()=>{const p=await context.newPage();p.setDefaultTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>console.log('renderer crash',width));return p};
 let p=await openPage();
 const mount=()=>p.goto(url,{waitUntil:'domcontentloaded'});const read=()=>p.evaluate(()=>window.inspect());const saved=async()=>(await read()).s;
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 let ledger=null;
 const tap=async item=>{const b=typeof item==='string'?p.locator(item):item;const pre=ledger&&await saved(),label=ledger&&(await b.evaluate(el=>el.textContent??'')).slice(0,160);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled());width<1200?await b.tap():await b.click();
  if(pre){const post=await saved();if(post.revision!==pre.revision){const goods=Object.fromEntries(Object.keys(post.goods).filter(k=>post.goods[k]!==pre.goods[k]).map(k=>[k,post.goods[k]-pre.goods[k]]));assert.equal(post.revision,pre.revision+1,'one accepted action per tap');ledger.push({label,revision:post.revision,time:post.time,dt:post.time-pre.time,location:post.location,gold:post.gold-pre.gold,goods});}}};
 const click=name=>tap(btn(name));const day=s=>Math.floor(s.time/24)+1;
 let restores=0;const restore=async()=>{const pre=await read();await click('Title');await p.close();p=await openPage();await mount();await click(/^Continue/);assert.deepEqual(await read(),pre,'exact full save after title restore');restores++};
 const people=async id=>{await click('People');await click('Residents');await p.locator('.sa-resident-picker select').selectOption(id)};
 const home=async()=>{await click('Town life');await click('Home')};
 const garden=async()=>{await home();const panel=p.locator('[data-crop-panel]');if(!await panel.evaluate(el=>el.open))await tap(panel.locator(':scope > summary'));};
 const travel=async d=>{await click('Map');if(await p.locator('[data-leave-trail]').isVisible())await tap('[data-leave-trail]');await click('Roads and notes');await click(new RegExp('^'+['North','East','South','West'][d]+' · '));if(await p.locator('[data-leave-trail]').isVisible())await tap('[data-leave-trail]')};
 const wait=async goal=>{let n=0;while((await saved()).time<goal){assert(n++<80,'bounded clock');const s=await saved();await click('Town life');if(s.time-s.lastMealAt>=14){await click('Meals');const meal=btn(/^Get a hot meal at the inn/);if(await meal.isEnabled()){await tap(meal);continue}}await click('Home');const now=await saved();if(goal-now.time>=8){const sleep=btn('Sleep at home');if(await sleep.isVisible()&&await sleep.isEnabled())await tap(sleep);else await click('Wait eight hours')}else if(goal-now.time>=2)await click(/^Rest on a bench/);else await click('Wait one hour (no recovery)');assert((await saved()).hp>0,'alive after ordinary wait') }};
 const enter=async()=>{await click('Explore');const town=btn('Town activities');if(await town.isVisible())await tap(town);await click('Enter the ruins');await p.locator('.sa-delve[data-mode="explore"]').waitFor()};
 const move=async targets=>{for(const cell of targets){const d=await p.evaluate(c=>window.direction(c),cell);assert.notEqual(d,undefined);await tap(['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'][d]);assert.equal((await saved()).delve.cell,cell)}};
 const menu=async()=>click('Explore options');const close=async()=>tap(p.locator('.sa-screen-dialog button').first());
 const shot=async(name,selector)=>{if(shots){if(selector)await p.locator(selector).scrollIntoViewIfNeeded();await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:82})}};
 const sameIsland=async plan=>assert.equal((await read()).islandRaw,plan.islandRaw,'independent island bytes unchanged');
 await mount();await btn('New character').waitFor();const plan=await p.evaluate(seasonal=>window.seed(seasonal),process.env.FRONTIER_SEASON_LONG==='1');const start=await read();assert(!start.crop&&!start.record&&!start.s.residentCorrespondence);
 await mount();await click(/^Continue/);assert.deepEqual(await read(),start);
 // Independent seasonal clock chapter with the same real entry and save restoration.
 if(process.env.FRONTIER_SEASON_LONG==='1'){
  const initial=start, seasons=[], crops=[], prices=[], wages=[];
  ledger=[];
  const eco=()=>p.evaluate(()=>window.economy());
  const buyRoot=async expectedSeason=>{
   await click('Town life');await click('Market');
   const before=await saved(),m=await eco(),button=p.locator('[data-good="vegetable"]').getByRole('button',{name:/^Buy/});
   assert.equal(m.season,expectedSeason);
   const price=Number((await button.innerText()).match(/(\d+) G/)[1]);assert.equal(price,m.vegetableBuy);
   await tap(button);const after=await saved();assert.equal(after.gold,before.gold-price);assert.equal(after.goods.vegetable,before.goods.vegetable+1);assert.equal(after.counters.trades,before.counters.trades+1);
   prices.push({season:expectedSeason,at:before.time,price});return price;
  };
  const fund=async target=>{
   for(let i=0;(await saved()).gold<target;i++){
    assert(i<30,'bounded real wage funding');let s=await saved();await click('Town life');
    if(s.time-s.lastMealAt>=12){await click('Meals');await click(/^Get a hot meal at the inn/);s=await saved();}
    if(s.hp<8||s.time-s.frontier.hydration>=18){await home();const sleep=btn('Sleep at home');if(await sleep.isVisible()&&await sleep.isEnabled())await tap(sleep);else await click(/^Stay at the inn/);s=await saved();}
    await click('Town life');await click('Work');await click(/^Work a shift/);
    const a=await saved();assert.equal(a.counters.jobs,s.counters.jobs+1);assert(a.gold>s.gold);wages.push(a.gold-s.gold);
   }
  };
  const inspectSeason=async (number,name)=>{
   await garden();const q=await eco();assert.equal(q.season,number);assert(await p.locator('[data-crop-panel]').getByText(name,{exact:true}).isVisible());seasons.push({season:number,time:(await saved()).time});await shot('season-'+number,'[data-crop-panel]');
  };
  const sow=async (expectedHours)=>{
   await garden();const before=await read(),button=p.locator('[data-crop-sow=vegetable]');assert((await button.innerText()).includes(expectedHours+'h'));
   await tap(button);const q=await read();assert.equal(q.crop.started,before.s.time);assert.equal(q.crop.ready-q.crop.started,expectedHours);assert.equal(q.s.goods.seed,before.s.goods.seed-1);assert.equal(q.crop.protected,undefined);
   await tap('[data-crop-water="'+q.crop.started+'"]');const watered=await read();assert(watered.crop.watered);return watered.crop;
  };
  const harvest=async c=>{
   await wait(c.ready);await garden();const q=await read(),expected=(await eco()).cropYield;assert.deepEqual(q.crop,c,'sowing conditions persist across season and reload');
   await tap('[data-crop-harvest="'+c.started+'"]');const after=await read();
   assert.equal(after.s.goods.vegetable,q.s.goods.vegetable+expected);assert.equal(after.s.counters.harvests,q.s.counters.harvests+1);assert.equal(after.crop,undefined);
   crops.push({start:c.started,ready:c.ready,harvestAt:after.s.time,qty:expected});await restore();
  };
  assert.equal((await eco()).season,2);assert.deepEqual(initial.s.location,plan.from);
  // Earn funds with actual UI wages before advancing a longer clock.
  await fund(170);assert((await saved()).time<494,'funding fits autumn');
  await wait(494);await inspectSeason(2,'Harvest market week');
  const autumn=await buyRoot(2);
  // 30h autumn crop planted near the boundary: after frost begins it keeps
  // the sowing season duration and harvest advantage, not the current season.
  const autumnCrop=await sow(30);assert(autumnCrop.started<504&&autumnCrop.ready>504);
  await wait(504);await inspectSeason(3,'Week of frost');assert.deepEqual((await read()).crop,autumnCrop);await restore();
  const frost=await buyRoot(3);assert(frost>autumn,'food quote rises from harvest to frost despite daily variation');
  await harvest(autumnCrop);
  const frostCrop=await sow(38);await harvest(frostCrop);
  // Grown frost crop also crosses into spring; maturity and yield are fixed.
  await fund(100);assert((await saved()).time<660,'funding fits frost week');
  await wait(660);const lateFrost=await sow(38);assert(lateFrost.started<672&&lateFrost.ready>672);
  await wait(672);await inspectSeason(0,'Week of sprouts');assert.deepEqual((await read()).crop,lateFrost);await restore();
  const spring=await buyRoot(0);assert(spring<=frost,'spring no longer has frost surcharge');
  await harvest(lateFrost);
  const springCrop=await sow(28);await harvest(springCrop);
  const end=await read();assert(end.s.time-initial.s.time>=14*24);assert.deepEqual(end.s.residentCorrespondence,initial.s.residentCorrespondence);assert.deepEqual(end.record,initial.record);assert.deepEqual(end.s.friends,initial.s.friends);assert.equal(end.s.defeats,initial.s.defeats);assert.equal(end.crop,undefined);assert.equal(end.seed,undefined);
  assert.equal(end.s.gold,initial.s.gold+ledger.reduce((n,e)=>n+e.gold,0));for(const key of Object.keys(end.s.goods))assert.equal(end.s.goods[key],initial.s.goods[key]+ledger.reduce((n,e)=>n+(e.goods[key]??0),0),key+' seasonal ledger exact');
  assert.equal(end.s.time,initial.s.time+ledger.reduce((n,e)=>n+e.dt,0));assert.equal(end.s.revision,initial.s.revision+ledger.length);await sameIsland(plan);
  const result={width,height,elapsedHours:end.s.time-initial.s.time,actions:ledger.length,seasons,crops,prices,wages,initialGold:initial.s.gold,finalGold:end.s.gold,ledger};
  if(shots)await writeFile(shots+'/season-ledger-'+width+'.json',JSON.stringify(result,null,2)+'\n');
  console.log('PASS continuous season-cycle economy',JSON.stringify({...result,ledger:undefined}));ledger=null;
  await restore();await sameIsland(plan);
  assert.deepEqual(errors,[]);console.log('PASS seasonal save restores',restores);await context.close();continue;
 }
 // Sow and tend the first crop, accept a new letter while it grows.
 await garden();await tap('[data-crop-sow=vegetable]');const ordinary=(await read()).crop;assert(ordinary);await tap('[data-crop-water="'+ordinary.started+'"]');assert((await read()).crop.watered);
 await people(plan.source);await p.locator('[data-letter-target]').selectOption(JSON.stringify([plan.target.world,plan.target.x,plan.target.y]));
 const beforeLetter=await read();await tap('[data-letter-accept]');const active=await read();assert.equal(active.s.goods[plan.cost],beforeLetter.s.goods[plan.cost]-1);assert.deepEqual(active.crop,beforeLetter.crop);assert.equal(active.s.gold,beforeLetter.s.gold);
 await restore();await sameIsland(plan);
 // While the seal and crop are both active, physically explore a junction.
 await enter();const chosen=(await read()).choice;assert(chosen);await move(chosen.prepare);const q=(await read()).options.find(o=>o.mode==='sample');assert(q&&q.ready);
 await menu();const beforePlan=await read();await tap('[data-revisit-mode=sample]');const marked=await read();assert.equal(marked.record.target,q.target);assert.equal(marked.record.source,chosen.source);if(q.cost)assert.equal(marked.s.goods[q.cost],beforePlan.s.goods[q.cost]-1);assert.deepEqual(marked.crop,active.crop);assert.deepEqual(marked.s.residentCorrespondence,active.s.residentCorrespondence);await shot('all-three-pending','[data-dungeon-revisit]');await close();
 await restore();await click('Return to town');const departed=await read();assert.notEqual(departed.record.departedAt,undefined);
 await travel(plan.direction);assert.deepEqual((await saved()).location,plan.target);
 const needed=day({time:active.s.residentCorrespondence.active.acceptedAt})*24+8;
 if((await saved()).time<needed)await wait(needed);
 // If the arrival is outside the host's shift, use tomorrow morning.
 await people(plan.recipient);const out=p.locator('[data-letter-hand=letter]');if(!await out.isEnabled()){await wait(day(await saved())*24+8);await people(plan.recipient)}
 const beforeDelivery=await read();await tap(out);const delivered=await read();assert.equal(delivered.s.friends[plan.recipient].trust,(beforeDelivery.s.friends[plan.recipient]?.trust??0)+1);assert.deepEqual(delivered.crop,marked.crop);assert.deepEqual(delivered.record,departed.record);assert.deepEqual(delivered.s.goods,beforeDelivery.s.goods);
 await restore();await sameIsland(plan);
 await travel((plan.direction+2)%4);assert.deepEqual((await saved()).location,plan.from);await wait(day(delivered.s)*24+8);await people(plan.source);const beforeReply=await read();await tap('[data-letter-hand=reply]');const returned=await read();assert.equal(returned.s.residentCorrespondence.completed,1);assert.equal(returned.s.goods[plan.reward],beforeReply.s.goods[plan.reward]+1);assert.deepEqual(returned.record,departed.record);assert.deepEqual(returned.crop,marked.crop);
 // The crop has ripened during the journey. Save the chosen seed and plant it.
 await garden();let ripe=await read();if(ripe.s.time<ripe.crop.ready){await wait(ripe.crop.ready);await garden();ripe=await read()}
 await tap('[data-crop-selection-id="'+ripe.crop.started+'"][data-crop-select=early]');const selected=await read();assert.equal(selected.seed.trait,'early');assert(selected.s.goods.vegetable>=1);assert.equal(selected.s.goods.seed,ripe.s.goods.seed);assert.deepEqual(selected.record,departed.record);assert.deepEqual(selected.s.residentCorrespondence,returned.s.residentCorrespondence);await shot('seed-bank-after-reply','[data-seed-bank]');
 await restore();await garden();const expected=(await read()).plan;await tap('[data-crop-selected-sow=vegetable]');const next=await read();assert.equal(next.crop.ready,expected.ready-4);assert.equal(next.s.goods.seed,selected.s.goods.seed);assert.equal(next.seed,undefined);await tap('[data-crop-water="'+next.crop.started+'"]');
 // Follow the exact promised underground edge while the second generation grows.
 await enter();await move(chosen.path);const prior=await read();assert.deepEqual(prior.record,departed.record);await move([q.target]);const claimed=await read();assert.notEqual(claimed.record.claimedAt,undefined);assert.equal(claimed.s.goods[claimed.sample],prior.s.goods[claimed.sample]+1);assert.equal(claimed.s.residentCorrespondence.completed,1);assert.equal(claimed.crop.started,next.crop.started);await move([chosen.source,q.target]);const repeat=await read();assert.deepEqual(repeat.record,claimed.record);assert.equal(repeat.s.goods[claimed.sample],claimed.s.goods[claimed.sample]);await shot('survey-claimed');await restore();await click('Return to town');
 // Let the second generation mature and keep playing through at least day 8.
 await wait(Math.max(next.crop.ready,start.s.time+7*24));await garden();const ready=await read();assert(ready.s.time>=ready.crop.ready);assert.equal(ready.crop.selection.trait,'early');await tap('[data-crop-harvest="'+ready.crop.started+'"]');let end=await read();assert(day(end.s)-day(start.s)>=7);assert(end.s.time-start.s.time>=7*24);assert.equal(end.crop,undefined);assert.equal(end.s.residentCorrespondence.completed,1);assert.deepEqual(end.record,claimed.record);assert(end.s.goods.vegetable>selected.s.goods.vegetable);await restore();await sameIsland(plan);await garden();await shot('day-eight-farm','[data-crop-panel]');
 // Optional two-week economy continuation; all W109 assertions above remain.
 let extendedRestores=0;
 if(process.env.FRONTIER_ECONOMY_LONG==='1'){
  const weekOne=end, visits=[], sales=[], sowings=[], harvests=[];
  console.log('economy initial',width,weekOne.s.time,weekOne.s.location,weekOne.s.gold,weekOne.s.goods.seed,weekOne.s.goods.vegetable);
  ledger=[];
  const economy=()=>p.evaluate(()=>window.economy());
  const nextMorning=async()=>{await wait(day(await saved())*24+9);assert.equal((await saved()).time%24,9)};
  const market=async()=>{await click('Town life');await click('Market')};
  const trade=async(good,sell)=>{
   await market();const button=p.locator('[data-good="'+good+'"]').getByRole('button',{name:sell?/^Sell/:/^Buy/});
   const quote=Number((await button.innerText()).match(/(\d+) G/)[1]),before=await saved(),model=await economy();
   assert.equal(quote,sell?model.vegetableSell:model.seedBuy);assert(await button.isEnabled());
   await tap(button);const after=await saved();assert.equal(after.gold,before.gold+(sell?quote:-quote));assert.equal(after.goods[good],before.goods[good]+(sell?-1:1));assert.equal(after.counters.trades,before.counters.trades+1);
   sales.push({good,sell,quote,location:before.location,time:before.time});
  };
  const guestVisit=async loc=>{
   assert.deepEqual((await saved()).location,loc);
   await nextMorning();await click('Map');
   if(await p.locator('[data-map-city]').isVisible())await tap('[data-map-city]');
   const city=p.locator('[data-city-position]');await city.waitFor();
   const [x,y]=(await city.getAttribute('data-city-position')).split(',').map(Number),path=await p.evaluate(pos=>window.cityMarketRoute(pos),{x,y});assert(path.length);
   await p.locator('[data-city-guide]').selectOption('market');
   for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await tap('[data-city-step="'+d+'"]');await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
   const entry=p.locator('[data-city-enter][data-city-venue=market]');assert(await entry.isEnabled());await tap(entry);
   await p.locator('[data-city-interior=market]').waitFor();
   const guest=(await economy()).guest;assert(guest&&guest.canTalk&&guest.canTrade);const actor=p.locator('[data-market-guest-actor=true]');assert.equal(await actor.getAttribute('data-interior-resident'),guest.guest.id);
   await selectInteriorActor(p,actor,tap);const panel=p.locator('[data-market-guest]');await panel.waitFor();assert.equal(await panel.getAttribute('data-market-guest'),guest.guest.id);
   const talk=panel.locator('[data-guest-talk]'),buy=panel.locator('[data-guest-trade]'),before=await saved();await tap(talk);const talked=await saved();
   assert.equal(talked.time,before.time+1);assert.equal(talked.gold,before.gold);assert.deepEqual(talked.goods,before.goods);assert.equal(talked.guestContacts[guest.guest.id].talks,(before.guestContacts?.[guest.guest.id]?.talks??0)+1);assert(await talk.isDisabled());
   const quote=(await economy()).guest;await tap(buy);const purchased=await saved();assert.equal(purchased.gold,talked.gold-quote.price);assert.equal(purchased.goods[quote.guest.good],talked.goods[quote.guest.good]+1);assert.equal(purchased.guestContacts[guest.guest.id].trades,(talked.guestContacts[guest.guest.id]?.trades??0)+1);assert(await buy.isDisabled());
   assert.deepEqual(purchased.friends,talked.friends);visits.push({id:guest.guest.id,biome:(await economy()).biome,quote:quote.price,good:guest.guest.good,location:loc,time:purchased.time});
   await shot('physical-guest-'+visits.length);await tap('[data-interior-exit]');await restore();extendedRestores++;
  };
  const sow=async selected=>{
   await garden();const pre=await read(),plan=pre.plan;const sel=selected?'[data-crop-selected-sow=vegetable]':'[data-crop-sow=vegetable]';await tap(sel);const after=await read();
   assert.equal(after.s.goods.seed,pre.s.goods.seed-Number(!selected));
   if(selected){assert.equal(pre.seed.trait,'abundant');assert.equal(after.crop.selection.source,pre.seed.source);assert.equal(after.seed,undefined);assert.equal(after.crop.ready,plan.ready);}
   sowings.push(after.crop);await tap('[data-crop-water="'+after.crop.started+'"]');assert((await read()).crop.watered);
  };
  const takeHarvest=async select=>{
   const planted=(await read()).crop;assert(planted);await wait(planted.ready);await garden();const pre=await read(),yieldExpected=(await economy()).cropYield;
   assert(pre.crop.watered&&pre.s.time>=pre.crop.ready);const row=p.locator('[data-crop-record="'+pre.crop.started+'"]');
   await tap(select?row.locator('[data-crop-select=abundant]'):row.locator('[data-crop-harvest]'));const after=await read();const qty=after.s.goods.vegetable-pre.s.goods.vegetable;
   assert.equal(qty,yieldExpected-(select?2:0),'exact harvest after selection and first-harvest mastery');assert.equal(after.s.goods.seed,pre.s.goods.seed);assert.equal(after.s.counters.harvests,pre.s.counters.harvests+1);assert.equal(after.crop,undefined);assert.equal(await row.count(),0);
   if(select){assert.equal(after.seed.source,pre.crop.started);assert.equal(after.seed.trait,'abundant');}else assert.equal(after.seed,undefined);
   harvests.push({start:pre.crop.started,at:after.s.time,expected:yieldExpected,qty,trait:pre.crop.selection?.trait??null,selected:select});
   await shot('economy-harvest-'+harvests.length,'[data-crop-panel]');await restore();extendedRestores++;
  };
  // Next ordinary crop, then two consecutive selected generations. One root
  // sold in each town and a real neighboring-market seed purchase are part of
  // the cash/inventory ledger; no fixture writes happen during this chapter.
  await sow(false);await guestVisit(plan.from);await travel(plan.direction);
  assert.deepEqual((await saved()).location,plan.target);await guestVisit(plan.target);
  await trade('vegetable',true);await trade('seed',false);await restore();extendedRestores++;
  await travel((plan.direction+2)%4);assert.deepEqual((await saved()).location,plan.from);
  await takeHarvest(true);await sow(true);await takeHarvest(true);await sow(true);await takeHarvest(false);
  await trade('vegetable',true);
  await wait(Math.max((await saved()).time,start.s.time+14*24));await garden();end=await read();
  assert(end.s.time-start.s.time>=14*24);assert(day(end.s)-day(start.s)>=14);assert.equal(end.s.residentCorrespondence.completed,1);assert.deepEqual(end.record,claimed.record);
  assert.equal(visits.length,2);assert.notEqual(visits[0].id,visits[1].id);assert.notEqual(visits[0].biome,visits[1].biome,'two distinct biomes');assert.equal(sowings.length,3);assert.equal(harvests.length,3);assert.equal(harvests[1].trait,'abundant');assert.equal(harvests[2].trait,'abundant');
  assert.equal(end.s.gold,weekOne.s.gold+ledger.reduce((n,e)=>n+e.gold,0));for(const key of Object.keys(end.s.goods))assert.equal(end.s.goods[key],weekOne.s.goods[key]+ledger.reduce((n,e)=>n+(e.goods[key]??0),0),key+' exact second-week reconciliation');
  assert.equal(end.s.time,weekOne.s.time+ledger.reduce((n,e)=>n+e.dt,0));assert.equal(end.s.revision,weekOne.s.revision+ledger.length);assert.equal(end.crop,undefined);assert.equal(end.seed,undefined);
  const account={width,height,elapsedHours:end.s.time-start.s.time,weekTwoHours:end.s.time-weekOne.s.time,weekTwoActions:ledger.length,restores:extendedRestores,initialGold:weekOne.s.gold,finalGold:end.s.gold,visits,sales,harvests,ledger};
  if(shots)await writeFile(shots+'/economy-ledger-'+width+'.json',JSON.stringify(account,null,2)+'\n');
  console.log('PASS two-week economy',JSON.stringify({...account,ledger:undefined}));ledger=null;
  await restore();extendedRestores++;await sameIsland(plan);
 }
 // Reverse isolation proof: enter the independent island through the real
 // title, take one ordinary gathering action, then reopen the same adventure.
 const normalRaw=await p.evaluate(key=>localStorage.getItem(key),KEY);
 await click('Title');await tap('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
 await sameIsland(plan);await tap('[data-ob-action=gather]');const gathered=await read();
 const oldIsland=JSON.parse(plan.islandRaw),newIsland=JSON.parse(gathered.islandRaw);
 assert.equal(newIsland.revision,oldIsland.revision+1);assert.equal(newIsland.time,oldIsland.time+1);
 assert.equal(await p.evaluate(key=>localStorage.getItem(key),KEY),normalRaw);assert.deepEqual(gathered.s,end.s);
 await shot('independent-island-gather');await tap('[data-one-block] [data-gamepad-back]');await click(/^Continue/);
 assert.equal(await p.evaluate(key=>localStorage.getItem(key),KEY),normalRaw);assert.deepEqual(await read(),gathered);restores++;
 assert(restores===7+extendedRestores);assert.deepEqual(errors,[]);
 console.log('PASS integrated ordinary Frontier save',width,height,'days',day(start.s),day(end.s),'elapsedHours',end.s.time-start.s.time,'restores',restores,'revision',start.s.revision,end.s.revision,'letterDone',end.s.residentCorrespondence.completed,'revisitClaimed',end.record.claimedAt,'OneBlock bytes unchanged by adventure; real island gather changed only island');
 await context.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
