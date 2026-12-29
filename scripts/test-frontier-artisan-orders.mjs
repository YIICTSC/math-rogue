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
import {addressKey,dayAt,residentsAt,residentRoutine,hash,townAt} from './world';
import {marketPrice,stallMarket} from './life';
import {artisanOffer,artisanRoom,artisanStation,WORKSTATIONS,validArtisanProgress} from './artisanOrders';
import {cellAt,roomKey,yardRooms,yardSide} from './plot';
import {standing} from './factions';
import {SCHOOL_ADVENTURE_SAVE_KEY as KEY} from '../schoolTrpgSave';
import {RECIPES} from './content';
const root=createRoot(document.querySelector('main'));
function check(v,message){if(!v)throw Error(message)}
const home=s=>s.workshop[addressKey(s.location)];
const offer=s=>artisanOffer(s.location,s.time);
const act=(s,mode,worker)=>({type:'artisan-order',mode,town:addressKey(s.location),round:offer(s).round,revision:s.revision,worker});
function fixture(id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 const key=addressKey(s.location);s.time=14;s.lastMealAt=14;
 s.workshop[key]={level:2,planted:[s.time]};s.gold=70;
 for(const good of Object.keys(s.goods))s.goods[good]=100;
 const selected=offer(s).good;
 for(const [cell,piece] of [[0,10000040],[10,10000056],[12,WORKSTATIONS[selected]]]){
  const a=play(s,{type:'plot',cell,piece});check(a!==s,'fixture placement '+piece);s=a;
 }
 s.exploredLandmarks[key]=true;
 const person=residentsAt(s.location).find(r=>residentRoutine(r,s.time).working);
 check(person,'resident on duty');s.friends[person.id]={resident:person,trust:4,offeredDay:0,visitedDay:0};
 return {s,key,worker:person.id};
}
function withRoom(s){
 for(const [cell,direction] of [[12,-5],[13,-5],[14,-5],[12,-1],[14,1],[12,5],[13,5],[14,5]]){
  const a=play(s,{type:'edge-wall',cell,direction,operation:'place',material:2});check(a!==s,'room boundary');s=a;
 }
 const r=yardRooms(home(s))[0];check(roomKey(r)==='12-13-14','room');
 const named=play(s,{type:'yard-room',room:roomKey(r),name:'職人の工房',purpose:'workshop',roof:2});
 check(named!==s&&!artisanRoom(home(named),offer(named).good),'name without door does not boost price');
 s=play(named,{type:'edge-wall',cell:14,direction:5,operation:'door',material:2});
 check(s!==named&&!!artisanRoom(home(s),offer(s).good),'valid accessible named station room');
 return s;
}
// Cross-feature integration: actual purchased annex and 7×7 station footprint.
let annex=fixture('artisan-annex').s;
annex=play(annex,{type:'plot',cell:12,piece:null});
const purchased=play(annex,{type:'yard-expand'});check(purchased!==annex&&yardSide(home(purchased).plot)===7&&purchased.gold===annex.gold-60,'adjoining parcel purchased');
annex=purchased;const annexGood=offer(annex).good;
const at=(x,y)=>cellAt(x,y,7);
const station=play(annex,{type:'plot',cell:at(5,5),piece:WORKSTATIONS[annexGood]});check(station!==annex&&artisanStation(home(station),annexGood),'annex station');annex=station;
for(const [x,y,direction] of [[5,5,-5],[6,5,-5],[5,5,-1],[5,6,-1],[6,5,1],[6,6,1],[5,6,5],[6,6,5]]){
 const a=play(annex,{type:'edge-wall',cell:at(x,y),direction,operation:'place',material:2});check(a!==annex,'annex wall');annex=a;
}
const ar=yardRooms(home(annex)).find(r=>r.cells.includes(at(5,5)));check(ar&&ar.cells.length===4,'real annex room');
annex=play(annex,{type:'yard-room',room:roomKey(ar),name:'新しい工房',purpose:'workshop',roof:2});
check(!artisanRoom(home(annex),annexGood),'annex without door');
annex=play(annex,{type:'edge-wall',cell:at(5,6),direction:-1,operation:'door',material:2});
check(!!artisanRoom(home(annex),annexGood),'annex room door and full station footprint recognized');
const regions=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:'bellreach',x,y}));
const regionOffers=regions.map(a=>{const a1=artisanOffer(a,0),a2=artisanOffer(a,72);check(a1.good!==a2.good&&artisanOffer(a,71).price===a1.price&&artisanOffer(a,71).quantity===a1.quantity&&a1.customer.id.startsWith(addressKey(a)),'regional rotating fixed quote');return [townAt(a).biome,[a1.good,a2.good].sort().join('/')];});
check(new Set(regionOffers.map(r=>r[0])).size===6&&new Set(regionOffers.map(r=>r[1])).size===6,'six differentiated regional commissions');
const {s:original,key,worker}=fixture('artisan-model');const kind=offer(original).good;
const slots=[original];localStorage.setItem(KEY,JSON.stringify({schema:'school-adventure',serial:1,checksum:hash(JSON.stringify(slots)),slots}));
let s=loadAdventures().find(x=>x.id===original.id);
check(home(s).artisanOrder===undefined&&artisanStation(home(s),kind),'legacy untouched');
check(offer(s).quantity>=2&&offer(s).quantity<=3&&offer(s).until===72,'offer quantity/time');
check(offer(s).good!==artisanOffer(s.location,s.time+72).good,'next order differs');
const quote=act(s,'accept');
const missing=play(s,{type:'plot',cell:12,piece:null});
check(play(missing,act(missing,'accept'))===missing,'requires station');
check(play(s,{...quote,town:'wrong'})===s&&play(s,act(s,'accept','bad'))===s,'wrong town and worker accept');
const prior=s;s=play(s,quote);
check(home(s).artisanOrder.delivered===0&&s.gold===prior.gold&&s.time===prior.time,'free acceptance');
check(play(s,quote)===s&&play(s,act(s,'accept'))===s,'repeat acceptance');
const craft=play(s,{type:'craft',recipe:kind});
check(craft.goods[kind]===s.goods[kind]+1&&craft.goods[Object.keys(RECIPES[kind].cost)[0]]<s.goods[Object.keys(RECIPES[kind].cost)[0]],'real recipe output and materials');
s=craft;
const partial=act(s,'deliver');const first=play(s,partial);
check(home(first).artisanOrder.delivered===1&&first.gold===s.gold+offer(s).price&&first.goods[kind]===s.goods[kind]-1&&first.time===s.time+1&&play(first,partial)===first,'partial paid exactly once');
check(first.facilityLedger[key].artisan.gross===offer(s).price,'real ledger');
check(saveAdventure(first,prior.revision)==='saved','partial save');
s=loadAdventures().find(x=>x.id===original.id);
check(home(s).artisanOrder.delivered===1&&s.facilityLedger[key].artisan.jobs===1,'partial reload');
const malformed=structuredClone(s);home(malformed).artisanOrder.delivered=9;check(saveAdventure(malformed,s.revision)==='unavailable','malformed progress invalid');
const absent=play(s,{type:'plot',cell:12,piece:null});check(play(absent,act(absent,'deliver'))===absent&&home(absent).artisanOrder.delivered===1,'station removal preserves history, suspends deliveries');
const expiry={...s,time:offer(s).until};
check(play(expiry,partial)===expiry&&play(expiry,act(expiry,'deliver'))===expiry&&expiry.gold===s.gold&&expiry.goods[kind]===s.goods[kind],'expiry preserves paid history/inventory');
let traveler=play(s,{type:'travel',direction:1});check(addressKey(traveler.location)!==key&&traveler.workshop[key].artisanOrder.delivered===1&&play(traveler,act(s,'deliver'))===traveler,'travel preserves town-specific order');
const workerQuote=act(s,'deliver',worker);
const busy=play(s,{type:'build',mode:'harvest',worker});
check(busy!==s&&play(busy,act(busy,'deliver',worker))===busy,'shared shift blocks order');
const poor={...s,gold:0},empty={...s,goods:{...s.goods,[kind]:0}};
check(play(poor,act(poor,'deliver',worker))===poor&&play(empty,act(empty,'deliver'))===empty,'no gold/no stock rejected');
s=withRoom(s);
const current=offer(s),standingBefore=standing(s,townAt(s.location).biome);
if(home(s).artisanOrder.delivered+1<current.quantity){
 const prev=s;s=play(s,act(s,'deliver'));
 check(s.gold===prev.gold+current.price&&standing(s,townAt(s.location).biome)===standingBefore,'mid order no premature bonus');
}
const previous=s;s=play(s,act(s,'deliver',worker));
const expected=current.price+current.completion+2-1;
check(s!==previous&&s.gold===previous.gold+expected&&s.time===previous.time&&s.xp===previous.xp&&s.goods[kind]===previous.goods[kind]-1,'complete with room bonus and commission');
check(home(s).artisanOrder.delivered===current.quantity&&standing(s,townAt(s.location).biome)===standingBefore+1&&play(s,act(s,'deliver'))===s,'standing reward only once');
check(s.facilityLedger[key].artisan.units===current.quantity&&s.facilityLedger[key].artisan.gross===current.quantity*current.price+5&&s.facilityLedger[key].artisan.fees===1,'exact total including room completion bonus');
const roomId=roomKey(yardRooms(home(s))[0]);const renamed=play(s,{type:'yard-room',room:roomId,name:'別の工房',purpose:'workshop',roof:2});
check(play(renamed,act(renamed,'deliver'))===renamed&&renamed.gold===s.gold,'rename cannot inflate bonus');
const next={...renamed,time:current.until,lastMealAt:current.until,frontier:{...renamed.frontier,hydration:current.until}};
check(offer(next).good!==kind,'next quote rotates');
const add=play(next,{type:'plot',cell:17,piece:WORKSTATIONS[offer(next).good]});
check(add!==next,'next workstation placement '+offer(next).good+' '+WORKSTATIONS[offer(next).good]);const again=play(add,act(add,'accept'));

check(home(again).artisanOrder.round===current.round+1&&home(again).artisanOrder.delivered===0&&again.facilityLedger[key].artisan.gross===s.facilityLedger[key].artisan.gross,'new order preserves revenue');
localStorage.removeItem(KEY);
let currentUI=withRoom(fixture('artisan-ui').s);
const send=action=>{currentUI=play(currentUI,action);render()};
function render(){root.render(<PlotBuilder home={home(currentUI)} s={currentUI} t={v=>v[0]} send={send}/>)}
window.model=()=>({o:offer(currentUI),state:home(currentUI).artisanOrder??null,time:currentUI.time,stock:currentUI.goods[offer(currentUI).good],ledger:currentUI.facilityLedger,gold:currentUI.gold});
window.saveReload=()=>{const code=saveAdventure(currentUI,null);check(code==='saved','UI save');currentUI=loadAdventures().find(x=>x.id===currentUI.id);render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',error=>{errors.push(error.message);console.error(error.message)});
 await p.route('**/*',r=>{
  const path='public'+new URL(r.request().url()).pathname;
  if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
  const alternate=process.env.FRONTIER_TEST_ASSETS?process.env.FRONTIER_TEST_ASSETS+'/'+path:'';
  return existsSync(path)?r.fulfill({path}):alternate&&existsSync(alternate)?r.fulfill({path:alternate}):r.abort();
 });
 await p.goto('http://localhost/');
 await p.addStyleTag({path:dir+'/adventure.css'});
 await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-artisan-order] > summary').tap({timeout:15000});
 const before=await p.evaluate(()=>window.model());
 await p.locator('[data-artisan-accept]').tap();
 await p.locator('[data-artisan-craft]').tap();
 await p.locator('[data-artisan-deliver]').tap();
 const first=await p.evaluate(()=>window.model());assert.equal(first.gold,before.gold+before.o.price);assert.equal(first.state.delivered,1);
 await p.evaluate(()=>window.saveReload());
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-artisan-order]').screenshot({path:process.env.SHOTS+'/artisan-active-'+width+'.jpg',type:'jpeg'});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/artisan-yard-'+width+'.jpg',type:'jpeg'});}
 for(let i=1;i<before.o.quantity;i++)await p.locator('[data-artisan-deliver]').tap();
 await p.locator('[data-artisan-complete]').waitFor();
 const final=await p.evaluate(()=>window.model());assert.equal(final.gold,before.gold+before.o.price*before.o.quantity+5);
 await p.locator('[data-facility-ledger] > summary').tap();
 assert.equal(await p.locator('[data-ledger-facility=artisan]').count(),1);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 await p.close();console.log('artisan '+width+'x'+height+' passed');
 }
}finally{await browser.close()}
