import {selectInteriorActor} from './frontier-interior-camera-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1',D='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {defaultCharacter,startAdventure} from './${D}/state';
import {adventureTransition as play} from './${D}/engine';
import {businessPeriod,validBusinessAccounts,recordBusiness} from './${D}/businessAccounts';
import {saveAdventure,loadAdventures,deleteAdventure} from './${D}/save';
import {cityLandPrice} from './${D}/cityProperty';
import {roomKey,yardRooms,wallAt} from './${D}/plot';
import {homeVisit} from './${D}/homeVisits';
import {shopAction,shopView,shopOffer} from './${D}/homeShop';
import {lodgingView} from './${D}/homeLodging';
import {ACADEMY_WORLD,addressKey,atOffset,dayAt,residentRoutine,residentsAt} from './${D}/world';
import {cityLayout,cityRoute} from './${D}/cityLayout';
import {marketPrice,stallMarket} from './${D}/life';
import {cropPlan,cropYield} from './${D}/crops';
import {dailyPracticeBonusReady} from './${D}/lifePractice';
import {SEASONS,seasonAt} from './${D}/journeyContent';
const check=(v,m)=>{if(!v)throw Error(m)};const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const home=s=>s.workshop[addressKey(s.location)];
function step(s,a){const next=play(s,a);check(next!==s,'rejected '+JSON.stringify(a));return next;}
function wait(s,to){
 while(s.time<to){
  if(s.time-s.lastMealAt>=10){const a=play(s,{type:'use',good:'ration'});if(a!==s){s=a;continue;}}
  const diff=to-s.time;
  s=step(s,diff>=8&&home(s)?{type:'rest',rest:'home'}:{type:'town-wait-hour',revision:s.revision});
 }
 check(s.time===to,'time');return s;
}
function base(id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1',calling:'scout',deathRule:'return-town'},id,false);
 const loc={world:ACADEMY_WORLD,x:0,y:0};s.location=loc;s.knownTowns[addressKey(loc)]=loc;
 s.time=12;s.lastMealAt=12;s.frontier.hydration=12;s.gold=400;for(const g of Object.keys(s.goods))s.goods[g]=70;
 return s;
}
function prepare(){
 let s=base('season-business-ui'),loc=s.location,key=addressKey(loc);
 // Deliberately prepared, finite stock. No post-start write.
 s.goods.seed=1;s.goods.vegetable=0;
 // Prepared old-save fixture, with all home/shop/visit/history records produced
 // by existing real operations; no state injection after the normal title resumes.
 const neighbor=atOffset(loc,0);s.knownTowns[addressKey(neighbor)]=neighbor;
 s=step(s,{type:'city-land-buy',town:key,quote:cityLandPrice(s),revision:s.revision});
 for(const c of [6,7,11,12,13,14,18,19])s=step(s,{type:'plot',cell:c,piece:0});
 s=step(s,{type:'plot',cell:6,piece:10000204});s=step(s,{type:'plot',cell:13,piece:10000184});
 for(const [cell,piece] of [[0,10000140],[1,10000140],[2,10000060],[3,10000068]])s=step(s,{type:'plot',cell,piece});
 for(const [cell,direction] of [[6,-5],[7,-5],[6,-1],[11,-1],[7,1],[12,1],[11,5],[12,5],[13,-5],[14,-5],[13,-1],[18,-1],[14,1],[19,1],[18,5],[19,5]]){
  if(!wallAt(home(s).walls,cell,direction,5))s=step(s,{type:'edge-wall',cell,direction,operation:'place',material:2});
 }
 for(const [cell,purpose,name] of [[6,'shop','Store'],[13,'guest','Guest']]){
  const room=yardRooms(home(s)).find(r=>r.cells.includes(cell));check(room,'room '+cell);
  s=step(s,{type:'yard-room',room:roomKey(room),purpose,name,roof:2});
 }
 s=step(s,{type:'edge-wall',cell:11,direction:-1,operation:'door',material:2});
 s=step(s,{type:'edge-wall',cell:18,direction:5,operation:'door',material:2});
 s=step(s,{type:'edge-wall',cell:13,direction:-5,operation:'window',material:2});
 const host=residentsAt(loc).find(r=>r.role==='host');
 s=step(s,{type:'social',id:host.id,verb:'talk'});s=wait(s,36);s=step(s,{type:'social',id:host.id,verb:'talk'});s=wait(s,60);
 const v=homeVisit(s,home(s),'guest');check(v.ready,'guest room ready '+JSON.stringify(v));
 s=step(s,{type:'home-visit',kind:'guest',town:key,room:v.attraction.room,resident:host.id,good:v.attraction.good,revision:s.revision});
 s=wait(s,81);
 const offer=shopView(s,home(s)).offer;check(shopView(s,home(s)).canStock,'shop open');
 s=step(s,shopAction(s,home(s),'stock',offer.featured,'value',2));s=wait(s,offer.at);
 s=step(s,shopAction(s,home(s),'serve'));s=wait(s,105);
 check(!s.businessAccounts&&home(s).shop.length===1&&home(s).shop[0].close.kind==='sold','old sale maintained');
 check(saveAdventure(s,null)==='saved','prepared old save valid');check(same(loadAdventures().find(a=>a.id===s.id),s),'old save exact');
 return s;
}
window.prepare=prepare;
window.shop=s=>shopView(s,home(s));window.lodging=s=>lodgingView(s,home(s));
window.path=(s,x,y,id)=>{const map=cityLayout(s.location);return cityRoute(map,{x,y},map.sites.find(v=>v.id===id).door)};
window.workQuote=s=>play(s,{type:'life',activity:'work'}).gold-s.gold;
window.cropQuote=s=>{const h=home(s),crop=h?.crops?.find(c=>c.kind==='vegetable');return {season:SEASONS.indexOf(seasonAt(s.time)),plan:h?cropPlan(s,h,'vegetable'):null,yield:crop?cropYield(crop)+Number(dailyPracticeBonusReady(s,'farmer')):null,food:marketPrice(s,'vegetable',false),seed:marketPrice(s,'seed',false)}};
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={new URLSearchParams(location.search).get('lang')??'ENGLISH'} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}','process.env.NODE_ENV':'"production"',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
const csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public, max-age=3600','Content-Security-Policy':csp});res.end(body)};
 if(path==='/')return send('text/html;charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test.js"></script><script>window.mount()</script>');
 if(path==='/test.js')return send('application/javascript;charset=utf-8',js);
 if(path==='/test.css')return send('text/css;charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'},type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size,'Cache-Control':'public, max-age=3600'});createReadStream(file).pipe(res);return;}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
const address=s=>JSON.stringify([s.location.world,s.location.x,s.location.y]),day=s=>Math.floor(s.time/24)+1;
const sum=rows=>rows.reduce((a,r)=>[a[0]+r.received,a[1]+r.spent,a[2]+r.entries],[0,0,0]);
try{
for(const [width,height,locale,days] of [[1200,850,'JAPANESE',28],[390,844,'JAPANESE',28]].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').map(Number).includes(w))){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<1200,hasTouch:width<1200});const p=await context.newPage();p.setDefaultTimeout(25000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const save=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).slots[0],KEY);
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'}),click=async l=>{await l.scrollIntoViewIfNeeded();if(width<1200)await l.tap();else await l.click()};
 const nav=name=>click(p.locator('.sa-nav').getByRole('button',{name,exact:true}));
 const life=async panel=>{await nav('Town life');await click(p.locator('.sa-panel-navigation').getByRole('button',{name:panel,exact:true}))};
 const restore=async(expected,lang='ENGLISH')=>{await click(p.locator('.sa-status > button').first());await p.locator('.sa-frontier-title').waitFor();await p.goto(url+'?lang='+lang);await click(p.locator('.sa-frontier-journeys > button.sa-primary').first());await p.locator('[data-frontier-screen=play]').waitFor();assert.deepEqual(await save(),expected)};
 const shot=async name=>{assert.equal(await p.evaluate(()=>document.querySelector('.sa-app')?.scrollWidth>innerWidth+1),false,name+' horizontal overflow');if(shots)await p.screenshot({path:shots+'/season-business-'+width+'-'+name+'.jpg',type:'jpeg',quality:88})};
 await p.goto(url);await p.locator('.sa-frontier-title').waitFor();
 const fixture=await p.evaluate(()=>window.prepare());console.log('prepared',width,fixture.time,fixture.gold);
 await p.reload();await click(p.locator('.sa-frontier-journeys > button.sa-primary').first());await p.locator('[data-frontier-screen=play]').waitFor();assert.deepEqual(await save(),fixture);
 const homeOf=s=>s.workshop[address(fixture)];
 await nav('Journal');const panel=p.locator('[data-business-accounts]');await click(panel.locator('summary').first());await shot('before-start');await click(panel.locator('[data-business-start]'));const started=await save();
 assert.equal(started.time,fixture.time);assert.equal(started.gold,fixture.gold);assert.deepEqual(started.goods,fixture.goods);assert.deepEqual(started.businessAccounts,{startedAt:fixture.time,rows:[]});assert.deepEqual(homeOf(started).shop,homeOf(fixture).shop);
 const expected=new Map(),transactions=[],cash=async (category,locator,receive,spend)=>{
  const before=await save();await click(locator);const after=await save();
  assert.equal(after.revision,before.revision+1,'actual accepted '+category);assert.equal(after.gold-before.gold,receive-spend,'actual amount '+category);
  const goods=Object.fromEntries(Object.keys(after.goods).filter(g=>before.goods[g]!==after.goods[g]).map(g=>[g,after.goods[g]-before.goods[g]]));transactions.push({category,receive,spend,goods,town:address(before),day:day(before),time:before.time,dt:after.time-before.time,revision:after.revision});
  if(receive||spend){const row={day:day(before),town:address(before),category,received:receive,spent:spend,entries:1},key=JSON.stringify([row.day,row.town,row.category]),old=expected.get(key);if(old){row.received+=old.received;row.spent+=old.spent;row.entries+=old.entries;}expected.set(key,row);}
  assert.deepEqual(after.businessAccounts.rows,[...expected.values()].filter(r=>r.day>=day(after)-27),category+' cashbook exact');return after;
 };
 const visibleDetails=async locator=>{if(!await locator.evaluate(n=>n.open))await click(locator.locator('summary').first())};
 const shop=()=>p.locator('[data-home-shop-panel]');
 const lodge=()=>p.locator('[data-home-lodging-panel]');
 const approach=async id=>{const xy=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number),path=await p.evaluate(([s,x,y,id])=>window.path(s,x,y,id),[await save(),...xy,id]);assert(path?.length);await p.locator('[data-city-guide]').selectOption(id);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await click(p.locator('[data-city-step="'+d+'"]'));await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}};
 const merchant=async()=>{await nav('Explore');await p.locator('[data-city-field]').waitFor();await approach('market');await click(p.locator('[data-city-enter]'));await p.locator('[data-city-interior="market"]').waitFor();const actor=p.locator('[data-market-guest-actor="true"]');await selectInteriorActor(p,actor,click);await cash('market',p.locator('[data-guest-talk]'),0,0);await shot('actual-market');await click(p.locator('[data-interior-exit]'));};
 const property=async()=>{await nav('Explore');await p.locator('[data-city-field]').waitFor();await approach('player-home');await click(p.locator('[data-city-land-enter]'));await p.locator('[data-city-property="home"]').waitFor()};
 const shopCycle=async cancel=>{await visibleDetails(shop());const state=await save(),v=await p.evaluate(s=>window.shop(s),state);assert(v.canStock);await shop().locator('[data-shop-good]').selectOption(v.offer.featured);await shop().locator('[data-shop-quantity]').selectOption('2');await click(shop().locator('[data-shop-tier="value"]'));await cash('home-shop',shop().locator('[data-shop-stock-action]'),0,0);
  if(cancel){await cash('home-shop',shop().locator('[data-shop-cancel]'),0,0);return;}
  while((await save()).time<v.offer.at){await cash('home-shop',shop().locator('[data-shop-wait-hour]'),0,0)}
  const quote=await p.evaluate(s=>window.shop(s).price,await save());await shot('scheduled-shop');await cash('home-shop',shop().locator('[data-shop-serve]'),2*quote.price,0)
 };
 const meal=async cashMeal=>{await life('Meals');const b=cashMeal?btn(/^Get a hot meal at the inn/):btn(/^Eat a packed meal/);assert(await b.isEnabled());await cash('services',b,0,cashMeal?Number(await b.getAttribute('data-inn-meal-price')):0)};
 const waitTo=async target=>{let atHome=false;while((await save()).time<target){const s=await save();if(s.time-s.lastMealAt>=10){await meal(false);atHome=false;continue;}if(!atHome){await life('Home');atHome=true;}if(target-s.time>=8){await cash('services',btn('Sleep at home'),0,0)}else if(target-s.time>=2){await cash('services',btn(/^Rest on a bench/),0,0)}else await cash('services',p.locator('[data-town-wait-hour]').first(),0,0)}};

 const trade=async(good,sell)=>{await life('Market');const b=p.locator('[data-good="'+good+'"]').getByRole('button',{name:sell?/^Sell/:/^Buy/}),before=await save(),amount=+((await b.innerText()).match(/[0-9]+/)[0]);assert(await b.isEnabled());const after=await cash('market',b,sell?amount:0,sell?0:amount);assert.equal(after.goods[good],before.goods[good]+(sell?-1:1));assert.equal(after.counters.trades,before.counters.trades+1);return amount};
 const road=async d=>{await nav('Map');if(await p.locator('[data-leave-trail]').isVisible())await click(p.locator('[data-leave-trail]'));const b=await save();await cash('road',p.locator('[data-road-step="'+d+'"]'),0,0);if(await p.locator('[data-leave-trail]').isVisible())await click(p.locator('[data-leave-trail]'));assert.notEqual(address(await save()),address(b));};
 const cropPanel=()=>p.locator('[data-crop-panel]');
 const garden=async()=>{await life('Home');await visibleDetails(cropPanel())};
 const cropOf=s=>homeOf(s).crops?.find(c=>c.kind==='vegetable');
 const cropQuote=async()=>p.evaluate(s=>window.cropQuote(s),await save());
 const sow=async selected=>{await garden();const before=await save(),q=await cropQuote(),b=cropPanel().locator(selected?'[data-crop-selected-sow=vegetable]':'[data-crop-sow=vegetable]');assert(await b.isEnabled());const after=await cash('crop',b,0,0),crop=cropOf(after);assert.equal(crop.started,before.time);assert.equal(crop.ready,q.plan.ready);assert.equal(after.goods.seed,before.goods.seed-Number(!selected));if(selected){assert.equal(crop.selection.trait,'abundant');assert.equal(homeOf(after).seedBank?.vegetable,undefined)}await cash('crop',cropPanel().locator('[data-crop-water="'+crop.started+'"]'),0,0);assert(cropOf(await save()).watered);return cropOf(await save())};
 const harvest=async(crop,select)=>{await waitTo(crop.ready);await garden();const before=await save();assert.deepEqual(cropOf(before),crop);const q=await cropQuote(),row=cropPanel().locator('[data-crop-record="'+crop.started+'"]');const after=await cash('crop',row.locator(select?'[data-crop-select=abundant]':'[data-crop-harvest]'),0,0);assert.equal(after.goods.vegetable-before.goods.vegetable,q.yield-(select?2:0));assert.equal(after.counters.harvests,before.counters.harvests+1);assert.equal(cropOf(after),undefined);if(select)assert.equal(homeOf(after).seedBank.vegetable.trait,'abundant');console.log('harvest',width,crop.started,crop.ready,q.yield,after.goods.vegetable,select);return after};
 const seasonEvidence=[];const season=async(expected,name)=>{await garden();const q=await cropQuote();assert.equal(q.season,expected);assert(await cropPanel().getByText(name,{exact:true}).isVisible());seasonEvidence.push({time:(await save()).time,season:expected,food:q.food,seed:q.seed});await shot('season-'+expected+'-'+seasonEvidence.length)};
 const restSave=async name=>{const s=await save();await restore(s);console.log('save checkpoint',width,name,s.time,s.gold,s.revision,s.businessAccounts.rows.length)};
 const homeTown=address(started);
 // Day 5: original seed is the only seed. First guest and shop before autumn.
 await season(0,'Week of sprouts');await merchant();await property();await visibleDetails(lodge());assert(await lodge().locator('[data-lodging-reserve]').isEnabled());await cash('home-lodging',lodge().locator('[data-lodging-reserve]'),0,0);assert(await lodge().locator('[data-lodging-collect]').isDisabled());await shopCycle(false);let c=await sow(false);assert.equal((await save()).goods.seed,0);
 await waitTo(day(await save())*24+9);await life('Home');await visibleDetails(lodge());let lv=await p.evaluate(s=>window.lodging(s),await save());assert(lv.canCollect);await cash('home-lodging',lodge().locator('[data-lodging-collect]'),lv.price,0);
 await harvest(c,true);await garden();assert.equal((await save()).goods.seed,0);assert(await cropPanel().locator('[data-crop-sow=vegetable]').isDisabled());assert(await cropPanel().locator('[data-crop-selected-sow=vegetable]').isEnabled());await cropPanel().locator('[data-seed-bank]').scrollIntoViewIfNeeded();await shot('seed-shortage-recovery');await restSave('first selection');
 c=await sow(true);await harvest(c,false);await garden();assert(await cropPanel().locator('[data-crop-sow=vegetable]').isDisabled());assert.equal((await save()).goods.seed,0);
 // Traverse two towns using real road controls. Buy the missing seed away,
 // and sell actual home-grown roots; don't fabricate stock.
 await waitTo(day(await save())*24+9);const from=address(await save());await road(1);const abroad=address(await save());assert.notEqual(from,abroad);await trade('seed',false);await trade('vegetable',true);await trade('ration',false);await meal(true);await restSave('neighbor market');await road(3);assert.equal(address(await save()),homeTown);
 await waitTo(Math.max((await save()).time,181));await season(1,'Week of showers');c=await sow(false);await harvest(c,true);await restSave('summer crop');
 // New autumn season with a stored selected seed and actual market quote.
 await waitTo(489);await season(2,'Harvest market week');c=await sow(true);assert(c.started<504&&c.ready>504);await waitTo(504);await season(3,'Week of frost');assert.deepEqual(cropOf(await save()),c);await restSave('frost pending crop');await harvest(c,true);
 await trade('vegetable',true);await meal(true);await garden();c=await sow(true);assert.equal(c.ready-c.started,38);await harvest(c,false);await garden();assert(await cropPanel().locator('[data-crop-sow=vegetable]').isDisabled());await restSave('frost harvest');
 // Real paid work and trade support the home. Run a second shop booking.
 await waitTo(day(await save())*24+9);await life('Home');await shopCycle(false);await life('Work');let b=btn(/^Work a shift/);let prior=await save();const amount=await p.evaluate(s=>window.workQuote(s),prior);assert(amount>0);const worked=await cash('work',b,amount,0);assert.equal(worked.counters.jobs,prior.counters.jobs+1);assert(worked.journal.some(e=>e.text[1]==='Earned '+amount+' G.'));
 await waitTo(660);await trade('seed',false);c=await sow(false);assert(c.started<672&&c.ready>672);await waitTo(672);await season(0,'Week of sprouts');assert.deepEqual(cropOf(await save()),c);await harvest(c,false);await restSave('spring return');
 await waitTo(fixture.time+28*24);await trade('vegetable',true);const end=await save();assert.equal(end.time,fixture.time+28*24);assert.equal(end.defeats,fixture.defeats);assert.equal(end.gold-started.gold,transactions.reduce((v,r)=>v+r.receive-r.spend,0));assert.equal(end.time-started.time,transactions.reduce((v,r)=>v+r.dt,0));assert.equal(end.revision-started.revision,transactions.length);for(const g of Object.keys(end.goods))assert.equal(end.goods[g]-started.goods[g],transactions.reduce((v,r)=>v+(r.goods[g]??0),0),g);
 assert(seasonEvidence.length===5);assert.equal(new Set(seasonEvidence.map(s=>s.season)).size,4);assert.equal(new Set(end.businessAccounts.rows.map(r=>r.town)).size,2); // remote day remains within 28-day view
 assert(!end.businessAccounts.rows.some(r=>r.day===day(started)),'oldest activated day expired naturally');
 await restSave('28-day end');
 for(const lang of ['ENGLISH',locale]){
  await restore(end,lang);await nav(lang==='ENGLISH'?'Journal':'旅日誌');await visibleDetails(panel);
  for(const span of [1,7,28]){await click(panel.locator('[data-business-span="'+span+'"]'));const v=sum([...expected.values()].filter(r=>r.day>=day(end)-span+1));assert.equal(await panel.locator('[data-business-overview] [data-business-cash]').getAttribute('data-business-cash'),[v[0],v[1],v[0]-v[1],v[2]].join(','));}
  const towns=panel.locator('[data-business-by-town]');await visibleDetails(towns);assert.equal(await towns.locator('[data-business-town-row]').count(),2);await panel.locator('[data-business-town]').selectOption(abroad);const v=sum([...expected.values()].filter(r=>r.day>=day(end)-27&&r.town===abroad));assert.equal(await panel.locator('[data-business-overview] [data-business-cash]').getAttribute('data-business-cash'),[v[0],v[1],v[0]-v[1],v[2]].join(','));await panel.locator('[data-business-town]').selectOption('');await panel.locator('[data-business-overview]').scrollIntoViewIfNeeded();await shot('end-'+lang);assert.deepEqual(await save(),end);
 }
 assert.deepEqual(errors,[]);console.log('PASS same-save seasonal business',width,height,'elapsed',end.time-started.time,'actions',transactions.length,'gold',started.gold,end.gold,'seasons',JSON.stringify(seasonEvidence),'cash28',JSON.stringify(sum(end.businessAccounts.rows)),'JS0');if(shots)await writeFile(shots+'/season-business-ledger-'+width+'.json',JSON.stringify({start:started.time,end:end.time,initialGold:started.gold,finalGold:end.gold,seasonEvidence,transactions},null,2)+'\n');await context.close();
}
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
