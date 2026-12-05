import assert from 'node:assert/strict';
import {
  createChronicle, interactionAt, neutralInput, PORTRAIT_WIDTH, ROOMS,
  setChronicleView, stepChronicle, studyMemory,
} from '../src/mini-games/re-chronicle/simulation.ts';
import {
  ALL_RELAYS, CHRONICLE_SAVE_KEY, clearChronicleSave, newChronicleProgress, readChronicleSave, writeChronicleSave,
} from '../src/mini-games/re-chronicle/save.ts';
import { AKARI_MEETING, BASEMENT_GATE, STAR_RELAYS, canUsePassage } from '../src/mini-games/re-chronicle/world.ts';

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
studyMemory(game);
assert.equal(game.progress.studied, true);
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

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
});
assert.equal(writeChronicleSave(game.progress), true);
assert.deepEqual(readChronicleSave(), game.progress);
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({version:1,room:'court',cleared:true,leap:true,recovered:false,studied:true}));
assert.deepEqual(readChronicleSave(),{...newChronicleProgress(),room:'court',cleared:true,leap:true,studied:true});
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({ version: 2, ...game.progress, leap: false }));
assert.equal(readChronicleSave(), null);
clearChronicleSave();
assert.equal(storage.size, 0);
console.log('PASS RE:CHRONICLE academy and undercroft traversal, Akari and ranged combat, lanterns, bidirectional shortcut, portrait camera, and v1/v2 saves.');
