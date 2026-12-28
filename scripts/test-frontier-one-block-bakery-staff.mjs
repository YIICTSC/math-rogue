import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
console.log('Building cooperative bakery regression harness');
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,BAKERY_LICENSE,BAKERY_ORDERS,bakeryConditions,bakerySoldToday,canBuildOven,residentBakeryOven,bakeryStaffedToday} from '${dir}/oneBlockState';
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


function prepBakery(){
 let s=prepTravel().built;
 s=proof(s,'coast');s=surveyTrip(s,0,'grove');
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
function model(s){
 const old=structuredClone(s);assert(validOneBlock(old)&&migrateOneBlock(old)?.bakery===undefined,'old v6 save preserved');
 assert(step(s,{type:'bakery-sell',region:'coast'})===s,'must open bakery');
 const poor=structuredClone(s);poor.stock.stone=BAKERY_LICENSE.cost.stone-1;assert(step(poor,{type:'bakery-open'})===poor,'real installation requirements');
 const remote=move(s,Object.keys(s.tiles).find(c=>!near(c,site(s,'oven'))&&!s.tiles[c].fixture));assert(step(remote,{type:'bakery-open'})===remote,'license requires physical oven');
 let n=go(s,{type:'bakery-open'});assert(n.stock.stone===s.stock.stone-4&&n.stock.plank===s.stock.plank-3&&n.stock.wood===s.stock.wood-2&&n.time===s.time+2,'exact setup cost');
 assert(n.bakery.shipped===0&&n.bakery.used===0&&step(n,{type:'bakery-open'})===n,'no repeated license');
 const far=move(n,Object.keys(n.tiles).find(c=>!near(c,site(n,'dock'))&&!n.tiles[c].fixture));assert(step(far,{type:'bakery-sell',region:'grove'})===far,'requires physical pier');
 n=approach(n,site(n,'dock'));assert(step(n,{type:'bakery-sell',region:'alpine'})===n,'requires actual region contact');
 const short=structuredClone(n);short.provisions.stored=2;assert(step(short,{type:'bakery-sell',region:'coast'})===short,'no raw grain substitute');
 const noPacking=structuredClone(n);noPacking.stock.plank=0;assert(step(noPacking,{type:'bakery-sell',region:'coast'})===noPacking,'must use packing boards');
 const full=structuredClone(n);full.stock.soil=998;assert(validOneBlock(full)&&step(full,{type:'bakery-sell',region:'coast'})===full,'reject whole order if payout cannot fit');
 n=waitFor(n,p=>p.time%24<23);
 const day=islandDay(n),out=go(n,{type:'bakery-sell',region:'coast'});
 assert(out.provisions.stored===n.provisions.stored-3&&out.stock.plank===n.stock.plank-1&&out.stock.soil===n.stock.soil+8&&out.stock.grain===n.stock.grain+2&&out.time===n.time+1,'exact cooked provision and packing payment');
 assert(out.bakery.shipped===1&&out.bakery.used===3&&out.bakery.receipts[0].day===day&&bakerySoldToday(out),'real receipt');
 assert(step(out,{type:'bakery-sell',region:'grove'})===out,'one shared daily limit for all regions');
 for(const mutate of [
  b=>b.bakery.used=2,b=>b.bakery.receipts[0].serial=2,b=>b.bakery.receipts[0].region='alpine',
  b=>b.bakery.receipts[0].day=islandDay(b)+1,b=>b.bakery.shipped=0,b=>b.provisions.baked=0,
 ]){const invalid=structuredClone(out);mutate(invalid);assert(!validOneBlock(invalid),'invalid bakery save rejected');}
 assert(saveOneBlock(out,null)==='saved'&&JSON.stringify(loadOneBlock().bakery)===JSON.stringify(out.bakery),'exact persisted receipt');
 assert(saveOneBlock(n,n.revision)==='changed','stale write cannot reverse delivery');
 const next=waitFor(out,p=>islandDay(p)>day);const second=go(next,{type:'bakery-sell',region:'grove'});
 assert(second.stock.wood===next.stock.wood+7&&second.stock.seed===next.stock.seed+2&&second.bakery.shipped===2&&second.bakery.used===6,'next day different real order');
 assert(validOneBlock(second),'valid progression');
 // The third region is legally discovered, and its larger order requires
 // one extra provision. Island commerce cannot run during a real excursion.
 let alpine=fund(second,'alpine');alpine=go(alpine,{type:'depart',region:'alpine'});
 assert(step(alpine,{type:'bakery-sell',region:'coast'})===alpine&&step(alpine,{type:'bakery-open'})===alpine,'no business from the ground');
 const node=expeditionNodes('alpine',alpine.tripSerial)[0];
 alpine=go(alpine,{type:'expedition-move',cell:node.cell});alpine=go(alpine,{type:'expedition-collect'});
 alpine=go(alpine,{type:'expedition-move',cell:LANDING});alpine=go(alpine,{type:'expedition-return'});
 assert(alpine.market.known.includes('alpine'),'real third region discovered');
 for(let i=0;i<20&&(alpine.stock.grain<2||alpine.stock.wood<1);i++)alpine=gather(alpine);
 alpine=approach(alpine,site(alpine,'oven'));alpine=go(alpine,{type:'bake-provisions'});
 alpine=approach(alpine,site(alpine,'dock'));alpine=waitFor(alpine,p=>islandDay(p)>second.bakery.receipts[1].day);
 const three=structuredClone(alpine);three.provisions.stored=3;
 assert(step(three,{type:'bakery-sell',region:'alpine'})===three,'alpine requires four provisions');
 const third=go(alpine,{type:'bakery-sell',region:'alpine'});
 assert(third.stock.stone===alpine.stock.stone+8&&third.stock.wood===alpine.stock.wood+1&&third.stock.plank===alpine.stock.plank-1&&
  third.provisions.stored===alpine.provisions.stored-4&&third.bakery.shipped===3&&third.bakery.used===10,'third actual shipment exact larger order');
 localStorage.removeItem('${KEY}');
}
function staffModel(s){
 let n=go(s,{type:'bakery-open'});
 n=approach(n,site(n,'dock'));n=waitFor(n,p=>p.time%24<23);
 n=go(n,{type:'bakery-sell',region:'coast'});
 const ready=p=>residentRoutine(p,'koharu')?.working&&p.residents.koharu.workDay!==islandDay(p);
 n=waitFor(n,ready);n=move(n,residentRoutine(n,'koharu').position);
 assert(residentBakeryOven(n,'koharu'),'connected real oven');
 const unlicensed=structuredClone(n);delete unlicensed.bakery;assert(step(unlicensed,{type:'work-plan',id:'koharu',payment:'bakery-grain'})===unlicensed,'requires export');
 const sold=structuredClone(n);
 n=go(n,{type:'work-plan',id:'koharu',payment:'bakery-grain'});
 assert(n.stock.grain===sold.stock.grain&&n.provisions.stored===sold.provisions.stored&&n.time===sold.time&&n.bakery.staffed===undefined,'planning does not fabricate products');
 const oven=residentBakeryOven(n,'koharu');
 const lostHome=structuredClone(n);lostHome.architecture.homes=[];assert(go(lostHome,{type:'rest'}).bakery.staffed===undefined,'no completed home no production');
 const fees=structuredClone(n);fees.residents.koharu.workPlan='bakery-provision';fees.provisions.stored=10;fees.provisions.baked=30;
 const paid=waitFor(fees,p=>!!p.bakery.staffed);
 assert(paid.provisions.stored===12&&paid.provisions.shared===fees.provisions.shared+1&&paid.stock.grain===fees.stock.grain-2,'provision fee exact and batch fits after fee');
 const starving=structuredClone(fees);starving.provisions.stored=0;assert(go(starving,{type:'rest'}).bakery.staffed===undefined,'must pay existing provisions');
 const poor=structuredClone(n);poor.stock.grain=2;
 const poorNext=go(poor,{type:'rest'});assert(poorNext.bakery.staffed===undefined,'not enough total grain');
 const noWood=structuredClone(n);noWood.stock.wood=0;assert(go(noWood,{type:'rest'}).bakery.staffed===undefined,'no wood no production');
 const cap=structuredClone(n);cap.provisions.stored=10;cap.provisions.baked=30;assert(go(cap,{type:'rest'}).bakery.staffed===undefined,'whole batch does not fit');
 const blocked=structuredClone(n);blocked.residents.koharu.workDay=islandDay(n);assert(go(blocked,{type:'rest'}).bakery.staffed===undefined,'previous job protected');
 n=waitFor(n,p=>!!p.bakery.staffed);
 assert(n.stock.grain===sold.stock.grain-3&&n.stock.wood===sold.stock.wood-1&&n.provisions.stored===sold.provisions.stored+3&&n.provisions.baked===sold.provisions.baked+3,'exact paid batch');
 assert(n.residents.koharu.workCount===sold.residents.koharu.workCount+1&&n.residents.koharu.automaticDay===islandDay(n),'daily slot');
 assert(step(n,{type:'commission',id:'koharu',job:'bake',cell:oven})===n,'no duplicate daily batch');
 for(const mutate of [x=>x.bakery.staffed.batches=99,x=>x.bakery.staffed.day=islandDay(x)+1,x=>x.bakery.staffed.resident='sora']){
   const bad=structuredClone(n);mutate(bad);assert(!validOneBlock(bad),'invalid staffed history rejected');
 }
 assert(saveOneBlock(n,null)==='saved'&&JSON.stringify(loadOneBlock().bakery)===JSON.stringify(n.bakery),'staff ledger preserved');
 localStorage.removeItem('${KEY}');
}
window.prepareBuild=()=>{
 const s=prepBakery();model(s);staffModel(s);
 assert(saveOneBlock(s,null)==='saved','old v6 game save');
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-bakery');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 return {oven:site(s,'oven'),dock:site(s,'dock')};
};
window.mount=(languageMode='JAPANESE')=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={languageMode} onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const origin='http://127.0.0.1';
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test.js"></script>');
 if(path==='/test.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/test.css')return send('text/css; charset=utf-8',css);
 const type={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size});createReadStream(file).pipe(res);return;}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shotDir=process.env.SHOTS;if(shotDir)await mkdir(shotDir,{recursive:true});
async function shot(name,p) {
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-one-block] image,[data-one-block] img')].map(node=>{const i=new Image();i.src=node instanceof SVGImageElement?node.href.baseVal:node.src;return i.decode();})));
 if(shotDir)await p.screenshot({path:shotDir+'/one-block-bakery-staff-'+name+'.jpg',type:'jpeg',quality:86});
 if(process.env.GITHUB_ACTIONS==='true'){const jpg=await p.screenshot({type:'jpeg',quality:80});for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-bakery-staff-'+name+' '+chunk);}
}
const saved=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
try{
 for(const [width,height] of (process.env.ONE_VIEW?[[Number(process.env.ONE_VIEW),{568:320,390:844,844:390,1200:850}[process.env.ONE_VIEW]]]:[[568,320],[390,844],[844,390],[1200,850]])){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});p.setDefaultTimeout(25000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof window.prepareBuild==='function');
  const {oven,dock}=await p.evaluate(()=>window.prepareBuild());
  const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  const locale=width===568?'ENGLISH':width===844?'HIRAGANA':'JAPANESE';
  await p.evaluate(language=>window.mount(language),locale);
  const click=async selector=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();};
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
  await click('[data-ob-select="'+oven+'"]');
  const before=await saved(p);await click('[data-ob-bakery-open]');
  const licensed=await saved(p);assert.equal(licensed.stock.stone,before.stock.stone-4);assert.equal(licensed.stock.plank,before.stock.plank-3);assert.equal(licensed.stock.wood,before.stock.wood-2);assert.equal(licensed.time,before.time+2);assert.equal(licensed.bakery.shipped,0);
  const license=p.locator('[data-ob-bakery-license]');assert.match(await license.innerText(),locale==='ENGLISH'?/Cooperative bakery/:locale==='HIRAGANA'?/きょうどうパンがま/:/共同パン窯/);
  await license.scrollIntoViewIfNeeded();await shot('license-'+width+'x'+height,p);
  await click('[data-ob-bakery-market]');
  const region=width===568||width===844?'coast':'grove',other=region==='coast'?'grove':'coast';
  await click('[data-ob-market-region='+region+']');
  if(await p.locator('[data-ob-market-dock]').count())await click('[data-ob-market-dock]');
  // Actual map approach and opened license, no stock or location injection.
  let atPier=await saved(p);
  if(atPier.time%24===23){
   await click('[data-ob-tab=actions]');await click('[data-ob-action=rest]');await click('[data-ob-tab=market]');await click('[data-ob-market-region='+region+']');atPier=await saved(p);
  }
  await p.locator('[data-ob-bakery-order='+region+']').scrollIntoViewIfNeeded();await shot('order-'+width+'x'+height,p);
  await click('[data-ob-bakery-sell='+region+']');const shipped=await saved(p);
  assert.equal(shipped.provisions.stored,atPier.provisions.stored-3);assert.equal(shipped.stock.plank,atPier.stock.plank-1);assert.equal(shipped.bakery.shipped,1);assert.equal(shipped.bakery.used,3);
  assert.equal(shipped.time,atPier.time+1);
  if(region==='coast'){assert.equal(shipped.stock.soil,atPier.stock.soil+8);assert.equal(shipped.stock.grain,atPier.stock.grain+2);}
  else{assert.equal(shipped.stock.wood,atPier.stock.wood+7);assert.equal(shipped.stock.seed,atPier.stock.seed+2);}
  await click('[data-ob-market-region='+other+']');assert.equal(await p.locator('[data-ob-bakery-sell='+other+']').isEnabled(),false);
  await p.locator('[data-ob-bakery-receipt="1"]').scrollIntoViewIfNeeded();await shot('receipt-'+width+'x'+height,p);
  await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');
  assert.deepEqual((await saved(p)).bakery,shipped.bakery);
  await click('[data-ob-tab=actions]');
  const working=x=>{const h=x.time%24;return (h>=8&&h<12)||(h>=13&&h<17)};
  for(let i=0;i<24&&!working(await saved(p));i++)await click('[data-ob-action=rest]');
  await click('[data-ob-tab=residents]');
  if(await p.locator('[data-ob-resident-approach=koharu]').count())await click('[data-ob-resident-approach=koharu]');
  const staff=p.locator('[data-ob-bakery-plan=koharu]');
  assert.match(await staff.innerText(),locale==='ENGLISH'?/Scheduled bakery shift/:locale==='HIRAGANA'?/ていきパンづくり/:/定期パン製造/);
  await click('[data-ob-plan=koharu-bakery-grain]');assert.equal((await saved(p)).residents.koharu.workPlan,'bakery-grain');
  await staff.scrollIntoViewIfNeeded();await shot('plan-'+width+'x'+height,p);
  await click('[data-ob-tab=actions]');
  const pre=await saved(p);
  for(let i=0;i<24&&!(await saved(p)).bakery.staffed;i++)await click('[data-ob-action=rest]');
  const baked=await saved(p);
  assert.equal(baked.bakery.staffed.batches,1);
  assert.equal(baked.stock.grain,pre.stock.grain-3);assert.equal(baked.stock.wood,pre.stock.wood-1);assert.equal(baked.provisions.stored,pre.provisions.stored+3);assert.equal(baked.provisions.baked,pre.provisions.baked+3);
  assert.equal(baked.residents.koharu.workCount,pre.residents.koharu.workCount+1);
  await click('[data-ob-tab=residents]');await staff.scrollIntoViewIfNeeded();await shot('completed-'+width+'x'+height,p);
  await p.locator('[data-one-block] [data-gamepad-back]').click();await click('[data-ob-entry]');
  assert.deepEqual((await saved(p)).bakery,baked.bakery);assert.deepEqual((await saved(p)).residents,baked.residents);
  await click('[data-ob-tab=actions]');
  const lastShipment=baked.bakery.receipts.at(-1).day;
  for(let i=0;i<24&&Math.floor((await saved(p)).time/24)+1===lastShipment;i++)await click('[data-ob-action=rest]');
  await click('[data-ob-tab=market]');await click('[data-ob-market-region='+other+']');
  if(await p.locator('[data-ob-market-dock]').count())await click('[data-ob-market-dock]');
  const loaded=await saved(p);await click('[data-ob-bakery-sell='+other+']');const final=await saved(p);
  assert.equal(final.bakery.shipped,2);assert.equal(final.bakery.used,6);
  // A scheduled job may also run during this island action; account for it instead of counting the output as a shipment.
  const extra=(final.bakery.staffed?.batches??0)-(loaded.bakery.staffed?.batches??0);
  assert.equal(final.provisions.stored,loaded.provisions.stored-3+3*extra);assert.equal(final.stock.plank,loaded.stock.plank-1);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);assert.deepEqual(errors,[]);
  console.log('One Block paid resident bakery / earned export / real oven / same daily slot / exact saved plan',width,height,locale);
  await p.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
