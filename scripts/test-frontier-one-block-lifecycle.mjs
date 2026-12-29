import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const longIsland=process.env.LONG_ISLAND==='1';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,FREIGHT_CARGO,freightHours,canBuildFreightpost,canBuildOven,BAKERY_LICENSE,BAKERY_ORDERS,bakeryConditions,bakerySoldToday,canBuildCanteen,canBuildCeramics,ceramicStartedToday,mealPrepaid,innRegions,canBuildOrchard,provisionCapacity,mealGuests,INN_REWARDS,PARCEL_REWARDS,SEED_CONTRACT_REWARDS,seedContractBatchAvailable} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
import {edgeAt,edgeKey,roomForBed,hasHome,connectedArchitecture,islandNear} from '${dir}/oneBlockArchitecture';
import {marketKey,regionalOffer,residentRequest,requestKey} from '${dir}/oneBlockMarket';
import {DEFENSE_REWARD,defenseDistance} from '${dir}/oneBlockDefense';
import {travelTicketCost,surveyDone} from '${dir}/oneBlockSurvey';
import {defaultCharacter,startAdventure} from '${dir}/state';
const assert=(pass,msg)=>{if(!pass)throw Error(msg)};
let trace=[],fresh,baselineRevision;const go=(s,a)=>{const n=step(s,a);assert(n!==s&&validOneBlock(n),'rejected or invalid '+JSON.stringify(a));trace.push({a,expected:n});return n};
const move=(s,cell)=>s.player===cell?s:go(s,{type:'walk',cell});
const approach=(s,cell)=>near(s.player,cell)?s:go(s,{type:'approach',cell});
const gather=s=>{s=approach(s,CORE);if(!s.energy)s=go(s,{type:'rest'});return go(s,{type:'gather'})};
const waitFor=(s,test)=>{for(let i=0;i<60&&!test(s);i++)s=go(s,{type:'rest'});assert(test(s),'time gate impossible');return s};
function prep(){
 let s=fresh;
 s=gather(s);
 for(const cell of ['1,0','0,1','-1,0'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=go(s,{type:'fixture',cell:'1,0',fixture:'workbench'});
 s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'fixture',cell:'0,1',fixture:'chest'});s=go(s,{type:'fixture',cell:'-1,0',fixture:'garden'});
 s=go(s,{type:'plant',cell:'-1,0'});s=go(s,{type:'rest'});s=go(s,{type:'rest'});s=go(s,{type:'harvest',cell:'-1,0'});
 s=gather(s);s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'floor',cell:'0,-1',surface:'soil'});s=move(s,'0,-1');
 for(const cell of ['1,-1','-1,-1'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=waitFor(s,p=>[7,8].includes(p.time%24));
 assert(Object.keys(s.tiles).length===7&&s.stock.plank===2&&s.stock.wood===1,'fixture prep');
 return s;
}
function firstResident(s){
 assert(step(s,{type:'fixture',cell:'1,-1',fixture:'bed'})===s,'bed before eight tiles');
 s=go(s,{type:'floor',cell:'0,-2',surface:'soil'});s=go(s,{type:'fixture',cell:'1,-1',fixture:'bed'});
 assert(s.residents.koharu?.joinedAt===undefined&&s.residents.koharu?.bed==='1,-1','visitor arrival');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'visitor cannot work');
 s=go(s,{type:'invite',id:'koharu'});assert(s.residents.koharu.trust===1,'invite trust');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'untrusted cannot work');
 s=go(s,{type:'talk',id:'koharu'});assert(step(s,{type:'talk',id:'koharu'})===s,'daily talk');
 s=go(s,{type:'gift',id:'koharu'});assert(s.residents.koharu.trust===4,'gift trust');
 const seed=s.stock.seed,grain=s.stock.grain,time=s.time,energy=s.energy;
 s=go(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'});
 assert(s.stock.seed===seed-1&&s.stock.grain===grain-1&&s.time===time&&s.energy===energy,'real commissioned planting');
 s=go(s,{type:'rest'});s=go(s,{type:'rest'});
 assert(step(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'})===s,'daily quota even when mature');
 const worked=islandDay(s);s=waitFor(s,p=>islandDay(p)>worked&&residentRoutine(p,'koharu')?.working);
 const before=s.stock.grain,harvests=s.crops;
 s=go(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'});
 assert(s.stock.grain===before+2&&s.crops===harvests+1&&s.residents.koharu.workCount===2,'commission harvest yields minus fee');
 return s;
}
function grow(s,count){
 for(let i=0;Object.keys(s.tiles).length<count&&i<200;i++){
   if(!s.stock.soil)s=gather(s);
   const target=frontierCells(s).find(c=>walkRoute(s,c,true)!==null);
   assert(target,'reachable edge');
   s=approach(s,target);s=go(s,{type:'floor',cell:target,surface:'soil'});
 }
 assert(Object.keys(s.tiles).length===count,'growth count');return s;
}

function facility(s,kind,build=true){
 for(const cell of Object.keys(s.tiles).filter(c=>c!==CORE&&!s.tiles[c].fixture&&walkRoute(s,c,true)!==null)){
   const n=near(s.player,cell)?s:step(s,{type:'approach',cell});if(n.player===cell)continue;
   const r=step(n,{type:'fixture',cell,fixture:kind});
   if(r!==n){assert(validOneBlock(r),'invalid '+kind);if(n!==s)go(s,{type:'approach',cell});if(build)go(n,{type:'fixture',cell,fixture:kind});return {before:n,cell,after:r};}
 }
 throw Error('no site for '+kind);
}
function prepTravel(){
 let s=home();s=grow(s,14);
 for(let i=0;i<80&&(s.stock.wood<5||s.stock.stone<4||s.stock.grain<10);i++)s=gather(s);
 assert(s.stock.wood>=5&&s.stock.stone>=4&&s.stock.grain>=10,'travel resources');
 s=approach(s,'1,0');s=go(s,{type:'make-planks'});s=go(s,{type:'make-planks'});
 s=go(s,{type:'rest'});
 const shop=facility(s,'skyshop'),dock=facility(shop.after,'dock');
 return {initial:shop.before,shop:shop.cell,dock:dock.cell,built:dock.after};
}
const BED='1,-1',INSIDE='1,-2',OUTSIDE='0,-2';
const PLAN=[{cell:BED,direction:0,kind:'fence'},{cell:BED,direction:1,kind:'fence'},{cell:BED,direction:2,kind:'fence'},{cell:INSIDE,direction:0,kind:'stone'},{cell:INSIDE,direction:3,kind:'fence'},{cell:INSIDE,direction:2,kind:'door'}];
function prepBuild(){
 let s=firstResident(prep());
 for(let i=0;i<100&&(s.stock.wood<15||s.stock.stone<6||s.stock.soil<2);i++)s=gather(s);
 s=approach(s,'1,0');for(let i=0;i<6;i++)s=go(s,{type:'make-planks'});
 s=move(s,OUTSIDE);s=go(s,{type:'floor',cell:INSIDE,surface:'soil'});
 s=go(s,{type:'floor',cell:'0,-3',surface:'soil'});s=move(s,'0,-3');s=go(s,{type:'floor',cell:'1,-3',surface:'soil'});s=move(s,INSIDE);
 assert(step(s,{type:'designate-home',bed:BED})===s,'unwalled bed cannot be designated');
 return s;
}
function home(){
 let s=prepBuild();
 for(const e of PLAN)s=go(s,{type:'build-edge',...e});
 s=go(s,{type:'designate-home',bed:BED});
 assert(hasHome(s,BED),'actual furnished home');return s;
}
const site=(s,fixture)=>Object.entries(s.tiles).find(([,t])=>t.fixture===fixture)[0];
function fund(s,region){
 const cost=travelTicketCost(s,region),shop=site(s,'skyshop');
 while(s.tickets<cost){
   if(s.stock.grain<2&&s.stock.wood<3&&s.stock.stone<3)s=gather(s);
   else {s=approach(s,shop);const material=s.stock.grain>=2?'grain':s.stock.wood>=3?'wood':'stone';s=go(s,{type:'ticket',material});}
 }
 if(!s.energy)s=go(s,{type:'rest'});
 return approach(s,site(s,'dock'));
}
function surveyTrip(s,idx,region='grove'){
 s=fund(s,region);const before=s.tickets,cost=travelTicketCost(s,region);s=go(s,{type:'depart',region});assert(s.tickets===before-cost,'actual discounted ticket cost');
 const node=expeditionNodes(region,s.tripSerial)[idx];
 s=go(s,{type:'expedition-move',cell:node.cell});s=go(s,{type:'expedition-collect'});
 s=go(s,{type:'expedition-move',cell:LANDING});return go(s,{type:'expedition-return'});
}

function prepBakery(){
 let s=prepTravel().built;
 s=surveyTrip(s,0,'coast');s=surveyTrip(s,0,'grove');
 assert(canBuildOven(s),'actual coast contact and housed resident');
 for(let i=0;i<100&&(s.stock.wood<25||s.stock.stone<15||s.stock.soil<8||s.stock.grain<14);i++)s=gather(s);
 s=approach(s,'1,0');while(s.stock.plank<10)s=go(s,{type:'make-planks'});
 s=grow(s,21);const oven=facility(s,'oven');s=oven.after;
 assert(step(s,{type:'bakery-open'})===s,'license needs prior baked food and trading');
 for(let i=0;i<3;i++)s=go(s,{type:'bake-provisions'});
 s=approach(s,site(s,'dock'));s=go(s,{type:'market-trade',region:'coast',slot:0});s=go(s,{type:'market-trade',region:'grove',slot:0});
 assert(Object.values(bakeryConditions(s)).every(Boolean),'actual license prerequisites');
 s=approach(s,site(s,'oven'));
 // Stand at the oven in daytime to allow a deliberate same-day duplicate test.
 s=waitFor(s,p=>p.time%24>=6&&p.time%24<=10);
 return s;
}
function prepCanteen(){
 let n=prepBakery();n=go(n,{type:'bakery-open'});n=approach(n,site(n,'dock'));n=waitFor(n,p=>p.time%24<23);
 n=go(n,{type:'bakery-sell',region:'coast'});
 n=waitFor(n,p=>residentRoutine(p,'koharu')?.working&&p.residents.koharu.workDay!==islandDay(p));
 n=move(n,residentRoutine(n,'koharu').position);n=go(n,{type:'work-plan',id:'koharu',payment:'bakery-grain'});
 n=waitFor(n,p=>!!p.bakery.staffed);
 assert(n.bakery.staffed.batches===1&&!canBuildCanteen(n),'requires actual island expansion');
 n=move(n,residentRoutine(n,'koharu').position);n=go(n,{type:'work-plan',id:'koharu',payment:'off'});
 n=grow(n,22);
 for(let i=0;i<100&&(n.stock.wood<8||n.stock.stone<3||n.stock.grain<6);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<4)n=go(n,{type:'make-planks'});
 assert(canBuildCanteen(n),'actual bake & 22 tiles');
 const f=facility(n,'canteen',false);n=waitFor(f.before,p=>p.time%24>=16&&p.time%24<20);
 const build={type:'fixture',cell:f.cell,fixture:'canteen'};
 assert(step(n,build)!==n,'real site remains buildable');
 return {s:n,cell:f.cell};
}
function prepCeramics(){
 const prepared=prepCanteen();let n=go(prepared.s,{type:'fixture',cell:prepared.cell,fixture:'canteen'});
 n=waitFor(n,p=>p.time%24>=17&&p.time%24<21);n=go(n,{type:'community-meal'});
 assert(!canBuildCeramics(n),'serve meal before redeeming');
 const day=islandDay(n);n=waitFor(n,p=>islandDay(p)>day&&residentRoutine(p,'koharu')?.working);
 n=move(n,residentRoutine(n,'koharu').position);
 n=go(n,{type:'commission',id:'koharu',job:'bake',cell:site(n,'oven')});
 assert(n.canteen.last.used.includes('koharu')&&n.canteen.redeemed===1,'real redeemed stipend');
 n=grow(n,24);
 for(let i=0;i<100&&(n.stock.wood<8||n.stock.stone<9||n.stock.soil<8||n.stock.grain<8);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<8)n=go(n,{type:'make-planks'});
 const f=facility(n,'ceramics',false);assert(canBuildCeramics(f.before),'earns studio');
 return {s:f.before,cell:f.cell,canteen:prepared.cell};
}
function batch(s){
 let n=go(s,{type:'ceramics-start'});assert(n.stock.soil===s.stock.soil-2&&n.stock.stone===s.stock.stone-1&&n.stock.wood===s.stock.wood-1&&n.ceramics.readyAt===s.time+3&&n.ceramics.stored===s.ceramics.stored,'paid start without finished goods');
 assert(step(n,{type:'ceramics-collect'})===n&&step(n,{type:'ceramics-start'})===n,'no fast/repeated start');
 n=waitFor(n,p=>p.time>=p.ceramics.readyAt);
 const after=go(n,{type:'ceramics-collect'});assert(after.ceramics.stored===s.ceramics.stored+2&&after.ceramics.made===s.ceramics.made+2,'actual collection');
 assert(step(after,{type:'ceramics-collect'})===after,'cannot collect twice');
 return after;
}


// Continue the identical first 292 actions; all resources thereafter are
// produced or paid by real actions in the same island. No edited fixture.
const longEnabled=${JSON.stringify(longIsland)};
function longSettlement(n){
 const assertStock=(before,after,delta)=>{for(const key of Object.keys(before.stock))assert(after.stock[key]===before.stock[key]+(delta[key]??0),'stock '+key+' '+JSON.stringify(delta))};
 const at=(s,f)=>{const loc=site(s,f);if(islandNear(s,s.player,loc))return s;const next=go(s,{type:'approach',cell:loc});assert(islandNear(next,next.player,loc),'facility adjacency '+f);return next};
 const boards=(s,n)=>{s=at(s,'workbench');while(s.stock.plank<n){if(s.stock.wood<2){s=gather(s);s=at(s,'workbench');}s=go(s,{type:'make-planks'});}return s};
 const ensure=(s,good,num)=>{for(let i=0;i<80&&s.stock[good]<num;i++)s=gather(s);assert(s.stock[good]>=num,'material '+good);return s};
 const meet=(s,id)=>{for(let i=0;i<90;i++){const routine=residentRoutine(s,id);if(routine?.present&&islandNear(s,s.player,routine.position))return s;if(routine?.present&&walkRoute(s,routine.position)!==null)return move(s,routine.position);s=go(s,{type:'rest'});}throw Error('resident unavailable '+id)};
 const waitWork=(s,id)=>waitFor(s,p=>residentRoutine(p,id)?.working&&p.residents[id].workDay!==islandDay(p));
 // New second home at a deliberately built two-cell extension. The old
 // 28-tile layout is deterministic, and all of its existing features remain.
 n=boards(n,7);n=move(n,'2,0');n=go(n,{type:'floor',cell:'3,0',surface:'soil'});n=move(n,'3,0');n=go(n,{type:'floor',cell:'4,0',surface:'soil'});
 n=go(n,{type:'fixture',cell:'4,0',fixture:'bed'});
 assert(n.residents.sora?.bed==='4,0'&&n.residents.sora.joinedAt===undefined,'new resident arrives at actual second bed');
 for(const direction of [0,1,3])n=go(n,{type:'build-edge',cell:'4,0',direction,kind:'stone'});
 for(const direction of [1,3])n=go(n,{type:'build-edge',cell:'3,0',direction,kind:'stone'});
 n=go(n,{type:'build-edge',cell:'3,0',direction:2,kind:'door'});
 n=go(n,{type:'designate-home',bed:'4,0'});
 assert(hasHome(n,'4,0')&&hasHome(n,BED)&&roomForBed(n,'4,0').cells.length===2&&connectedArchitecture(n),'two functioning separate houses');
 n=meet(n,'sora');n=go(n,{type:'invite',id:'sora'});n=go(n,{type:'talk',id:'sora'});n=go(n,{type:'gift',id:'sora'});
 assert(n.residents.sora.trust===4&&n.residents.sora.joinedAt!==undefined,'actual second resident joined');
 n=boards(n,6);assert(canBuildOrchard(n),'30 floors and two hosted regions');
 n=move(n,'2,0');n=go(n,{type:'floor',cell:'2,1',surface:'soil'});n=go(n,{type:'fixture',cell:'2,1',fixture:'orchard'});
 function water(s,minimum){
  if(s.cistern.stored>=minimum)return s;
  s=ensure(s,'stone',1);s=at(s,'ceramics');s=waitFor(s,p=>p.cistern.lastDay!==islandDay(p));const before=s;
  s=go(s,{type:'cistern-start'});assertStock(before,s,{stone:-1});assert(step(s,{type:'cistern-collect'})===s,'no early water');
  s=waitFor(s,p=>p.time>=p.cistern.readyAt);const pre=s;s=go(s,{type:'cistern-collect'});assert(s.cistern.stored===pre.cistern.stored+3,'real filtered water');
  assert(step(s,{type:'cistern-collect'})===s,'no double water');return s;
 }
 function fruit(s,needed){
  while(s.orchard.stored<needed){s=water(s,1);s=ensure(s,'seed',1);s=at(s,'orchard');s=waitFor(s,p=>p.orchard.lastDay!==islandDay(p));const before=s;
   s=go(s,{type:'orchard-grow'});assertStock(before,s,{seed:-1});assert(s.cistern.stored===before.cistern.stored-1&&step(s,{type:'orchard-harvest'})===s,'paid fruit, no early harvest');
   s=waitFor(s,p=>p.time>=p.orchard.readyAt);const pre=s;s=go(s,{type:'orchard-harvest'});assert(s.orchard.stored===pre.orchard.stored+3&&step(s,{type:'orchard-harvest'})===s,'fruit collection exact');}
  return s;
 }
 function jars(s,needed){while(s.ceramics.stored<needed){s=ensure(s,'soil',2);s=ensure(s,'wood',1);s=ensure(s,'stone',1);s=at(s,'ceramics');s=waitFor(s,p=>p.ceramics.startedDay!==islandDay(p));s=batch(s);}return s;}
 n=fruit(n,1);n=jars(n,1);n=boards(n,3);n=at(n,'inn');
 const parcel=n;n=go(n,{type:'inn-parcel'});assert(n.orchard.stored===parcel.orchard.stored-1&&n.ceramics.stored===parcel.ceramics.stored-1,'parcel consumes both products');
 assertStock(parcel,n,{plank:-1,...PARCEL_REWARDS.coast});assert(step(n,{type:'inn-parcel'})===n,'one letter per stay');
 n=boards(n,3);n=at(n,'orchard');const nursery=n;n=go(n,{type:'nursery-build'});assertStock(nursery,n,{plank:-2,stone:-2});
 // Two contracts, each using two newly grown batches on different days;
 // Koharu and Sora split actual paid horticultural work.
 for(const region of ['coast','grove'])for(const [k,id] of ['koharu','sora'].entries()){
  n=fruit(n,1);n=water(n,1);n=ensure(n,'grain',1);n=boards(n,2);n=at(n,'orchard');
  n=waitFor(n,p=>p.orchard.nursery.lastDay!==islandDay(p)&&residentRoutine(p,id)?.working&&p.residents[id].workDay!==islandDay(p)&&p.seedContract?.lastDay!==islandDay(p));
  const before=n;n=go(n,{type:'nursery-start',id});assertStock(before,n,{grain:-1});assert(n.orchard.stored===before.orchard.stored-1&&n.cistern.stored===before.cistern.stored-1&&n.residents[id].workCount===before.residents[id].workCount+1,'worker, fruit, water actual');
  assert(step(n,{type:'nursery-collect'})===n&&step(n,{type:'nursery-start',id})===n,'blocked early & repeat');
  n=waitFor(n,p=>p.time>=p.orchard.nursery.readyAt);const collected=n;n=go(n,{type:'nursery-collect'});assertStock(collected,n,{seed:4});assert(step(n,{type:'nursery-collect'})===n,'no double seeds');
  n=at(n,'dock');const shipment=n;n=go(n,{type:'seed-contract',region});const reward=k?SEED_CONTRACT_REWARDS[region]:{};
  assertStock(shipment,n,{seed:-3,plank:-1,...reward});assert(n.seedContract.shipments===(shipment.seedContract?.shipments??0)+1&&n.seedContract.completed===(shipment.seedContract?.completed??0)+k,'paid contract only after second batch');
  assert(!seedContractBatchAvailable(n)&&step(n,{type:'seed-contract',region})===n,'fresh batch per shipment');
 }
 assert(n.seedContract.completed===2&&n.seedContract.shipments===4&&n.seedContract.lastRegion==='grove','two regional contracts complete');
 // Two hospitality cycles. Real fruit and eggs replenish the common pantry.
 // Both residents eat in the real kitchen; the next working day one hosts
 // and the other processes boards, consuming their prepaid meal once each.
 for(const [region,host,worker] of [['grove','sora','koharu'],['coast','koharu','sora']]){
  n=fruit(n,2);n=ensure(n,'wood',2);n=at(n,'orchard');
  while(n.provisions.stored+3>provisionCapacity(n)){if(n.energy===8)n=gather(n);n=go(n,{type:'eat-provision'});n=at(n,'orchard');}
  const press=n;n=go(n,{type:'orchard-press'});assertStock(press,n,{wood:-1});assert(n.orchard.stored===press.orchard.stored-2&&n.provisions.stored===press.provisions.stored+3,'actual fruit preserves');
  n=water(n,1);n=ensure(n,'grain',1);n=at(n,'coop');n=waitFor(n,p=>p.coop.lastDay!==islandDay(p));
  // Avoid overflowing egg storage; convert any older eggs to provisions first.
  while(n.coop.stored+3>6){n=at(n,'oven');while(n.provisions.stored+3>provisionCapacity(n)){if(n.energy===8)n=gather(n);n=go(n,{type:'eat-provision'});n=at(n,'oven');}n=go(n,{type:'coop-cook'});n=at(n,'coop');}
  const feed=n;n=go(n,{type:'coop-feed'});assertStock(feed,n,{grain:-1});assert(n.cistern.stored===feed.cistern.stored-1,'paid hen feed');n=waitFor(n,p=>p.time>=p.coop.readyAt);
  const egg=n;n=go(n,{type:'coop-collect'});assert(n.coop.stored===egg.coop.stored+3,'real hen harvest');
  n=at(n,'oven');while(n.provisions.stored+3>provisionCapacity(n)){if(n.energy===8)n=gather(n);n=go(n,{type:'eat-provision'});n=at(n,'oven');}
  const bake=n;n=go(n,{type:'coop-cook'});assertStock(bake,n,{wood:-1});assert(n.coop.stored===bake.coop.stored-2&&n.provisions.stored===bake.provisions.stored+3,'actual egg provisions');
  n=at(n,'canteen');n=waitFor(n,p=>p.time%24>=17&&p.time%24<21&&p.canteen.last?.day!==islandDay(p));assert(mealGuests(n).length===2,'both housed neighbors reach the kitchen');
  const meal=n;n=go(n,{type:'community-meal'});assert(n.provisions.stored===meal.provisions.stored-3&&n.canteen.last.guests.length===2,'actual two-resident supper');
  const supper=islandDay(n);n=at(n,'inn');n=waitFor(n,p=>islandDay(p)>supper&&residentRoutine(p,host)?.working&&p.residents[host].workDay!==islandDay(p));
  const paid=n;assert(mealPrepaid(paid,host)&&mealPrepaid(paid,worker),'two separate prepaid meals');
  n=go(n,{type:'inn-host',region,id:host});assertStock(paid,n,{wood:-1});assert(n.provisions.stored===paid.provisions.stored-1&&n.canteen.redeemed===paid.canteen.redeemed+1&&n.provisions.shared===paid.provisions.shared,'one guest meal, prepaid host');
  n=waitFor(n,p=>p.time>=p.inn.pending.readyAt);const receipt=n;n=go(n,{type:'inn-collect'});assertStock(receipt,n,INN_REWARDS[region]);assert(n.inn.stays===receipt.inn.stays+1&&step(n,{type:'inn-collect'})===n,'one regional receipt');
  n=waitWork(n,worker);n=meet(n,worker);const work=n;
  if(worker==='sora')n=go(n,{type:'commission',id:worker,job:'boards'});
  else{if(n.tiles['-1,0'].readyAt!==undefined)n=waitFor(n,p=>p.tiles['-1,0'].readyAt<=p.time&&residentRoutine(p,worker)?.working);n=go(n,{type:'commission',id:worker,job:n.tiles['-1,0'].readyAt===undefined?'plant':'harvest',cell:'-1,0'});}
  assert(n.residents[worker].workCount===work.residents[worker].workCount+1,'second resident employed');
  assert(mealPrepaid(work,worker)&&n.canteen.redeemed===work.canteen.redeemed+1&&n.provisions.shared===work.provisions.shared,'prepaid second job consumed once');
 }
 assert(islandDay(n)>=21&&n.inn.stays===4&&n.inn.prepaidStays===3&&n.orchard.pressed>=2&&n.coop.cooked>=3&&n.seedContract.completed===2&&n.residents.sora.workCount>=3&&hasHome(n,BED)&&hasHome(n,'4,0'),'multi-week linked economy');
 return n;
}

window.plan=()=>{
 fresh=loadOneBlock();assert(fresh&&fresh.gathers===0&&Object.keys(fresh.tiles).length===1,'actual fresh start');trace=[];
 const {s,cell}=prepCeramics();let n=go(s,{type:'fixture',cell,fixture:'ceramics'});n=batch(n);
 for(let i=0;i<70&&(n.stock.wood<4||n.stock.stone<6);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<3)n=go(n,{type:'make-planks'});
 n=approach(n,cell);n=go(n,{type:'cistern-build'});n=go(n,{type:'cistern-start'});
 n=waitFor(n,p=>p.time>=p.cistern.readyAt);n=go(n,{type:'cistern-collect'});
 n=approach(n,'-1,0');if(n.tiles['-1,0'].readyAt!==undefined){n=waitFor(n,p=>p.time>=p.tiles['-1,0'].readyAt);n=go(n,{type:'harvest',cell:'-1,0'});}
 n=go(n,{type:'plant',cell:'-1,0'});n=go(n,{type:'water-garden',cell:'-1,0'});n=waitFor(n,p=>p.time>=p.tiles['-1,0'].readyAt);n=go(n,{type:'harvest',cell:'-1,0'});
 n=grow(n,26);
 for(let i=0;i<80&&(n.stock.wood<6||n.stock.stone<3||n.stock.grain<4);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<4)n=go(n,{type:'make-planks'});
 while(n.provisions.stored>9){n=gather(n);n=go(n,{type:'eat-provision'});}
 const f=facility(n,'coop');n=go(f.after,{type:'coop-feed'});
 n=waitFor(n,p=>p.time>=p.coop.readyAt);n=go(n,{type:'coop-collect'});
 n=approach(n,site(n,'oven'));n=go(n,{type:'coop-cook'});
 assert(n.coop.cooked===1&&n.coop.stored===1&&n.cistern.used===1&&n.bakery.shipped===1&&n.canteen.redeemed===1,'earned entire settlement loop');
 n=grow(n,28);for(let i=0;i<80&&(n.stock.wood<6||n.stock.stone<4);i++)n=gather(n);
 n=approach(n,'1,0');while(n.stock.plank<4)n=go(n,{type:'make-planks'});
 const guesthouse=facility(n,'inn',false);n=waitFor(guesthouse.before,p=>p.time%24>=8&&p.time%24<11&&p.residents.koharu.workDay!==islandDay(p));n=go(n,{type:'fixture',cell:guesthouse.cell,fixture:'inn'});
 const beforeHost=n;n=go(n,{type:'inn-host',region:'grove',id:'koharu'});assert(n.provisions.stored===beforeHost.provisions.stored-2&&n.stock.wood===beforeHost.stock.wood-1,'real first fee');
 n=waitFor(n,p=>p.time>=p.inn.pending.readyAt);const beforeReceipt=n;n=go(n,{type:'inn-collect'});assert(n.stock.wood===beforeReceipt.stock.wood+4&&n.stock.seed===beforeReceipt.stock.seed+2,'received grove goods');
 n=approach(n,site(n,'canteen'));n=waitFor(n,p=>p.time%24>=17&&p.time%24<21);n=go(n,{type:'community-meal'});const supper=islandDay(n);
 n=approach(n,guesthouse.cell);n=waitFor(n,p=>islandDay(p)>supper&&residentRoutine(p,'koharu')?.working);assert(mealPrepaid(n,'koharu'),'actual prepaid supper');
 const paid=n;n=go(n,{type:'inn-host',region:'coast',id:'koharu'});assert(n.provisions.stored===paid.provisions.stored-1&&n.provisions.shared===paid.provisions.shared&&n.canteen.redeemed===paid.canteen.redeemed+1,'one guest meal, no duplicate fee');
 n=waitFor(n,p=>p.time>=p.inn.pending.readyAt);const coast=n;n=go(n,{type:'inn-collect'});assert(n.stock.grain===coast.stock.grain+3&&n.stock.soil===coast.stock.soil+3&&n.inn.stays===2&&n.inn.prepaidStays===1&&innRegions(n).length===2,'actual second regional payment and prepaid stay');
 baselineRevision=n.revision;if(longEnabled)n=longSettlement(n);
 const grouped=[];let prior=fresh;for(let i=0;i<trace.length;i++){
 const item=trace[i],k=Math.min(3,prior.energy);
 const batch=item.a.type==='gather'&&k>1&&trace.slice(i,i+k).length===k&&trace.slice(i,i+k).every(v=>v.a.type==='gather')&&Object.values(prior.tiles).some(t=>t.fixture==='workbench');
 if(batch){const expected=trace[i+k-1].expected;assert(JSON.stringify(step(prior,{type:'gather-many'}))===JSON.stringify(expected),'exact gather-many');grouped.push({a:{type:'gather-many'},expected});prior=expected;i+=k-1;}
 else{grouped.push(item);prior=item.expected;}
 }
 return grouped;
};
window.baselineRevision=()=>baselineRevision;
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="JAPANESE" onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}','process.env.NODE_ENV':'"production"',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text;
const css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
// Playwright interception disables the HTTP cache, so repeatedly visiting an
// art-rich island after 26 restores can flood the renderer with WebP/route
// work. Serve immutable real assets and production React from one loopback
// origin, as the lifetime-commerce test does. No network dependency.
const csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public,max-age=3600','Content-Security-Policy':csp});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/proof.css"><main></main><script src="/proof.js"></script><script>window.mount()</script>');
 if(path==='/proof.js')return send('application/javascript; charset=utf-8',javascript);
 if(path==='/proof.css')return send('text/css; charset=utf-8',css);
 const type={webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',ogg:'audio/ogg',mp3:'audio/mpeg',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf'}[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size,'Cache-Control':'public,max-age=3600'});createReadStream(file).pipe(res);return}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shotDir=process.env.SHOTS;
if(shotDir)await mkdir(shotDir,{recursive:true});
async function shot(name,p) {
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-one-block] image,[data-one-block] img')].map(node=>{
   const i=new Image();i.src=node instanceof SVGImageElement?node.href.baseVal:node.src;return i.decode();
 })));
 if(shotDir)await p.screenshot({path:shotDir+'/one-block-'+name+'.jpg',type:'jpeg',quality:86});
 if(process.env.GITHUB_ACTIONS==='true'){const jpg=await p.screenshot({type:'jpeg',quality:80});for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-'+name+' '+chunk);}
}
const saved=(p)=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);





try{
 for(const [width,height] of (longIsland?(process.env.WIDTH?[[1200,850],[390,844]].filter(([w])=>w===Number(process.env.WIDTH)):[[1200,850],[390,844]]):process.env.SIZES==='all'?[[568,320],[390,844],[844,390],[1200,850]]:process.env.SIZES==='mobile'?[[568,320],[390,844],[844,390]]:[[1200,850]])){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  p.setDefaultTimeout(120000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(url);await p.locator('[data-ob-entry]').waitFor();
  const click=async selector=>{const b=p.locator(selector);await b.waitFor({state:'visible'});assert(await b.isEnabled(),'disabled '+selector);await b.dispatchEvent('click');};
  const tab=async name=>{const b=p.locator('[data-ob-tab='+name+']');if(await b.getAttribute('aria-pressed')!=='true')await click('[data-ob-tab='+name+']');};
  const select=async cell=>{const b=p.locator('[data-ob-select="'+cell+'"]');await b.dispatchEvent('keydown',{key:'Enter'});assert.equal(await b.getAttribute('aria-pressed'),'true');};
  const act=async name=>click('[data-ob-action='+name+']');
  let normalBefore=null;
  if(longIsland){
   await p.getByRole('button',{name:'新しい主人公',exact:true}).click();
   await p.locator('form.sa-create input').first().fill('通常の冒険');
   await p.locator('form.sa-create button[type=submit]').click();
   await p.waitForFunction(key=>!!localStorage.getItem(key),NORMAL);
   normalBefore=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
   assert(normalBefore,'actual ordinary adventure save from its real creator');
   await p.getByRole('button',{name:'タイトルへ',exact:true}).click();
  }
  await click('[data-ob-entry]');await p.locator('form.sa-create input').first().fill('アオ');await click('form.sa-create button[type=submit]');
  await p.locator('[data-one-block]').waitFor();
  const initial=await saved(p);assert.equal(initial.gathers,0);assert.deepEqual(initial.stock,{soil:0,wood:0,stone:0,plank:0,seed:0,grain:0});assert.equal(Object.keys(initial.tiles).length,1);
  await shot('lifecycle-start-'+width+'x'+height,p);
  // Read the true newly created save to plan legal ordinary actions. Never inject inventory, state, or position.
  const trace=await p.evaluate(()=>window.plan()),baselineRevision=await p.evaluate(()=>window.baselineRevision()); console.log('planned',trace.length,'batch gathers',trace.filter(v=>v.a.type==='gather-many').length,'baseline revision',baselineRevision);

  // A title transition remounts the entire island. Synchronize the actual
  // disappearance/appearance of the scene and its entry, not just storage.
  const realClick=async locator=>{await locator.waitFor({state:'visible'});assert(await locator.isEnabled(),'resume control is disabled');if(width<1200)await locator.tap();else await locator.click();};
  const resumeCheckpoint=async()=>{
   const checkpoint=await saved(p),scene=p.locator('[data-one-block]'),entry=p.locator('[data-ob-entry]');
   await realClick(p.getByRole('button',{name:'タイトルへ',exact:true}));await scene.waitFor({state:'detached'});
   await realClick(entry);await entry.waitFor({state:'detached'});await scene.waitFor({state:'visible'});
   assert.deepEqual(await saved(p),checkpoint);assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),normalBefore);
  };
  let count=0,reloads=0,baselinePassed=false,physicalCount=0;
  const baselineProof=async()=>{
   const end=await saved(p);assert.equal(Object.keys(end.tiles).length,28);assert.equal(end.coop.cooked,1);assert.equal(end.coop.stored,1);assert.equal(end.cistern.used,1);assert.equal(end.canteen.redeemed,2);assert.equal(end.inn.stays,2);assert.deepEqual(end.inn.servedRegions,['grove','coast']);assert.equal(end.inn.prepaidStays,1);assert.equal(reloads,7);assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),normalBefore);
   await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');for(let id=24;id<=36;id++)assert.equal(await p.locator('[data-ob-goal="'+id+'"]').getAttribute('data-done'),'true','completed late goal '+id);await p.locator('[data-ob-goal="36"]').scrollIntoViewIfNeeded();await shot('lifecycle-journal-'+width+'x'+height,p);assert.deepEqual(errors,[]);baselinePassed=true;
   console.log('PASS original 28-tile/16-day lifestyle and all original assertions',width,height,count,'time',end.time,'reloads',reloads);
  };
  for(const {a,expected} of trace){
   const prior=await saved(p);
   try{
    const physical=longIsland&&prior.revision>=baselineRevision&&['community-meal','inn-host','inn-collect','inn-parcel','orchard-grow','orchard-harvest','orchard-press','nursery-start','nursery-collect','seed-contract','coop-feed','coop-collect','coop-cook'].includes(a.type);
    const observed=await p.evaluate(async({a,expected,prior,key,physical})=>{
     const wait=async test=>{for(let i=0;i<200;i++){const v=test();if(v)return v;await new Promise(r=>setTimeout(r,5));}throw Error('UI timeout '+JSON.stringify(a));};
     const click=async selector=>{const el=await wait(()=>document.querySelector(selector));if(el.disabled)throw Error('disabled '+selector);el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,0));};
     const tab=async name=>{const selector='[data-ob-tab='+name+']';if(document.querySelector(selector)?.getAttribute('aria-pressed')!=='true')await click(selector);};
     const select=async cell=>{const selector='[data-ob-select="'+cell+'"]';const el=await wait(()=>document.querySelector(selector));el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(()=>document.querySelector(selector)?.getAttribute('aria-pressed')==='true');};
     const act=async name=>click('[data-ob-action='+name+']');
     if(physical){
      await tab('actions');
      const fixture=a.type==='community-meal'?'canteen':a.type==='seed-contract'?'dock':a.type.startsWith('inn-')?'inn':a.type.startsWith('orchard-')||a.type.startsWith('nursery-')?'orchard':a.type==='coop-cook'?'oven':'coop';
      await select(Object.entries(prior.tiles).find(([,t])=>t.fixture===fixture)[0]);
      return a.type==='inn-host'?'[data-ob-inn-host='+a.id+'-'+a.region+']':a.type==='nursery-start'?'[data-ob-nursery-start='+a.id+']':a.type==='seed-contract'?'[data-ob-seed-contract-send='+a.region+']':'[data-ob-action='+a.type+']';
     }else if(a.type.startsWith('expedition-')){
      if(a.type==='expedition-move'){await click('[data-ob-trip-select="'+a.cell+'"]');await click('[data-ob-trip-walk]');}
      else await click(a.type==='expedition-collect'?'[data-ob-trip-gather]':'[data-ob-trip-return]');
     }else if(['invite','talk','gift','commission','work-plan'].includes(a.type)){
      await tab('residents');await click(a.type==='commission'?'[data-ob-job='+a.id+'-'+a.job+']':a.type==='work-plan'?'[data-ob-plan='+a.id+'-'+a.payment+']':'[data-ob-'+a.type+'='+a.id+']');
     }else if(['build-edge','designate-home'].includes(a.type)){
      await tab('build');await select(a.cell??a.bed);
      if(a.type==='build-edge'){await click('[data-ob-edge-dir="'+a.direction+'"]');await click('[data-ob-edge-kind='+a.kind+']');await click('[data-ob-edge-place]');}
      else await click('[data-ob-home-designate]');
     }else if(a.type==='market-trade'||a.type==='bakery-sell'){
      await tab('market');await click('[data-ob-market-region='+a.region+']');await click(a.type==='market-trade'?'[data-ob-market-buy="'+a.slot+'"]':'[data-ob-bakery-sell='+a.region+']');
     }else{
      await tab('actions');
      if(['walk','move','approach','floor','fixture','plant','harvest','water-garden'].includes(a.type))await select(a.cell);
      if(a.type==='floor'){await click('[data-ob-floor-kind='+a.surface+']');await act('expand');}
      else if(a.type==='fixture')await act(a.fixture);
      else if(a.type==='ticket')await click('[data-ob-ticket='+a.material+']');
      else if(a.type==='depart'){await click('[data-ob-region='+a.region+']');await click('[data-ob-depart]');}
      else if(a.type==='bakery-open'||a.type==='bake-provisions'||a.type==='coop-cook'){await select(Object.entries(prior.tiles).find(([,t])=>t.fixture==='oven')[0]);if(a.type==='bakery-open')await click('[data-ob-bakery-open]');else await act(a.type);}
      else if(a.type==='community-meal'){await select(Object.entries(prior.tiles).find(([,t])=>t.fixture==='canteen')[0]);await act(a.type);}
      else if(a.type.startsWith('ceramics-')||a.type.startsWith('cistern-')){await select(Object.entries(prior.tiles).find(([,t])=>t.fixture==='ceramics')[0]);await act(a.type);}
      else if(a.type.startsWith('orchard-')||a.type.startsWith('nursery-')){await select(Object.entries(prior.tiles).find(([,t])=>t.fixture==='orchard')[0]);if(a.type==='nursery-start')await click('[data-ob-nursery-start='+a.id+']');else await act(a.type);}
      else if(a.type==='seed-contract'){await select(Object.entries(prior.tiles).find(([,t])=>t.fixture==='dock')[0]);await click('[data-ob-seed-contract-send='+a.region+']');}
      else if(a.type.startsWith('inn-')){await select(Object.entries(prior.tiles).find(([,t])=>t.fixture==='inn')[0]);if(a.type==='inn-host')await click('[data-ob-inn-host='+a.id+'-'+a.region+']');else await act(a.type);}
      else if(a.type.startsWith('coop-')){await select(Object.entries(prior.tiles).find(([,t])=>t.fixture==='coop')[0]);await act(a.type);}
      else await act({'make-planks':'planks','move':'walk'}[a.type]??a.type);
     }
     return await wait(()=>{const n=JSON.parse(localStorage.getItem(key));return n?.revision===expected.revision?n:null});
    },{a,expected,prior,key:KEY,physical});
    if(physical){
     const control=p.locator(observed);await control.waitFor();assert(await control.isEnabled(),'physical action disabled '+observed);await control.scrollIntoViewIfNeeded();
     if(width<1200)await control.tap();else await control.click();await p.waitForFunction(({key,revision})=>JSON.parse(localStorage.getItem(key))?.revision===revision,{key:KEY,revision:expected.revision});assert.deepEqual(await saved(p),expected);physicalCount++;
    }else assert.deepEqual(observed,expected);
   }catch(e){console.error('Failed real UI action',count,a,JSON.stringify(prior));throw e;}
   count++;
   if(a.type==='fixture'&&a.fixture==='coop'){
    await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');
    await click('[data-ob-guide-go="31"]');assert(await p.locator('[data-ob-action=coop-feed]').isEnabled(),'guide navigated to real henhouse feeding');assert.deepEqual(await saved(p),expected);
   }
   if(a.type==='fixture'&&a.fixture==='inn'){
    await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');await click('[data-ob-guide-go="34"]');assert(await p.locator('[data-ob-inn-host=koharu-coast]').isEnabled(),'guide navigated to actual guesthouse hosting');assert.deepEqual(await saved(p),expected);
   }
   if((prior.revision<baselineRevision&&['community-meal','cistern-start','coop-feed','coop-cook','inn-host'].includes(a.type))||
       (longIsland&&prior.revision>=baselineRevision&&['designate-home','inn-parcel','nursery-start','seed-contract','orchard-press','community-meal','inn-host','coop-cook'].includes(a.type))){
    const late=prior.revision>=baselineRevision;
    if(late){await shot('extended-'+a.type+'-'+expected.revision+'-'+width+'x'+height,p);}else{
    await shot(a.type+(a.type==='inn-host'?'-'+a.region:expected.inn&&a.type==='community-meal'?'-inn':'')+'-'+width+'x'+height,p);}
    await resumeCheckpoint();reloads++;
   }
   if(expected.revision===baselineRevision)await baselineProof();
   if(count%25===0)console.log('executed',count,'tiles',Object.keys(expected.tiles).length,'day',Math.floor(expected.time/24)+1);
  }
  const end=await saved(p);assert(baselinePassed,'the original exact checkpoint must be executed before extension');assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),normalBefore);assert.deepEqual(errors,[]);
  if(longIsland){
   assert.equal(Object.keys(end.tiles).length,31);assert(Math.floor(end.time/24)+1>=21);assert.equal(end.architecture.homes.length,2);assert.equal(end.residents.koharu.trust,5);assert.equal(end.residents.sora.trust,5);assert(end.residents.sora.workCount>=3);assert.equal(end.seedContract.completed,2);assert.equal(end.seedContract.shipments,4);assert.equal(end.orchard.nursery.collected,4);assert.equal(end.orchard.pressed,2);assert.equal(end.inn.stays,4);assert.equal(end.inn.prepaidStays,3);assert.equal(end.coop.cooked,3);assert(physicalCount>=20&&reloads>7);
   await click('[data-ob-tab=goals]');await click('[data-ob-guide-phase=settlement]');for(let id=24;id<=44;id++)assert.equal(await p.locator('[data-ob-goal="'+id+'"]').getAttribute('data-done'),'true','completed late goal '+id);await p.locator('[data-ob-goal="44"]').scrollIntoViewIfNeeded();await shot('extended-journal-'+width+'x'+height,p);
   await click('[data-ob-tab=residents]');await shot('extended-residents-'+width+'x'+height,p);
   await resumeCheckpoint();reloads++;
   console.log('PASS continued same fresh island',width,height,'actions',count,'days',Math.floor(end.time/24)+1,'hours',end.time,'reloads',reloads,'physical',physicalCount,'stock',JSON.stringify(end.stock),'residents',JSON.stringify(end.residents),'provisions',JSON.stringify(end.provisions),'inn',JSON.stringify(end.inn),'orchard',JSON.stringify(end.orchard),'contracts',JSON.stringify(end.seedContract));
  }else console.log('PASS fresh ordinary island to two-region guesthouse',width,height,count,'gathers',end.gathers,'days',Math.floor(end.time/24)+1,'reloads',reloads);
  await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
