import assert from 'node:assert/strict';
import { SNOWGLASS_ROOMS as ids, SNOWGLASS_ROUTES as links, SNOWGLASS_CONNECTORS as ends, SNOWGLASS_GEOMETRY as geometry, SNOWGLASS_FUTURE_PORTS as ports, SNOWGLASS_HABITATS as habitats, snowglassTraction } from '../src/mini-games/re-chronicle/snowglassRooms.ts';
import { ROOMS,movingPlatformAt,canUsePassage } from '../src/mini-games/re-chronicle/world.ts';
import { newChronicleProgress } from '../src/mini-games/re-chronicle/save.ts';

// Isolated authoring fixture until integrated. Registers real geometry BEFORE the engine bakes its collision solids.
// No forced positions or state during traversal. Integrated candidate: REQUIRE_INTEGRATED=1 makes a missing registration an error.
const staged=ids.every(id=>ROOMS[id]);
if(!staged){assert(!process.env.REQUIRE_INTEGRATED,'snowglass was not integrated');assert(ids.every(id=>!ROOMS[id]),'partial registration');Object.assign(ROOMS,geometry);
 for(const [id,end] of Object.entries(ends))ROOMS[id].passages.push(end);
}
const {createChronicle,stepChronicle,neutralInput,interactionAt}=await import('../src/mini-games/re-chronicle/simulation.ts');
const staticSurface=(r,q)=>[...(r.floorSegments??[[0,r.width]]).map(([x,w])=>[x,r.floor,w,0]),...r.platforms,...r.oneWayPlatforms??[]].some(([x,y,w])=>q.y===y && q.x>=x+9 && q.x<=x+w-9);
for(const id of ids){
 const r=ROOMS[id];assert(staticSurface(r,r.save),id+' rest support');
 for(const site of habitats[id])assert(staticSurface(r,site),site.id+' spawn support');
 for(const d of r.passages.filter(d=>links.includes(d.link))){
  assert(staticSurface(r,d.at)&&staticSurface(ROOMS[d.to],d.spawn),d.link+' safe at both ends');
  assert(ROOMS[d.to].passages.some(q=>q.link===d.link&&q.to===id),d.link+' reciprocal');
  assert(Math.abs(d.at.x-r.save.x)>75||Math.abs(d.at.y-r.save.y)>84,'rest shadows '+d.link);
 }
}
for(const q of Object.values(ports))assert(staticSurface(ROOMS[q.room],q.at)&&staticSurface(ROOMS[q.room],q.returnSpawn));
const chalk={x:700,y:511},polished={x:345,y:582};
assert.equal(snowglassTraction('rimeRibbon',chalk,false,false),undefined);
assert(snowglassTraction('rimeRibbon',polished,true,false)>snowglassTraction('rimeRibbon',polished,false,false));
for(const end of Object.values(ends))assert(!canUsePassage({...newChronicleProgress(),starChart:false},end));

const steps=new Map();
function session(room,hero,width=430) {
 const g=createChronicle({...newChronicleProgress(),room,hero,leap:true,akariJoined:true,renJoined:true,frostStep:true,starChart:true},width);
 const tick=(i={})=>{stepChronicle(g,{...neutralInput,...i});assert(g.player.y<(ROOMS[g.progress.room].height??360)+20,'fell out: '+g.progress.room)};
 const pos=()=>g.progress.room+'('+Math.round(g.player.x)+','+Math.round(g.player.y)+')';
 const walk=(x,n=950)=>{
  for(let k=0;k<n&&Math.abs(g.player.x-x)>3;k++)tick({direction:Math.sign(x-g.player.x)});
  assert(Math.abs(g.player.x-x)<6,'walk '+x+' '+pos());for(let k=0;k<7;k++)tick();
 };
 const land=(y,n=120)=>{for(let k=0;k<n&&!(g.player.grounded&&g.player.y===y);k++)tick();
  assert(g.player.grounded&&g.player.y===y,'ground '+y+' '+pos())};
 // Walk to the near edge of the present deck, aim for a known next tread and press a normal jump once.
 const hop=(start,x,y,double=false)=>{
  walk(start);tick({jump:true,heldJump:true,direction:Math.sign(x-g.player.x)});
  for(let k=0;k<105;k++){
   tick({direction:Math.abs(g.player.x-x)>3?Math.sign(x-g.player.x):0,jump:double&&k===12,heldJump:double?k<42:k<27});
   if(Math.abs(g.player.x-x)<8&&g.player.grounded&&g.player.y===y)return;
  }
  assert.fail('hop '+start+'→'+x+','+y+' '+pos());
 };
 const use=(link)=>{
  const from=g.progress.room,d=ROOMS[from].passages.find(e=>e.link===link);walk(d.at.x);land(d.at.y);
  assert.equal(interactionAt(g),'passage','cannot use '+link+' '+pos());tick({interact:true});assert.equal(g.progress.room,d.to,link+' '+pos());
  steps.set(from+':'+link,1);
 };
 const rest=()=>{const r=ROOMS[g.progress.room];walk(r.save.x);land(r.save.y);assert.equal(interactionAt(g),'rest');tick({interact:true});assert(g.saveNeeded);};
 return {g,tick,walk,land,hop,use,rest};
}
const ups=(a,path)=>path.forEach(p=>a.hop(...p));
const postRoof=[[340,378,470],[454,504,424],[598,655,380],[760,818,336],[931,999,296]];
const ribbon=[[341,382,582],[448,511,546],[602,664,511],[770,840,475],[939,1005,438],[1118,1181,404],[1278,1345,368],[1446,1514,331],[1602,1677,294]];
const lowerCairn=[[341,397,719],[470,537,672],[626,690,625],[759,821,578]];
const upperCairn=[[769,699,531],[621,539,484],[474,393,437],[323,244,390],[300,375,343],[450,520,296],[606,675,249],[752,821,202]];
const market=[[351,405,562],[459,524,516],[633,697,470],[779,845,430]];
const relay=[[331,375,643],[417,480,596],[526,584,549],[645,711,502],[760,829,455],[767,710,408],[762,825,361],[886,951,314],[994,1050,267],[1045,1110,220]];
function kiteRide(a){
 a.walk(479);const platform=ROOMS.kiteViaduct.movingPlatforms[0];const x=()=>movingPlatformAt(platform,a.g.tick)[0];
 for(let i=0;i<600&&x()!==504;i++)a.tick();assert.equal(x(),504);
 a.walk(556);for(let i=0;i<610&&a.g.player.x<1404;i++)a.tick();
 assert(a.g.player.x>=1404&&a.g.player.y===320,'kite hauled the player');a.walk(1460);a.land(320);
}
for(const [hero,width] of [['ronin',336],['akari',640],['ren',800]]){
 // Begin at the existing observatory checkpoint and enter the new side window by walking.
 const b=session('observatory',hero,width);b.use('sightlineWindow');b.use('sightlineWindow');b.use('sightlineWindow');
 // Take the lower exit of the heliograph rather than teleporting to another test room.
 b.walk(14);b.land(690);b.rest();b.use('sunHeliograph');
 b.walk(1660);b.land(610);b.rest();b.use('thawSpur');b.use('underKiteSpan');
 b.walk(1082);b.walk(1042);b.land(503);b.walk(977);b.land(547);b.walk(864);b.land(589);b.walk(786);b.land(632);
 ups(b,[[640,678,583],[686,742,533],[694,646,486],[703,764,438],[792,843,392]]);
 b.use('avalanchLetter');ups(b,upperCairn);b.use('kiteCable');kiteRide(b);
 b.walk(1896);b.land(586);b.use('thawSpur');ups(b,market);b.hop(1066,1134,430);b.hop(1237,1313,430);b.use('sunHeliograph');
 ups(b,relay);b.use('sightlineWindow');assert.equal(b.g.progress.room,'observatory');
 // Upper route: enter from the frost spire itself via normal jump controls (no position injection).
 const a=session('frostSpire',hero,width);
 ups(a,[[222,313,370,true],[313,468,318,true],[468,624,261,true],[624,798,208,true],[798,979,155,true]]);
 a.use('snowPostGate');a.use('snowPostGate');a.use('snowPostGate');a.rest();ups(a,postRoof);a.use('courierRibbon');
 a.use('courierRibbon');a.use('courierRibbon');a.rest();ups(a,ribbon);a.use('carvenStairs');a.use('carvenStairs');a.use('carvenStairs');
 a.rest();ups(a,lowerCairn);a.use('avalanchLetter');
 a.walk(1040);a.land(503);a.hop(1040,1095,458);a.use('underKiteSpan');a.use('underKiteSpan');
 a.walk(1082);a.walk(1032);a.land(503);a.walk(975);a.land(547);a.walk(856);a.land(589);a.walk(781);a.land(632);
 ups(a,[[610,555,592],[528,476,546],[461,407,504],[404,338,458]]);
 a.use('shelterDrift');a.use('shelterDrift');a.rest();
 // Each individual checkpoint creates a supported, grounded player, independent of hero.
 for(const id of ids){const check=session(id,hero,width);check.rest();}
 // The lower maintenance path back to the upper station can be climbed without the cable or special abilities.
 const k=session('kiteViaduct',hero,width);
 ups(k,[[271,309,535],[269,220,482],[189,145,429],[179,229,374],[218,202,320]]);k.use('kiteCable');
 assert(new Set([...a.g.progress.visited,...b.g.progress.visited]).isSupersetOf(new Set(ids)));
}
assert.equal(steps.size,links.length*2,'both directions of every snowglass route must be operated');
console.log('PASS Snowglass Road: 7 real rooms; both ends of all 10 passages; normal jumps, snow-basin recovery, cable ride, 21 checkpoint restores, three heroes; '+(staged?'integrated registry':'isolated room registration')+'.');

