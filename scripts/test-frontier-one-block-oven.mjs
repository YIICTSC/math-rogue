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
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,PROVISION_CAP,MAX_ENERGY,canBuildOven} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
import {edgeAt,edgeKey,roomForBed,hasHome,connectedArchitecture,islandNear} from '${dir}/oneBlockArchitecture';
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
function ready(){
 let s=prepTravel().built;
 assert(!canBuildOven(s),'no oven before cargo');
 s=proof(s,'coast');
 assert(canBuildOven(s),'actual cargo + actual house');
 for(let i=0;i<100&&(s.stock.wood<20||s.stock.stone<12||s.stock.soil<3||s.stock.grain<12);i++)s=gather(s);
 s=approach(s,'1,0');while(s.stock.plank<5)s=go(s,{type:'make-planks'});
 s=grow(s,19);
 const oven=facility(s,'oven');
 return {s:oven.before,cell:oven.cell};
}
function model(s,cell){
 assert(s.provisions===undefined&&validOneBlock(s),'old v6 remains valid');
 assert(step(s,{type:'bake-provisions'})===s,'no oven no free provision');
 let n=go(s,{type:'fixture',cell,fixture:'oven'});
 assert(n.stock.stone===s.stock.stone-5&&n.stock.plank===s.stock.plank-2&&n.stock.wood===s.stock.wood-2,'real oven costs');
 let poor=structuredClone(n);poor.stock.grain=0;assert(step(poor,{type:'bake-provisions'})===poor,'cannot bake without grain');
 const far=Object.keys(n.tiles).find(c=>!near(cell,c)&&!n.tiles[c].fixture);
 const away=move(n,far);assert(step(away,{type:'bake-provisions'})===away,'requires adjacent oven');
 let baked=go(n,{type:'bake-provisions'});assert(baked.stock.grain===n.stock.grain-2&&baked.stock.wood===n.stock.wood-1&&baked.provisions.stored===3&&baked.time===n.time+2,'actual conversion');
 const bad=structuredClone(baked);bad.provisions.stored=4;assert(!validOneBlock(bad),'cannot mint fake meals');
 const nooven=structuredClone(baked);delete nooven.tiles[cell].fixture;assert(!validOneBlock(nooven),'requires physical oven');
 for(let i=0;i<3;i++)baked=go(baked,{type:'bake-provisions'});
 assert(baked.provisions.stored===PROVISION_CAP&&step(baked,{type:'bake-provisions'})===baked,'capacity bound');
 baked=gather(baked);const eaten=go(baked,{type:'eat-provision'});
 assert(eaten.energy===MAX_ENERGY&&eaten.provisions.stored===11&&eaten.stock.grain===baked.stock.grain,'consumes meal and restores full energy');
 assert(step(eaten,{type:'eat-provision'})===eaten,'full energy no consumption');
 let work=waitFor(eaten,x=>islandDay(x)>(x.residents.koharu.workDay??0)&&residentRoutine(x,'koharu')?.working);
 const pos=residentRoutine(work,'koharu').position;work=work.tiles[pos].fixture?approach(work,pos):move(work,pos);
 const paid=go(work,{type:'commission',id:'koharu',job:'plant',cell:'-1,0',provision:true});
 assert(paid.provisions.stored===10&&paid.provisions.shared===1&&paid.stock.grain===work.stock.grain&&paid.stock.seed===work.stock.seed-1,'actual resident wage, no grain consumed');
 assert(step(paid,{type:'commission',id:'koharu',job:'plant',cell:'-1,0',provision:true})===paid,'unchanged daily cap');
 assert(saveOneBlock(paid,null)==='saved'&&JSON.stringify(loadOneBlock().provisions)===JSON.stringify(paid.provisions),'save reload');
 localStorage.removeItem('${KEY}');
}
window.prepareBuild=()=>{
 const {s,cell}=ready();model(s,cell);
 assert(saveOneBlock(s,null)==='saved','seed old record');
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-oven');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 return cell;
};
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

  const cell=await p.evaluate(()=>window.prepareBuild());const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  await p.evaluate(()=>window.mount());
  const click=async selector=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();};
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
  await click('[data-ob-tab=actions]');
  await click('[data-ob-select="'+cell+'"]');await click('[data-ob-action=oven]');
  const built=await saved(p);assert.equal(built.tiles[cell].fixture,'oven');
  await p.locator('[data-ob-oven]').waitFor();
  await click('[data-ob-action=bake-provisions]');
  const baked=await saved(p);assert.equal(baked.provisions.stored,3);assert.equal(baked.stock.grain,built.stock.grain-2);
  await p.locator('[data-ob-provisions]').scrollIntoViewIfNeeded();await shot('oven-'+width+'x'+height,p);
  await click('[data-ob-tab=stock]');assert.equal(await p.locator('[data-ob-stock=provisions]').innerText(),'3');
  await p.getByRole('button',{name:'タイトルへ',exact:true}).click();await click('[data-ob-entry]');
  await p.locator('[data-ob-tab=actions]').waitFor();await click('[data-ob-tab=stock]');
  assert.equal(await p.locator('[data-ob-stock=provisions]').innerText(),'3');
  await click('[data-ob-tab=actions]');
  await click('[data-ob-action=eat-provision]');assert.equal((await saved(p)).provisions.stored,2);assert.equal((await saved(p)).energy,8);
  for(let i=0;i<20;i++){
   const state=await saved(p),hour=state.time%24,day=Math.floor(state.time/24)+1;
   if(state.residents.koharu.workDay!==day&&((hour>=8&&hour<12)||(hour>=13&&hour<17)))break;
   await click('[data-ob-action=rest]');
  }
  await click('[data-ob-tab=residents]');
  if(await p.locator('[data-ob-resident-approach=koharu]').count())await click('[data-ob-resident-approach=koharu]');
  const priorJob=await saved(p);await click('[data-ob-provision-job=koharu-plant]');
  const paid=await saved(p);assert.equal(paid.provisions.stored,1);assert.equal(paid.provisions.shared,1);
  assert.equal(paid.stock.grain,priorJob.stock.grain);assert.equal(paid.stock.seed,priorJob.stock.seed-1);
  await p.locator('[data-ob-resident-card=koharu]').scrollIntoViewIfNeeded();await shot('oven-resident-'+width+'x'+height,p);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
  console.log('One Block community oven / actual paid materials / portable meals / save',width,height);
  await p.close();
 }
}finally{await browser.close();}
