import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import { ROOMS,movingPlatformAt } from '../src/mini-games/re-chronicle/world.ts';
import { newChronicleProgress } from '../src/mini-games/re-chronicle/save.ts';
import { ROOFTOP_MARKET_ROOMS as ids, ROOFTOP_MARKET_ROUTES as routes, ROOFTOP_MARKET_GEOMETRY as geometry,
 ROOFTOP_MARKET_CONNECTIONS as connections, ROOFTOP_MARKET_ENEMIES as enemies, ROOFTOP_MARKET_PORTS as ports,
 ROOFTOP_MARKET_GUIDE as guide, ROOFTOP_MARKET_STALLS as stalls,rooftopMarketStallAt } from '../src/mini-games/re-chronicle/rooftopMarketRooms.ts';
import { FIELD_SPECIES } from '../src/mini-games/re-chronicle/fieldEncounter.ts';

const staged=ids.every(id=>ROOMS[id]);
const starportUrl=new URL('../src/mini-games/re-chronicle/lostStarportRooms.ts',import.meta.url);
const walkwayUrl=new URL('../src/mini-games/re-chronicle/finalWalkwayRooms.ts',import.meta.url);
const starport=existsSync(starportUrl)?await import(starportUrl):null;
const walkway=existsSync(walkwayUrl)?await import(walkwayUrl):null;
if(!staged){
 assert(!process.env.REQUIRE_INTEGRATED);assert(ids.every(id=>!ROOMS[id]));
 Object.assign(ROOMS,geometry);
 for(const [id,gate] of Object.entries(connections))ROOMS[id].passages.push(gate);
 if(starport){
  Object.assign(ROOMS,starport.STARPORT_GEOMETRY);
  const pair=starport.makeStarportMarketDoors(ports.starport.room,ports.starport.at,ports.starport.returnSpawn);
  ROOMS.rooftopMarketExchange.passages.push(pair.marketSide);ROOMS.mooringArrival.passages.push(pair.harborSide);
 }
 if(walkway)Object.assign(ROOMS,walkway.FINAL_WALKWAY_GEOMETRY);
}
const {createChronicle,stepChronicle,neutralInput,interactionAt}=await import('../src/mini-games/re-chronicle/simulation.ts');
const on=(r,q)=>[...(r.floorSegments??[[0,r.width]]).map(([x,w])=>[x,r.floor,w]),...r.platforms,...r.oneWayPlatforms??[]].some(([x,y,w])=>q.y===y&&q.x>=x+9&&q.x<=x+w-9);
const marketWalkway=!!ROOMS.canopyPennants,marketStarport=!!ROOMS.mooringArrival;
if(staged||process.env.REQUIRE_INTEGRATED)assert(marketWalkway&&marketStarport,'full market requires real walkway and starport connectors');
const allRoutes=[...routes.filter(id=>id!=='marketWalkwayGate'||marketWalkway),...(marketStarport?['marketStarportGate']:[])];
for(const id of ids){
 const r=ROOMS[id];assert(guide[id].name.every(Boolean));assert(on(r,r.save));assert(enemies[id].every(q=>on(r,q)));
 for(const d of r.passages.filter(d=>allRoutes.includes(d.link))){
  assert(on(r,d.at)&&on(ROOMS[d.to],d.spawn),id+' '+d.link);
  assert(ROOMS[d.to].passages.some(e=>e.link===d.link&&e.to===id));assert(Math.abs(d.at.x-r.save.x)>74||Math.abs(d.at.y-r.save.y)>83);
 }
 for(const s of stalls[id]){
  assert(on(r,s)&&rooftopMarketStallAt(id,s)===s);
  assert(!rooftopMarketStallAt(id,{x:s.x+40,y:s.y}));assert(!rooftopMarketStallAt('hall',s));
  assert(s.label.every(Boolean)&&s.body.every(Boolean));
 }
}
assert.equal(Object.values(geometry).filter(r=>r.floorSegments).length,1,'only ferry roof needs a deep gap');
const recorded=new Set();
function session(room,hero,width=424,unlocked=true){
 const g=createChronicle({...newChronicleProgress(),room,hero,leap:true,akariJoined:true,renJoined:true,frostStep:true,starChart:true,belfryMemory:unlocked,boundaryMark:true},width);
 // Test with actual enemy motion when production is integrated. In the isolated harness,
 // only habitat attachment is supplied here, not collision, player positions, or gameplay outcomes.
 function habitats(){
  const idsHere=enemies[g.progress.room];if(staged||!idsHere)return;
  g.field.mobs=idsHere.map((q,i)=>({...q,baseX:q.x,baseY:q.y,hp:FIELD_SPECIES[q.kind].hp,face:i%2?-1:1,clock:0,phase:'idle',time:0,stagger:0}));
 }
 habitats();
 const pos=()=>g.progress.room+'('+Math.round(g.player.x)+','+Math.round(g.player.y)+',hp'+g.player.hearts+')';
 const tick=(i={})=>{
  const old=g.progress.room;stepChronicle(g,{...neutralInput,...i});
  if(old!==g.progress.room)habitats();
  assert(g.player.y<(ROOMS[g.progress.room].height??360)+22,'fell out: '+pos());
 };
 const walk=(x,n=850)=>{
  for(let k=0;k<n&&Math.abs(g.player.x-x)>3;k++)tick({direction:Math.sign(x-g.player.x)});
  assert(Math.abs(g.player.x-x)<6,'walk '+x+' '+pos());for(let k=0;k<7;k++)tick();
 };
 const land=(y,n=130)=>{
  for(let k=0;k<n&&!(g.player.grounded&&g.player.y===y);k++)tick();
  assert(g.player.grounded&&g.player.y===y,'ground '+y+' '+pos());
 };
 const hop=(start,x,y)=>{
  walk(start);tick({jump:true,heldJump:true,direction:Math.sign(x-g.player.x)});
  for(let k=0;k<105;k++){tick({direction:Math.abs(g.player.x-x)>3?Math.sign(x-g.player.x):0,heldJump:k<27});if(Math.abs(g.player.x-x)<8&&g.player.grounded&&g.player.y===y)return;}
  assert.fail('hop '+start+'→'+x+','+y+' '+pos());
 };
 const use=(link,pending=false)=>{
  const from=g.progress.room,d=ROOMS[from].passages.find(e=>e.link===link);assert(d,from+':'+link);walk(d.at.x);land(d.at.y);
  if(pending){assert.equal(interactionAt(g),'belfrySealLocked');tick({interact:true});assert.equal(g.progress.room,from);return;}
  assert.equal(interactionAt(g),'passage','cannot use '+link+' '+pos());tick({interact:true});assert.equal(g.progress.room,d.to,link+' '+pos());
  recorded.add(from+':'+link);
 };
 const rest=()=>{
  const r=ROOMS[g.progress.room];walk(r.save.x);land(r.save.y);assert.equal(interactionAt(g),'rest');
  tick({interact:true});assert(g.saveNeeded);
 };
 return {g,walk,tick,land,hop,use,rest,pos};
}
const steps=(a,list)=>list.forEach(q=>a.hop(...q));
const loadingFloor=[[229,268,502],[254,326,456],[342,398,410],[481,548,363],[635,702,315]];
const loadingUpper=[[327,376,410],[482,545,363],[639,704,315]];
const awningHigh=[[365,482,335],[622,761,350],[1042,1158,345],[1268,1368,350]];
const wellStairs=[[416,479,746],[559,615,700],[553,489,654],[570,628,608],[718,779,562],[823,884,516],[956,1008,470],[1007,1059,414]];
const clothRafters=[[480,519,327],[601,654,284],[766,817,241],[915,979,241],[1098,1163,241],[1244,1327,285],[1381,1451,328]];
const clothCatch=[[1332,1374,664],[1341,1401,620],[1381,1450,575],[1530,1586,532],[1534,1458,488],[1529,1586,442],[1519,1454,397],[1472,1510,328]];
const freightStairs=[[739,789,658],[875,932,611],[1021,1091,565],[1161,1223,521],[1226,1271,482]];
function ferry(a){
 const m=ROOMS.clothSailRoof.movingPlatforms[0];
 a.walk(552);
 for(let f=0;f<m.period&&a.g.tick%m.period!==0;f++)a.tick();
 a.walk(609);
 assert(a.g.player.grounded&&a.g.player.y===370,a.pos());
 for(let f=0;f<m.period&&a.g.player.x<1292;f++)a.tick();
 assert(a.g.player.x>=1292&&a.g.player.grounded&&a.g.player.y===370,'real moving ferry carries the player: '+a.pos());
}
session('observatory','ronin',420,false).use('marketSkyReturn',true);
for(const [hero,width] of [['ronin',336],['akari',640],['ren',800]]){
 const a=session('vesperIndex',hero,width);
 a.hop(1151,1202,607);a.hop(1267,1327,560);a.hop(1262,1189,513);a.hop(1263,1334,466);a.hop(1261,1197,423);a.hop(1177,1114,386);
 a.use('duskMarketGate');a.use('duskMarketGate');a.use('duskMarketGate');
 steps(a,loadingUpper);a.use('marketCanvas');a.use('marketCanvas');a.use('marketCanvas');
 steps(a,awningHigh);a.use('awningLoft');a.use('awningLoft');a.use('awningLoft');
 ferry(a);a.use('sailFreight');a.use('sailFreight');a.use('sailFreight');
 if(marketWalkway){a.use('marketWalkwayGate');a.use('marketWalkwayGate');}
 if(marketStarport){a.use('marketStarportGate');a.use('marketStarportGate');}
 const b=session('mistMarketApproach',hero,width);
 b.use('marketSpout');b.use('marketSpout');b.use('marketSpout');b.use('gutterAlley');b.use('gutterAlley');
 steps(b,wellStairs);b.use('cisternParcel');b.use('cisternParcel');b.use('cisternParcel');
 b.use('marketSkyReturn');b.use('marketSkyReturn');b.use('teaDawnGate');b.use('teaDawnGate');b.use('sailTeaRamp');b.use('sailTeaRamp');b.use('sailTeaRamp');
 steps(b,clothCatch);b.use('sailFreight');
 const c=session('clothSailRoof',hero,width);
 c.hop(178,209,573);c.hop(156,129,527);c.hop(192,240,479);c.hop(198,137,432);c.hop(172,217,370);
 steps(c,clothRafters);c.walk(1788);c.land(370);c.use('sailFreight');
 const e=session('rooftopMarketExchange',hero,width);steps(e,freightStairs);if(marketWalkway)e.use('marketWalkwayGate');
 for(const id of ids)session(id,hero,width).rest();
 assert(new Set([...a.g.progress.visited,...b.g.progress.visited]).isSupersetOf(new Set(ids)));
}
assert.equal(recorded.size,allRoutes.length*2,'each available market passage pair was physically traversed both ways');
console.log('PASS: six Rooftop Market rooms, '+allRoutes.length+' reciprocal connections, original sky and Dusk returns, functional sail ferry and independent rafters, 18 checkpoints and six optional ambience sites; '+(staged?'integrated':'isolated')+'.');
