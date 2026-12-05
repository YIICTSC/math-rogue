import assert from 'node:assert/strict';
import {
  createChronicle, interactionAt, neutralInput, PORTRAIT_WIDTH, ROOMS,
  setChronicleView, stepChronicle, studyMemory,
} from '../src/mini-games/re-chronicle/simulation.ts';
import {
  CHRONICLE_SAVE_KEY, clearChronicleSave, newChronicleProgress, readChronicleSave, writeChronicleSave,
} from '../src/mini-games/re-chronicle/save.ts';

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

walkTo(ROOMS.hall.portal.x);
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
walkTo(ROOMS.court.portal.x);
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

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
});
assert.equal(writeChronicleSave(game.progress), true);
assert.deepEqual(readChronicleSave(), game.progress);
storage.set(CHRONICLE_SAVE_KEY, JSON.stringify({ version: 1, ...game.progress, leap: false }));
assert.equal(readChronicleSave(), null);
clearChronicleSave();
assert.equal(storage.size, 0);
console.log('PASS RE:CHRONICLE exploration, combat, Echo Leap gate, portrait camera, optional study and save.');
