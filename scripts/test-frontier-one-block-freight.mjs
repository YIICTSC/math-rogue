import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
console.log('Building freight regression harness');
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,FREIGHT_CARGO,FREIGHT_EXPANSION,freightHours,canBuildFreightpost,canBuildOven} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
import {edgeAt,edgeKey,roomForBed,hasHome,connectedArchitecture,islandNear} from '${dir}/oneBlockArchitecture';
import {marketKey,regionalOffer,residentRequest,requestKey} from '${dir}/oneBlockMarket';
import {DEFENSE_REWARD,defenseDistance} from '${dir}/oneBlockDefense';
import {travelTicketCost,surveyDone} from '${dir}/oneBlockSurvey';
import {defaultCharacter,startAdventure} from '${dir}/state';
import {saveAdventure} from '${dir}/save';
const assert=(pass,msg)=>{if(!pass)throw Error(msg)};
const go=(s,a)=>{const n=step(s,a);assert(n!==s&&validOneBlock(n),'rejected or invalid '+JSON.stringify(a));return n};
const move=(s,cell)=>s.player===cell?s:go(s,{type:'walk',cell});
const approach=(s,cell)=>near(s.player,cell)?s:go(s,{type:'approach',cell});
const gather=s=>{s=approach(s,CORE);if(!s.energy)s=go(s,{type:'rest'});return go(s,{type:'gather'})};
const waitFor=(s,test)=>{for(let i=0;i<60&&!test(s);i++)s=go(s,{type:'rest'});assert(test(s),'time gate impossible');return s};
function prep(){
 let s=startOneBlock({...defaultCharacter(),name:'アオ'},'life-proof');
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

function facility(s,kind){
 for(const cell of Object.keys(s.tiles).filter(c=>c!==CORE&&!s.tiles[c].fixture&&walkRoute(s,c,true)!==null)){
   let n=approach(s,cell);if(n.player===cell)continue;
   const r=step(n,{type:'fixture',cell,fixture:kind});
   if(r!==n){assert(validOneBlock(r),'invalid '+kind);return {before:n,cell,after:r};}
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
function proof(s,region){
 const shop=Object.entries(s.tiles).find(([,t])=>t.fixture==='skyshop')[0];
 const dock=Object.entries(s.tiles).find(([,t])=>t.fixture==='dock')[0];
 s=approach(s,shop);
 for(let j=0;j<TRAVEL_ROUTES[region].cost;j++)s=go(s,{type:'ticket',material:'grain'});
 s=approach(s,dock);const islandCell=s.player,tickets=s.tickets,stock=JSON.stringify(s.stock);
 s=go(s,{type:'depart',region});
 assert(s.tickets===tickets-TRAVEL_ROUTES[region].cost&&s.activeTrip.region===region&&s.activeTrip.returnCell===islandCell,'ticket & region');
 assert(step(s,{type:'gather'})===s&&step(s,{type:'depart',region})===s,'island and repeat blocked');
 assert(step(s,{type:'expedition-collect'})===s,'no free gather at landing');
 const nodes=expeditionNodes(region,s.tripSerial);
 assert(nodes.length===4&&new Set(nodes.map(n=>n.cell)).size===4,'finite nodes');
 const target=nodes[0].cell;
 s=go(s,{type:'expedition-move',cell:target});assert(step(s,{type:'expedition-return'})===s,'cannot return away');
 s=go(s,{type:'expedition-collect'});
 assert(step(s,{type:'expedition-collect'})===s&&JSON.stringify(s.stock)===stock,'no duplicate or early cargo');
 const cargo=tripCargo(region,s.tripSerial,s.activeTrip.collected);
 const nearClosing=structuredClone(s);
 nearClosing.activeTrip.spent=TRAVEL_ROUTES[region].budget-returnDistance(region,target);
 nearClosing.time=nearClosing.activeTrip.startedAt+nearClosing.activeTrip.spent;
 assert(validOneBlock(nearClosing),'reserve exact return valid');
 const blocked=nodes.filter(n=>n.cell!==target).find(n=>step(nearClosing,{type:'expedition-move',cell:n.cell})===nearClosing);
 assert(blocked,'reserve rejects unsafe detour');
 assert(validOneBlock(go(nearClosing,{type:'expedition-move',cell:LANDING})),'reserved landing path remains');
 assert(saveOneBlock(s,null)==='saved','mid-trip save');let reload=loadOneBlock();assert(reload?.activeTrip?.cell===target&&reload.activeTrip.collected.length===1,'midtrip reload');
 reload=go(reload,{type:'expedition-move',cell:LANDING});const returned=go(reload,{type:'expedition-return'});
 assert(returned.activeTrip===null&&returned.player===islandCell&&returned.receipts.length===s.receipts.length+1&&returned.successfulTrips===s.successfulTrips+1,'exact island return');
 for(const [k,v] of Object.entries(cargo))assert(returned.receipts.at(-1).delivered[k]===v,'actual delivered '+k);
 assert(step(returned,{type:'expedition-return'})===returned,'return replay blocked');
 assert(saveOneBlock(returned,s.revision)==='saved','return saved');assert(saveOneBlock(s,s.revision)==='changed','stale checkpoint rejected');
 localStorage.removeItem('${KEY}');
 return returned;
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

function ready(){
 let s=prepTravel().built;
 assert(!canBuildFreightpost(s),'needs thriving protected settlement');
 s=proof(s,'coast');
 for(let i=0;i<4;i++)s=surveyTrip(s,i,'grove');
 assert(surveyDone(s,'grove')&&freightHours(s,'grove')===4&&freightHours(s,'coast')===6,'real survey completed and duration distinct');
 assert(canBuildOven(s),'real home and coast cargo');
 for(let i=0;i<100&&(s.stock.wood<25||s.stock.stone<15||s.stock.soil<4||s.stock.grain<12);i++)s=gather(s);
 s=approach(s,'1,0');while(s.stock.plank<10)s=go(s,{type:'make-planks'});
 s=grow(s,21);const oven=facility(s,'oven');s=oven.after;
 s=go(s,{type:'bake-provisions'});s=go(s,{type:'bake-provisions'});
 assert(!canBuildFreightpost(s),'needs trade and defense');
 s=approach(s,site(s,'dock'));s=go(s,{type:'market-trade',region:'coast',slot:0});
 assert(!canBuildFreightpost(s),'needs defense victory');
 let lookout=facility(s,'lookout');s=lookout.after;s=move(s,CORE);
 while(s.energy<8)s=go(s,{type:'rest'});
 s=go(s,{type:'defense-start'});s=go(s,{type:'defense-ward'});
 for(let i=0;i<72&&s.activeDefense;i++)s=go(s,{type:islandNear(s,s.player,s.activeDefense.enemy)&&s.energy>0?'defense-strike':'defense-breathe'});
 assert(s.lastDefense.won&&s.defenseWins===1,'real two-wave defense victory');
 assert(canBuildFreightpost(s),'trade, house, oven, defense, 21 cells');
 s=approach(s,site(s,'skyshop'));while(s.tickets<2)s=go(s,{type:'ticket',material:'grain'});
 s=approach(s,'1,0');while(s.stock.plank<6)s=go(s,{type:'make-planks'});
 const freight=facility(s,'freightpost');return {s:freight.before,cell:freight.cell};
}
function model(s,cell){
 assert(s.freight===undefined&&validOneBlock(s),'old v6 remains valid');
 assert(step(s,{type:'freight-send',region:'coast'})===s,'no depot no shipment');
 let n=go(s,{type:'fixture',cell,fixture:'freightpost'});
 assert(n.stock.plank===s.stock.plank-3&&n.stock.stone===s.stock.stone-3&&n.stock.wood===s.stock.wood-2,'exact build costs');
 assert(step(n,{type:'freight-send',region:'alpine'})===n,'unvisited region not allowed');
 const poor=structuredClone(n);poor.tickets=0;assert(step(poor,{type:'freight-send',region:'coast'})===poor,'requires actual ticket');
 const hungry=structuredClone(n);hungry.provisions.stored=0;assert(step(hungry,{type:'freight-send',region:'coast'})===hungry,'requires cooked provision');
 const departed=go(n,{type:'freight-send',region:'coast'});
 assert(departed.tickets===n.tickets-1&&departed.stock.plank===n.stock.plank-1&&departed.provisions.stored===n.provisions.stored-1&&departed.freight.pending.readyAt===departed.time+6,'cost and real 6h');
 assert(step(departed,{type:'freight-send',region:'grove'})===departed&&step(departed,{type:'freight-collect'})===departed,'no duplicate and no early collect');
 assert(saveOneBlock(departed,null)==='saved'&&loadOneBlock().freight.pending.readyAt===departed.freight.pending.readyAt,'mid freight persisted');
 const bad=structuredClone(departed);bad.freight.delivered=1;assert(!validOneBlock(bad),'pending cannot count delivered');
 let ready=waitFor(departed,p=>p.time>=p.freight.pending.readyAt);
 const full=structuredClone(ready);full.stock.soil=999;assert(validOneBlock(full)&&step(full,{type:'freight-collect'})===full,'full storage waits without loss');
 const far=Object.keys(ready.tiles).find(c=>!near(cell,c)&&!ready.tiles[c].fixture);const away=move(ready,far);
 assert(step(away,{type:'freight-collect'})===away,'collect near actual desk only');
 const collected=go(ready,{type:'freight-collect'});assert(collected.stock.soil===ready.stock.soil+8&&collected.stock.grain===ready.stock.grain+2&&collected.freight.delivered===1&&!collected.freight.pending,'exact full cargo delivered once');
 assert(step(collected,{type:'freight-collect'})===collected,'no replay');
 let surveyed=go(collected,{type:'freight-send',region:'grove'});assert(surveyed.freight.pending.readyAt===surveyed.time+4,'surveyed actual duration');
 surveyed=waitFor(surveyed,p=>p.time>=p.freight.pending.readyAt);
 const second=go(surveyed,{type:'freight-collect'});assert(second.stock.wood===surveyed.stock.wood+6&&second.stock.seed===surveyed.stock.seed+2&&second.freight.delivered===2,'second shipment region cargo');
 assert(saveOneBlock(second,departed.revision)==='saved'&&JSON.stringify(loadOneBlock().freight)===JSON.stringify(second.freight),'completed checkpoint');
 assert(step(second,{type:'freight-expand'})===second,'needs 25 platforms');
 assert(step(second,{type:'freight-send',region:'grove',loads:2})===second,'double needs expansion');
 let expandedReady=prepareExpansion(second,cell);
 assert(expandedReady.freight.delivered===2,'two delivered from real freight actions');
 const short=structuredClone(expandedReady);short.stock.stone=9;assert(step(short,{type:'freight-expand'})===short,'investment requires materials');
 const remote=move(expandedReady,Object.keys(expandedReady.tiles).find(c=>!near(c,cell)&&!expandedReady.tiles[c].fixture));
 assert(step(remote,{type:'freight-expand'})===remote,'investment requires depot proximity');
 let expanded=go(expandedReady,{type:'freight-expand'});
 assert(expanded.stock.stone===expandedReady.stock.stone-10&&expanded.stock.plank===expandedReady.stock.plank-6&&expanded.stock.grain===expandedReady.stock.grain-4&&expanded.time===expandedReady.time+3,'exact investment');
 assert(step(expanded,{type:'freight-expand'})===expanded,'no duplicate expansion');
 const invalid=structuredClone(expanded);invalid.freight.expanded=false;assert(!validOneBlock(invalid),'reject invalid saved flag');
 const limited=structuredClone(expanded);limited.tickets=1;assert(step(limited,{type:'freight-send',region:'grove',loads:2})===limited,'each load requires full fare');
 assert(step(expanded,{type:'freight-send',region:'grove',loads:3})===expanded,'invalid load count');
 let double=go(expanded,{type:'freight-send',region:'grove',loads:2});
 assert(double.tickets===expanded.tickets-2&&double.stock.plank===expanded.stock.plank-2&&double.provisions.stored===expanded.provisions.stored-2&&double.freight.pending.loads===2&&double.freight.pending.readyAt===double.time+4,'double freight exact full fare');
 assert(step(double,{type:'freight-send',region:'coast'})===double&&step(double,{type:'freight-collect'})===double,'no duplicate or early collect');
 const forged=structuredClone(double);delete forged.freight.expanded;assert(!validOneBlock(forged),'reject double without expanded depot');
 double=waitFor(double,p=>p.time>=p.freight.pending.readyAt);
 const almostFull=structuredClone(double);almostFull.stock.wood=988;assert(step(almostFull,{type:'freight-collect'})===almostFull,'must have room for both loads');
 const delivered=go(double,{type:'freight-collect'});
 assert(delivered.stock.wood===double.stock.wood+12&&delivered.stock.seed===double.stock.seed+4&&delivered.freight.delivered===3&&!delivered.freight.pending,'two paid loads arrive atomically');
 assert(step(delivered,{type:'freight-collect'})===delivered,'no double collection');
 localStorage.removeItem('${KEY}');
}
function prepareExpansion(s,cell){
 s=grow(s,25);
 for(let i=0;i<180&&(s.stock.wood<30||s.stock.stone<20||s.stock.grain<25);i++)s=gather(s);
 assert(s.stock.wood>=30&&s.stock.stone>=20&&s.stock.grain>=25,'earned material stock for expansion');
 s=approach(s,'1,0');while(s.stock.plank<15)s=go(s,{type:'make-planks'});
 s=approach(s,site(s,'skyshop'));while(s.tickets<5)s=go(s,{type:'ticket',material:'grain'});
 s=approach(s,site(s,'oven'));while(s.provisions.stored<8)s=go(s,{type:'bake-provisions'});
 assert(s.stock.grain>=4&&s.stock.plank>=10,'retained full fare and upgrade budget');
 return approach(s,cell);
}
window.prepareBuild=()=>{
 let {s,cell}=ready();model(s,cell);s=prepareExpansion(s,cell);const prepared=facility(s,'freightpost');s=prepared.before;cell=prepared.cell;
 assert(saveOneBlock(s,null)==='saved','seed old record');
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-freight');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 return cell;
};
window.mount=(languageMode='JAPANESE')=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={languageMode} onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text;
const css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
console.log('Launching Chromium for freight regression');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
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
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname,file='public'+path;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
   if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
   return route.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});

  console.log('Preparing earned freight resources',width,height);
  const cell=await p.evaluate(()=>window.prepareBuild());
  console.log('Starting actual freight interface',width,height);const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  const locale=width===568?'ENGLISH':width===844?'HIRAGANA':'JAPANESE';await p.evaluate(language=>window.mount(language),locale);
  const click=async selector=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();};
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
  if(width===568){const over=await p.locator('[data-one-block] .ob-controls nav button').evaluateAll(buttons=>buttons.flatMap(b=>{const box=b.getBoundingClientRect();const range=document.createRange();return [...b.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim()).flatMap(n=>{range.selectNodeContents(n);return [...range.getClientRects()].filter(r=>r.left<box.left-.5||r.right>box.right+.5).map(()=>b.getAttribute('data-ob-tab'));});}));assert.deepEqual(over,[],'short landscape captions remain within each own tab');}
  await click('[data-ob-tab=actions]');

  await click('[data-ob-select="'+cell+'"]');await click('[data-ob-action=freightpost]');
  const built=await saved(p);assert.equal(built.tiles[cell].fixture,'freightpost');assert.deepEqual(built.freight,{sent:0,delivered:0});
  await p.locator('[data-ob-freightpost]').waitFor();
  const region=width===568||width===844?'coast':'grove',hours=region==='coast'?6:4;
  await click('[data-ob-freight-send='+region+']');
  const sent=await saved(p);assert.equal(sent.freight.pending.region,region);
  assert.equal(sent.freight.pending.readyAt,sent.time+hours);assert.equal(sent.tickets,built.tickets-1);
  assert.equal(sent.stock.plank,built.stock.plank-1);assert.equal(sent.provisions.stored,built.provisions.stored-1);
  assert.equal(await p.locator('[data-ob-action=freight-collect]').isEnabled(),false);
  await p.locator('[data-ob-freight-count]').scrollIntoViewIfNeeded();await shot('freight-waiting-'+width+'x'+height,p);
  // A shipment does not pause ordinary life: advance through the title and back.
  await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');await p.locator('[data-ob-tab=actions]').waitFor();
  assert.deepEqual((await saved(p)).freight,sent.freight);
  await click('[data-ob-select="'+cell+'"]');
  for(let i=0;i<hours/2;i++)await click('[data-ob-action=rest]');
  await p.locator('[data-ob-action=freight-collect]').scrollIntoViewIfNeeded();
  assert.equal(await p.locator('[data-ob-action=freight-collect]').isEnabled(),true);
  await shot('freight-arrived-'+width+'x'+height,p);
  const ready=await saved(p);await click('[data-ob-action=freight-collect]');
  const after=await saved(p);assert.equal(after.freight.delivered,1);assert.equal(after.freight.pending,undefined);
  if(region==='coast'){assert.equal(after.stock.soil,ready.stock.soil+8);assert.equal(after.stock.grain,ready.stock.grain+2);}
  else{assert.equal(after.stock.wood,ready.stock.wood+6);assert.equal(after.stock.seed,ready.stock.seed+2);}
  assert.equal(await p.locator('[data-ob-freight-expand]').isEnabled(),false);
  await click('[data-ob-freight-send='+region+']');
  for(let i=0;i<hours/2;i++)await click('[data-ob-action=rest]');
  await click('[data-ob-action=freight-collect]');
  const beforeExpansion=await saved(p);assert.equal(beforeExpansion.freight.delivered,2);
  await click('[data-ob-freight-expand]');
  const upgraded=await saved(p);assert.equal(upgraded.freight.expanded,true);
  assert.equal(upgraded.stock.stone,beforeExpansion.stock.stone-10);assert.equal(upgraded.stock.plank,beforeExpansion.stock.plank-6);assert.equal(upgraded.stock.grain,beforeExpansion.stock.grain-4);
  assert.equal(upgraded.time,beforeExpansion.time+3);
  assert.match(await p.locator('[data-ob-freight-expanded]').innerText(),locale==='ENGLISH'?/Expanded: two loads/:locale==='HIRAGANA'?/かくちょうずみ/:/拡張済み/);
  await p.locator('[data-ob-freight-double='+region+']').scrollIntoViewIfNeeded();await shot('freight-expanded-'+width+'x'+height,p);
  await click('[data-ob-freight-double='+region+']');
  const twoLoads=await saved(p);assert.equal(twoLoads.freight.pending.loads,2);
  assert.equal(twoLoads.tickets,upgraded.tickets-2);assert.equal(twoLoads.stock.plank,upgraded.stock.plank-2);assert.equal(twoLoads.provisions.stored,upgraded.provisions.stored-2);
  assert.equal(twoLoads.freight.pending.readyAt,twoLoads.time+hours);
  await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');await p.locator('[data-ob-tab=actions]').waitFor();
  assert.deepEqual((await saved(p)).freight,twoLoads.freight);
  await click('[data-ob-select="'+cell+'"]');
  for(let i=0;i<hours/2;i++)await click('[data-ob-action=rest]');
  await p.locator('[data-ob-action=freight-collect]').scrollIntoViewIfNeeded();await shot('freight-double-arrived-'+width+'x'+height,p);
  const twoReady=await saved(p);await click('[data-ob-action=freight-collect]');const received=await saved(p);
  assert.equal(received.freight.delivered,3);assert.equal(received.freight.pending,undefined);assert.equal(received.freight.expanded,true);
  if(region==='coast'){assert.equal(received.stock.soil,twoReady.stock.soil+16);assert.equal(received.stock.grain,twoReady.stock.grain+4);}
  else{assert.equal(received.stock.wood,twoReady.stock.wood+12);assert.equal(received.stock.seed,twoReady.stock.seed+4);}
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
  console.log('One Block freight depot / full paid double freight / atomic cargo / save',width,height,locale);
  await p.close();
 }
}finally{await browser.close();}
