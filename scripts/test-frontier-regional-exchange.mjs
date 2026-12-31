import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
import assert from 'node:assert/strict';
import {defaultCharacter,startAdventure} from './src/mini-games/school-trpg/adventure/state';
import {adventureTransition as play} from './src/mini-games/school-trpg/adventure/engine';
import {regionalReaderVenue,storyReader,regionalStoryDeskAvailable} from './src/mini-games/school-trpg/adventure/regionalStories';
import {exchangePair,exchangeReady,exchangeTargets,exchangeOrigins,exchangeCaption,exchangeStage,validRegionalExchanges} from './src/mini-games/school-trpg/adventure/regionalExchange';
import {cityInteriorLayout,INTERIOR_ENTRY,interiorRoute,interiorNeighbor} from './src/mini-games/school-trpg/adventure/cityVenueModel';
import {outpostTile} from './src/mini-games/school-trpg/adventure/roadsideOutposts';
import {saveAdventure,loadAdventures,deleteAdventure} from './src/mini-games/school-trpg/adventure/save';
import {marketPrice} from './src/mini-games/school-trpg/adventure/life';
import {ACADEMY_WORLD,addressKey,atOffset,dayAt,townAt} from './src/mini-games/school-trpg/adventure/world';
const check=(v,m)=>assert(v,m);
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k),clear:()=>store.clear()};globalThis.window={localStorage:globalThis.localStorage};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const step=(s,a)=>{const n=play(s,a);check(n!==s,'accepted '+JSON.stringify(a)+' at '+s.time);return n};
function desk(s){const venue=regionalReaderVenue(s),room=cityInteriorLayout(s,venue),resident=storyReader(s.location).id,actor=room.actors.find(a=>a.staff&&a.resident.id===resident);check(actor,'staff at '+s.time);const cell=[0,1,2,3].map(d=>interiorNeighbor(actor.cell,d)).find(c=>interiorRoute(room,INTERIOR_ENTRY,c).length);check(cell!==undefined,'reader cell');check(regionalStoryDeskAvailable(s,resident,venue,cell),'physical staffed desk');return {venue,resident,cell,revision:s.revision}}
function wait(s,t){while(s.time<t){if(s.time-s.lastMealAt>=10){const food=play(s,{type:'use',good:'ration'});if(food!==s){s=food;continue}}const diff=t-s.time;s=step(s,diff>=8?{type:'rest',rest:'bench',hours:8}:{type:'town-wait-hour',revision:s.revision});}check(s.time===t,'exact time '+s.time+' '+t);return s}
const at16=s=>wait(s,(Math.floor(s.time/24)+(s.time%24>16?1:0))*24+16);
function completeStory(s,choice){s=at16(s);const action=(o,x={})=>({type:'regional-story',operation:o,revision:s.revision,...x});const room=(o,x={})=>({type:'road-outpost',operation:o,revision:s.revision,...x});
 s=step(s,action('start',desk(s)));s=step(s,room('enter',{cell:outpostTile(s.location),event:false}));s=step(s,room('step',{direction:0}));s=step(s,room('step',{direction:0}));s=step(s,action('choose',{choice}));s=step(s,room('step',{direction:2}));s=step(s,room('step',{direction:2}));s=step(s,room('exit'));s=step(s,room('leave'));s=wait(s,dayAt(s.time)*24+16);return step(s,action('finish',desk(s)));
}
function prepare(place,direction,id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',deathRule:'return-town'},id,false);
 s.location=place;s.homeGate=place;s.knownTowns[addressKey(place)]=place;s.time=16;s.lastMealAt=16;s.frontier.hydration=16;s.frontier.rules.weather=false;s.gold=120;for(const g of Object.keys(s.goods))s.goods[g]=30;
 s=completeStory(s,'archive');s=step(s,{type:'travel',direction});s=completeStory(s,'practice');s=step(s,{type:'travel',direction:(direction+2)%4});s=at16(s);
 assert.equal(addressKey(s.location),addressKey(place));assert.equal(s.defeats,0);assert.equal(s.fieldwork.regionalExchanges,undefined);return s;
}
const economy=s=>JSON.stringify([s.gold,s.goods,s.experience,s.friends,s.fieldwork.regionalStories,s.fieldwork.standing,s.facilityLedger,s.marketJournal,s.businessAccounts,marketPrice(s,'grain',false),marketPrice(s,'grain',true)]);
const snap=s=>{assert.equal(saveAdventure(s,null),'saved');const restored=loadAdventures().find(a=>a.id===s.id);assert(same(restored,s));deleteAdventure(s.id);return restored};
const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:ACADEMY_WORLD,x,y}));
let cases=0,rejects=0,restores=0;const all=new Set(),responses=new Set();
for(const place of places){
 const direction=[0,1,2,3].find(d=>townAt(atOffset(place,d)).biome!==townAt(place).biome);assert.notEqual(direction,undefined);
 for(const agenda of ['compare','apply']){
  let s=prepare(place,direction,'exchange-'+cases),target=atOffset(place,direction),key=exchangePair(place,target);all.add(townAt(place).biome);all.add(townAt(target).biome);
  s=snap(s);restores++;check(exchangeTargets(s).length===1&&addressKey(exchangeTargets(s)[0])===addressKey(target),'known finished pair');assert.equal(exchangeOrigins(s).length,2);
  const propose={type:'regional-exchange',operation:'propose',target,agenda,...desk(s)};
  const reject=(a,old=s)=>{assert.equal(play(old,a),old);rejects++};
  for(const extra of [{target:place},{target:{...target,x:999}},{target:{...target,extra:true}},{operation:undefined,pair:key},{operation:'bogus',pair:key},{agenda:'bad'},{resident:'fake'},{venue:'market'},{cell:INTERIOR_ENTRY},{revision:s.revision-1}])reject({...propose,...extra});
  const away={...s,location:target},closed={...s,time:s.time-7},follower={...s,followers:[propose.resident]};reject(propose,away);reject(propose,closed);reject(propose,follower);
  const act=(state,operation)=>({type:'regional-exchange',operation,pair:key,...desk(state)});
  const accepted=(state,a)=>{const before=economy(state),n=step(state,a);assert.equal(n.time,state.time+1);assert.equal(n.revision,state.revision+1);assert.equal(economy(n),before);assert(validRegionalExchanges(n,p=>!!p));return n};
  s=accepted(s,propose);reject({...propose,revision:s.revision});reject(act(s,'review'));reject(act(s,'publish'));const sameDayReview={...s,location:target};reject(act(sameDayReview,'review'),sameDayReview);s=snap(s);restores++;
  s=step(s,{type:'travel',direction});s=at16(s);assert(dayAt(s.time)>dayAt(s.fieldwork.regionalExchanges[key].proposedAt));
  reject(act(s,'publish'));s=accepted(s,act(s,'review'));reject(act(s,'review'));reject(act(s,'visit'));const sameDayPublish={...s,location:place};reject(act(sameDayPublish,'publish'),sameDayPublish);s=snap(s);restores++;
  s=step(s,{type:'travel',direction:(direction+2)%4});s=at16(s);if(dayAt(s.time)===dayAt(s.fieldwork.regionalExchanges[key].reviewedAt))s=wait(s,dayAt(s.time)*24+16);s=accepted(s,act(s,'publish'));reject(act(s,'publish'));reject(act(s,'visit'));s=snap(s);restores++;
  s=wait(s,dayAt(s.time)*24+16);s=accepted(s,act(s,'visit'));const r=s.fieldwork.regionalExchanges[key];responses.add(exchangeCaption(s,r,place)[0]);reject(act(s,'visit'));s=snap(s);restores++;
  s=step(s,{type:'travel',direction});s=at16(s);s=accepted(s,act(s,'visit'));responses.add(exchangeCaption(s,s.fieldwork.regionalExchanges[key],target)[0]);reject(act(s,'visit'));reject({...propose,target:place,...desk(s)});s=snap(s);restores++;
  assert.equal(s.defeats,0);assert.equal(Object.keys(s.fieldwork.regionalExchanges).length,1);assert.equal(exchangeOrigins(s).length,0);assert(s.fieldwork.regionalExchanges[key].sourceSeenAt!==undefined&&s.fieldwork.regionalExchanges[key].destinationSeenAt!==undefined);
  const bad=[r=>r.agenda='wrong',r=>r.destination=r.source,r=>r.reviewedAt=r.proposedAt,r=>r.publishedAt=r.reviewedAt,r=>r.sourceSeenAt=r.publishedAt,r=>r.destinationSeenAt=r.sourceSeenAt,r=>delete r.reviewedAt,r=>r.extra=true,r=>r.proposedAt=0,r=>r.destination={...r.destination,x:999},r=>r.source={...r.source,extra:true}];
  for(const mutate of bad){const x=structuredClone(s);mutate(x.fieldwork.regionalExchanges[key]);assert.equal(saveAdventure(x,null),'unavailable');rejects++}
  cases++;
 }
}
assert.equal(cases,12);assert.equal(all.size,6);assert(responses.size>=12);
console.log('PASS regional exhibition models',JSON.stringify({cases,regions:[...all],rejects,restores,responses:responses.size}));
`},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'}});
try{await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));}catch(e){console.error(e.message);process.exitCode=1;}
