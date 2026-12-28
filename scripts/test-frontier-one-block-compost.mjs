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
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock,RESIDUE_CAP,COMPOST_CAP,COMPOST_SEASON,canBuildComposter} from '${dir}/oneBlockState';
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

function plantHarvest(s){
 s=approach(s,'-1,0');
 s=go(s,{type:'plant',cell:'-1,0'});
 s=waitFor(s,p=>p.tiles['-1,0'].readyAt<=p.time);
 return go(s,{type:'harvest',cell:'-1,0'});
}
function ready(){
 let s=prepTravel().built;
 assert(!canBuildComposter(s),'no building before cargo');
 s=proof(s,'grove');
 assert(!canBuildComposter(s),'still needs third harvest');
 s=plantHarvest(s);assert(canBuildComposter(s),'actual grove cargo, real home, crop record, resident job');
 for(let i=0;i<100&&(s.stock.wood<20||s.stock.stone<12||s.stock.soil<5||s.stock.grain<12);i++)s=gather(s);
 s=approach(s,'1,0');while(s.stock.plank<5)s=go(s,{type:'make-planks'});
 s=grow(s,19);
 const result=facility(s,'composter');
 return {s:result.before,cell:result.cell};
}
function model(s,cell){
 assert(s.compost===undefined&&validOneBlock(s),'old v6 remains valid');
 assert(step(s,{type:'start-compost'})===s,'no composter no free fertilizer');
 let n=go(s,{type:'fixture',cell,fixture:'composter'});
 assert(n.stock.stone===s.stock.stone-2&&n.stock.plank===s.stock.plank-3&&n.stock.wood===s.stock.wood-1,'real construction costs');
 assert(step(n,{type:'start-compost'})===n,'no retroactive residue');
 n=plantHarvest(n);assert(n.compost.residue===2,'first crop residue');
 n=plantHarvest(n);assert(n.compost.residue===4,'second crop residue');
 n=approach(n,cell);const before=n;
 const poor=structuredClone(n);poor.stock.soil=0;assert(step(poor,{type:'start-compost'})===poor,'requires soil');
 n=go(n,{type:'start-compost'});assert(n.compost.residue===1&&n.stock.soil===before.stock.soil-1&&n.compost.readyAt===n.time+COMPOST_SEASON&&n.compost.stored===0,'material input, actual time gate');
 assert(step(n,{type:'start-compost'})===n&&step(n,{type:'collect-compost'})===n,'no repeat or early harvest');
 assert(saveOneBlock(n,null)==='saved'&&loadOneBlock().compost.readyAt===n.compost.readyAt,'mid-process persistence');
 n=waitFor(n,p=>p.time>=p.compost.readyAt);
 n=go(n,{type:'collect-compost'});assert(n.compost.stored===2&&n.compost.made===2&&n.compost.readyAt===undefined,'conversion output');
 const bad=structuredClone(n);bad.compost.stored=3;assert(!validOneBlock(bad),'cannot inject extra compost');
 const nofixture=structuredClone(n);delete nofixture.tiles[cell].fixture;assert(!validOneBlock(nofixture),'physical composter required');
 n=approach(n,'-1,0');n=go(n,{type:'fertilize',cell:'-1,0'});assert(n.compost.stored===1&&n.compost.used===1&&n.tiles['-1,0'].fertilized,'soil boost persisted');
 assert(step(n,{type:'fertilize',cell:'-1,0'})===n,'no duplicate fertilizer');
 const grain=n.stock.grain;n=plantHarvest(n);assert(n.stock.grain===grain+5&&n.compost.residue===3&&!n.tiles['-1,0'].fertilized,'manual +2 consumed once');
 // Existing home's gardening bonus and paid labor coexist with the fertilizer.
 n=go(n,{type:'fertilize',cell:'-1,0'});n=go(n,{type:'plant',cell:'-1,0'});
 n=waitFor(n,p=>p.tiles['-1,0'].readyAt<=p.time&&islandDay(p)>(p.residents.koharu.workDay??0)&&residentRoutine(p,'koharu')?.working);
 const pos=residentRoutine(n,'koharu').position;n=n.tiles[pos].fixture?approach(n,pos):move(n,pos);
 const previous=n;const paid=go(n,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'});
 assert(paid.stock.grain===previous.stock.grain+5&&paid.compost.residue===5&&paid.compost.stored===0&&paid.compost.used===2&&!paid.tiles['-1,0'].fertilized,'resident home +4, fertilizer +2, wage -1');
 assert(step(paid,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'})===paid,'daily quota');
 const old=loadOneBlock();assert(saveOneBlock(paid,old.revision)==='saved'&&JSON.stringify(loadOneBlock().compost)===JSON.stringify(paid.compost),'save reload');
 localStorage.removeItem('${KEY}');
}
window.prepareBuild=()=>{
 const {s,cell}=ready();model(s,cell);
 assert(saveOneBlock(s,null)==='saved','seed old record');
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-compost');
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

  await click('[data-ob-select="'+cell+'"]');await click('[data-ob-action=composter]');
  const built=await saved(p);assert.equal(built.tiles[cell].fixture,'composter');assert.equal(built.compost.stored,0);
  await p.locator('[data-ob-composter]').waitFor();
  async function select(c){
   await click('[data-ob-select="'+c+'"]');
   if(await p.locator('[data-ob-action=approach]').count())await click('[data-ob-action=approach]');
  }
  async function harvest(){
   await click('[data-ob-action=plant]');
   await click('[data-ob-action=rest]');await click('[data-ob-action=rest]');
   await click('[data-ob-action=harvest]');
  }
  await select('-1,0');await harvest();await harvest();
  assert.equal((await saved(p)).compost.residue,4);
  await select(cell);await click('[data-ob-action=start-compost]');
  const brewing=await saved(p);assert.equal(brewing.compost.residue,1);assert.equal(await p.locator('[data-ob-action=collect-compost]').isEnabled(),false);
  await p.locator('[data-ob-compost-count]').scrollIntoViewIfNeeded();await shot('compost-maturing-'+width+'x'+height,p);
  await p.getByRole('button',{name:'タイトルへ',exact:true}).click();await click('[data-ob-entry]');await p.locator('[data-ob-tab=actions]').waitFor();
  assert.deepEqual((await saved(p)).compost,brewing.compost);
  await select(cell);
  await click('[data-ob-action=rest]');await click('[data-ob-action=rest]');
  await click('[data-ob-action=collect-compost]');assert.equal((await saved(p)).compost.stored,2);
  await select('-1,0');await click('[data-ob-action=fertilize]');assert.equal((await saved(p)).compost.stored,1);
  await p.locator('[data-ob-fertilized="-1,0"]').waitFor();
  await p.locator('[data-ob-fertilized-status]').scrollIntoViewIfNeeded();await shot('compost-fertilized-'+width+'x'+height,p);
  const grain=(await saved(p)).stock.grain;await harvest();
  const after=await saved(p);assert.equal(after.stock.grain,grain+5);assert.equal(after.compost.residue,3);
  assert.equal(after.tiles['-1,0'].fertilized,undefined);
  await click('[data-ob-tab=stock]');assert.equal(await p.locator('[data-ob-stock=compost]').innerText(),'1');
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
  console.log('One Block crop-to-compost circulation / actual maturing / fertilizer / save',width,height);
  await p.close();
 }
}finally{await browser.close();}
