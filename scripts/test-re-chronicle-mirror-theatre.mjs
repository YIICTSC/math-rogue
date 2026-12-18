import assert from 'node:assert/strict';
import {THEATRE_ROOMS as ids,THEATRE_ROUTES as links,THEATRE_CONNECTORS as ends,THEATRE_GEOMETRY as geometry,THEATRE_HABITATS as habitats,THEATRE_FUTURE_PORT as port,canOpenTheatreCurtain,theatreSpotlightAt,theatreSeamAt} from '../src/mini-games/re-chronicle/mirrorTheatreRooms.ts';
import {ROOMS,movingPlatformAt,canUsePassage} from '../src/mini-games/re-chronicle/world.ts';
import {newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';
const staged=ids.every(id=>ROOMS[id]);
if(!staged){assert(!process.env.REQUIRE_INTEGRATED);assert(ids.every(id=>!ROOMS[id]));Object.assign(ROOMS,geometry);for(const [id,end] of Object.entries(ends))ROOMS[id].passages.push(end);}
const {createChronicle,stepChronicle,neutralInput,interactionAt}=await import('../src/mini-games/re-chronicle/simulation.ts');
const on=(r,q)=>[...(r.floorSegments??[[0,r.width]]).map(([x,w])=>[x,r.floor,w]),...r.platforms,...r.oneWayPlatforms??[]].some(([x,y,w])=>q.y===y&&q.x>=x+9&&q.x<=x+w-9);
assert(on(ROOMS[port.room],port.at)&&on(ROOMS[port.room],port.returnSpawn));
for(const id of ids){const r=ROOMS[id];assert(on(r,r.save));assert(habitats[id].every(q=>on(r,q)));
 for(const d of r.passages.filter(d=>links.includes(d.link))){
  assert(on(r,d.at)&&on(ROOMS[d.to],d.spawn),id+' '+d.link);
  assert(ROOMS[d.to].passages.some(e=>e.link===d.link&&e.to===id));assert(Math.abs(d.at.x-r.save.x)>74||Math.abs(d.at.y-r.save.y)>83);}
 assert.notDeepEqual(theatreSpotlightAt(id,0),theatreSpotlightAt(id,60));assert.deepEqual(theatreSpotlightAt(id,0,false),theatreSpotlightAt(id,60,false));}
assert(!theatreSeamAt('goboBridge',{x:1270,y:315}));assert.equal(theatreSeamAt('goboBridge',{x:1270,y:315},true).gate,'catwalkAside');assert.equal(theatreSeamAt('flyLoft',{x:874,y:608}).gate,'dressRehearsal');
assert(!theatreSeamAt('flyLoft',{x:874,y:900},true));
const req=['trapdoorCellar','flyLoft','afterimageStage'];for(const skip of req)assert(!canOpenTheatreCurtain({belfryMemory:true,visited:req.filter(i=>i!==skip)}));
assert(!canOpenTheatreCurtain({belfryMemory:false,visited:req}));assert(canOpenTheatreCurtain({belfryMemory:true,visited:req}));
if(staged)assert(!canUsePassage({...newChronicleProgress(),belfryMemory:true,visited:[]},ends.boundaryCastle),'castle must not open the unseen shortcut');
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

const wings=[[319,376,549],[425,486,503],[576,641,457],[738,806,411],[878,954,365]];
const foyer=[[322,379,469],[458,519,423],[621,685,377],[785,849,331],[965,1031,285]];
const loftLow=[[321,380,792],[435,498,746],[574,635,700],[710,780,654],[785,857,608]];
const loftHigh=[[784,714,562],[648,566,516],[515,448,470],[382,314,424],[240,171,378],[266,333,332],[410,474,286],[553,620,240],[708,780,194]];
const finale=[[1010,1060,553],[1095,1174,515],[1283,1344,467],[1301,1242,414]];
const pitStairs=[[1100,1154,674],[1205,1262,627],[1201,1132,580],[1215,1272,533],[1210,1142,486],[1204,1275,439],[1202,1119,392],[1200,1267,345],[1228,1160,301],[1170,1210,266]];
const bridgeWest=[[265,310,535],[238,195,488],[150,119,440],[185,239,394],[196,132,350],[146,221,315]];
const bridgeCross=a=>{a.walk(640);a.hop(656,727,315);a.hop(834,903,315);a.hop(1019,1087,315);a.hop(1199,1265,315);};
for(const [hero,w] of [['ronin',336],['akari',640],['ren',800]]){
 const a=session('library',hero,w);a.use('playbillStair');a.use('playbillStair');a.use('playbillStair');a.rest();ups(a,foyer);a.use('velvetTicket');
 a.use('velvetTicket');a.use('velvetTicket');a.rest();ups(a,wings);a.hop(1210,1278,365);a.hop(1355,1420,365);a.use('goboPrompt');
 a.use('goboPrompt');a.use('goboPrompt');bridgeCross(a);a.use('catwalkAside');
 a.use('catwalkAside');a.use('catwalkAside');a.walk(1390);a.land(558);a.rest();a.use('dressRehearsal');a.use('dressRehearsal');a.use('dressRehearsal');
 ups(a,loftHigh);a.use('curtainCall');a.use('curtainCall');a.use('curtainCall');
 a.walk(1700);a.land(610);a.rest();a.use('backCurtain');a.use('backCurtain');assert(!canOpenTheatreCurtain(a.g.progress));
 const c=session('clocktower',hero,w);c.use('blackClockDoor');c.use('blackClockDoor');c.use('blackClockDoor');c.rest();
 c.use('cellarTicket');c.use('cellarTicket');c.use('counterweightFly');c.use('counterweightFly');c.use('counterweightFly');c.rest();
 ups(c,loftLow);ups(c,loftHigh);c.use('curtainCall');c.walk(1700);c.land(610);ups(c,finale);assert(canOpenTheatreCurtain(c.g.progress));
 c.use('castleMatinee');c.use('castleMatinee');
 const b=session('trapdoorCellar',hero,w);b.rest();const lift=ROOMS.trapdoorCellar.movingPlatforms[0];b.walk(606);
 for(let i=0;i<430&&movingPlatformAt(lift,b.g.tick)[1]!==720;i++)b.tick();
 b.walk(678);for(let i=0;i<650&&b.g.player.y>359;i++)b.tick();assert(b.g.player.y<=359,'trapdoor carried player to bridge deck');
 b.hop(733,799,355);b.hop(852,907,310);b.hop(980,1040,266);b.use('orchPitLift');b.use('orchPitLift');
 b.walk(1455);b.land(720);ups(b,pitStairs);b.use('orchPitLift');b.rest();ups(b,bridgeWest);bridgeCross(b);
 // The middle curtain seam and prompter remain accessible without scanner, light puzzle, or a special hero.
 assert.equal(theatreSeamAt('goboBridge',{x:1408,y:315},false).gate,'catwalkAside');
 for(const id of ids)session(id,hero,w).rest();
 assert(new Set([...a.g.progress.visited,...b.g.progress.visited,...c.g.progress.visited]).isSupersetOf(new Set(ids)));
}
assert.equal(steps.size,links.length*2,'both directions of all twelve passages must be exercised');
console.log('PASS: Reflection Theatre, seven rooms; 12 paired routes, backstage/catwalk loops, physical trap lift and independent stairs, gated castle exit, 3 heroes and 21 checkpoint starts; '+(staged?'integrated':'isolated authoring fixture')+'.');

