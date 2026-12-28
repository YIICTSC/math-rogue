import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
import {marketKey,regionalOffer,residentRequest,requestKey} from '${dir}/oneBlockMarket';
import {DEFENSE_REWARD,defenseDistance} from '${dir}/oneBlockDefense';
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
 let s=firstResident(prep());s=grow(s,14);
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
 assert(returned.activeTrip===null&&returned.player===islandCell&&returned.receipts.length===1&&returned.successfulTrips===1,'exact island return');
 for(const [k,v] of Object.entries(cargo))assert(returned.receipts[0].delivered[k]===v,'actual delivered '+k);
 assert(step(returned,{type:'expedition-return'})===returned,'return replay blocked');
 assert(saveOneBlock(returned,s.revision)==='saved','return saved');assert(saveOneBlock(s,s.revision)==='changed','stale checkpoint rejected');
 localStorage.removeItem('${KEY}');
 return returned;
}


function removeMarket(s){
 const v=structuredClone(s);v.version=4;delete v.market;return v;
}
function makeTrip(s,region){
 const shop=Object.entries(s.tiles).find(([,t])=>t.fixture==='skyshop')[0],dock=Object.entries(s.tiles).find(([,t])=>t.fixture==='dock')[0];
 for(let i=0;i<80&&s.stock.wood<TRAVEL_ROUTES[region].cost*3;i++)s=gather(s);
 s=approach(s,shop);
 for(let j=0;j<TRAVEL_ROUTES[region].cost;j++)s=go(s,{type:'ticket',material:'wood'});
 s=approach(s,dock);if(!s.energy)s=go(s,{type:'rest'});
 s=go(s,{type:'depart',region});
 s=go(s,{type:'expedition-move',cell:expeditionNodes(region,s.tripSerial)[0].cell});
 s=go(s,{type:'expedition-collect'});
 const old=removeMarket(s),migrated=migrateOneBlock(old);
 assert(migrated?.version===6&&JSON.stringify(migrated.activeTrip)===JSON.stringify(s.activeTrip),'v4 active trip preserved');
 const v5=structuredClone(s);v5.version=5;delete v5.architecture;const upgraded=migrateOneBlock(v5);assert(upgraded?.version===6&&JSON.stringify(upgraded.activeTrip)===JSON.stringify(s.activeTrip)&&JSON.stringify(upgraded.market)===JSON.stringify(s.market),'v5 trip and market preserved');
 assert(step(s,{type:'market-trade',region,slot:0})===s,'trade blocked on expedition');
 s=go(s,{type:'expedition-move',cell:LANDING});s=go(s,{type:'expedition-return'});
 assert(s.market.known.includes(region),'return established real trade contact');
 return s;
}
function ample(s){
 for(let i=0;i<150&&(s.stock.wood<12||s.stock.soil<12||s.stock.stone<12||s.stock.seed<8||s.stock.grain<8);i++)s=gather(s);
 assert(s.stock.wood>=12&&s.stock.soil>=12&&s.stock.stone>=12&&s.stock.seed>=8&&s.stock.grain>=8,'renewable stock available');
 s=approach(s,'1,0');
 for(let i=0;i<4;i++)s=go(s,{type:'make-planks'});
 return s;
}
function prepMarket(){
 let s=prepTravel().built;
 assert(step(s,{type:'market-trade',region:'grove',slot:0})===s,'before contact cannot trade');
 s=makeTrip(s,'grove');
 assert(!s.market.known.includes('coast')&&step(s,{type:'market-trade',region:'coast',slot:0})===s,'unvisited route locked');
 s=makeTrip(s,'coast');s=makeTrip(s,'alpine');
 s=ample(s);
 const dock=Object.entries(s.tiles).find(([,t])=>t.fixture==='dock')[0];
 s=approach(s,dock);
 return s;
}
function model(s){
 const original=structuredClone(s),day=islandDay(s);
 for(const region of TRAVEL_REGIONS)for(const slot of [0,1]){
  const o=regionalOffer(region,slot,day),before=structuredClone(s);
  s=go(s,{type:'market-trade',region,slot});
  assert(s.stock[o.give]===before.stock[o.give]-o.cost&&s.stock[o.get]===before.stock[o.get]+o.amount&&s.time===before.time,'exact barter');
  assert(step(s,{type:'market-trade',region,slot})===s,'same-day quota');
 }
 assert(s.market.trades===6&&s.market.serial===6,'all three specialties');
 const receipt=s.market.receipts.at(-1);
 const v5=structuredClone(s);v5.version=5;delete v5.architecture;assert(JSON.stringify(migrateOneBlock(v5)?.market)===JSON.stringify(s.market),'v5 sold-out ledger and quota preserved');
 const bad=structuredClone(s);bad.market.receipts.at(-1).amount+=1;assert(!validOneBlock(bad),'forged amount rejected');
 const bad2=structuredClone(s);bad2.market.receipts.at(-1).serial-=1;assert(!validOneBlock(bad2),'repeated receipt rejected');
 assert(saveOneBlock(s,null)==='saved','market save');let loaded=loadOneBlock();
 assert(loaded.market.receipts.at(-1).serial===receipt.serial&&step(loaded,{type:'market-trade',region:'alpine',slot:1})===loaded,'reload quota');
 loaded=waitFor(loaded,x=>islandDay(x)>day);const nextDay=islandDay(loaded),o=regionalOffer('grove',0,nextDay);
 assert(o.give!==regionalOffer('grove',0,day).give,'rotate daily');
 const full=structuredClone(loaded);full.stock[o.get]=999;assert(step(full,{type:'market-trade',region:'grove',slot:0})===full,'capacity no partial');
 loaded=go(loaded,{type:'market-trade',region:'grove',slot:0});
 assert(saveOneBlock(loaded,s.revision)==='saved'&&saveOneBlock(s,s.revision)==='changed','stale market write rejected');
 localStorage.removeItem('${KEY}');
 let r=waitFor(original,x=>residentRoutine(x,'koharu')?.present);
 const pos=residentRoutine(r,'koharu').position;
 r=r.tiles[pos].fixture?approach(r,pos):move(r,pos);
 const request=residentRequest(r,'koharu'),b=structuredClone(r);
 r=go(r,{type:'market-request',id:'koharu'});
 assert(r.stock[request.give]===b.stock[request.give]-request.cost&&r.tickets===b.tickets+request.tickets&&r.residents.koharu.trust===Math.min(5,b.residents.koharu.trust+1),'resident request exact');
 assert(r.market.requests===1&&r.residents.koharu.workCount===b.residents.koharu.workCount&&step(r,{type:'market-request',id:'koharu'})===r,'day quota independent of commission');
 r=structuredClone(b);r.tickets=99;assert(step(r,{type:'market-request',id:'koharu'})===r,'ticket capacity atomic');
 // Invite the second resident via real growth and housing; his request has its own quota.
 let two=grow(original,16);two=facility(two,'bed').after;
 assert(two.residents.sora&&two.residents.sora.joinedAt===undefined,'second resident arrival');
 two=waitFor(two,x=>residentRoutine(x,'sora')?.present);
 const soraPos=residentRoutine(two,'sora').position;
 two=two.tiles[soraPos].fixture?approach(two,soraPos):move(two,soraPos);
 two=go(two,{type:'invite',id:'sora'});const workPos=residentRoutine(two,'sora').position;two=two.tiles[workPos].fixture?approach(two,workPos):move(two,workPos);two=go(two,{type:'talk',id:'sora'});
 const sr=residentRequest(two,'sora'),prev=structuredClone(two);
 two=go(two,{type:'market-request',id:'sora'});
 assert(two.tickets===prev.tickets+sr.tickets&&two.stock[sr.give]===prev.stock[sr.give]-sr.cost&&two.market.uses[requestKey('sora')]===islandDay(two)&&two.market.uses[requestKey('koharu')]===undefined,'carpenter delivery and independent quota');
 assert(step(two,{type:'market-request',id:'sora'})===two,'carpenter duplicate blocked');
 // Active defense in v4 migrates exactly, and ordinary trade stays blocked.
 let d=facility(original,'lookout').after;d=move(d,CORE);if(d.energy<3)d=go(d,{type:'rest'});
 d=go(d,{type:'defense-start'});const legacy=migrateOneBlock(removeMarket(d));
 assert(legacy?.version===6&&JSON.stringify(legacy.activeDefense)===JSON.stringify(d.activeDefense)&&legacy.market.known.length===3,'v4 active defense preserved');
 const v5def=structuredClone(d);v5def.version=5;delete v5def.architecture;assert(JSON.stringify(migrateOneBlock(v5def)?.activeDefense)===JSON.stringify(d.activeDefense),'v5 active defense preserved');
 assert(step(legacy,{type:'market-trade',region:'grove',slot:0})===legacy,'market blocked in defense');
}
window.prepareMarket=()=>{
 let s=prepMarket();model(s);
 // Start with a v4 island, all three actual regional expedition receipts.
 const legacy=removeMarket(s);assert(migrateOneBlock(legacy)?.market.known.length===3,'v4 known contacts inferred from receipts');
 localStorage.setItem('${KEY}',JSON.stringify(legacy));
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-market');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
};
window.quote=(s,region,slot)=>regionalOffer(region,slot,islandDay(s));
window.request=s=>residentRequest(s,'koharu');
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="JAPANESE" onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text;
const css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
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
 for(const [width,height,region] of [[568,320,'grove'],[390,844,'coast'],[844,390,'alpine'],[1200,850,'grove']]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
  p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname,file='public'+path;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
   if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
   return route.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});
  await p.evaluate(()=>window.prepareMarket());const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  await p.evaluate(()=>window.mount());
  const click=async selector=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector);if(width===1200)await b.click();else await b.tap();};
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
  await click('[data-ob-tab=market]');await click('[data-ob-market-region='+region+']');
  assert.equal(await p.locator('[data-ob-market-buy]').count(),2);
  const before=await saved(p),quote=await p.evaluate(({s,region})=>window.quote(s,region,0),{s:before,region});
  await click('[data-ob-market-buy="0"]');
  let after=await saved(p);assert.equal(after.version,6);assert.equal(after.market.trades,1);
  assert.equal(after.stock[quote.give],before.stock[quote.give]-quote.cost);assert.equal(after.stock[quote.get],before.stock[quote.get]+quote.amount);
  assert.equal(await p.locator('[data-ob-market-buy="0"]').isEnabled(),false);
  await p.locator('.ob-control-body').evaluate(el=>el.scrollTop=0);
  await shot('market-'+region+'-'+width+'x'+height,p);
  await p.getByRole('button',{name:'タイトルへ',exact:true}).click();await click('[data-ob-entry]');
  await click('[data-ob-tab=market]');await click('[data-ob-market-region='+region+']');
  assert.equal(await p.locator('[data-ob-market-buy="0"]').isEnabled(),false);
  await click('[data-ob-tab=residents]');
  // Actual time advances using the island's ordinary rest control until the resident is awake.
  for(let i=0;i<14;i++){
   const current=await saved(p),hour=current.time%24;
   if(hour>=6&&hour<21)break;
   await click('[data-ob-tab=actions]');await click('[data-ob-action=rest]');await click('[data-ob-tab=residents]');
  }
  if(await p.locator('[data-ob-resident-approach=koharu]').count())await click('[data-ob-resident-approach=koharu]');
  const pre=await saved(p),request=await p.evaluate(s=>window.request(s),pre);
  await click('[data-ob-market-request=koharu]');
  const done=await saved(p);assert.equal(done.market.requests,1);assert.equal(done.tickets,pre.tickets+request.tickets);assert.equal(done.stock[request.give],pre.stock[request.give]-request.cost);
  assert.equal(await p.locator('[data-ob-market-request=koharu]').isEnabled(),false);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
  if(width===1200){await p.locator('[data-ob-request-card=koharu]').scrollIntoViewIfNeeded();await shot('market-resident-request',p);await click('[data-ob-tab=market]');await p.locator('[data-ob-market-receipt="2"]').scrollIntoViewIfNeeded();await shot('market-ledger',p);}
  console.log('One Block actual regional market / daily quote / barter / reload / resident delivery',width,height,region);
  await p.close();
 }
}finally{await browser.close();}
