import assert from 'node:assert/strict';
import {createChronicle,interactionAt,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {CHRONICLE_SAVE_KEY,newChronicleProgress,readChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {beatActive,FOLD_TUNNEL,IMPULSE_PLATE} from '../src/mini-games/re-chronicle/chronicleMobility.ts';

const progress={...newChronicleProgress(),room:'backstageFoundry',belfryMemory:true,leap:true,hero:'ronin'};
function actor(selected=progress){
 const g=createChronicle(selected,336),step=(input={})=>stepChronicle(g,{...neutralInput,...input});
 const walk=(x,max=680)=>{
  for(let i=0;i<max&&Math.abs(g.player.x-x)>4;i++)step({direction:Math.sign(x-g.player.x)});
  assert(Math.abs(g.player.x-x)<7,`walk ${x} at ${g.player.x},${g.player.y}`);
  for(let i=0;i<8;i++)step();
 };
 const up=(x,y)=>{
  step({direction:Math.sign(x-g.player.x),jump:true,heldJump:true});
  for(let f=0;f<78;f++){
   step({direction:Math.abs(x-g.player.x)>4?Math.sign(x-g.player.x):0,heldJump:f<38});
   if(Math.abs(g.player.x-x)<10&&g.player.y===y&&g.player.grounded)return;
  }
  assert.fail(`jump ${x},${y} at ${g.player.x},${g.player.y}`);
 };
 const borrow=()=>{walk(332);assert.equal(interactionAt(g),'mobilityBench');step({interact:true});assert(g.mobility.ready);};
 const longRun=(upTo=736)=>{for(let i=0;i<94&&g.player.x<upTo;i++)step({direction:1});};
 return {g,step,walk,up,borrow,longRun};
}

const old=actor();old.walk(1553);assert.equal(old.g.player.y,520);assert(!old.g.mobility.ready);
const motion=actor();motion.borrow();motion.longRun();
assert(motion.g.mobility.curtainOpen,'a real momentum run tears the curtain');
assert(motion.g.player.x>720&&motion.g.player.y===520);
for(let i=0;i<45;i++)motion.step({direction:1});
assert.equal(motion.g.player.x,FOLD_TUNNEL[0]-9,'normal actor is physically stopped by the low tunnel');
motion.step({mobility:'fold'});assert(motion.g.mobility.folded);motion.walk(847);
motion.step({mobility:'fold'});assert(motion.g.mobility.folded);assert.equal(motion.g.mobility.message,'blocked','inside the tunnel a larger actor would overlap');
motion.walk(952);motion.step({mobility:'fold'});assert(!motion.g.mobility.folded);
motion.walk(1531);motion.step({interact:true});
assert.equal(motion.g.progress.room,'papercutRun');assert(!motion.g.mobility.ready&&!motion.g.mobility.folded,'the borrowed state cannot leak into the next room');

const beat=actor();beat.borrow();beat.walk(570);
while(!beatActive(beat.g.tick+13,0))beat.step();
beat.step({jump:true,heldJump:true});
for(let i=0;i<11;i++)beat.step({heldJump:true});
assert(!beat.g.player.grounded);
beat.step({jump:true,heldJump:true});
assert.equal(beat.g.mobility.message,'beat','a timed airborne jump uses the neighboring paper note');
assert(beat.g.player.vy< -7);
beat.step({attack:true,heldJump:true});assert.equal(beat.g.mobility.message,'ring');assert(beat.g.mobility.bridge?.when>beat.g.tick);
const touchdown=beat.g.mobility.bridge.box;
beat.walk(touchdown[0]+24);
for(let i=0;i<100 && beat.g.player.y!==touchdown[1];i++)beat.step({heldJump:true});
assert.equal(beat.g.player.y,touchdown[1],'the attack has produced collision, not just a visual');

const hazards=actor();hazards.borrow();hazards.longRun(770);
hazards.walk(439);hazards.up(485,490);hazards.walk(571);hazards.up(636,452);
hazards.walk(721);hazards.up(789,414);hazards.walk(873);hazards.up(934,376);
hazards.walk(945);hazards.up(1004,359);assert.equal(hazards.g.player.y,IMPULSE_PLATE[1]);
hazards.step({mobility:'impulse'});assert.equal(hazards.g.mobility.message,'needsFold');assert(!hazards.g.mobility.plateOpen);
hazards.step({mobility:'fold'});hazards.step({mobility:'impulse'});
assert(hazards.g.mobility.plateOpen);assert(hazards.g.player.vy < -8.0);
hazards.walk(1103);for(let i=0;i<44;i++)hazards.step({heldJump:true});
assert.equal(hazards.g.player.y,378,'the raised bridge has a supporting surface');
hazards.step({mobility:'fold'});assert(!hazards.g.mobility.folded);
hazards.step({mobility:'hook'});assert(hazards.g.mobility.rope,'attach to actual fixture');
const hookStart=hazards.g.player.x;
for(let i=0;i<12;i++)hazards.step({direction:1});
assert(Math.abs(hazards.g.player.x-hookStart)>14,'hold right to swing on a real arc');
hazards.step({mobility:'hook'});assert(!hazards.g.mobility.rope);

function heatFixture(ward){
 const q=actor();q.borrow();q.walk(439);q.up(484,490);q.walk(571);q.up(634,452);q.walk(717);q.up(786,414);q.walk(873);q.up(935,376);
 q.walk(945);q.up(1004,359);q.walk(1093);for(let i=0;i<42;i++)q.step();assert.equal(q.g.player.y,414);
 if(ward){q.step({mobility:'protection'});assert.equal(q.g.mobility.ward,'heat');}
 const hp=q.g.player.hearts;q.walk(1170);for(let i=0;i<49;i++)q.step();
 assert.equal(q.g.player.hearts,ward?hp:hp-1,'protective gear distinguishes the actual hot fixture');
}
heatFixture(false);heatFixture(true);
for(const pressureGear of [false,true]){
 const q=actor();q.borrow();q.longRun(768);q.step({mobility:'fold'});q.walk(954);q.step({mobility:'fold'});
 q.walk(1225);q.up(1277,453);
 if(pressureGear){q.step({mobility:'protection'});q.step({mobility:'protection'});assert.equal(q.g.mobility.ward,'pressure');}
 else {q.step({mobility:'protection'});assert.equal(q.g.mobility.ward,'heat');}
 const hp=q.g.player.hearts;q.walk(1331);for(let i=0;i<48;i++)q.step();
 assert.equal(q.g.player.hearts,pressureGear?hp:hp-1,'pressure gear is distinct from heat gear');
}
const moth=actor();moth.borrow();
moth.walk(595);moth.step({mobility:'moth'});assert(moth.g.mobility.moth);assert(!moth.g.mobility.folded&&!moth.g.mobility.mist);
moth.step({jump:true,heldJump:true});
for(let i=0;i<125&&moth.g.player.y>267;i++)moth.step({heldJump:true});
assert(moth.g.player.y<268,'moth rides the physical updraft to a non-normal-jump height');
for(let i=0;i<18;i++)moth.step({direction:1,heldJump:true});
for(let i=0;i<56&&!moth.g.mobility.mothMark;i++)moth.step();
assert(moth.g.mobility.mothMark,'normal foot stands on the updraft-only ledge');
moth.step({mobility:'moth'});assert(!moth.g.mobility.moth&&moth.g.player.grounded);
const mist=actor();mist.borrow();mist.longRun(768);mist.step({mobility:'fold'});mist.walk(954);mist.step({mobility:'fold'});
mist.step({mobility:'protection'});mist.step({mobility:'protection'});
mist.walk(1225);mist.up(1282,453);mist.walk(1332);
for(let i=0;i<20;i++)mist.step({direction:1});
assert.equal(mist.g.player.x,1347,'ordinary form cannot pass the actual fine grille');
mist.step({mobility:'mist'});assert(mist.g.mobility.mist);
mist.step({jump:true,heldJump:true,direction:1});
for(let i=0;i<30&&mist.g.player.x<1361;i++)mist.step({direction:1,heldJump:true});
assert(mist.g.player.x>=1361&&mist.g.player.x<1377,`mist fits inside active grille, at ${mist.g.player.x},${mist.g.player.y}`);
mist.step({mobility:'mist'});assert(mist.g.mobility.mist&&mist.g.mobility.message==='blocked','mist cannot reconstitute inside a solid grille');
mist.walk(1436);
for(let i=0;i<58&&!mist.g.mobility.mistMark;i++)mist.step();
assert(mist.g.mobility.mistMark,'it reached the landing behind the grille');
mist.step({mobility:'mist'});assert(!mist.g.mobility.mist);
const tiny=actor();tiny.borrow();tiny.step({mobility:'fold'});tiny.g.player.hearts=0;tiny.step();
assert.equal(tiny.g.player.x,220);assert(!tiny.g.mobility.folded&&!tiny.g.mobility.ready,'restart safely in the normal form');

const oldRecord=JSON.stringify({version:1,room:'hall',cleared:false,leap:false,recovered:false,studied:false});
globalThis.localStorage={getItem:key=>key===CHRONICLE_SAVE_KEY?oldRecord:null};
const restored=readChronicleSave();assert(restored);
assert(!createChronicle(restored).mobility.ready);
console.log('PASS: optional craft-kit mobility, charged break, all three physical forms, safe expand and two real alternate form routes, beat/air ledges, working grapple, separate pressure/heat selection, impulse and old-save recovery.');
