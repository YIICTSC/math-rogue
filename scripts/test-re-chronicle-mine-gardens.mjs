import assert from 'node:assert/strict';
import { createChronicle, neutralInput, stepChronicle, interactionAt } from '../src/mini-games/re-chronicle/simulation.ts';
import { newChronicleProgress, ROOM_IDS, ROUTE_IDS } from '../src/mini-games/re-chronicle/save.ts';
import { ROOMS, movingPlatformAt } from '../src/mini-games/re-chronicle/world.ts';
import { MINE_GARDEN_GEOMETRY as rooms, MINE_GARDEN_ROOMS as ids, MINE_GARDEN_ROUTES as routes, MINE_GARDEN_HABITATS as wildlife } from '../src/mini-games/re-chronicle/mineGardenRooms.ts';

const safe=(p,r,pad=9)=>(p.y===r.floor&&(r.floorSegments??[[0,r.width]]).some(([x,w])=>p.x>=x+pad&&p.x<=x+w-pad))
  || [...r.platforms,...r.oneWayPlatforms??[]].some(([x,y,w])=>p.y===y&&p.x>=x+pad&&p.x<=x+w-pad);
for(const id of ids){
  assert(ROOM_IDS.includes(id));const r=ROOMS[id];assert(safe(r.save,r),id+' checkpoint');
  for(const e of rooms[id].passages){
    assert(ROUTE_IDS.includes(e.link));assert(safe(e.at,r)&&safe(e.spawn,ROOMS[e.to]),e.link+' safe both sides');
    assert(ROOMS[e.to].passages.some(p=>p.link===e.link&&p.to===id),id+' '+e.link+' reciprocal');
    assert(Math.abs(e.at.x-r.save.x)>74||Math.abs(e.at.y-r.save.y)>42,e.link+' separate from checkpoint');
  }
  for(const h of wildlife[id])assert(safe(h,r,36),h.id+' safe patrol & drop');
}
for(const link of routes)assert.equal(Object.values(ROOMS).flatMap(r=>r.passages).filter(e=>e.link===link).length,2,link+' unique reciprocal pair');

const visited=new Set(), used=new Set(), checkpoints=new Set();
function play(room,width=640){
  const progress=newChronicleProgress();
  for(const k of Object.keys(progress))if(typeof progress[k]==='boolean')progress[k]=true;
  Object.assign(progress,{room,visited:ROOM_IDS.filter(id=>!ids.includes(id)),relays:3,forgeValves:3,boundaryMirrors:3});
  const g=createChronicle(progress,width);
  const step=(a={})=>stepChronicle(g,{...neutralInput,...a});
  const dir=x=>Math.abs(x-g.player.x)>3?Math.sign(x-g.player.x):0;
  const pos=()=>g.progress.room+' ('+Math.round(g.player.x)+','+Math.round(g.player.y)+')';
  const wait=(pred,label,n=220)=>{for(let i=0;i<n&&!pred();i++)step();assert(pred(),label+': '+pos());};
  const walk=x=>{for(let i=0;i<1000&&dir(x);i++)step({direction:dir(x)});assert(Math.abs(g.player.x-x)<5,'walk '+x+': '+pos());for(let i=0;i<5;i++)step();};
  const land=y=>wait(()=>g.player.grounded&&Math.abs(g.player.y-y)<1,'land '+y);
  const jump=(x,y)=>{step({jump:true,heldJump:true,direction:dir(x)});for(let f=0;f<108;f++){
    step({direction:dir(x),heldJump:f<32});
    if(Math.abs(x-g.player.x)<8&&g.player.grounded&&Math.abs(y-g.player.y)<1)return;
  }assert.fail('jump to '+x+','+y+': '+pos());};
  const door=id=>{const before=g.progress.room,e=ROOMS[before].passages.find(p=>p.link===id);assert(e,id);
    walk(e.at.x);land(e.at.y);assert.equal(interactionAt(g),'passage',id);step({interact:true});
    assert.equal(g.progress.room,e.to,id);assert.equal(g.player.y,e.spawn.y);used.add(before+':'+id);visited.add(e.to);
    if(ids.includes(e.to))assert.deepEqual(g.field.mobs.map(m=>m.id),wildlife[e.to].map(m=>m.id),'field spawns '+e.to);};
  const rest=()=>{const r=ROOMS[g.progress.room];walk(r.save.x);land(r.save.y);assert.equal(interactionAt(g),'rest');step({interact:true});assert(g.saveNeeded);checkpoints.add(g.progress.room);};
  const climb=steps=>{for(const [edge,x,y]of steps){walk(edge);jump(x,y);}};
  return {g,step,wait,walk,land,jump,door,rest,climb};
}

// One uninterrupted controller route: late-game mine entrance -> assay racks -> air cage ->
// counterweight -> graft trellises -> upper canopy -> external ferry; no actor position edits.
const t=play('lanternMine',336);
t.walk(907);t.jump(908,466);
t.climb([[974,1020,419],[1126,1183,376],[1265,1326,330],[1415,1468,298]]);
t.door('mineTransferRail');t.rest();t.walk(346);t.jump(346,429);
t.climb([[422,466,387],[551,608,344],[705,772,301],[855,912,264]]);
t.door('ventCage');t.rest();t.walk(383);
const oldY=t.g.cameraY;
t.wait(()=>t.g.player.y<=305,'bellows cage reaches the upper berth',800);
t.walk(493);t.land(303);assert(t.g.cameraY<oldY-330,'camera followed the long ascent');
t.walk(686);t.jump(770,262);t.door('balanceBeam');
t.walk(680);t.walk(711);t.land(648);
t.climb([[832,889,606],[982,1033,565],[1125,1183,523],[1143,1086,481],[1139,1194,438]]);
t.door('rootStockGate');t.rest();t.walk(355);t.jump(356,537);
t.climb([[458,515,491],[602,652,444],[735,794,397],[881,951,350]]);
t.walk(1132);t.jump(1241,350);t.walk(1334);t.jump(1415,350);t.door('scionWalk');
t.walk(295);t.land(306);t.walk(441);t.land(350);t.walk(1219);t.land(394);t.walk(1375);t.land(438);t.walk(1464);t.land(490);
t.door('saltglassFerry');t.door('saltglassFerry');

// The low freight/roots path skips the vertical shaft. Cross back using both garden doorways.
const low=play('assayRail');low.door('oreTallyRun');low.rest();low.door('oreTallyRun');low.door('mineTransferRail');
const root=play('graftTerrace');root.door('graftDrain');root.rest();root.door('graftDrain');
const west=play('canopyExchange');west.walk(456);west.jump(456,449);
west.climb([[417,354,405],[305,255,363],[193,154,316],[133,124,266]]);
west.door('scionWalk');west.door('scionWalk');

// Lower basin remains escapable after a missed ferry in either direction. This traversal also
// verifies the boat from a stationary dock, without assuming that a static save grants any crossing.
const dry=play('canopyExchange',336);dry.walk(563);
const ferry=ROOMS.canopyExchange.movingPlatforms[0], px=g=>movingPlatformAt(ferry,g.tick)[0];
dry.wait(()=>px(dry.g)>823,'ferry departs',460);dry.walk(683);dry.land(532);dry.walk(756);dry.land(568);
dry.walk(950);dry.jump(958,530);dry.walk(1004);dry.jump(1052,490);dry.door('saltglassFerry');
const boat=play('canopyExchange');boat.walk(572);boat.wait(()=>px(boat.g)===540,'ferry returns',500);boat.walk(625);
boat.wait(()=>boat.g.player.x>1030,'ferry carried the player across gap',480);boat.land(490);

// Climb the ventilation inspection route without waiting for the main lift.
const vent=play('bellowsChasm');vent.walk(708);vent.jump(708,761);
vent.climb([[792,851,715],[807,749,669],[681,614,623],[682,744,576],[803,861,530],[802,746,484],[668,610,438],[672,734,392],[805,861,346],[804,752,303],[769,828,262]]);
vent.door('balanceBeam');vent.door('balanceBeam');
const back=play('bellowsChasm');back.door('ventCage');
const weights=play('oreBalance');weights.walk(325);weights.jump(325,648);
weights.climb([[388,446,604],[393,337,562],[391,442,522],[499,551,478]]);weights.door('balanceBeam');
const branches=play('graftTerrace');branches.door('rootStockGate');
assert.equal(ids.filter(id=>visited.has(id)).length,5);
assert.equal(checkpoints.size,5);assert.equal(used.size,16,'cross all eight connections both ways');
console.log('PASS mine/garden: 5 connected physical rooms; 8 links crossed both ways, 5 checkpoints, 6 native wildlife spawns, high/low forks, stair/lift and ferry/recovery paths.');

