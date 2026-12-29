import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures} from './save';
import {addressKey,dayAt,residentsAt,residentRoutine} from './world';
import {dailyBundle,marketPrice,stallMarket,supplyOrder} from './life';
import {accountTotal,accountNet,validFacilityLedger} from './facilityEconomy';
const root=createRoot(document.querySelector('main'));
function check(v,message){if(!v)throw Error(message)}
function fixture(id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 const key=addressKey(s.location);s.time+=(14-s.time%24+24)%24;
 s.workshop[key]={level:2,planted:[s.time]};
 s.gold=70;
 for(const good of Object.keys(s.goods))s.goods[good]=30;
 for(const [cell,piece] of [[0,10000040],[12,10000056],[14,10000024]]){
  const a=play(s,{type:'plot',cell,piece});check(a!==s,'fixture placement');s=a;
 }
 s.exploredLandmarks[key]=true;
 const person=residentsAt(s.location).find(r=>residentRoutine(r,s.time).working);
 check(person,'resident on duty');s.friends[person.id]={resident:person,trust:4,offeredDay:0,visitedDay:0};
 return {s,key,worker:person.id};
}
const saleOf=(s,good,worker)=>({type:'trade',sell:true,good,stallSale:true,stallWorker:worker,
 stallQuote:stallMarket(s).id,stallPrice:stallMarket(s).offers.find(v=>v.good===good)?.price??marketPrice(s,good,true),
 stallOrder:stallMarket(s).offers.some(v=>v.good===good&&v.bonus)?stallMarket(s).id:undefined});
const ledger=(s,key)=>s.facilityLedger?.[key];
const {s:original,key,worker}=fixture('economy-model');
check(original.facilityLedger===undefined&&saveAdventure(original,null)==='saved','legacy save');
check(loadAdventures().find(a=>a.id===original.id).facilityLedger===undefined,'legacy not backfilled');
const featured=stallMarket(original).featured;
const special=saleOf(original,featured,worker);
const price=marketPrice(original,featured,true)+4;
const harvest={type:'build',mode:'harvest',worker};
const craft={type:'craft',recipe:'seed',worker};
const delivery={type:'trade',sell:true,supply:true,good:supplyOrder(original).good,courier:worker};
for(const [name,invalid] of [
 ['no gold',{...original,gold:0}],
 ['no stock',{...original,goods:{...original.goods,[featured]:0}}],
 ['not trusted',{...original,friends:{[worker]:{...original.friends[worker],trust:3}}}],
 ['party member',{...original,followers:[worker]}],
 ['off duty',{...original,time:original.time-2}],
 ['no stall',{...original,workshop:{[key]:{level:1,planted:[]}}}],
]){
 const action=name==='off duty'?saleOf(invalid,featured,worker):special;
 check(play(invalid,action)===invalid,name);
}
check(play(original,{...special,stallOrder:undefined})===original,'premium cannot omit order');
check(play(original,{...special,stallPrice:price+1})===original,'changed gross price rejected');
check(play(original,{...special,stallQuote:undefined})===original,'missing date quote rejected');
check(play(original,{...special,supply:true})===original,'cannot mix delivery and sale flags');
check(play(original,{...special,good:'ore',stallOrder:undefined})===original,'stall stocks only listed goods');
for(const priorJob of [harvest,craft,delivery]){
 const busy=play(original,priorJob);
 check(busy!==original&&play(busy,special)===busy,'prior job blocks sale');
}
let s=play(original,special);
check(s!==original&&s.gold===original.gold+price-1&&s.goods[featured]===original.goods[featured]-1&&s.time===original.time&&s.xp===original.xp,'delegated special receipt');
check(s.friends[worker].dispatchDay===dayAt(s.time)&&s.counters.trades===original.counters.trades+1,'one shift/transaction');
check(ledger(s,key).stall.jobs===1&&ledger(s,key).stall.gross===price&&ledger(s,key).stall.fees===1,'ledger recorded once');
check(play(s,special)===s&&play(s,harvest)===s&&play(s,craft)===s&&play(s,delivery)===s,'duplicate, harvest, craft and delivery rejected after sale');
check(play(s,saleOf(s,'grain',worker))===s,'ordinary sale also uses daily quota');
let basePrice=marketPrice(s,featured,true);
const manual=play(s,saleOf(s,featured,undefined));
check(manual!==s&&manual.gold===s.gold+basePrice&&manual.time===s.time&&manual.xp===s.xp,'manual regular unchanged');
check(ledger(manual,key).stall.gross===price+basePrice&&ledger(manual,key).stall.fees===1,'manual and delegated balances');
const townTrade=play(manual,{type:'trade',good:'grain',sell:true});
check(townTrade.gold>manual.gold&&JSON.stringify(townTrade.facilityLedger)===JSON.stringify(manual.facilityLedger),'ordinary market is not stall revenue');
check(saveAdventure(townTrade,original.revision)==='saved','save facility ledger');
let reload=loadAdventures().find(a=>a.id===original.id);
check(JSON.stringify(reload.facilityLedger)===JSON.stringify(townTrade.facilityLedger)&&play(reload,saleOf(reload,'grain',worker))===reload,'reload prevents commission replay');
let tomorrow={...reload,time:reload.time+24};
check(stallMarket(tomorrow).id!==special.stallOrder&&play(tomorrow,special)===tomorrow,'old bonus id rejected');
check(play(tomorrow,saleOf(reload,'grain',worker))===tomorrow,'stale ordinary sale quote rejected across days');
const second=saleOf(tomorrow,'grain',worker);
s=play(tomorrow,second);
check(s!==tomorrow&&ledger(s,key).stall.delegated===2&&ledger(s,key).stall.fees===2,'next day regular sale');
let next={...s,time:s.time+24};
s=play(next,harvest);
check(s!==next&&ledger(s,key).harvest.fees===1&&ledger(s,key).harvest.gross===0,'harvest costs');
next={...s,time:s.time+24};
s=play(next,craft);
check(s!==next&&ledger(s,key).workshop.fees===1&&ledger(s,key).workshop.gross===0,'workshop costs');
next={...s,time:s.time+24};
const bundle=dailyBundle(next);
s=play(next,{type:'trade',sell:true,supply:true,good:bundle.good,bundleId:bundle.id,courier:worker});
check(s!==next&&ledger(s,key).delivery.units===2&&ledger(s,key).delivery.jobs===1&&ledger(s,key).delivery.gross===bundle.price&&ledger(s,key).delivery.fees===1,'commissioned delivery records two units once');
const total=accountTotal(ledger(s,key));
check(total.fees===5&&accountNet(total)===total.gross-5,'facility total and costs');
let moved=play(s,{type:'travel',direction:1});
const other=addressKey(moved.location);
check(other!==key&&Object.hasOwn(moved.knownTowns,other),'real region travel');
moved.workshop[other]={level:1,planted:[]};
moved=play(moved,{type:'plot',cell:0,piece:10000040});
const regionPrice=marketPrice(moved,'grain',true);
check(play(moved,{...saleOf(moved,'grain',undefined),stallQuote:stallMarket(s).id})===moved,'other town quote rejected');
moved=play(moved,saleOf(moved,'grain',undefined));
check(ledger(moved,other).stall.gross===regionPrice&&JSON.stringify(ledger(moved,key))===JSON.stringify(ledger(s,key)),'per-town accounting isolated');
check(validFacilityLedger(moved.facilityLedger,moved.knownTowns),'valid two-town ledger');
check(!validFacilityLedger({wrong:ledger(moved,key)},moved.knownTowns),'unknown address rejected');
check(!validFacilityLedger({[key]:{stall:{jobs:1,units:1,gross:5,delegated:1,fees:0}}},moved.knownTowns),'inconsistent commission rejected');
// Mastery changes only physical production caps for personal harvests, never commissions.
for(const [category,skill,base] of [['crops','farmer',6],['apiary','beekeeper',2],['livestock','poultry',3]]){
 const practice={[skill]:{days:3,lastDay:3}};
 const row={jobs:2,units:2*base+1,gross:0,delegated:1,fees:1};
 check(!validFacilityLedger({[key]:{[category]:row}},moved.knownTowns),'old unmastered max remains '+category);
 check(validFacilityLedger({[key]:{[category]:row}},moved.knownTowns,practice),'legitimate personal mastery output '+category);
 check(!validFacilityLedger({[key]:{[category]:{...row,units:row.units+1}}},moved.knownTowns,practice),'delegated extra rejected '+category);
}

check(saveAdventure({...moved,facilityLedger:{[other]:{stall:{jobs:1,units:1,gross:-1,fees:0,delegated:0}}}},reload.revision)==='unavailable','invalid save rejected');
check(saveAdventure(moved,reload.revision)==='saved','two-town save');
check(JSON.stringify(loadAdventures().find(a=>a.id===original.id).facilityLedger)===JSON.stringify(moved.facilityLedger),'two-town reload');

const uiFixture=fixture('economy-ui');
let current=uiFixture.s;
const uiKey=uiFixture.key;
const send=action=>{const previous=current;current=play(current,action);render();return current!==previous};
function render(){root.render(<PlotBuilder home={current.workshop[addressKey(current.location)]} s={current} t={v=>v[0]} send={send}/>)}
window.stall=()=>({good:stallMarket(current).featured,price:marketPrice(current,stallMarket(current).featured,true),claimed:stallMarket(current).claimed,
 gold:current.gold,goods:current.goods[stallMarket(current).featured],time:current.time,xp:current.xp,worker:uiFixture.worker,ledger:current.facilityLedger});
window.saveUi=()=>saveAdventure(current,null);
window.reclaimFixtures=()=>{for(const cell of [0,12,14])current=play(current,{type:'plot',cell,piece:null});render()};
window.regionDemo=()=>{
 current=play(current,{type:'travel',direction:1});
 const other=addressKey(current.location);
 current.workshop[other]={level:1,planted:[]};
 current=play(current,{type:'plot',cell:0,piece:10000040});
 current=play(current,saleOf(current,'grain',undefined));
 render();
};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',error=>errors.push(error.message));
  await p.route('**/*',r=>{
   const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await p.goto('http://localhost/');
  await p.addStyleTag({path:dir+'/adventure.css'});
  await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-stall-delegate] > summary').tap();
  const before=await p.evaluate(()=>window.stall());
  await p.locator('[data-stall-delegate-good]').selectOption(before.good);
  if(process.env.SHOTS){
   mkdirSync(process.env.SHOTS,{recursive:true});
   await p.locator('[data-stall-delegate]').screenshot({path:process.env.SHOTS+'/stall-order-'+width+'.jpg',type:'jpeg'});
  }
  const workerButton=p.locator('[data-stall-worker]').first();
  assert.equal(await workerButton.getAttribute('data-stall-worker'),before.worker);
  await workerButton.tap();
  await p.locator('[data-stall-next-worker]').first().waitFor();
  assert.equal(await p.locator('[data-stall-next-worker]').first().getAttribute('data-stall-next-worker'),before.worker);
  const after=await p.evaluate(()=>window.stall());
  assert.equal(after.claimed,true);
  assert.equal(after.gold,before.gold+before.price+3);
  assert.equal(after.goods,before.goods-1);
  assert.equal(after.time,before.time);
  assert.equal(after.xp,before.xp);
  await p.locator('[data-shop] > summary').tap();
  await p.locator('[data-stall-good="'+before.good+'"]').tap();
  const manual=await p.evaluate(()=>window.stall());
  assert.equal(manual.gold,after.gold+before.price);
  const row=Object.values(manual.ledger)[0].stall;
  assert.deepEqual(row,{jobs:2,units:2,gross:before.price*2+4,fees:1,delegated:1});
  await p.locator('[data-facility-ledger] > summary').tap();
  assert.equal(await p.locator('[data-ledger-metric="gross"]').textContent(),row.gross+' G');
  assert.equal(await p.locator('[data-ledger-metric="fees"]').textContent(),'1 G');
  assert.equal(await p.locator('[data-ledger-metric="net"]').textContent(),'+'+(row.gross-1)+' G');
  assert.equal(await p.evaluate(()=>window.saveUi()),'saved');
  if(process.env.SHOTS){
   mkdirSync(process.env.SHOTS,{recursive:true});
   await p.locator('[data-stall-delegate]').screenshot({path:process.env.SHOTS+'/stall-worker-'+width+'.jpg',type:'jpeg'});
   await p.locator('[data-facility-ledger]').screenshot({path:process.env.SHOTS+'/stall-ledger-'+width+'.jpg',type:'jpeg'});
  }
  await p.evaluate(()=>window.reclaimFixtures());
  await p.locator('[data-garden-services]').waitFor({state:'detached'});
  assert.equal(await p.locator('[data-facility-ledger] [data-ledger-metric="gross"]').textContent(),row.gross+' G');
  if(width===1200){
   await p.evaluate(()=>window.regionDemo());
   const others=p.locator('[data-facility-ledger] details[data-town-ledger]');
   await others.first().locator('summary').tap();
   await p.locator('[data-town-ledger] [data-ledger-metric="gross"]').last().waitFor();
   assert.equal(await p.locator('[data-town-ledger]').count(),2);
   if(process.env.SHOTS)await p.locator('[data-facility-ledger]').screenshot({path:process.env.SHOTS+'/town-ledgers.jpg',type:'jpeg'});
  }
  assert.equal(await p.locator('[data-facility-ledger]').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  assert.deepEqual(errors,[]);
  console.log('PASS stall delegate and facility ledger',width,height);
  await p.close();
 }
}finally{await browser.close()}
