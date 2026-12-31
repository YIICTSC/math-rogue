import {selectInteriorActor} from './frontier-interior-camera-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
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
 let s=base('cashbook-ui'),loc=s.location,key=addressKey(loc);
 // Prepared old-save fixture, with all home/shop/visit/history records produced
 // by existing real operations; no state injection after the normal title resumes.
 const neighbor=atOffset(loc,0);s.knownTowns[addressKey(neighbor)]=neighbor;
 s=step(s,{type:'city-land-buy',town:key,quote:cityLandPrice(s),revision:s.revision});
 for(const c of [6,7,11,12,13,14,18,19])s=step(s,{type:'plot',cell:c,piece:0});
 s=step(s,{type:'plot',cell:6,piece:10000204});s=step(s,{type:'plot',cell:13,piece:10000184});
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
window.model=()=>{
 let s=base('cash-model'),town=addressKey(s.location);
 // Established fixture for the actual stall/worker engine, including a prior
 // accepted facility sale. Analogous to test-frontier-facility-economy.
 s.time=14;s.lastMealAt=14;s.frontier.hydration=14;
 s.workshop[town]={level:2,planted:[s.time]};
 for(const [cell,piece] of [[0,10000040],[12,10000056],[14,10000024]])s=step(s,{type:'plot',cell,piece});
 s.exploredLandmarks[town]=true;
 const person=residentsAt(s.location).find(r=>residentRoutine(r,s.time).working);s.friends[person.id]={resident:person,trust:4,offeredDay:0,visitedDay:0};
 const saleOf=(x,good,worker)=>({type:'trade',sell:true,good,stallSale:true,stallWorker:worker,stallQuote:stallMarket(x).id,stallPrice:stallMarket(x).offers.find(v=>v.good===good)?.price??marketPrice(x,good,true),stallOrder:stallMarket(x).offers.some(v=>v.good===good&&v.bonus)?stallMarket(x).id:undefined});
 s=step(s,saleOf(s,'grain',undefined));check(s.facilityLedger[town].stall.gross>0&&!s.businessAccounts,'prior sale not included');
 s=step(s,{type:'market-journal',town,revision:s.revision});
 check(saveAdventure(s,null)==='saved','old save accepted');const prior=loadAdventures().find(v=>v.id===s.id);check(same(prior,s),'old save exact');
 const start={type:'business-start',revision:s.revision};
 check(play(s,{...start,revision:s.revision-1})===s,'stale start');let a=step(s,start);check(a.time===s.time&&a.gold===s.gold&&same(a.goods,s.goods)&&a.businessAccounts.rows.length===0,'activation no charge or backfill');check(play(a,{...start,revision:a.revision})===a,'duplicate start');
 const feature=stallMarket(a).featured,sell=saleOf(a,feature,person.id),old=a;
 a=step(a,sell);const f=a.facilityLedger[town].stall,b=old.facilityLedger[town].stall,received=f.gross-b.gross;
 check(a.gold-old.gold===received-1,'actual delegated sale');check(same(a.businessAccounts.rows,[{day:dayAt(old.time),town,category:'stall',received,spent:1,entries:1}]),'separate real gross/fee');
 check(play(a,sell)===a,'duplicate delegated real action');check(!a.businessAccounts.rows.some(r=>r.category==='market'),'no double counting');
 const buy=marketPrice(a,'grain',false),sale=marketPrice(a,'grain',true);const x=step(a,{type:'trade',good:'grain',sell:false});a=step(x,{type:'trade',good:'grain',sell:true});
 check(a.businessAccounts.rows.find(r=>r.category==='market').received===sale&&a.businessAccounts.rows.find(r=>r.category==='market').spent===buy&&a.marketJournal.receipts.length===2&&a.marketJournal.receipts[0].price===sale&&a.marketJournal.receipts[1].price===buy,'market independent of facility ledger and old notebook');
 const depleted={...a,gold:0};check(play(depleted,{type:'trade',good:'grain',sell:false})===depleted,'unaffordable trade');
 const pre=a;const waiting=step(a,{type:'town-wait-hour',revision:a.revision});check(same(waiting.businessAccounts,a.businessAccounts),'noncash no entry');a=waiting;
 // Independent negative check for future mixed facility events: only exactly
 // matching gross/fees and net are eligible, no inferred residual.
 const mixed=structuredClone(a);mixed.gold+=3;mixed.facilityLedger[town].stall.gross+=5;mixed.facilityLedger[town].stall.jobs++;
 recordBusiness(a,mixed,sell);check(same(mixed.businessAccounts,a.businessAccounts),'ambiguous mixed delta excluded');
 // Legacy-shaped legal time boundary fixture; no fabricated receipt. Paid
 // ordinary meal crosses midnight, initial date must receive the charge.
 let edge=base('cash-edge');edge.time=23;edge.lastMealAt=8;edge.frontier.hydration=23;
 edge=step(edge,{type:'business-start',revision:edge.revision});const mealBefore=edge;edge=step(edge,{type:'inn-meal'});
 check(edge.time===24&&edge.businessAccounts.rows[0].day===1&&edge.businessAccounts.rows[0].spent===mealBefore.gold-edge.gold,'midnight action date');
 check(businessPeriod(edge,1).total.entries===0&&businessPeriod(edge,7).total.entries===1,'period boundary');
 let horizon=structuredClone(edge);horizon.time=27*24+23;horizon.lastMealAt=horizon.time;horizon.frontier.hydration=horizon.time;
 check(validBusinessAccounts(horizon),'last retained calendar day');
 horizon=step(horizon,{type:'town-wait-hour',revision:horizon.revision});check(horizon.businessAccounts.rows.length===0&&validBusinessAccounts(horizon),'prune after 28-day boundary with no cash');
 // A loss/rescue fee in the same accepted work turn is expressly excluded.
 // Real work receives wages and then rescue charges the separate fee.
 let danger=base('cash-rescue');danger.hp=1;danger.time=23;danger.lastMealAt=23;danger.frontier.hydration=0;danger.frontier.rules.weather=true;
 danger=step(danger,{type:'business-start',revision:danger.revision});
 const rescued=step(danger,{type:'life',activity:'work'}),wage=rescued.businessAccounts.rows[0];
 const logged=rescued.journal.find(r=>r.text[1].startsWith('Earned ')),fee=rescued.journal.find(r=>r.text[1].includes('Rescue cost'));
 check(rescued.defeats===danger.defeats+1&&logged&&fee&&wage.category==='work'&&wage.received===Number(logged.text[1].match(/[0-9]+/)[0])&&wage.spent===0&&rescued.gold===danger.gold+wage.received-Number(fee.text[1].match(/[0-9]+/)[0]),'wage recorded but rescue fee excluded '+JSON.stringify({gold:rescued.gold,old:danger.gold,defeats:rescued.defeats,wage,logged,fee}));
 const bad=[r=>r.rows[0].town='unknown',r=>r.rows[0].day=0,r=>r.rows[0].day=99,r=>r.rows[0].received=-1,r=>r.rows[0].entries=999999,r=>r.rows[0].category='unknown',r=>r.rows.push(r.rows[0]),r=>r.startedAt=a.time+1,r=>r.rows[0].something=1,r=>r.rows[0].spent=Infinity];
 check(saveAdventure(a,s.revision)==='saved','new save accepted');check(same(loadAdventures().find(v=>v.id===a.id),a),'new save exact');
 for(const corrupt of bad){const v=structuredClone(a);corrupt(v.businessAccounts);check(!validBusinessAccounts(v)&&saveAdventure(v,a.revision)==='unavailable','corrupt rejected')}
 deleteAdventure(s.id);
 return {gross:received,fee:1,buy,sale,invalid:bad.length,boundary:true};
};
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
for(const [width,height,locale,days] of [[1200,850,'JAPANESE',7],[390,844,'JAPANESE',7],[320,568,'JAPANESE',2],[568,320,'ENGLISH',2],[844,390,'HIRAGANA',2]].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').map(Number).includes(w))){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<1200,hasTouch:width<1200});const p=await context.newPage();p.setDefaultTimeout(25000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const save=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).slots[0],KEY);
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'}),click=async l=>{await l.scrollIntoViewIfNeeded();if(width<1200)await l.tap();else await l.click()};
 const nav=name=>click(p.locator('.sa-nav').getByRole('button',{name,exact:true}));
 const life=async panel=>{await nav('Town life');await click(p.locator('.sa-panel-navigation').getByRole('button',{name:panel,exact:true}))};
 const restore=async(expected,lang='ENGLISH')=>{await click(p.locator('.sa-status > button').first());await p.locator('.sa-frontier-title').waitFor();await p.goto(url+'?lang='+lang);await click(p.locator('.sa-frontier-journeys > button.sa-primary').first());await p.locator('[data-frontier-screen=play]').waitFor();assert.deepEqual(await save(),expected)};
 const shot=async name=>{assert.equal(await p.evaluate(()=>document.querySelector('.sa-app')?.scrollWidth>innerWidth+1),false,name+' horizontal overflow');if(shots)await p.screenshot({path:shots+'/cashbook-'+width+'-'+name+'.jpg',type:'jpeg',quality:88})};
 await p.goto(url);await p.locator('.sa-frontier-title').waitFor();if(width===1200||process.env.WIDTH){console.log('PASS business model',JSON.stringify(await p.evaluate(()=>window.model())))}
 const fixture=await p.evaluate(()=>window.prepare());console.log('prepared',width,fixture.time,fixture.gold);
 await p.reload();await click(p.locator('.sa-frontier-journeys > button.sa-primary').first());await p.locator('[data-frontier-screen=play]').waitFor();assert.deepEqual(await save(),fixture);
 const homeOf=s=>s.workshop[address(fixture)];
 await nav('Journal');const panel=p.locator('[data-business-accounts]');await click(panel.locator('summary').first());await shot('before-start');await click(panel.locator('[data-business-start]'));const started=await save();
 assert.equal(started.time,fixture.time);assert.equal(started.gold,fixture.gold);assert.deepEqual(started.goods,fixture.goods);assert.deepEqual(started.businessAccounts,{startedAt:fixture.time,rows:[]});assert.deepEqual(homeOf(started).shop,homeOf(fixture).shop);
 const expected=new Map(),cash=async (category,locator,receive,spend)=>{
  const before=await save();await click(locator);const after=await save();
  assert.equal(after.revision,before.revision+1,'actual accepted '+category);assert.equal(after.gold-before.gold,receive-spend,'actual amount '+category);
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
 const waitTo=async target=>{while((await save()).time<target){const s=await save();if(s.time-s.lastMealAt>=10){await meal(false);continue;}await life('Home');if(target-s.time>=8){await cash('services',btn('Sleep at home'),0,0)}else await cash('services',p.locator('[data-town-wait-hour]').first(),0,0)}};
 const marketTrade=async()=>{await life('Market');for(const [good,sell] of [['ration',false],['grain',true]]){const b=p.locator('[data-good="'+good+'"]').getByRole('button',{name:sell?/^Sell/:/^Buy/});const amount=+((await b.innerText()).match(/[0-9]+/)[0]);await cash('market',b,sell?amount:0,sell?0:amount);}};
 for(let i=0;i<days;i++){
  await marketTrade();
  if(i===0||i===4){await merchant();await life('Home');await visibleDetails(lodge());assert(await lodge().locator('[data-lodging-reserve]').isEnabled());await cash('home-lodging',lodge().locator('[data-lodging-reserve]'),0,0);assert(await lodge().locator('[data-lodging-collect]').isDisabled());}
  if(i===1||i===5){await life('Home');await visibleDetails(lodge());const v=await p.evaluate(s=>window.lodging(s),await save());assert(v.canCollect);await cash('home-lodging',lodge().locator('[data-lodging-collect]'),v.price,0);}
  if(i===0)await property();else await life('Home');await shopCycle(i===2);
  if(i===0||i===3)await meal(true);
  if(i===3){await nav('Map');if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));const b=await save();await click(p.locator('[data-road-step="1"]'));await p.waitForFunction(({key,revision})=>JSON.parse(localStorage.getItem(key)).slots[0].revision>revision,{key:KEY,revision:b.revision});if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));assert.notDeepEqual((await save()).location,b.location);await marketTrade();await nav('Map');if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));const n=await save();await click(p.locator('[data-road-step="3"]'));await p.waitForFunction(({key,revision})=>JSON.parse(localStorage.getItem(key)).slots[0].revision>revision,{key:KEY,revision:n.revision});if(await p.locator('[data-leave-trail]').count())await click(p.locator('[data-leave-trail]'));assert.deepEqual((await save()).location,b.location);}
  await waitTo((Math.floor(fixture.time/24)+i+1)*24+9);
  const current=await save();assert.equal(current.defeats,fixture.defeats,'not rescued during real economy');await restore(current);
  console.log('cash day',width,i+1,current.time,current.gold,'rows',current.businessAccounts.rows.length);
 }
 const end=await save();assert.equal(end.time-fixture.time,days*24);assert.equal(end.gold-started.gold,sum(end.businessAccounts.rows)[0]-sum(end.businessAccounts.rows)[1]);
 assert(end.businessAccounts.rows.some(r=>r.category==='home-shop')&&end.businessAccounts.rows.some(r=>r.category==='home-lodging')&&end.businessAccounts.rows.some(r=>r.category==='market'));
 for(const lang of ['ENGLISH',locale]){
  await restore(end,lang);await nav(lang==='ENGLISH'?'Journal':lang==='HIRAGANA'?'たびにっし':'旅日誌');await visibleDetails(panel);
  for(const span of [1,7,28]){await click(panel.locator('[data-business-span="'+span+'"]'));const filtered=end.businessAccounts.rows.filter(r=>r.day>=Math.max(day(started),day(end)-span+1)),v=sum(filtered);assert.equal(await panel.locator('[data-business-overview] [data-business-cash]').getAttribute('data-business-cash'),[v[0],v[1],v[0]-v[1],v[2]].join(','));}
  await panel.locator('[data-business-overview]').scrollIntoViewIfNeeded();await shot('full-period-'+lang);
  const beforeView=await save();const byDay=panel.locator('[data-business-by-day]');await visibleDetails(byDay);assert.equal(await byDay.locator('[data-business-day]').count(),days+1);await click(byDay.locator('summary'));await click(panel.locator('[data-business-span="7"]'));const towns=panel.locator('[data-business-by-town]');await visibleDetails(towns);
  assert.equal(await towns.locator('[data-business-town-row]').count(),days===7?2:1);
  if(days===7){const other=[...new Set(end.businessAccounts.rows.map(r=>r.town))].find(t=>t!==address(end));await panel.locator('[data-business-town]').selectOption(other);const filtered=end.businessAccounts.rows.filter(r=>r.town===other&&r.day>=day(end)-6),v=sum(filtered);assert.equal(await panel.locator('[data-business-overview] [data-business-cash]').getAttribute('data-business-cash'),[v[0],v[1],v[0]-v[1],v[2]].join(','));await panel.locator('[data-business-town]').selectOption('');}
  assert.deepEqual(await save(),beforeView,'view/filter never changes save');await panel.locator('[data-business-overview]').scrollIntoViewIfNeeded();await shot('ledger-'+lang);
  assert.equal(await panel.locator('[data-business-overview] [data-business-cash]').evaluate(e=>e.scrollWidth>e.clientWidth+1),false,'amount cells fit');
 }
 assert.deepEqual(errors,[]);console.log('cashbook category totals',width,JSON.stringify(Object.fromEntries([...new Set(end.businessAccounts.rows.map(r=>r.category))].map(category=>[category,sum(end.businessAccounts.rows.filter(r=>r.category===category))]))));console.log('PASS real business cashbook',width,height,days,'days',sum(end.businessAccounts.rows),'wallet',started.gold,end.gold,'towns',new Set(end.businessAccounts.rows.map(r=>r.town)).size,'JS0');await context.close();
}
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
