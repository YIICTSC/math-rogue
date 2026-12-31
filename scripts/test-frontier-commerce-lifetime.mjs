import {selectInteriorActor} from './frontier-interior-camera-fixture.mjs';
import {chooseLegacyAutoCombat} from './frontier-legacy-save-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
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
import {cityLayout,cityRoute} from './src/mini-games/school-trpg/adventure/cityLayout';
import {residentsAt,addressKey,dayAt,townAt} from './src/mini-games/school-trpg/adventure/world';
import {shopOffer,shopPrice} from './src/mini-games/school-trpg/adventure/homeShop';
import {landmarkCell} from './src/mini-games/school-trpg/adventure/landmarks';
import {companionParameters} from './src/mini-games/school-trpg/adventure/party';
import {outpostStatus} from './src/mini-games/school-trpg/adventure/roadsideOutposts';
import {lodgingView} from './src/mini-games/school-trpg/adventure/homeLodging';
import {homeVisit} from './src/mini-games/school-trpg/adventure/homeVisits';
import {marketGuest} from './src/mini-games/school-trpg/adventure/marketGuests';
import {adventureTransition} from './src/mini-games/school-trpg/adventure/engine';
window.cityPath=(loc,from,id)=>{const map=cityLayout(loc);return cityRoute(map,from,map.sites.find(s=>s.id===id).door)};
window.actor=s=>residentsAt(s.location).find(p=>p.role==='host').id;
window.shopInfo=s=>shopOffer(s.location,s.time);
window.shopQuote=(s,good,tier)=>shopPrice(s.location,s.time,good,tier);
window.marker=landmarkCell;
window.partyHp=(s,id)=>companionParameters(s,id,s.friends[id].resident.role).max;
window.economyRead=s=>({biome:townAt(s.location).biome,outpost:outpostStatus(s),lodging:s.workshop[addressKey(s.location)]?lodgingView(s,s.workshop[addressKey(s.location)]):null,visit:s.workshop[addressKey(s.location)]?homeVisit(s,s.workshop[addressKey(s.location)],'guest'):null,guest:marketGuest(s)?.id});
window.waitModel=s=>{const stale=adventureTransition(s,{type:'town-wait-hour',revision:s.revision-1});const ok=adventureTransition(s,{type:'town-wait-hour',revision:s.revision});return {same:stale===s,time:ok.time,revision:ok.revision,fatigue:ok.fatigue,hp:ok.hp,focus:ok.focus,gold:ok.gold,goods:ok.goods}};
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="ENGLISH" onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}','process.env.NODE_ENV':'"production"',global:'globalThis'}});
// Production React, as used by the shipped Vite build, rather than esbuild's development default.
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
// Serve the full real entry bundle without repeatedly transferring the large JS
// source as a Playwright protocol payload. Each browser context has independent
// localStorage; only static project assets and the two compiled files are served.
const origin='http://127.0.0.1';
// Keep this offline harness self-contained without Playwright's routing API:
// interception disables the browser HTTP cache for every asset in this context.
// The server serves immutable test artifacts for its lifetime only.
const csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const assetHits=new Map();
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public, max-age=3600','Content-Security-Policy':csp});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test-journey.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test-journey.js"></script><script>window.mount()</script>');
 if(path==='/test-journey.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/test-journey.css')return send('text/css; charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'};
 const type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){
  assetHits.set(path,(assetHits.get(path)??0)+1);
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
for(const [width,height] of [[1200,850],[390,844]].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').map(Number).includes(w))){
 assetHits.clear();
 const context=await browser.newContext({viewport:{width,height},isMobile:width<1200,hasTouch:width<1200,reducedMotion:'no-preference'}),errors=[];
 // Reproducible ID only: the live entry, not the test, creates every saved
 // resource, location, friendship, room, or combat state. No legacy fixture.
 await context.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942'});
 let cdp;
 const snapshots=[];
 const newPage=async()=>{
  const page=await context.newPage();
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('crash',()=>console.error('commerce renderer crash',width,snapshots.at(-1)));
  const external=r=>!r.url().startsWith(url)&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:');
  page.on('request',r=>{if(external(r)&&r.url()!=='https://fonts.gstatic.com/s/kleeone/v13/LDIxapCLNRc6A8oT4q4A.ttf')errors.push('Unexpected external request: '+r.url())});
  page.on('response',r=>{if(external(r))errors.push('External response: '+r.url())});
  page.on('requestfailed',r=>{if(external(r))console.log('commerce offline asset blocked',r.url(),r.failure()?.errorText)});

  page.setDefaultTimeout(30000);
  cdp=await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  return page;
 };
 let p=await newPage();
 const save=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'});
 let actions=0;
 const snapshot=async name=>{
  const {metrics}=await cdp.send('Performance.getMetrics');
  const d=Object.fromEntries(metrics.map(({name,value})=>[name,value]));
  const counters=await cdp.send('Memory.getDOMCounters');
  const {revision,time,location}=await save();
  const sample={name,width,actions,revision,time,location,heapMiB:Math.round(d.JSHeapUsedSize/1048576),nodes:counters.nodes,documents:counters.documents,listeners:counters.jsEventListeners,taskSeconds:Number(d.TaskDuration.toFixed(2)),layoutCount:d.LayoutCount,recalcStylesCount:d.RecalcStyleCount,distinctAssets:assetHits.size,assetRequests:[...assetHits.values()].reduce((a,b)=>a+b,0)};
  snapshots.push(sample);console.log('commerce checkpoint',JSON.stringify(sample));
 };
 const click=async target=>{
  const a=typeof target==='string'||target instanceof RegExp?btn(target):target;
  try{await a.scrollIntoViewIfNeeded();if(width<1200)await a.tap();else await a.click();actions++}
  catch(error){console.error('commerce input failure',width,actions,String(target),snapshots.at(-1));throw error}
 };
 const nav=async name=>click(p.locator('.sa-nav').getByRole('button',{name,exact:true}));
 const tab=async name=>click(p.locator('.sa-panel-navigation').getByRole('button',{name,exact:true}));
 const shot=async name=>{const overflow=await p.evaluate(()=>{const r=document.querySelector('.sa-app');return !!r&&r.scrollWidth>innerWidth+1});assert.equal(overflow,false,name+' overflow '+width);if(shots)await p.screenshot({path:shots+'/commerce-'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});};
 const restore=async(expected,name)=>{
  await snapshot(name+'-before');
  await click(p.locator('.sa-status > button').first());
  await cdp.detach();
  await p.close();
  p=await newPage();
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await click(/^Continue/);
  await p.waitForFunction(({key,rev})=>JSON.parse(localStorage.getItem(key))?.slots[0]?.revision===rev,{key:KEY,rev:expected.revision});
  assert.deepEqual(await save(),expected);
  await snapshot(name+'-restored');
 };
 const stage=async id=>p.locator('[data-tutorial-stage="'+id+'"]').waitFor();
 const act=async id=>click(p.locator('[data-tutorial-act="'+id+'"]'));
 const move=async d=>click(p.locator('[data-tutorial-move="'+d+'"]'));
 await p.goto(url,{waitUntil:'domcontentloaded'});await click('New character');await p.locator('form.sa-create input').first().fill('Mina the merchant');
 await click('Background');await click('Lantern Envoy');await chooseLegacyAutoCombat(p);await click(p.locator('form.sa-create button[type=submit]'));await stage('walk');
 const start=await save();assert.equal(start.revision,0);assert.equal(start.character.calling,'envoy');assert.equal(Object.keys(start.workshop).length,0);assert.equal(Object.keys(start.friends).length,0);assert.equal(start.counters.jobs,0);assert.equal(start.tutorial.stage,'walk');
 await shot('01-clearing');await move(0);await stage('gather');await act('gather');await stage('meal');await move(2);await act('meal');await stage('combat');await act('combat');await p.locator('[data-quarter-combat]').waitFor();if(await btn('Continue to battle').isVisible())await click('Continue to battle');await shot('02-training-battle');await stage('build');await act('build');await stage('exit');await move(2);await move(2);await act('exit');
 await p.locator('[data-city-at-gate="0"]').waitFor();const graduated=await save();assert.equal(graduated.tutorial.stage,'complete');assert(graduated.counters.combats+graduated.counters.pacified>0);assert.equal(Object.keys(graduated.workshop).length,0);await shot('03-town-gate');await snapshot('tutorial-complete');
 const homeKey=JSON.stringify([graduated.location.world,graduated.location.x,graduated.location.y]),l=graduated.location;
 const of=s=>s.workshop[homeKey];
 const life=async panel=>{await nav('Town life');await tab(panel)};
 const meal=async()=>{await life('Meals');const eat=btn(/^Get a hot meal at the inn/);if(await eat.isEnabled()){await click(eat);return true}return false};
 const rest=async()=>{await life('Home');const r=btn(/^Stay at the inn/);assert(await r.isEnabled());await click(r)};
 // Real wages and expenses, not a set starting balance.
 for(let i=0;i<28&&(await save()).gold<220;i++){
  const before=await save();if(before.time-before.lastMealAt>=12||before.fatigue>=5)await meal();
  const fed=await save();if(fed.time-fed.frontier.hydration>=18||fed.hp<8)await rest();
  await life('Work');await click(/^Work a shift/);
  const earned=await save();assert.equal(earned.counters.jobs,before.counters.jobs+1);assert.equal(earned.defeats,graduated.defeats);if((i+1)%4===0)await snapshot('work-'+(i+1));
 }
 const wages=await save();assert(wages.gold>=220&&wages.counters.jobs>0);await shot('04-real-wages');console.log('earned',width,wages.gold,wages.time,wages.counters.jobs,wages.goods.timber);
 // End chapter one through the actual title/menu. Next chapter uses the
 // same character and exact earned save, not a new fixture.
 await restore(wages,'wages');
 // Actual lesson content (read and answer) feeds the same progression.
 await life('Work');await click(/^Review a lesson/);const challenge=p.locator('[data-adventure-problem] .main-challenge-screen');await challenge.locator('.basic-challenge-question h3').waitFor();
 const board=challenge.locator('[data-gamepad-initial-scope^="unit-board-"]');if(await board.isVisible())await click(board.locator('button[data-gamepad-back]').first());
 const prompt=await challenge.locator('.basic-challenge-question h3').innerText(),sum=prompt.match(/(\d+)\s*[+＋]\s*(\d+)/u);assert(sum,prompt);await click(challenge.locator('.basic-challenge-options').getByRole('button',{name:String(+sum[1]+ +sum[2]),exact:true}));await challenge.waitFor({state:'hidden'});assert((await save()).inspirationLessonDay>0);
 // Buy only the real shortfall in work and travel supplies.
 await life('Market');const buy=async (good,n)=>{for(let i=0;i<60&&(await save()).goods[good]<n;i++){const b=p.locator('[data-good="'+good+'"]').getByRole('button',{name:/^Buy/});assert(await b.isEnabled(),good+' funds');const prior=await save();await click(b);const q=await save();assert.equal(q.goods[good],prior.goods[good]+1);assert(q.gold<prior.gold);}assert((await save()).goods[good]>=n)};
 await buy('timber',15);await buy('ration',4);await buy('grain',4);
 const supplies=await save();assert(supplies.goods.timber>=15&&supplies.gold>=45);await shot('05-supply-market');await snapshot('market-purchased');
 // Approach the actual property in the full town via its real path.
 await nav('Explore');await p.locator('[data-city-field]').waitFor();const approach=async id=>{
  const [x,y]=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number);
  const path=await p.evaluate(([loc,x,y,id])=>window.cityPath(loc,{x,y},id),[(await save()).location,x,y,id]);assert(path?.length);
  await p.locator('[data-city-guide]').selectOption(id);
  for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await click(p.locator('[data-city-step="'+d+'"]'));await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
 };
 await approach('player-home');await click(p.locator('[data-city-land-enter]'));const purchase=p.locator('[data-city-land-buy]');assert(await purchase.isEnabled());await shot('06-land-rights');const landBefore=await save();await click(purchase);const land=await save();assert(of(land)?.cityLand);assert(land.gold<landBefore.gold);await p.locator('[data-city-property="owned"]').waitFor();
 const pick=async cell=>{const pcell=p.locator('[data-plot="'+cell+'"]');if(width<1200)await click(pcell);else{await pcell.press('Enter');actions++}};
 // All four floor tiles, all eight wall segments and door come from actual
 // user interactions (no engine setup), then an actual display furniture.
 await click(p.locator('[data-yard-area-mode]'));await pick(6);await click(p.locator('[data-area-start]'));await pick(12);await click(p.locator('[data-area-material="0"]'));let pre=await save();await click(p.locator('[data-area-apply]'));let tiled=await save();assert.equal(tiled.goods.timber,pre.goods.timber-4);for(const c of [6,7,11,12])assert.deepEqual(of(tiled).plot[c],[0]);
 await click(p.locator('[data-yard-perimeter-mode]'));await pick(6);await click(p.locator('[data-perimeter-start]'));await pick(12);await click(p.locator('[data-perimeter-material="0"]'));pre=await save();await click(p.locator('[data-perimeter-apply]'));const walled=await save();assert.equal(Object.keys(of(walled).walls).length,8);assert.equal(walled.goods.timber,pre.goods.timber-8);
 await click(p.locator('[data-edge-mode]'));await pick(11);await click(p.locator('[data-edge-direction="-1"]'));await click(p.locator('[data-edge-operation="door"]'));const doorway=await save();assert(Object.values(of(doorway).walls).some(w=>w.kind==='door'));assert.equal(doorway.goods.timber,walled.goods.timber-1);
 await click(p.locator('[data-yard-mode-bar]').getByRole('button',{name:'Build',exact:true}));await pick(6);await click(p.locator('[data-open-furniture-catalog]'));const cat=p.locator('[data-furniture-catalog]');await cat.locator('input[type="search"]').fill('Pottery shelf');const shelf=cat.locator('[data-catalog-prop="10000204"]');await click(shelf);await p.locator('[data-selected-furniture="10000204"]').waitFor();pre=await save();await click(p.locator('[data-yard-primary]').getByRole('button',{name:/^Place/}));const furnished=await save();assert.equal(furnished.goods.timber,pre.goods.timber-2);
 await pick(11);await click(p.locator('[data-yard-room-settings] summary'));await p.locator('[data-room-name]').fill('Mina shop');await p.locator('[data-room-purpose]').selectOption('shop');await click(p.locator('[data-room-save]'));const built=await save();assert(Object.values(of(built).roomSettings).some(r=>r.purpose==='shop'));await p.locator('[data-city-property="home"]').waitFor();await p.locator('[data-yard-view]').scrollIntoViewIfNeeded();await shot('07-built-shop');await snapshot('home-built');
 // The physical city property must expose actual shop operation, not only
 // the detached Town life screen. Sleep/1-hour waits align the calendar.
 assert.equal(await p.locator('[data-city-property] [data-home-shop-panel]').count(),1);
 const exactWait=async locator=>{const a=await save(),m=await p.evaluate(s=>window.waitModel(s),a);assert(m.same&&m.time===a.time+1&&m.revision===a.revision+1);await click(locator);const b=await save();assert.equal(b.time,a.time+1);assert.equal(b.gold,a.gold);assert.deepEqual(b.goods,a.goods);assert.equal(b.hp,m.hp);assert.equal(b.focus,m.focus);assert.equal(b.fatigue,m.fatigue)};
 const morning=()=>{const h=built.time%24;return h>=8&&h<=11?built.time:(Math.floor(built.time/24)+(h>11?1:0))*24+9};
 const opening=morning();while((await save()).time+8<=opening)await click(p.locator('[data-city-property]').getByRole('button',{name:'Sleep at home',exact:true}));
 for(let i=0;i<8&&(await save()).time<opening;i++)await exactWait(p.locator('[data-city-property] [data-town-wait-hour]'));
 assert.equal((await save()).time,opening);
 const shop=p.locator('[data-city-property] [data-home-shop-panel]');await click(shop.locator('summary'));
 const open=await save(),offer=await p.evaluate(s=>window.shopInfo(s),open);const available=offer.goods.filter(g=>open.goods[g]>0);
 assert(available.length>0);const good=available.includes(offer.featured)?offer.featured:available.includes('grain')?'grain':available[0],quantity=Math.min(3,open.goods[good]);
 await shop.locator('[data-shop-good]').selectOption(good);await shop.locator('[data-shop-quantity]').selectOption(String(quantity));await click(shop.locator('[data-shop-tier="value"]'));
 const quote=await p.evaluate(([s,g])=>window.shopQuote(s,g,'value'),[open,good]);assert(quote.demand>0);await shot('08-pricing');await click(shop.locator('[data-shop-stock-action]'));const stocked=await save();assert.equal(stocked.goods[good],open.goods[good]-quantity);assert.equal(stocked.gold,open.gold);
 for(let i=0;i<12&&(await save()).time<offer.at;i++)await exactWait(shop.locator('[data-shop-wait-hour]'));
 const beforeSale=await save();assert.equal(beforeSale.time,offer.at);await shop.locator('[data-shop-status="customer"]').waitFor();await p.locator('[data-shop-buyer]').waitFor();await p.locator('[data-shop-buyer] image').evaluateAll(els=>Promise.all(els.map(e=>{const im=new Image();im.src=e.href.baseVal;return im.decode()})));await p.locator('[data-yard-view]').scrollIntoViewIfNeeded();await shot('09-live-customer');await click(shop.locator('[data-shop-serve]'));const sold=await save(),soldQty=Math.min(quote.demand,quantity);assert.equal(sold.gold,beforeSale.gold+soldQty*quote.price);assert.equal(sold.goods[good],beforeSale.goods[good]+quantity-soldQty);assert.equal(of(sold).shop[0].close.sold,soldQty);await click(shop.locator('[data-shop-history] summary'));await shot('10-sale-ledger');console.log('actual physical shop sale',width,{stock:quantity,sold:soldQty,revenue:soldQty*quote.price,before:beforeSale.gold,after:sold.gold,time:sold.time});
 await restore(sold,'sale');await life('Home');const ledger=p.locator('[data-home-shop-panel]');await click(ledger.locator('summary').first());await click(ledger.locator('[data-shop-history] summary'));assert.equal(await ledger.locator('[data-shop-receipt="sold"]').count(),1);
 // Use the same grown character and same gold balance for the next social
 // goal. All trust, old memories, invitation and travel are live UI actions.
 await meal();const afterMeal=await save();const actor=await p.evaluate(s=>window.actor(s),afterMeal);
 const talk=async()=>{await nav('People');await tab('Residents');await p.locator('.sa-resident-picker select').selectOption(actor);};
 if((await save()).goods.grain<1||(await save()).goods.ration<2){await life('Market');await buy('grain',2);await buy('ration',3)}
 const nextNoon=async()=>{await life('Home');const state=await save(),d=Math.floor(state.time/24);const target=(state.time%24<12?d:d+1)*24+12;
  while((await save()).time+8<=target)await click(btn('Wait eight hours'));for(let i=0;i<8&&(await save()).time<target;i++)await click(p.locator('[data-town-wait-hour]'));assert.equal((await save()).time,target)};
 await nextNoon();await talk();await click(p.locator('[data-resident-talk]'));const met=await save();assert(met.friends[actor].trust>=2);const bond=btn(/^Bring what they need/);assert(await bond.isEnabled());await click(bond);const remembered=await save();assert.equal(remembered.friends[actor].memories,1);assert.equal(remembered.goods.grain,met.goods.grain-1);
 await meal();await nextNoon();await talk();await click(p.locator('[data-resident-talk]'));await click(btn(/^Invite to travel/));const invited=await save();assert(invited.followers.includes(actor)&&invited.friends[actor].trust>=4);console.log('recruited actual friend',width,invited.time,invited.friends[actor].trust);await tab('Party and formation');await p.locator('[data-companion-trip-begin]').waitFor();assert(await p.locator('[data-companion-trip-begin]').isEnabled());await shot('11-companion-promise');await click(p.locator('[data-companion-trip-begin]'));const promised=await save(),direction=promised.companionTrip.direction;assert.equal(promised.goods.ration,invited.goods.ration-1);await restore(promised,'promised');await nav('People');await tab('Party and formation');await click(p.locator('[data-companion-trip-map]'));await p.locator('[data-companion-destination]').waitFor();await click(p.locator('[data-road-step="'+direction+'"]'));await p.waitForFunction(({key})=>JSON.parse(localStorage.getItem(key)).slots[0].companionTrip.arrivedAt!==undefined,{key:KEY});
 const arrive=await save();assert.notDeepEqual(arrive.location,l);
 if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));
 if(!await p.locator('[data-trail]').count()){await nav('Map');await click(p.locator('[data-enter-trail]'))}
 const trail=p.locator('[data-trail]');await trail.waitFor();await p.evaluate(()=>{const node=document.querySelector('[data-trail]');window.walked=[Number(node.dataset.trail)];new MutationObserver(()=>{const n=Number(node.dataset.trail);if(window.walked.at(-1)!==n)window.walked.push(n)}).observe(node,{attributes:true,attributeFilter:['data-trail']})});
 const marker=String(await p.evaluate(s=>window.marker(s),arrive));await click(p.locator('[data-companion-landmark-shortcut]'));await p.locator('[data-trail="'+marker+'"]').waitFor();assert((await p.evaluate(()=>window.walked)).length>1);await p.locator('[data-companion-trail-actor]').waitFor();await shot('12-real-landmark');
 await click(p.locator('[data-companion-landmark-shortcut]'));await p.locator('[data-companion-trip-visit]').scrollIntoViewIfNeeded();await shot('13-shared-scene');await click(p.locator('[data-companion-trip-visit]'));const shared=await save();assert(shared.companionTrip.viewedAt!==undefined);await shot('13-shared-memory');
 await click(p.locator('[data-leave-trail]'));await nav('Map');await click(p.locator('[data-road-step="'+((direction+2)%4)+'"]'));await p.waitForFunction(({key})=>JSON.parse(localStorage.getItem(key)).slots[0].companionTrip.returnedAt!==undefined,{key:KEY});if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));
 const returned=await save();assert.deepEqual(returned.location,l);const beforeHP=await p.evaluate(([s,id])=>window.partyHp(s,id),[returned,actor]);await nav('People');await tab('Party and formation');await click(p.locator('[data-companion-trip-finish]'));const complete=await save();assert(complete.friends[actor].travelMemory&&!complete.companionTrip);const hp=await p.evaluate(([s,id])=>window.partyHp(s,id),[complete,actor]);assert.equal(hp,beforeHP+2+(complete.level-returned.level)*2+(complete.friends[actor].trust-returned.friends[actor].trust));assert.deepEqual(of(complete).shop,of(sold).shop);
 await click(p.locator('[data-companion-memories] summary'));await shot('14-complete-companion');await restore(complete,'complete');assert(complete.defeats===graduated.defeats);assert.deepEqual(errors,[]);assert.deepEqual(snapshots.filter(x=>x.name.endsWith('-restored')).map(x=>x.name),['wages-restored','sale-restored','promised-restored','complete-restored']);
 console.log('PASS true-new lifetime commerce and company',JSON.stringify({width,height,actions,startGold:start.gold,graduatedGold:graduated.gold,wages:wages.gold,jobs:wages.counters.jobs,land:landBefore.gold-land.gold,timber:land.goods.timber-built.goods.timber,stock:soldQty,shopRevenue:soldQty*quote.price,returned:complete.location,finalGold:complete.gold,dates:[start.time,graduated.time,wages.time,land.time,built.time,open.time,beforeSale.time,sold.time,invited.time,arrive.time,complete.time],hpBonus:2}));
 if(process.env.FRONTIER_COMMERCE_LONG==='1'){
   const initial=await save();const journal=[];
   const status=async()=>p.evaluate(s=>window.economyRead(s),await save());
   const record=async(kind,before)=>{const a=await save();const event={kind,from:before.time,to:a.time,revision:a.revision,delta:a.gold-before.gold,gold:a.gold,goods:Object.fromEntries(Object.keys(a.goods).filter(k=>a.goods[k]!==before.goods[k]).map(k=>[k,a.goods[k]-before.goods[k]]))};journal.push(event);console.log('long economy',JSON.stringify(event));assert(a.hp>0&&a.defeats===initial.defeats&&a.gold>=0,JSON.stringify(event));return a;};
   const food=async()=>{const a=await save();if(a.time-a.lastMealAt>=12){assert(await meal(),'funded normal meal');const b=await record('meal',a);assert.equal(b.time,a.time+1);assert(b.gold<a.gold);}};
   const earn=async n=>{for(let i=0;i<24&&(await save()).gold<n;i++){await food();const a=await save();if(a.time-a.frontier.hydration>=16||a.hp<8){await rest();await record('inn',a)}await life('Work');const w=await save();await click(/^Work a shift/);const b=await record('wages',w);assert.equal(b.counters.jobs,w.counters.jobs+1);assert(b.gold>w.gold)}};
   const buys=async(g,n)=>{const b=await save();await life('Market');await buy(g,n);const a=await record('buy-'+g,b);assert(a.goods[g]>=n);};
   const seekHour=async (hour,minTime=0)=>{for(let i=0;i<100;i++){const a=await save();if(a.time>=minTime&&a.time%24===hour)return;
     if(a.time-a.lastMealAt>=12){await food();continue}
     if(a.hp<8||a.time-a.frontier.hydration>=18){await rest();await record('inn',a);continue}
     const rem=(hour+24-a.time%24)%24||24;await life('Home');const before=await save();
     if(rem>=8){await click('Wait eight hours');const after=await record('wait8',before);assert.equal(after.time,before.time+8)}
     else{await exactWait(p.locator('[data-town-wait-hour]'));await record('wait1',before)}
   }throw Error('could not align hour '+hour+' from '+JSON.stringify(await save()));};
   const property=async()=>{await nav('Explore');await p.locator('[data-city-field]').waitFor();await approach('player-home');await click(p.locator('[data-city-land-enter]'));await p.locator('[data-city-property="home"]').waitFor();};
   await earn(210);assert((await save()).gold>=210);await buys('timber',18);await buys('ration',4);
   // Separate guest room beside the existing shop: preserve its exact room and receipts.
   await property();
   await click(p.locator('[data-yard-area-mode]'));await pick(13);await click(p.locator('[data-area-start]'));await pick(19);await click(p.locator('[data-area-material="0"]'));let a=await save();assert(await p.locator('[data-area-apply]').isEnabled(),await p.locator('[data-area-status]').innerText());await click(p.locator('[data-area-apply]'));let b=await record('guest-floor',a);for(const cell of [13,14,18,19])assert.deepEqual(of(b).plot[cell],[0]);assert.equal(b.goods.timber,a.goods.timber-4);
   await click(p.locator('[data-yard-perimeter-mode]'));await pick(13);await click(p.locator('[data-perimeter-start]'));await pick(19);await click(p.locator('[data-perimeter-material="0"]'));a=await save();await click(p.locator('[data-perimeter-apply]'));b=await record('guest-wall',a);assert(Object.keys(of(b).walls).length>Object.keys(of(a).walls).length);
   await click(p.locator('[data-edge-mode]'));await pick(18);await click(p.locator('[data-edge-direction="5"]'));a=await save();await click(p.locator('[data-edge-operation="door"]'));b=await record('guest-door',a);assert.equal(b.goods.timber,a.goods.timber-1);
   await click(p.locator('[data-yard-mode-bar]').getByRole('button',{name:'Build',exact:true}));await pick(13);await click(p.locator('[data-open-furniture-catalog]'));const guestCat=p.locator('[data-furniture-catalog]');await guestCat.locator('input[type="search"]').fill('Bed');await click(guestCat.locator('[data-catalog-prop="10000184"]'));await p.locator('[data-selected-furniture="10000184"]').waitFor();a=await save();await click(p.locator('[data-yard-primary]').getByRole('button',{name:/^Place/}));b=await record('guest-bed',a);assert.equal(b.goods.timber,a.goods.timber-3);
   await pick(18);const details=p.locator('[data-yard-room-settings]');if(!await details.locator('[data-room-name]').isVisible())await click(details.locator('summary'));await p.locator('[data-room-name]').fill('Mina guest room');await p.locator('[data-room-purpose]').selectOption('guest');await click(p.locator('[data-room-save]'));b=await save();assert(Object.values(of(b).roomSettings).some(r=>r.purpose==='guest'));assert(Object.values(of(b).roomSettings).some(r=>r.purpose==='shop'));assert.deepEqual(of(b).shop,of(initial).shop);await shot('long-guest-room');await restore(b,'long-guest-built');
   await seekHour(12);await life('Home');const visits=p.locator('[data-home-visit-panel]');await click(visits.locator('summary'));const invite=visits.locator('[data-home-visit-invite="guest"]');assert(await invite.isEnabled(),JSON.stringify((await status()).visit));a=await save();await click(invite);b=await record('guest-visit',a);assert.equal(b.goods.ration,a.goods.ration-1);assert(of(b).visits.guest);await shot('long-guest-stamp');
   const merchant=async()=>{await nav('Explore');await p.locator('[data-city-field]').waitFor();await approach('market');await click(p.locator('[data-city-enter]'));await p.locator('[data-city-interior="market"]').waitFor();await selectInteriorActor(p,p.locator('[data-market-guest-actor="true"]'),click);a=await save();await click(p.locator('[data-guest-talk]'));b=await record('merchant-talk',a);assert(Object.values(b.guestContacts).some(c=>c.lastTalk===b.time||c.lastTalk===a.time));await shot('long-market-contact');await click(p.locator('[data-interior-exit]'));};
   const road=async d=>{await nav('Map');if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));const old=await save();await click(p.locator('[data-road-step="'+d+'"]'));await p.waitForFunction(({k,rev})=>JSON.parse(localStorage.getItem(k)).slots[0].revision>rev,{k:KEY,rev:old.revision});const n=await record('road-'+d,old);assert.notDeepEqual(n.location,old.location);if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));return n;};
   const goToHut=async()=>{await nav('Map');if(!await p.locator('[data-trail]').count())await click(p.locator('[data-enter-trail]'));const q=(await status()).outpost,site=q.site;assert(Number.isInteger(site));await p.locator('[data-trail]').waitFor();await p.evaluate(()=>{const g=document.querySelector('[data-trail]');window.longMoves=[+g.dataset.trail];new MutationObserver(()=>{const n=+g.dataset.trail;if(window.longMoves.at(-1)!==n)window.longMoves.push(n)}).observe(g,{attributes:true,attributeFilter:['data-trail']})});await p.locator('[data-trail-destination]').selectOption(String(site));await click(p.locator('[data-trail-follow]'));await p.locator('[data-trail="'+site+'"]').waitFor();assert((await p.evaluate(()=>window.longMoves)).length>=2);await click(p.locator('[data-outpost-enter]'));await p.locator('[data-outpost-room]').waitFor();await click(p.locator('[data-outpost-step="0"]'));await click(p.locator('[data-outpost-step="0"]'));assert.equal(await p.locator('[data-outpost-position]').getAttribute('data-outpost-position'),'12');return site};
   const leaveHut=async site=>{await click(p.locator('[data-outpost-step="2"]'));await click(p.locator('[data-outpost-step="2"]'));await click(p.locator('[data-outpost-exit]'));await p.locator('[data-trail="'+site+'"]').waitFor();await click(p.locator('[data-leave-trail]'))};
   for(let round=0;round<2;round++){
     await earn(85);await buys('ration',4);await seekHour(9);await merchant();await life('Home');let lodging=p.locator('[data-home-lodging-panel]');await click(lodging.locator('summary').first());const reserve=lodging.locator('[data-lodging-reserve]');assert(await reserve.isEnabled(),JSON.stringify((await status()).lodging));a=await save();await click(reserve);b=await record('reserve-'+round,a);assert.equal(b.goods.ration,a.goods.ration-1);assert.equal(b.gold,a.gold);assert.equal(b.time,a.time+1);const pending=of(b).lodging.at(-1);assert(!pending.close);await shot('long-stay-'+round);await restore(b,'long-reserve-'+round);
     await seekHour(9,(Math.floor(pending.arrival/24)+1)*24);await life('Home');lodging=p.locator('[data-home-lodging-panel]');await click(lodging.locator('summary').first());const collect=lodging.locator('[data-lodging-collect]');assert(await collect.isEnabled());a=await save();await click(collect);b=await record('checkout-'+round,a);assert.equal(b.gold,a.gold+12);assert.equal(of(b).lodging.at(-1).close.kind,'paid');await shot('long-checkout-'+round);
     // The true-new seeded home is a coast town, not the historical fixed academy.
     // Pay its physical port workshop, travel to a different town and return.
     await food();assert.equal((await status()).biome,'coast');await buys('fish',2);await buys('grain',2);await seekHour(9);let site=await goToHut();a=await save();assert(await p.locator('[data-outpost-deposit]').isEnabled(),JSON.stringify((await status()).outpost));await click(p.locator('[data-outpost-deposit]'));b=await record('deposit-'+round,a);assert.equal(b.gold,a.gold-2);assert.equal(b.goods.fish,a.goods.fish-2);assert.equal(b.goods.grain,a.goods.grain-2);assert.equal(b.time,a.time+1);const batch=b.fieldwork.outposts.coast;assert(!batch.collectedAt);await shot('long-deposit-'+round);await restore(b,'long-deposit-'+round);await p.locator('[data-outpost-room]').waitFor();await leaveHut(site);await road(1);assert.notDeepEqual((await save()).location,l);await food();await road(3);assert.deepEqual((await save()).location,l);await seekHour(9,batch.readyAt);site=await goToHut();a=await save();assert(await p.locator('[data-outpost-collect]').isEnabled());await click(p.locator('[data-outpost-collect]'));b=await record('pickup-'+round,a);assert.equal(b.gold,a.gold);assert.equal(b.goods.ration,a.goods.ration+2);assert.equal(b.time,a.time);assert(b.fieldwork.outposts.coast.collectedAt!==undefined);await shot('long-pickup-'+round);await leaveHut(site);assert.deepEqual((await save()).location,l);
     await seekHour(9);for(let i=0;i<7;i++){const current=await save(),offer=await p.evaluate(s=>window.shopInfo(s),current);if(!current.followers.includes(offer.buyer.id))break;await food();await seekHour(9,(Math.floor(current.time/24)+1)*24)}await property();const store=p.locator('[data-city-property] [data-home-shop-panel]');await click(store.locator('summary').first());a=await save();assert(a.goods.ration>=2);const offer=await p.evaluate(s=>window.shopInfo(s),a),quote=await p.evaluate(s=>window.shopQuote(s,'ration','value'),a);await store.locator('[data-shop-good]').selectOption('ration');await store.locator('[data-shop-quantity]').selectOption('2');await click(store.locator('[data-shop-tier="value"]'));await click(store.locator('[data-shop-stock-action]'));b=await record('stock-'+round,a);assert.equal(b.goods.ration,a.goods.ration-2);assert.equal(b.gold,a.gold);
     for(let i=0;i<12&&(await save()).time<offer.at;i++)await exactWait(store.locator('[data-shop-wait-hour]'));a=await save();assert.equal(a.time,offer.at);await store.locator('[data-shop-status="customer"]').waitFor();await click(store.locator('[data-shop-serve]'));b=await record('sale-'+round,a);assert.equal(b.gold,a.gold+2*quote.price);assert.equal(of(b).shop.at(-1).close.sold,2);await shot('long-resale-'+round);await restore(b,'long-sale-'+round);
   }
   const ended=await save();assert.equal(ended.gold-initial.gold,journal.reduce((n,e)=>n+e.delta,0),'complete long chapter gold reconciliation');for(const good of Object.keys(ended.goods))assert.equal(ended.goods[good]-initial.goods[good],journal.reduce((n,e)=>n+(e.goods[good]??0),0),'material reconciliation '+good);assert(ended.time-start.time>=14*24,JSON.stringify({time:ended.time,start:start.time}));assert.equal(of(ended).lodging.filter(r=>r.close?.kind==='paid').length,2);assert.equal(of(ended).shop.filter(r=>r.close?.kind==='sold').length,3);assert.equal(ended.fieldwork.outposts.coast.visits,2);assert.equal(ended.defeats,initial.defeats);assert.deepEqual(errors,[]);console.log('PASS true-new 14-day economic cycle',JSON.stringify({width,height,actions,initial:{time:initial.time,gold:initial.gold,goods:initial.goods},ended:{time:ended.time,gold:ended.gold,goods:ended.goods},journal}));
 }
 await context.close();
}
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
