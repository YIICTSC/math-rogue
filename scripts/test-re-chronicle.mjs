import assert from 'node:assert/strict';
import {
  createChronicle, FULL_AIR, interactionAt, maxChronicleHealth, neutralInput, PORTRAIT_WIDTH, ROOMS,
  setChronicleView, stepChronicle,
} from '../src/mini-games/re-chronicle/simulation.ts';
import {
  ALL_RELAYS, CHRONICLE_SAVE_KEY, clearChronicleSave, newChronicleProgress, readChronicleSave, writeChronicleSave,
} from '../src/mini-games/re-chronicle/save.ts';
import { AKARI_MEETING, BALANCE_DIAL, BASEMENT_GATE, CANOPY_SEED, CLOCK_GEAR_PERIOD, CLOCK_SHUTTER, FROST_STEP_MEMORY, GRAVITY_CEILING, GRAVITY_FLOOR, GRAVITY_SEAL, LIBRARY_ARCHIVE,
  PHASE_GRATE, PHASE_MEMORY, PRISM_GATE, STAR_RELAYS, TIDE_MEMORY, WALL_KICK_MEMORY,
  canUsePassage, clockShutterAt, movingPlatformAt } from '../src/mini-games/re-chronicle/world.ts';
import { PRISM_HP, PRISM_X, makePrism, strikePrism, stepPrism } from '../src/mini-games/re-chronicle/boss.ts';
import { BELL_HP, BELL_X, bellCoreY, bellWaveBand, makeTidalBell, stepTidalBell, strikeTidalBell } from '../src/mini-games/re-chronicle/tidalBoss.ts';
import { CANAL_HANDLE, CANAL_VALVE, KILN_GUARD, KILN_HANDLE, KILN_VALVE, forgeHazards, heatState } from '../src/mini-games/re-chronicle/forge.ts';
import { WARDEN_CORE, WARDEN_HAND, WARDEN_REMOTE, WARDEN_WHEEL, makeFurnaceWarden, stepFurnaceWarden,
  strikeFurnaceWarden, turnWardenValve } from '../src/mini-games/re-chronicle/forgeWarden.ts';

import { ORRERY_CONSOLES, STAR_CHART, STAR_TIDE_COLUMNS, starTideAt } from '../src/mini-games/re-chronicle/starTide.ts';

import { BOUNDARY_MARK, CASTLE_CONTROLS, CASTLE_MIRRORS, CASTLE_RECEIVERS, CASTLE_SHUTTER,
  EAST_BRIDGE, WEST_BRIDGE, boundaryLightAt } from '../src/mini-games/re-chronicle/boundaryLight.ts';

import { END_ECHO, GATE_CORE, GATE_REFLECT_X, GATE_SWITCH, makeGateWarden, stepGateWarden, strikeGateWarden } from '../src/mini-games/re-chronicle/gateWarden.ts';
import { CLASSROOM_EAST_VEIL, CLASSROOM_FLOOR, CLASSROOM_NOTEBOOK, CLASSROOM_SWITCHES, CLASSROOM_WEST_VEIL } from '../src/mini-games/re-chronicle/classroomMemory.ts';

const game = createChronicle(newChronicleProgress());
const step = (input = {}) => stepChronicle(game, { ...neutralInput, ...input });
const hold = (frames, input = {}) => {
  for (let i = 0; i < frames; i++) step(input);
};
function walkTo(x) {
  for (let i = 0; i < 500 && Math.abs(game.player.x - x) > 4; i++) {
    step({ direction: game.player.x < x ? 1 : -1 });
  }
  assert(Math.abs(game.player.x - x) <= 4, `Could not walk to ${x} from ${game.player.x}`);
}
function climbLowerLedge() {
  walkTo(315);
  hold(10);
  step({ jump: true, heldJump: true, direction: -1 });
  hold(10, { heldJump: true, direction: -1 });
  hold(28, { heldJump: true });
  assert.equal(game.player.y, 254);
}
function approachUpperLedge() {
  step({ jump: true, heldJump: true, direction: 1 });
  hold(13, { heldJump: true, direction: 1 });
}
function trySecondJump() {
  step({ jump: true, heldJump: true, direction: 1 });
  hold(18, { heldJump: true, direction: 1 });
  hold(25);
}

assert.equal(interactionAt(game), 'rest');
const restGame=createChronicle(newChronicleProgress());
restGame.player.hearts=1;restGame.combat.mp=0;
stepChronicle(restGame,{...neutralInput,interact:true});
assert.equal(restGame.player.hearts,maxChronicleHealth(restGame.progress));
assert.equal(restGame.combat.mp,restGame.combat.maxMp);
assert.equal(restGame.progress.studied,false);
assert.deepEqual(restGame.progress.roomLesson,{moves:0,pending:false,shield:false});
climbLowerLedge();
approachUpperLedge();
trySecondJump();
assert(game.player.y > ROOMS.hall.memory.y, 'The high ledge requires Echo Leap');

walkTo(ROOMS.hall.passages[0].at.x);
assert.equal(interactionAt(game), 'passage');
step({ interact: true });
assert.equal(game.progress.room, 'court');
assert.equal(game.player.hearts, 5);
for (let i = 0; i < 1200 && game.guardian; i++) {
  const distance = game.guardian.x - game.player.x;
  step({
    direction: Math.abs(distance) > 30 ? Math.sign(distance) : 0,
    attack: Math.abs(distance) < 50 && game.player.attack === 0,
    dash: game.guardian.phase === 'lunge' && !game.player.dash && !game.player.usedDash,
  });
}
assert.equal(game.guardian, null);
assert.equal(game.progress.cleared, true);
assert.equal(game.burst?.kind, 'shatter');

walkTo(ROOMS.court.memory.x);
assert.equal(interactionAt(game), 'leap');
step({ interact: true });
assert.equal(game.progress.leap, true);
setChronicleView(game, PORTRAIT_WIDTH);
walkTo(ROOMS.court.passages[0].at.x);
step({ interact: true });
assert.equal(game.progress.room, 'hall');
assert.equal(game.viewWidth, PORTRAIT_WIDTH);

climbLowerLedge();
approachUpperLedge();
trySecondJump();
assert.equal(game.player.y, ROOMS.hall.memory.y);
walkTo(ROOMS.hall.memory.x);
step({ interact: true });
assert.equal(game.progress.recovered, true);

const reachable=new Set(['hall']);
const visit=room=>{
  for (const passage of ROOMS[room].passages) {
    if (!reachable.has(passage.to) && canUsePassage(newChronicleProgress(), passage)) {
      reachable.add(passage.to);
      visit(passage.to);
    }
  }
};
visit('hall');
assert.deepEqual([...reachable], ['hall','court']);
assert.equal(canUsePassage(game.progress, ROOMS.court.passages[1]), false);

walkTo(875);
hold(10);
step({ direction:1, jump:true, heldJump:true });
hold(12,{ direction:1, heldJump:true });
step({ direction:1, jump:true, heldJump:true });
hold(23,{ direction:1, heldJump:true });
hold(25);
assert.equal(game.player.y,221);
walkTo(ROOMS.hall.passages[1].at.x);
assert.equal(interactionAt(game),'hatch');
step({ interact:true });
assert.equal(game.progress.room,'basement');
assert.equal(game.progress.hero,'ronin');
step({ swap:true });
assert.equal(game.progress.hero,'ronin','Only a recruited hero may be selected');
walkTo(AKARI_MEETING.x);
step({ interact:true });
assert.equal(game.progress.akariJoined,true);

function climbToHighRelay() {
  walkTo(353);
  hold(8);
  step({ direction:1, jump:true, heldJump:true });
  hold(18,{ direction:1, heldJump:true });
  hold(26);
  assert.equal(game.player.y,255);
  step({ direction:1, jump:true, heldJump:true });
  hold(27,{ direction:1, heldJump:true });
  hold(22);
  assert.equal(game.player.y,225);
}
function strikeRight() {
  step({ direction:1, attack:true });
  hold(42);
}

climbToHighRelay();
strikeRight();
assert.equal(game.progress.relays,0,'A sword cannot light the first lantern');
step({ swap:true });
assert.equal(game.progress.hero,'akari');
assert.equal(game.progress.leap,true,'Echo Leap is shared across the party');
strikeRight();
assert.equal(game.progress.relays,STAR_RELAYS[0].bit);
assert.equal(canUsePassage(game.progress, ROOMS.court.passages[1]),false);

walkTo(622);
hold(18);
for(let i=0;i<300&&game.guardian;i++){
  const p=game.player, wave=game.wave;
  step({
    attack:!p.attack && !p.hurt,
    direction:p.face===1?0:1,
    jump:!!wave && wave.x-p.x<51 && p.grounded,
    heldJump:true,
  });
}
assert.equal(game.guardian,null,'Akari can defeat the root guardian with ranged attacks');
assert.equal(game.progress.rootDefeated,true);
walkTo(815);
hold(8);
step({ direction:1, jump:true, heldJump:true });
hold(33,{ direction:1, heldJump:true });
hold(20);
assert(game.player.x>900 && game.player.y===300,'The central landing leads to the low lantern');
walkTo(1037);
hold(24,{direction:1});
assert.equal(game.player.x,BASEMENT_GATE[0]-9,'The closed sluice stops forward movement');
walkTo(905);
hold(8);
strikeRight();
assert.equal(game.progress.relays,ALL_RELAYS);
assert.equal(canUsePassage(game.progress, ROOMS.court.passages[1]),true);
walkTo(ROOMS.basement.passages[1].at.x);
step({ interact:true });
assert.equal(game.progress.room,'court');
assert.equal(game.progress.hero,'akari');
walkTo(ROOMS.court.passages[1].at.x);
step({ interact:true });
assert.equal(game.progress.room,'basement');
assert.equal(game.guardian,null,'A defeated root guardian does not return');
walkTo(ROOMS.basement.passages[0].at.x);
step({ interact:true });
assert.equal(game.progress.room,'hall');
assert.equal(game.player.y,221,'The return ladder reaches the same elevated hatch');

const gateSide=createChronicle({...game.progress,room:'cavern'});
gateSide.player.x=1270;
for(let i=0;i<55;i++)stepChronicle(gateSide,{...neutralInput,direction:1});
assert.equal(gateSide.player.x,PRISM_GATE[0]-9,'The warded gate cannot be bypassed before the boss falls');

const shielded=makePrism();
stepPrism(shielded,{x:PRISM_X-100,y:300});
assert.equal(strikePrism(shielded,PRISM_X-29,PRISM_X-13,280),'guarded');
assert.equal(shielded.hp,PRISM_HP);
const waveLow={...shielded,mode:'sweep',wave:'low',age:0,timer:20};
const waveHigh={...waveLow,wave:'high'};
assert.equal(stepPrism({...waveLow},{x:PRISM_X+20,y:300}),1);
assert.equal(stepPrism({...waveLow},{x:PRISM_X+20,y:226}),0);
assert.equal(stepPrism({...waveHigh},{x:PRISM_X+20,y:226}),1);
assert.equal(stepPrism({...waveHigh},{x:PRISM_X+20,y:300}),0);

walkTo(ROOMS.hall.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'basement');
walkTo(ROOMS.basement.passages[2].at.x);
assert(game.progress.discovered.includes('drain'),'Approaching a door marks its link');
step({interact:true});
assert.equal(game.progress.room,'cavern');
assert(game.progress.visited.includes('cavern'));
walkTo(975);
hold(7);
let sawSecondPhase=false;
for(let i=0;i<2300&&game.prism;i++){
  const {prism,p}= {prism:game.prism,p:game.player};
  sawSecondPhase||=prism.phase===2;
  const up=prism.mode==='charge'&&prism.wave==='low'&&prism.timer<=11&&prism.timer>0&&p.grounded;
  step({
    attack:prism.mode==='open'&&p.grounded&&p.attack===0&&p.x>910&&p.x<1017,
    direction:p.x<963?1:p.x>978?-1:0,
    heldJump:true,
    jump:up,
  });
}
assert(sawSecondPhase,'Damage must trigger the cracked-shell phase');
assert.equal(game.progress.prismDefeated,true,'The boss has a complete evade and punish route');
assert.equal(game.prism,null);
walkTo(ROOMS.cavern.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'tree');
assert(game.progress.visited.includes('tree'));
assert.equal(canUsePassage(game.progress,ROOMS.tree.passages[1]),false);
walkTo(597);
hold(10);
step({direction:1,jump:true,heldJump:true});
hold(12,{direction:1,heldJump:true});
step({direction:1,jump:true,heldJump:true});
hold(19,{direction:1,heldJump:true});
hold(30);
assert.equal(game.player.y,216);
walkTo(ROOMS.tree.memory.x);
step({interact:true});
assert.equal(game.progress.treeMemory,true);
walkTo(758);
walkTo(ROOMS.tree.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'hall');
assert.equal(canUsePassage(game.progress,ROOMS.hall.passages[2]),true);

walkTo(ROOMS.hall.passages[2].at.x);
step({interact:true});
walkTo(ROOMS.tree.passages[2].at.x);
assert.equal(game.progress.canopySeed,false);
step({interact:true});
assert.equal(game.progress.room,'library');
assert(game.cameraY>200,'The library begins near the lower end of the shaft');
assert.equal(game.progress.wallKick,false);

const noKick=createChronicle(game.progress);
noKick.player.x=818;
for(let i=0;i<85;i++){
  stepChronicle(noKick,{...neutralInput,direction:1,heldJump:true,jump:i===0||i===15||i===31});
}
assert.equal(noKick.player.lastWall,0);
assert.equal(noKick.player.y,600,'Ordinary jumps cannot reach the raised archive from the shaft');

walkTo(WALL_KICK_MEMORY.x);
assert.equal(interactionAt(game),'wallKick');
step({interact:true});
assert.equal(game.progress.wallKick,true);
step({swap:true});
assert.equal(game.progress.hero,'ronin','Wall kick is shared immediately with the other hero');
walkTo(818);
hold(6,{direction:1});
step({direction:1,jump:true,heldJump:true});
hold(14,{direction:1,heldJump:true});
const kicks=[];
for(let i=0;i<4;i++){
  const side=i%2===0?1:-1;
  step({direction:side,jump:true,heldJump:true});
  kicks.push(game.player.lastWall);
  if(i===3){
    hold(33,{direction:1,heldJump:true});
  }else{
    const target=side===1?730:818;
    for(let n=0;n<42&&Math.abs(game.player.x-target)>2.5;n++)step({direction:-side,heldJump:true});
    hold(3,{direction:-side,heldJump:true});
  }
}
assert.deepEqual(kicks,[1,-1,1,-1]);
walkTo(LIBRARY_ARCHIVE.x);
hold(15);
assert.equal(game.player.y,LIBRARY_ARCHIVE.y);
assert(game.cameraY<30,'Camera follows the hero from the floor to the archive');
assert.equal(interactionAt(game),'archiveMemory');
step({interact:true});
assert.equal(game.progress.archiveMemory,true);
const cityEntrance=ROOMS.library.passages.find(p=>p.link==='elcionGate');
assert.equal(canUsePassage({...game.progress,archiveMemory:false},cityEntrance),false);
walkTo(cityEntrance.at.x);
step({interact:true});
assert.equal(game.progress.room,'elcion');
assert(game.progress.visited.includes('elcion') && game.progress.discovered.includes('elcionGate'));
assert(!canUsePassage(game.progress,ROOMS.elcion.passages[1]));

function approach(x,frames,heldJump=true){
  for(let i=0;i<frames;i++)step({direction:game.player.x<x-4?1:game.player.x>x+4?-1:0,heldJump});
}
approach(320,90,false);
step({jump:true,heldJump:true,direction:1});
approach(389,44);
assert.equal(game.player.y,252);
step({jump:true,heldJump:true,direction:1});
approach(478,45);
assert.equal(game.player.y,210);
step({jump:true,heldJump:true,direction:1});
hold(13,{direction:1,heldJump:true});
assert.equal(game.player.wallSide,1);
step({jump:true,heldJump:true,direction:1});
hold(10,{direction:1,heldJump:true});
assert.equal(game.player.lastWall,1);
step({dash:true,heldJump:true,direction:1});
hold(10,{direction:1,heldJump:true});
step({jump:true,heldJump:true,direction:1});
hold(38,{direction:1,heldJump:true});
assert.equal(game.player.y,139,'Wall Kick and an air dash carry the hero across the roof');

const checkLantern=(x,y,expect,damage)=>{
  const match=createChronicle(game.progress);
  const advance=()=>stepChronicle(match,neutralInput);
  Object.assign(match.player,{x,y:300});
  for(let i=0;i<32&&match.guardian.phase!=='charge';i++)advance();
  assert.equal(match.guardian.strike,expect);
  while(match.guardian.phase==='charge')advance();
  // Isolate the swept hitbox from jump timing for this comparison.
  for(let i=0;i<17;i++){
    match.player.y=y;
    match.player.vy=0;
    advance();
  }
  assert.equal(match.player.hearts,maxChronicleHealth(match.progress)-Number(damage));
};
checkLantern(1088,300,'beam',false);
checkLantern(1088,267,'beam',true);
checkLantern(1140,257,'sweep',false);
checkLantern(1140,300,'sweep',true);

walkTo(1082);
step({swap:true});
assert.equal(game.progress.hero,'akari');
step({direction:1});
for(let i=0;i<350&&game.guardian;i++)step({attack:game.player.attack===0});
assert(game.progress.lanternDefeated);
assert.equal(game.guardian,null);
assert.equal(createChronicle(game.progress).guardian,null);
const beforeTower=structuredClone(game.progress);
const towerEntry=ROOMS.elcion.passages.find(p=>p.link==='clockGate');
assert(!canUsePassage({...game.progress,lanternDefeated:false},towerEntry));
walkTo(towerEntry.at.x);
step({interact:true});
assert.equal(game.progress.room,'clocktower');
assert(!canUsePassage(game.progress,ROOMS.clocktower.passages[1]));
assert(game.cameraY>170,'The tower entrance is at the bottom of the shaft');

const [lift,tram]=ROOMS.clocktower.movingPlatforms;
const waitFor=(condition,moves={},limit=620)=>{
  for(let i=0;i<limit&&!condition();i++)step(moves);
  assert(condition(),`Route failed at ${Math.round(game.player.x)},${Math.round(game.player.y)} (tick ${game.tick})`);
};
assert.deepEqual(movingPlatformAt(lift,0),movingPlatformAt(lift,lift.period));
assert.deepEqual(movingPlatformAt(tram,0),movingPlatformAt(tram,tram.period));
const descending=createChronicle(game.progress);
descending.tick=245;
const [liftX,liftY]=movingPlatformAt(lift,descending.tick);
Object.assign(descending.player,{x:liftX+42,y:liftY,grounded:true});
for(let i=0;i<30;i++)stepChronicle(descending,neutralInput);
assert(descending.player.grounded);
assert(descending.player.y>liftY);
assert.equal(descending.player.y,movingPlatformAt(lift,descending.tick)[1]);
walkTo(291);hold(8);
waitFor(()=>game.tick%lift.period===0);
step({jump:true,heldJump:true,direction:1});
approach(367,39);
assert.equal(game.player.y,movingPlatformAt(lift,game.tick)[1],'Land on the rising lift');
waitFor(()=>game.player.y<=275);
walkTo(595);
assert.equal(game.player.y,275,'Step off the lift onto the maintenance catwalk');
hold(7);
waitFor(()=>game.tick%tram.period===0);
step({jump:true,heldJump:true,direction:1});
approach(685,40);
assert.equal(game.player.y,movingPlatformAt(tram,game.tick)[1],'Land on the outbound inspection trolley');
waitFor(()=>game.player.x>943);
walkTo(1109);
assert.equal(game.player.y,272,'The trolley carries the rider onto the far catwalk');

walkTo(1143);hold(8);
waitFor(()=>game.tick%CLOCK_GEAR_PERIOD===110);
assert.equal(clockShutterAt(game.tick,game.player),'closed');
hold(12,{direction:1});
assert.equal(game.player.x,CLOCK_SHUTTER[0]-9);
assert.equal(clockShutterAt(game.tick,{ x:CLOCK_SHUTTER[0]+8,y:272 }),'warning','An occupied shutter stays open');
waitFor(()=>clockShutterAt(game.tick,game.player)==='open');
walkTo(PHASE_MEMORY.x);hold(8);
assert.equal(interactionAt(game),'phaseDash');

const beforePhase=createChronicle(game.progress);
Object.assign(beforePhase.player,{x:1379,y:272,face:1,grounded:true});
for(let i=0;i<15;i++)stepChronicle(beforePhase,{...neutralInput,direction:1,dash:i===0});
assert.equal(beforePhase.player.x,PHASE_GRATE[0]-9,'An ordinary dash stops at the phase grate');
step({interact:true});
assert(game.progress.phaseDash);
const crossing=createChronicle(game.progress);
Object.assign(crossing.player,{x:1315,y:272,face:1,grounded:true});
for(let i=0;i<20;i++)stepChronicle(crossing,{...neutralInput,dash:i===0});
assert(crossing.player.x>PHASE_GRATE[0]+PHASE_GRATE[2]+9,'A dash that reaches the grate on its final ticks finishes crossing');
walkTo(1380);hold(9);
step({dash:true,direction:1});
hold(11,{direction:1});
assert.equal(game.burst?.kind,'phase');
assert(game.player.x>PHASE_GRATE[0]+PHASE_GRATE[2]+9);
const beforeTemple=structuredClone(game.progress);
const templeEntry=ROOMS.clocktower.passages.find(p=>p.link==='tideGate');
assert(!canUsePassage({...game.progress,phaseDash:false},templeEntry));
walkTo(templeEntry.at.x);
step({interact:true});
assert.equal(game.progress.room,'temple');
assert(!canUsePassage(game.progress,ROOMS.temple.passages[1]));
const withoutAir=createChronicle(game.progress);
Object.assign(withoutAir.player,{x:356,y:480,air:1,hearts:1});
stepChronicle(withoutAir,neutralInput);
assert.equal(withoutAir.notice,'defeat');
assert.equal(withoutAir.player.x,ROOMS.temple.save.x);
assert.equal(withoutAir.player.air,FULL_AIR);

walkTo(315);
assert(game.player.swimming && game.player.air<FULL_AIR);
hold(83,{direction:1,heldJump:true});
assert(game.player.x>510 && game.player.y<320,'Swim up and over the fallen wall');
hold(40,{direction:1,heldJump:true});
walkTo(643);hold(32);
assert.equal(game.player.swimming,false,'The air pocket contains breathable space');
assert.equal(game.player.air,FULL_AIR);
const swimTo=(x,y,frames=230)=>{
  for(let n=0;n<frames && (Math.abs(game.player.x-x)>6||Math.abs(game.player.y-y)>10);n++){
    step({direction:game.player.x<x-5?1:game.player.x>x+5?-1:0,
      heldJump:game.player.y>y+7,dive:game.player.y<y-7});
  }
  assert(Math.abs(game.player.x-x)<=8&&Math.abs(game.player.y-y)<=12,`Swim missed (${x},${y}) at (${game.player.x},${game.player.y})`);
};
walkTo(748);
swimTo(TIDE_MEMORY.x,TIDE_MEMORY.y);
assert.equal(interactionAt(game),'tideBreath');
step({interact:true});
assert(game.progress.tideBreath);
game.player.air=1;
hold(5);
assert(game.player.swimming && game.player.air>1,'Tide Breath removes the oxygen limit');
const underwaterMelee=createChronicle({...game.progress,hero:'ronin'});
const {x:reefX,y:reefY,hp:reefHp}=underwaterMelee.guardian;
Object.assign(underwaterMelee.player,{x:reefX-36,y:reefY,face:1,grounded:false});
for(let i=0;i<13;i++)stepChronicle(underwaterMelee,{...neutralInput,attack:i===0});
assert.equal(underwaterMelee.guardian.hp,reefHp-1,'Ronin can slash the enemy at its swimming depth');
swimTo(1148,453);
for(let i=0;i<750&&game.guardian;i++){
  const foe=game.guardian;
  const dx=foe.x-game.player.x;
  step({direction:Math.abs(dx)>9?Math.sign(dx):0,attack:game.player.attack===0,
    heldJump:foe.y<game.player.y-8,dive:foe.y>game.player.y+8});
}
assert(game.progress.reefDefeated);
assert.equal(game.guardian,null);
assert.equal(createChronicle(game.progress).guardian,null);
const beforeVault=structuredClone(game.progress);
const vaultGate=ROOMS.temple.passages.find(p=>p.link==='vaultGate');
assert(!canUsePassage({...game.progress,tideBreath:false},vaultGate));
swimTo(vaultGate.at.x,vaultGate.at.y);
assert.equal(interactionAt(game),'passage');
step({interact:true});
assert.equal(game.progress.room,'tidalVault');
assert.equal(game.bell.mode,'dormant');
assert(!canUsePassage(game.progress,ROOMS.tidalVault.passages[1]));

const waterAttack=(wave,y)=>{
  const bell=makeTidalBell();
  Object.assign(bell,{mode:'wave',age:6,timer:23,wave,water:wave==='surface'?241:414});
  return stepTidalBell(bell,{x:BELL_X-112,y});
};
assert.equal(waterAttack('bottom',480),-1);
assert.equal(waterAttack('bottom',433),0);
assert.equal(waterAttack('surface',275),-1);
assert.equal(waterAttack('surface',330),0);
const losing=createChronicle(game.progress);
Object.assign(losing.player,{x:BELL_X-112,y:480,hearts:1});
Object.assign(losing.bell,{mode:'wave',age:6,timer:18});
stepChronicle(losing,neutralInput);
assert.equal(losing.notice,'defeat');
assert.equal(losing.player.x,ROOMS.tidalVault.save.x);
assert.equal(losing.bell.hp,BELL_HP);
assert.equal(losing.bell.mode,'dormant');

const shield=makeTidalBell();
shield.mode='charge';
assert.equal(strikeTidalBell(shield,BELL_X-24,BELL_X+2,bellCoreY(shield)),'guarded');
assert.equal(strikeTidalBell(shield,BELL_X-24,BELL_X+2,bellCoreY(shield)-29),'miss');
assert.equal(shield.hp,BELL_HP);
const shelter=createChronicle(game.progress);
Object.assign(shelter.bell,{mode:'open',phase:2,hp:3,wave:'surface',water:241});
stepChronicle(shelter,neutralInput);
assert.equal(shelter.bell.mode,'dormant');
assert.equal(shelter.bell.hp,BELL_HP);

walkTo(817);
const seenWater=new Set();
const seenWave=new Set();
for(let i=0;i<2600&&!game.progress.bellDefeated;i++){
  const bell=game.bell;
  if(bell.mode==='wave')seenWave.add(bell.wave);
  seenWater.add(bell.water);
  const y=bell.wave==='surface'?(bell.mode==='open'?bellCoreY(bell)+19:338):438;
  const x=game.player.x, py=game.player.y;
  step({attack:game.player.attack===0,direction:x<814||game.player.face<0?1:x>824?-1:0,
    heldJump:py>y+4,dive:py<y-4});
}
assert(game.progress.bellDefeated,`The boss should be beatable from its normal entrance, hp ${game.bell?.hp}, mode ${game.bell?.mode}`);
assert(seenWater.has(241)&&seenWater.has(414));
assert(seenWave.has('bottom')&&seenWave.has('surface'));
assert.deepEqual(bellWaveBand({...makeTidalBell(),water:241,wave:'surface'}),[248,277]);
assert.equal(createChronicle(game.progress).bell,null);
assert(canUsePassage(game.progress,ROOMS.tidalVault.passages[1]));
swimTo(1318,480,390);
const beforeForge=structuredClone(game.progress);
const forgeGate=ROOMS.tidalVault.passages.find(p=>p.link==='forgeEntry');
assert(!canUsePassage({...game.progress,bellDefeated:false},forgeGate));
walkTo(forgeGate.at.x);
step({interact:true});
assert.equal(game.progress.room,'furnace');
assert.equal(game.progress.forgeValves,0);
const firstChannel=forgeHazards('furnace')[0];
const hotFloor=createChronicle(game.progress);
Object.assign(hotFloor.player,{x:398,y:340});
stepChronicle(hotFloor,neutralInput);
assert.equal(hotFloor.player.hearts,maxChronicleHealth(hotFloor.progress)-1);
assert.equal(heatState(firstChannel,1,0),'hot');
assert.equal(heatState(firstChannel,1,CANAL_VALVE),'cold');

walkTo(ROOMS.furnace.save.x);
step({interact:true});
walkTo(276);hold(8);
for(const [x,y,frames] of [[354,291,42],[475,252,46],[630,257,55],[764,271,54],[890,291,54]]){
  step({jump:true,heldJump:true,direction:1});
  approach(x,frames);
  assert.equal(game.player.y,y,`Reach furnace ledge at ${x}`);
}
assert.equal(game.player.hearts,maxChronicleHealth(game.progress),'The ledges avoid all heated channels');
walkTo(CANAL_HANDLE.x);
assert.equal(interactionAt(game),'canalValve');
step({interact:true});
assert.equal(game.progress.forgeValves,CANAL_VALVE);
const cooled=createChronicle(game.progress);
Object.assign(cooled.player,{x:398,y:340});
stepChronicle(cooled,neutralInput);
assert.equal(cooled.player.hearts,maxChronicleHealth(cooled.progress));
walkTo(ROOMS.furnace.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'kiln');
assert(!canUsePassage(game.progress,ROOMS.kiln.passages[1]));

const firstVent=forgeHazards('kiln')[0];
assert.equal(heatState(firstVent,84,0),'warning');
assert.equal(heatState(firstVent,120,0),'hot');
assert.equal(heatState(firstVent,175,0),'idle');
assert.equal(heatState(firstVent,120,KILN_VALVE),'cold');
const warningVent=createChronicle(game.progress);
Object.assign(warningVent.player,{x:455,y:360});
warningVent.tick=90;
stepChronicle(warningVent,neutralInput);
assert.equal(warningVent.player.hearts,maxChronicleHealth(game.progress));
warningVent.tick=118;
stepChronicle(warningVent,neutralInput);
assert.equal(warningVent.player.hearts,maxChronicleHealth(game.progress)-1);

const shellTest=createChronicle({...game.progress,hero:'ronin'});
Object.assign(shellTest.player,{x:KILN_GUARD.x-34,y:KILN_GUARD.y,face:1});
for(let i=0;i<12;i++)stepChronicle(shellTest,{...neutralInput,attack:i===0});
assert.equal(shellTest.guardian.hp,4);
assert.equal(shellTest.burst?.kind,'guard');
Object.assign(shellTest.guardian,{phase:'rest',timer:55});
shellTest.player.attack=0;
for(let i=0;i<12;i++)stepChronicle(shellTest,{...neutralInput,attack:i===0});
assert.equal(shellTest.guardian.hp,3);

for(const vent of forgeHazards('kiln')){
  walkTo(vent.area[0]-24);hold(5);
  waitFor(()=>(game.tick+vent.offset)%220===174);
  hold(25,{direction:1});
  assert(game.player.x>vent.area[0]+vent.area[2]+8);
}
for(let i=0;i<1500&&game.guardian;i++){
  const foe=game.guardian, p=game.player;
  const target=foe.x+78;
  const direction=p.x<target-10?1:p.x>target+10||p.face===1?-1:0;
  const jump=foe.phase==='lunge'&&p.grounded&&Math.abs(p.x-foe.x)<74;
  step({direction,jump,heldJump:foe.phase==='lunge',attack:foe.phase==='rest'&&p.face===-1&&p.attack===0});
}
assert(game.progress.kilnDefeated,'The workshop guard can be defeated during its exposed recovery');
walkTo(KILN_HANDLE.x-70);
hold(24);
step({direction:1,attack:true});
hold(35);
assert.equal(game.progress.forgeValves,CANAL_VALVE|KILN_VALVE);
assert(canUsePassage(game.progress,ROOMS.kiln.passages[1]));
const beforeWarden=structuredClone(game.progress);
walkTo(ROOMS.kiln.passages[2].at.x);
step({interact:true});
assert.equal(game.progress.room,'furnaceWarden');
assert.equal(game.warden.mode,'dormant');
assert(!canUsePassage(game.progress,ROOMS.furnaceWarden.passages[1]));

for(const [wave,safeY,hitY] of [['floor',298,360],['catwalk',360,298]]){
  const setup={...makeFurnaceWarden(),mode:'sweep',wave,age:4,timer:21};
  assert.equal(stepFurnaceWarden({...setup},{x:WARDEN_CORE.x-95,y:safeY}),0);
  assert.equal(stepFurnaceWarden({...setup},{x:WARDEN_CORE.x-95,y:hitY}),-1);
}
const lockedCore={...makeFurnaceWarden(),mode:'heat',phase:2};
assert.equal(strikeFurnaceWarden(lockedCore,WARDEN_CORE.x-30,WARDEN_CORE.x,WARDEN_CORE.y),'guarded');
assert(turnWardenValve(lockedCore,WARDEN_REMOTE));
assert(!turnWardenValve(lockedCore,WARDEN_REMOTE),'A single valve cannot satisfy both circuits');
assert.equal(lockedCore.mode,'heat');
assert(turnWardenValve(lockedCore,WARDEN_WHEEL));
assert.equal(lockedCore.mode,'venting');
const retried=createChronicle(game.progress);
Object.assign(retried.warden,{hp:2,phase:2,mode:'sweep',valves:1});
Object.assign(retried.player,{x:445,y:360});
stepChronicle(retried,neutralInput);
assert.deepEqual(retried.warden,makeFurnaceWarden());

walkTo(WARDEN_HAND.x);
assert.equal(interactionAt(game),'wardenWheel');
step({interact:true});
assert.equal(game.warden.mode,'venting');
walkTo(855);
waitFor(()=>game.warden.mode==='open');
for(let i=0;i<140&&game.warden.phase===1;i++)step({attack:!game.player.attack});
assert.equal(game.warden.phase,2,'Exposing the core for a full volley triggers phase two');
assert.equal(game.warden.valves,0);
walkTo(WARDEN_HAND.x);
step({interact:true});
assert.equal(game.warden.valves,WARDEN_WHEEL);
assert.notEqual(game.warden.mode,'venting');
walkTo(757);
step({jump:true,heldJump:true,direction:1});
approach(809,43);
assert.equal(game.player.y,298,'The upper platform aligns the star shot with the remote valve');
step({attack:true,direction:1});
waitFor(()=>game.warden.mode==='venting',{},45);
assert.equal(game.warden.valves,WARDEN_WHEEL|WARDEN_REMOTE);
walkTo(858);
waitFor(()=>game.warden.mode==='open'&&game.player.grounded);
for(let i=0;i<140&&!game.progress.forgeWardenDefeated;i++)step({attack:!game.player.attack});
assert(game.progress.forgeWardenDefeated);
assert(canUsePassage(game.progress,ROOMS.furnaceWarden.passages[1]));

walkTo(ROOMS.furnaceWarden.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'permafrost');
assert.equal(game.progress.frostStep,false);
for(const boots of [false,true]){
  const braking=createChronicle({...game.progress,frostStep:boots});
  Object.assign(braking.player,{x:400,y:390,vx:3.6,grounded:true});
  for(let i=0;i<12;i++)stepChronicle(braking,neutralInput);
  assert(boots?braking.player.x<410:braking.player.x>420,'Froststep Boots restore braking on blue ice');
}
const snowy=createChronicle(game.progress);
Object.assign(snowy.player,{x:273,y:390,vx:3.6,grounded:true});
for(let i=0;i<12;i++)stepChronicle(snowy,neutralInput);
assert(snowy.player.x<283,'Snow provides normal braking before collecting the boots');
walkTo(542);hold(8);
step({jump:true,heldJump:true,direction:1});
approach(646,43);
assert.equal(game.player.y,349);
step({jump:true,heldJump:true,direction:1});
approach(784,48);
assert.equal(game.player.y,301);
walkTo(FROST_STEP_MEMORY.x);
assert.equal(interactionAt(game),'frostStep');
step({interact:true});
assert.equal(game.progress.frostStep,true);
assert.equal(interactionAt(game),null);
const beforeStars=structuredClone(game.progress);
const lockedRidge=createChronicle({...game.progress,frostStep:false});
const ridgePassage=ROOMS.permafrost.passages[1];
Object.assign(lockedRidge.player,ridgePassage.at,{grounded:true});
assert.equal(interactionAt(lockedRidge),'bootsLocked');
stepChronicle(lockedRidge,{...neutralInput,interact:true});
assert.equal(lockedRidge.progress.room,'permafrost');
for(const [x,y,frames] of [[1058,279,66],[1217,223,57]]){
  step({jump:true,heldJump:true,direction:1});
  if(x===1058){
    hold(13,{heldJump:true,direction:1});
    step({jump:true,heldJump:true,direction:1});
  } else {
    hold(11,{heldJump:true,direction:1});
    step({jump:true,heldJump:true,direction:1});
  }
  approach(x,frames-13);
  assert.equal(game.player.y,y,`Sanctuary upper route at ${x}`);
}
assert.equal(interactionAt(game),'passage');
step({interact:true});
assert.equal(game.progress.room,'frostSpire');
walkTo(222);hold(8);
for(const [x,y] of [[313,370],[468,318],[624,261],[798,208],[979,155],[1176,112]]){
  if(y===112){walkTo(1034);hold(7);}
  step({jump:true,heldJump:true,direction:1});
  hold(12,{heldJump:true,direction:1});
  step({jump:true,heldJump:true,direction:1});
  approach(x,53);
  assert.equal(game.player.y,y,`Reach ridge ledge at ${x}`);
}
walkTo(1221);
step({interact:true});
assert.equal(game.progress.room,'observatory');
assert.equal(game.starTide,0);
const columnOne=STAR_TIDE_COLUMNS[0], columnTwo=STAR_TIDE_COLUMNS[1];
const sealedChart=createChronicle(game.progress);
Object.assign(sealedChart.player,ROOMS.observatory.passages[1].at,{grounded:true});
assert.equal(interactionAt(sealedChart),'chartLocked');
assert.equal(starTideAt(2,{x:columnOne.x+12,y:300}),undefined);
assert.equal(starTideAt(1,{x:columnOne.x+columnOne.width,y:300}),undefined);
assert.equal(starTideAt(2,{x:columnTwo.x+12,y:300}),columnTwo);
walkTo(ORRERY_CONSOLES[0].x);
assert.equal(interactionAt(game),'turnOrrery');
step({interact:true});
assert.equal(game.starTide,1);
walkTo(493);
waitFor(()=>game.player.y===columnOne.top);
hold(34,{direction:1});
assert.equal(game.player.y,224,'The first current lands on the middle balcony');
walkTo(ORRERY_CONSOLES[1].x);
step({interact:true});
assert.equal(game.starTide,2);
walkTo(751);
waitFor(()=>game.player.y===columnTwo.top);
hold(46,{direction:1});
assert.equal(game.player.y,151,'The second current reaches the Star Chart balcony');
walkTo(STAR_CHART.x);
assert.equal(interactionAt(game),'starChart');
step({interact:true});
assert.equal(game.progress.starChart,true);
assert.equal(interactionAt(game),null);
walkTo(ROOMS.observatory.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'permafrost');
assert(game.progress.discovered.includes('starReturn'));
walkTo(ROOMS.permafrost.passages[2].at.x);
step({interact:true});
assert.equal(game.progress.room,'observatory','The shortcut works both ways');
assert.equal(game.starTide,0,'Re-entering resets the orrery without closing the shortcut');
const beforeGravity=structuredClone(game.progress);
assert(!canUsePassage({...game.progress,starChart:false},ROOMS.observatory.passages[2]));
walkTo(ROOMS.observatory.passages[2].at.x);
waitFor(()=>game.player.y===385&&game.player.grounded);
step({interact:true});
assert.equal(game.progress.room,'gravityGallery');
assert.equal(game.player.gravity,1);
assert(!canUsePassage(game.progress,ROOMS.gravityGallery.passages[1]));

walkTo(GRAVITY_SEAL.x);
assert.equal(interactionAt(game),'gravitySeal');
step({interact:true});
assert.equal(game.progress.gravitySeal,true);
assert.equal(interactionAt(game),'flipGravity');
const gallerySave=structuredClone(game.progress);
const roofDash=createChronicle(gallerySave);
Object.assign(roofDash.player,{x:804,y:GRAVITY_CEILING,gravity:-1});
for(let i=0;i<9;i++)stepChronicle(roofDash,{...neutralInput,dash:i===0,direction:1});
assert.equal(roofDash.player.x,820,'An inverted Phase Dash stops at the solid shutter');
assert.equal(roofDash.player.dash,0);
const fallen=createChronicle(gallerySave);
Object.assign(fallen.player,{x:200,y:GRAVITY_CEILING,gravity:-1,hearts:0});
stepChronicle(fallen,neutralInput);
assert.equal(fallen.player.gravity,1);
assert.equal(fallen.player.y,GRAVITY_FLOOR);
assert.equal(fallen.notice,'defeat');

hold(9);
step({interact:true});
assert.equal(game.player.gravity,-1);
assert.equal(game.player.y,GRAVITY_FLOOR-31,'Flipping keeps the body at the same point in space');
walkTo(700);
waitFor(()=>game.player.y===GRAVITY_CEILING&&game.player.grounded);
step({jump:true,heldJump:true});
assert(game.player.y>GRAVITY_CEILING&&game.player.vy>0,'A ceiling jump heads away from the ceiling');
waitFor(()=>game.player.y===GRAVITY_CEILING&&game.player.grounded);
hold(65,{direction:1});
assert.equal(game.player.x,820,'The hanging wall blocks the ceiling route');
walkTo(752);hold(8);
step({interact:true});
walkTo(942);
assert.equal(game.player.y,GRAVITY_FLOOR,'The floor route passes under the hanging wall');
hold(65,{direction:1});
assert.equal(game.player.x,1029,'The last wall blocks the floor route');
walkTo(971);hold(8);
step({interact:true});
walkTo(1143);
waitFor(()=>game.player.y===GRAVITY_CEILING&&game.player.grounded);
const upperHealth=game.player.hearts;
waitFor(()=>game.guardian.phase==='lunge');
assert(game.wave,'The live beam follows the telegraph');
waitFor(()=>game.guardian.phase==='rest');
assert.equal(game.player.hearts,upperHealth,'The ceiling route avoids the floor beam');

const protectedDial=createChronicle(gallerySave);
Object.assign(protectedDial.player,{x:BALANCE_DIAL.x-38,y:GRAVITY_FLOOR,face:1});
protectedDial.progress.hero='ronin';
const inBeam=createChronicle(gallerySave);
Object.assign(inBeam.player,{x:BALANCE_DIAL.x-84,y:GRAVITY_FLOOR,face:1});
Object.assign(inBeam.guardian,{phase:'charge',timer:1,face:-1});
for(let i=0;i<12;i++)stepChronicle(inBeam,neutralInput);
assert.equal(inBeam.player.hearts,maxChronicleHealth(gallerySave)-1,'The telegraph hits along the floor');
for(let i=0;i<12;i++)stepChronicle(protectedDial,{...neutralInput,attack:i===0});
assert.equal(protectedDial.guardian.hp,5);
assert.equal(protectedDial.burst?.kind,'guard');
Object.assign(protectedDial.guardian,{phase:'rest',timer:70});
protectedDial.player.attack=0;
for(let i=0;i<12;i++)stepChronicle(protectedDial,{...neutralInput,attack:i===0});
assert.equal(protectedDial.guardian.hp,4,'Both heroes can attack the exposed automaton');

for(let i=0;i<1200&&game.guardian;i++){
  const foe=game.guardian,p=game.player;
  const flip=foe.phase==='rest'&&p.gravity<0||foe.phase==='charge'&&foe.timer<26&&p.gravity>0;
  step({interact:flip,attack:foe.phase==='rest'&&p.gravity>0&&p.grounded&&!p.attack});
}
assert.equal(game.progress.balanceLens,true);
assert.equal(game.guardian,null);
assert(canUsePassage(game.progress,ROOMS.gravityGallery.passages[1]));
assert.equal(maxChronicleHealth(game.progress),6);
const beforeCastle=structuredClone(game.progress);
assert(!canUsePassage({...game.progress,balanceLens:false},ROOMS.gravityGallery.passages[2]));
walkTo(ROOMS.gravityGallery.passages[2].at.x);
step({interact:true});
assert.equal(game.progress.room,'boundaryCastle');
for(const [orientation,target] of [[0,null],[1,'west'],[2,null],[3,'east']]){
  const path=boundaryLightAt(orientation);
  assert.equal(path.receiver,target);
  assert.equal(path.segments[0][1],CASTLE_MIRRORS[0]);
  if(target)assert.equal(path.segments.at(-1)[1],CASTLE_RECEIVERS.find(receiver=>receiver.side===target));
}
const closedShutter=createChronicle(game.progress);
Object.assign(closedShutter.player,{x:1137,y:CASTLE_SHUTTER[1]+104,face:1,grounded:false});
stepChronicle(closedShutter,{...neutralInput,direction:1,dash:true});
assert.equal(closedShutter.player.x,CASTLE_SHUTTER[0]-9);
assert(!canUsePassage(game.progress,ROOMS.boundaryCastle.passages[1]));

walkTo(CASTLE_CONTROLS[0].x);
assert.equal(interactionAt(game),'turnPrism');
step({interact:true});
assert.equal(game.progress.boundaryMirrors,1);
assert.equal(game.notice,'castleWestLit');
const dropped=createChronicle(game.progress);
Object.assign(dropped.player,{x:818,y:390,grounded:true});
for(let i=0;i<64;i++){
  const direction=dropped.player.x>766?-1:dropped.player.x<758?1:0;
  stepChronicle(dropped,{...neutralInput,jump:i===0||i===17,heldJump:i<54,direction});
}
assert.equal(dropped.player.y,285,'A missed bridge jump can be recovered from the lower level');
walkTo(306);hold(8);
for(const [x,y] of [[377,335],[492,279],[562,230]]){
  step({jump:true,heldJump:true,direction:1});
  approach(x,51);
  assert.equal(game.player.y,y,`Reach optics balcony at ${x}`);
}
walkTo(761);
assert.equal(game.player.y,WEST_BRIDGE[1],'The west light gives the bridge real support');
hold(8);
step({jump:true,heldJump:true,direction:1});
approach(881,48);
assert.equal(game.player.y,CASTLE_CONTROLS[1].y);
assert.equal(interactionAt(game),'turnPrism');
step({interact:true});
assert.equal(game.progress.boundaryMirrors,3);
assert.equal(game.notice,'castleEastLit');
walkTo(1050);
assert.equal(game.player.y,EAST_BRIDGE[1],'The east bridge replaces the west bridge');
walkTo(BOUNDARY_MARK.x);
assert.equal(interactionAt(game),'boundaryMark');
step({interact:true});
assert.equal(game.progress.boundaryMark,true);
assert.equal(interactionAt(game),null);
const waymarkSave=structuredClone(game.progress);
walkTo(ROOMS.boundaryCastle.passages[2].at.x);
step({interact:true});
assert.equal(game.progress.room,'twinGate');
assert(!canUsePassage(game.progress,ROOMS.twinGate.passages[1]));

for(const wave of ['floor','catwalk']){
  const y=wave==='floor'?380:302;
  const wrong={...makeGateWarden(),mode:'ray',age:18,timer:16,wave,mirrors:wave==='floor'?'catwalk':'floor'};
  const correct={...wrong,mirrors:wave};
  assert.equal(stepGateWarden(wrong,{x:GATE_REFLECT_X-7,y}),-1,'A wrong mirror lets the beam pass');
  assert.equal(stepGateWarden(correct,{x:GATE_REFLECT_X-20,y}),0,'An aligned mirror shields the west side');
  assert.equal(correct.mode,'reflect');
  assert.equal(strikeGateWarden(correct,GATE_CORE.x-30,GATE_CORE.x,GATE_CORE.y),'guarded');
}
const retreat={...makeGateWarden(),mode:'open',phase:2,hp:2};
stepGateWarden(retreat,{x:450,y:380});
assert.deepEqual(retreat,makeGateWarden());
walkTo(GATE_SWITCH.x);
assert.equal(interactionAt(game),'gateSwitch');
step({interact:true});
assert.equal(game.gateWarden.mirrors,'floor');
walkTo(973);
waitFor(()=>game.gateWarden.mode==='open');
for(let i=0;i<175&&game.gateWarden.phase===1;i++)step({attack:!game.player.attack});
assert.equal(game.gateWarden.phase,2);
assert.equal(game.gateWarden.wave,'catwalk');
walkTo(GATE_SWITCH.x);
step({interact:true});
assert.equal(game.gateWarden.mirrors,'catwalk');
walkTo(973);
waitFor(()=>game.gateWarden.mode==='open');
for(let i=0;i<175&&!game.progress.gateWardenDefeated;i++)step({attack:!game.player.attack});
assert(game.progress.gateWardenDefeated);
assert(canUsePassage(game.progress,ROOMS.twinGate.passages[1]));
walkTo(ROOMS.twinGate.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'memoryEnd');

walkTo(284);hold(8);
for(const [x,y,runup] of [[373,338,0],[530,284,0],[725,255,589],[866,236,0]]){
  if(runup){walkTo(runup);hold(8);}
  step({jump:true,heldJump:true,direction:1});
  if(x!==373){
    hold(13,{heldJump:true,direction:1});
    step({jump:true,heldJump:true,direction:1});
  }
  approach(x,53);
  assert.equal(game.player.y,y,`Reach the rift shelf at ${x}`);
}
assert.equal(interactionAt(game),'endEcho');
step({interact:true});
assert.equal(game.progress.endEcho,true);
assert.equal(interactionAt(game),null);
const endSave=structuredClone(game.progress);
const classroomGate=ROOMS.memoryEnd.passages[1];
const lockedClassroom=createChronicle({...endSave,endEcho:false});
Object.assign(lockedClassroom.player,classroomGate.at);
assert.equal(interactionAt(lockedClassroom),'echoLocked');
stepChronicle(lockedClassroom,{...neutralInput,interact:true});
assert.equal(lockedClassroom.progress.room,'memoryEnd');

walkTo(893);hold(8);
step({jump:true,heldJump:true,direction:1});
approach(1085,66);
assert.equal(game.player.y,288);
assert.equal(interactionAt(game),'passage');
step({interact:true});
assert.equal(game.progress.room,'rememberedClassroom');
assert.equal(game.classroomPhase,'ruin');
const beforeNotebook=structuredClone(game.progress);
for(const [phase,veil] of [['ruin',CLASSROOM_WEST_VEIL],['dusk',CLASSROOM_EAST_VEIL]]){
  const blocked=createChronicle(beforeNotebook);
  blocked.classroomPhase=phase;
  Object.assign(blocked.player,{x:veil[0]-18,y:265,grounded:false});
  for(let i=0;i<12;i++)stepChronicle(blocked,{...neutralInput,direction:1,dash:i===0});
  assert.equal(blocked.player.x,veil[0]-9,'Phase Dash cannot cross the erased section');
}
const secondGap=createChronicle(beforeNotebook);
secondGap.classroomPhase='dusk';
Object.assign(secondGap.player,{x:775,y:CLASSROOM_FLOOR});
for(let i=0;i<90&&secondGap.burst?.kind!=='swap';i++)stepChronicle(secondGap,{...neutralInput,direction:1});
assert.equal(secondGap.player.x,CLASSROOM_SWITCHES[1].x);
assert.equal(secondGap.classroomPhase,'dusk','A local retry keeps the chosen memory');
walkTo(CLASSROOM_SWITCHES[0].x);hold(8);
assert.equal(interactionAt(game),'turnClassroom');
const heartsBeforeClassroomFall=game.player.hearts;
for(let i=0;i<90&&game.burst?.kind!=='swap';i++)step({direction:1});
assert.equal(game.player.x,CLASSROOM_SWITCHES[0].x,'A fall in the first gap returns to its own lamp');
assert.equal(game.player.y,CLASSROOM_FLOOR);
assert.equal(game.player.hearts,heartsBeforeClassroomFall,'Exploration retries preserve health');
walkTo(CLASSROOM_SWITCHES[0].x);hold(8);
step({interact:true});
assert.equal(game.classroomPhase,'dusk');

function crossClassroom(x, y, doubleJump=false, direction=1){
  step({direction,jump:true,heldJump:true});
  if(doubleJump){
    hold(13,{direction,heldJump:true});
    step({direction,jump:true,heldJump:true});
  }
  approach(x,60);
  assert.equal(game.player.y,y,`Reach the classroom footing at ${x}`);
}
walkTo(294);hold(8);
crossClassroom(385,338);
crossClassroom(488,309);
crossClassroom(580,CLASSROOM_FLOOR);
walkTo(CLASSROOM_SWITCHES[1].x);hold(8);
step({interact:true});
assert.equal(game.classroomPhase,'ruin');
walkTo(777);hold(8);
crossClassroom(859,341);
crossClassroom(983,302,true);
crossClassroom(1120,CLASSROOM_FLOOR,true);

walkTo(CLASSROOM_NOTEBOOK.x);hold(8);
assert.equal(interactionAt(game),'classroomMemory');
step({interact:true});
assert(game.progress.classroomMemory);
assert(game.progress.discovered.includes('schoolReturn'));
const classroomSave=structuredClone(game.progress);
walkTo(ROOMS.rememberedClassroom.passages[1].at.x);
assert.equal(interactionAt(game),'ringBell');
step({interact:true});
assert.equal(game.lastBell.mode,'warning');
assert.equal(interactionAt(game),null,'Cannot use the shortcut during the finale');
const retryGame=createChronicle(structuredClone(classroomSave));
assert.equal(retryGame.player.x,CLASSROOM_NOTEBOOK.x);
assert.equal(retryGame.progress.daybreak,false);
game.player.hearts=1;
hold(85);
assert.equal(game.lastBell,null);
assert.equal(game.progress.daybreak,false);
assert.equal(game.player.x,CLASSROOM_NOTEBOOK.x);
walkTo(1460);
step({interact:true});
if(game.progress.hero==='akari')step({swap:true});
walkTo(1300);
hold(7);
step({attack:true});hold(18);
assert.equal(game.lastBell.hp,8,'The shield blocks an early strike');
const modes=new Set();
for(let i=0;i<1600&&game.lastBell;i++){
  const b=game.lastBell;
  modes.add(b.mode+'-'+b.wave);
  const magic=b.phase===2;
  const ink=b.wave==='ink'&&b.mode!=='open';
  const target=ink?1200:1300;
  const direction=game.player.x<target-4?1:game.player.x>target+4?-1:0;
  step({direction,swap:magic&&game.progress.hero!=='akari'&&!game.swapQueued,
    heldJump:true,jump:b.mode==='warning'&&b.wave==='ground'&&b.time===10,
    attack:b.mode==='open'&&!game.player.attack&&game.player.face===1});
}
assert(modes.has('pulse-ground')&&modes.has('pulse-ink')&&(modes.has('cleared-ink')||modes.has('cleared-ground')));
assert.equal(game.progress.room,'hall');
assert.equal(game.progress.daybreak,true);
assert.equal(game.progress.studied,false,'The ending is accessible without a lesson');
assert.deepEqual(new Set(game.progress.visited),new Set(('hall court basement cavern tree library elcion clocktower temple tidalVault furnace kiln furnaceWarden permafrost frostSpire observatory gravityGallery boundaryCastle twinGate memoryEnd rememberedClassroom').split(' ')),
  'The original ending visits every story room without requiring the optional belfry');
assert.equal(game.progress.belfryMemory,false);
assert(!game.progress.discovered.includes('belfryDoor'));
const dawnSave=structuredClone(game.progress);
walkTo(ROOMS.hall.passages.find(p=>p.link==='schoolReturn').at.x);
step({interact:true});
assert.equal(game.progress.room,'rememberedClassroom');
assert(game.progress.classroomMemory);
walkTo(1120);hold(8);
crossClassroom(1021,302,true,-1);
walkTo(944);hold(8);
crossClassroom(873,341,false,-1);
walkTo(835);hold(8);
crossClassroom(748,CLASSROOM_FLOOR,false,-1);
walkTo(561);hold(8);
crossClassroom(487,309,true,-1);
crossClassroom(379,338,false,-1);
walkTo(360);hold(8);
crossClassroom(282,CLASSROOM_FLOOR,false,-1);
walkTo(ROOMS.rememberedClassroom.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'memoryEnd','The restored classroom can be crossed back toward the rift');
walkTo(ROOMS.memoryEnd.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'twinGate');
assert.equal(game.gateWarden,null,'A defeated warden remains cleared');
walkTo(ROOMS.twinGate.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'boundaryCastle');

walkTo(ROOMS.boundaryCastle.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'clocktower');
assert(game.progress.discovered.includes('boundaryReturn'));
walkTo(ROOMS.clocktower.passages[4].at.x);
step({interact:true});
assert.equal(game.progress.room,'boundaryCastle','The shortcut works in both directions');
walkTo(CASTLE_CONTROLS[1].x);
assert.equal(interactionAt(game),'turnPrism');
step({interact:true});
assert.equal(game.progress.boundaryMirrors,1);
walkTo(1048);
assert.equal(game.player.y,EAST_BRIDGE[1],'The waymark keeps the east bridge solid after turning the prism');
walkTo(857);hold(9);
step({jump:true,heldJump:true,direction:-1});
approach(745,46);
assert.equal(game.player.y,WEST_BRIDGE[1]);
walkTo(ROOMS.boundaryCastle.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'gravityGallery');
walkTo(ROOMS.gravityGallery.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'observatory');
assert.equal(game.player.gravity,1,'Room changes restore the usual direction');
assert(game.progress.discovered.includes('gravityReturn'));
walkTo(ROOMS.observatory.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'frostSpire');
walkTo(ROOMS.frostSpire.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'permafrost');
walkTo(ROOMS.permafrost.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'furnaceWarden');
assert.equal(game.warden,null,'A defeated Warden stays defeated on revisiting the room');
walkTo(ROOMS.furnaceWarden.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'kiln');
walkTo(ROOMS.kiln.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'furnace');
assert(game.progress.discovered.includes('kilnBypass'));
walkTo(ROOMS.furnace.passages[0].at.x);
step({interact:true});
assert.equal(game.progress.room,'tidalVault');
walkTo(ROOMS.tidalVault.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'temple');
assert(game.progress.discovered.includes('vaultShortcut'));
walkTo(ROOMS.temple.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'clocktower');
assert(game.progress.discovered.includes('tideReturn'));
assert.equal(game.player.y,272,'The return passage reaches the upper catwalk');
walkTo(ROOMS.clocktower.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'elcion');
assert(game.progress.discovered.includes('clockReturn'));
assert(canUsePassage(game.progress,ROOMS.elcion.passages[1]));
walkTo(ROOMS.elcion.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'library');
assert(game.progress.discovered.includes('elcionReturn'));
step({swap:true});
walkTo(ROOMS.library.passages[1].at.x);
step({interact:true});
assert.equal(game.progress.room,'hall');
assert(canUsePassage(game.progress,ROOMS.hall.passages[3]));

walkTo(ROOMS.hall.passages[2].at.x);
step({interact:true});
assert.equal(game.progress.room,'tree');
walkTo(325);
hold(7);
step({jump:true,direction:1,heldJump:true});
hold(20,{direction:1,heldJump:true});
hold(16);
assert.equal(game.player.y,254);
walkTo(398);
hold(9);
step({jump:true,heldJump:true});
hold(4,{heldJump:true});
hold(12,{direction:1,heldJump:true});
step({jump:true,direction:1,heldJump:true});
hold(28,{direction:-1,heldJump:true});
step({jump:true,direction:-1,heldJump:true});
for(let i=0;i<58;i++)step({direction:game.player.x<365?1:game.player.x>383?-1:0,heldJump:i<19});
assert.equal(game.player.y,CANOPY_SEED.y);
assert.equal(interactionAt(game),'canopySeed');
step({interact:true});
assert.equal(game.progress.canopySeed,true);
assert.equal(maxChronicleHealth(game.progress),7);
assert.equal(createChronicle(game.progress).player.hearts,7);
assert.equal(interactionAt(game),null,'The seed can only be collected once');

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
});
assert.equal(writeChronicleSave(game.progress), true);
assert.deepEqual(readChronicleSave(), game.progress);
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({version:1,room:'court',cleared:true,leap:true,recovered:false,studied:true}));
assert.deepEqual(readChronicleSave(),{...newChronicleProgress(),room:'court',cleared:true,leap:true,studied:true,visited:['hall','court'],discovered:['academy']});
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({version:2,room:'basement',cleared:true,leap:true,recovered:true,studied:false,akariJoined:true,hero:'akari',relays:ALL_RELAYS,rootDefeated:true}));
const migrated=readChronicleSave();
assert(migrated.visited.includes('basement'));
assert(migrated.discovered.includes('sluice'));
assert.equal(migrated.prismDefeated,false);
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({
  version:3, ...game.progress, room:'tree', visited:31, discovered:63,
  wallKick:undefined, archiveMemory:undefined, canopySeed:undefined,
}));
const oldTree=readChronicleSave();
assert(oldTree.treeMemory);
assert.equal(oldTree.wallKick,false);
assert.equal(oldTree.archiveMemory,false);
assert.equal(oldTree.canopySeed,false);
const v4 = { ...game.progress, version:4, visited:63, discovered:255, lanternDefeated:undefined };
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify(v4));
const oldLibrary=readChronicleSave();
assert(oldLibrary.visited.includes('library') && oldLibrary.archiveMemory && oldLibrary.canopySeed);
assert(!oldLibrary.visited.includes('elcion') && !oldLibrary.discovered.includes('elcionGate'));
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({ ...beforeTower, phaseDash:undefined, version:5 }));
assert.equal(readChronicleSave()?.lanternDefeated,true);
assert.equal(readChronicleSave()?.phaseDash,false);
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({
  ...beforeTemple, version:6, tideBreath:undefined, reefDefeated:undefined,
  discovered:beforeTemple.discovered.filter(link=>link!=='tideGate'&&link!=='tideReturn'),
}));
assert.equal(readChronicleSave()?.phaseDash,true);
assert.equal(readChronicleSave()?.tideBreath,false);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({
  ...beforeVault,version:7,bellDefeated:undefined,
  discovered:beforeVault.discovered.filter(link=>link!=='vaultGate'&&link!=='vaultShortcut'),
}));
assert.equal(readChronicleSave()?.tideBreath,true);
assert.equal(readChronicleSave()?.bellDefeated,false);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({
  ...beforeForge,version:8,forgeValves:undefined,kilnDefeated:undefined,
  discovered:beforeForge.discovered.filter(link=>link!=='forgeEntry'),
}));
assert.equal(readChronicleSave()?.bellDefeated,true);
assert.equal(readChronicleSave()?.forgeValves,0);
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({...beforeWarden,version:9,forgeWardenDefeated:undefined,frostStep:undefined}));
assert.equal(readChronicleSave()?.room,'kiln');
assert.equal(readChronicleSave()?.forgeValves,3);
assert.equal(readChronicleSave()?.forgeWardenDefeated,false);
assert.equal(readChronicleSave()?.frostStep,false);
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({...beforeWarden,version:10,forgeWardenDefeated:false,frostStep:true}));
assert.equal(readChronicleSave(),null,'The boots cannot be restored before reaching Permafrost');
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({ ...v4, leap: false }));
assert.equal(readChronicleSave(), null);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...beforeStars,version:10,starChart:undefined}));
assert.equal(readChronicleSave()?.room,'permafrost');
assert.equal(readChronicleSave()?.frostStep,true);
assert.equal(readChronicleSave()?.starChart,false);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...beforeGravity,version:11,gravitySeal:undefined,balanceLens:undefined}));
assert.equal(readChronicleSave()?.starChart,true);
assert.equal(readChronicleSave()?.gravitySeal,false);
assert.equal(readChronicleSave()?.balanceLens,false);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...beforeCastle,version:12,boundaryMirrors:undefined,boundaryMark:undefined}));
assert.equal(readChronicleSave()?.balanceLens,true);
assert.equal(readChronicleSave()?.boundaryMirrors,0);
assert.equal(readChronicleSave()?.boundaryMark,false);
assert(writeChronicleSave(waymarkSave));
assert.equal(readChronicleSave()?.boundaryMirrors,3);
assert.equal(readChronicleSave()?.boundaryMark,true);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...waymarkSave,version:13,gateWardenDefeated:undefined,endEcho:undefined}));
assert.equal(readChronicleSave()?.boundaryMark,true);
assert.equal(readChronicleSave()?.gateWardenDefeated,false);
assert.equal(readChronicleSave()?.endEcho,false);
assert(writeChronicleSave(endSave));
assert.equal(readChronicleSave()?.room,'memoryEnd');
assert.equal(readChronicleSave()?.endEcho,true);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...endSave,version:14,classroomMemory:undefined}));
assert.equal(readChronicleSave()?.classroomMemory,false);
assert(writeChronicleSave(beforeNotebook));
assert.equal(readChronicleSave()?.room,'rememberedClassroom');
assert.equal(createChronicle(readChronicleSave()).classroomPhase,'ruin');
assert(writeChronicleSave(dawnSave));
assert.equal(readChronicleSave()?.daybreak,true);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...classroomSave,version:15,daybreak:undefined}));
assert.equal(readChronicleSave()?.daybreak,false);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...beforeNotebook,version:16,daybreak:true}));
assert.equal(readChronicleSave(),null);
assert(writeChronicleSave(classroomSave));
assert.equal(readChronicleSave()?.classroomMemory,true);
assert(readChronicleSave()?.discovered.includes('schoolReturn'));
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...classroomSave,version:15,endEcho:false}));
assert.equal(readChronicleSave(),null);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...classroomSave,version:14}));
assert.equal(readChronicleSave(),null);
storage.set(CHRONICLE_SAVE_KEY,JSON.stringify({...classroomSave,version:1}));
assert.equal(readChronicleSave(),null);
clearChronicleSave();
assert.equal(storage.size, 0);
console.log('PASS RE:CHRONICLE Twin-Sky Warden, Echo Classroom, Last Bell retry and duo victory, school return, postgame and v1–v16 saves.');

// Repeated taps during recovery must not cancel a pending swap.
{
  const queued=createChronicle({...newChronicleProgress(),room:'basement',cleared:true,leap:true,akariJoined:true});
  queued.player.attack=12;
  for(let i=0;i<16;i++)stepChronicle(queued,{...neutralInput,swap:i===0||i===3});
  assert.equal(queued.progress.hero,'akari');
  assert.equal(queued.swapQueued,false);
}
