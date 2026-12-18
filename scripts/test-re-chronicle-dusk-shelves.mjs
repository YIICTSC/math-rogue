import assert from 'node:assert/strict';
import {DUSK_ROOMS as ids,DUSK_ROUTES as links,DUSK_GUIDE,DUSK_CONNECTORS as ends,DUSK_GEOMETRY as geometry,DUSK_HABITATS as habitats,DUSK_PORTS as ports,canUseDuskSecret,duskPaintRegistration} from '../src/mini-games/re-chronicle/duskShelfRooms.ts';
import {ROOMS,movingPlatformAt,canUsePassage} from '../src/mini-games/re-chronicle/world.ts';
import {newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';
const staged=ids.every(id=>ROOMS[id]);if(!staged){assert(!process.env.REQUIRE_INTEGRATED);assert(ids.every(id=>!ROOMS[id]));Object.assign(ROOMS,geometry);for(const [id,gate] of Object.entries(ends))ROOMS[id].passages.push(gate);}
const {createChronicle,stepChronicle,neutralInput,interactionAt}=await import('../src/mini-games/re-chronicle/simulation.ts');
const on=(r,q)=>[...(r.floorSegments??[[0,r.width]]).map(([x,w])=>[x,r.floor,w]),...r.platforms,...r.oneWayPlatforms??[]].some(([x,y,w])=>q.y===y&&q.x>=x+9&&q.x<=x+w-9);
for(const id of ids){
 const r=ROOMS[id];assert(DUSK_GUIDE[id].name.every(Boolean));assert(on(r,r.save));assert(habitats[id].every(q=>on(r,q)));
 for(const d of r.passages.filter(d=>links.includes(d.link))){assert(on(r,d.at)&&on(ROOMS[d.to],d.spawn),id+' '+d.link);assert(ROOMS[d.to].passages.some(e=>e.link===d.link&&e.to===id));assert(Math.abs(d.at.x-r.save.x)>74||Math.abs(d.at.y-r.save.y)>83);}
}
for(const endpoint of Object.values(ports))assert(on(ROOMS[endpoint.room],endpoint.at)&&on(ROOMS[endpoint.room],endpoint.returnSpawn));
assert(!canUseDuskSecret({belfryMemory:true,visited:['duskBindery','marbledStacks']},'duskCatch'));
assert(canUseDuskSecret({belfryMemory:true,visited:['marginaliaStudy']},'duskCatch'));
for(const missing of ['foreEdgePanorama','bookliftWell','vesperIndex'])assert(!canUseDuskSecret({belfryMemory:true,visited:ids.filter(i=>i!==missing)},'duskCastle'));
assert(!duskPaintRegistration({x:1108,y:620}));assert.equal(duskPaintRegistration({x:1108,y:347}),1);
const steps=new Map();
function session(room,hero,width=430) {
 const g=createChronicle({...newChronicleProgress(),room,hero,leap:true,akariJoined:true,renJoined:true,frostStep:true,starChart:true,belfryMemory:true,boundaryMark:true},width);
 const tick=(i={})=>{stepChronicle(g,{...neutralInput,...i});assert(g.player.y<(ROOMS[g.progress.room].height??360)+20,'fell out: '+g.progress.room)};
 const pos=()=>g.progress.room+'('+Math.round(g.player.x)+','+Math.round(g.player.y)+')';
 const walk=(x,n=950)=>{
  for(let k=0;k<n&&Math.abs(g.player.x-x)>3;k++)tick({direction:Math.sign(x-g.player.x)});
  assert(Math.abs(g.player.x-x)<6,'walk '+x+' '+pos());for(let k=0;k<7;k++)tick();
 };
 const land=(y,n=120)=>{for(let k=0;k<n&&!(g.player.grounded&&g.player.y===y);k++)tick();
  assert(g.player.grounded&&g.player.y===y,'ground '+y+' '+pos())};
 // Walk to the near edge of the present deck, aim for a known next tread and press a normal jump once.
 const hop=(start,x,y)=>{
  walk(start);tick({jump:true,heldJump:true,direction:Math.sign(x-g.player.x)});
  for(let k=0;k<105;k++){
   tick({direction:Math.abs(g.player.x-x)>3?Math.sign(x-g.player.x):0,heldJump:k<27});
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


const bind=[[349,401,562],[461,523,515],[594,649,468],[738,804,421],[890,954,374],[1049,1120,327]];
const marble=[[400,455,497],[512,571,450],[637,708,403],[784,845,356],[932,1001,308]];
const vellum=[[1210,1255,549],[1305,1368,503],[1310,1232,455],[1307,1372,408],[1453,1518,361]];
const margins=[[302,357,618],[414,475,571],[414,341,524],[415,478,477],[418,342,430],[418,483,383],[555,624,336],[688,743,291],[788,858,246],[914,981,232]];
const index=[[1146,1205,607],[1267,1327,560],[1262,1189,513],[1263,1334,466],[1261,1197,423],[1177,1114,386]];
const climbWell=[[176,227,803],[281,351,756],[288,222,709],[280,346,662],[275,208,615],[273,337,568],[276,209,521],[277,345,474],[281,210,427],[271,341,380],[409,478,334],[533,597,303],[655,694,303],[745,817,261]];
for(const [hero,width] of [['ronin',336],['akari',640],['ren',800]]){
 const a=session('library',hero,width);a.use('duskFlyleaf');a.use('duskFlyleaf');a.use('duskFlyleaf');a.rest();ups(a,bind);a.use('marbledFolio');a.use('marbledFolio');a.use('marbledFolio');a.rest();
 a.walk(364);assert(!canUseDuskSecret(a.g.progress,'duskCatch'));
 if(staged){a.tick({interact:true});assert.equal(a.g.progress.room,'marbledStacks','early silver shelf cannot be opened from outside');}
 ups(a,marble);a.hop(1230,1299,308);a.use('edgePainting');a.use('edgePainting');a.use('edgePainting');
 a.walk(470);a.hop(496,570,347);a.hop(680,755,347);a.hop(845,914,347);a.hop(1054,1124,347);a.walk(1108);assert(duskPaintRegistration(a.g.player)>.91);
 a.hop(1213,1292,347);a.walk(2093);a.land(620);a.use('paintedArcade');a.use('paintedArcade');a.use('paintedArcade');
 a.walk(1730);a.land(600);ups(a,vellum);a.use('glossDoor');a.use('glossDoor');a.use('glossDoor');a.rest();a.use('colophonCut');a.use('colophonCut');ups(a,margins);
 a.use('marginalIndex');a.use('marginalIndex');a.use('marginalIndex');a.walk(1609);a.land(654);a.rest();a.use('indexRun');a.use('folioDumbwaiter');
 a.use('folioDumbwaiter');a.use('indexRun');ups(a,index);assert(canUseDuskSecret(a.g.progress,'duskCastle'));a.use('vesperCastle');a.use('vesperCastle');
 const b=session('clocktower',hero,width);b.use('clockSignature');b.use('clockSignature');b.use('clockSignature');b.rest();b.use('binderyHoist');b.use('binderyHoist');
 const m=ROOMS.bookliftWell.movingPlatforms[0];b.walk(536);for(let i=0;i<470&&movingPlatformAt(m,b.g.tick)[1]!==850;i++)b.tick();b.walk(588);
 for(let i=0;i<600&&b.g.player.y>307;i++)b.tick();assert(b.g.player.y<=307,'booklift carries the actor to the top');b.hop(635,700,303);b.hop(740,804,261);b.use('folioDumbwaiter');
 const c=session('bookliftWell',hero,width);c.rest();ups(c,climbWell);c.use('folioDumbwaiter');
 for(const id of ids)session(id,hero,width).rest();
 assert(new Set([...a.g.progress.visited,...b.g.progress.visited]).isSupersetOf(new Set(ids)));
}
// Practice only: pressing toward a board then jumping away really produces a wall-kick, not a magic teleport.
// Starting on the room's standard checkpoint, enable only the old game's wall-kick unlock.
const k=session('marginaliaStudy','ronin',640);k.g.progress.wallKick=true;
k.walk(868);k.hop(869,872,613);k.hop(863,871,564);k.tick({jump:true,heldJump:true,direction:-1});
for(let f=0;f<24&&!k.g.player.wallSide;f++)k.tick({heldJump:true,direction:-1});
assert.equal(k.g.player.wallSide,-1,'western chalkboard registers contact');k.tick({jump:true,heldJump:true,direction:-1});
assert(k.g.player.kickLock>0&&k.g.player.vx>0,'board kicks to the opposite side');
assert.equal(steps.size,links.length*2,'every bookshelf destination has a traversable reciprocal route');
console.log('PASS: seven Dusk Shelf rooms, all 12 routes both directions, early latch, booklift and independent stairs, alignment gallery, old wall kick + normal path, 3 heroes and 21 checkpoints; '+(staged?'integrated':'isolated')+'.');

