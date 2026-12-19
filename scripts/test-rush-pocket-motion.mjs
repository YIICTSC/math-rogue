import assert from 'node:assert/strict';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: [
      "export * from './src/mini-games/after-school-rush/engine'",
      "export * from './src/mini-games/after-school-rush/catalog'",
      "export * from './src/mini-games/after-school-rush/controls'",
      "export * from './src/mini-games/after-school-rush/pocket/motion'",
      "export * from './src/mini-games/arduboy/arduboyCatalog'",
    ].join(';'),
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: 'node', format: 'esm',
});
const E = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const { POCKET_MOTION_ROUNDS, controlsFor, control, pause, start, step, readyDuration, feedbackDuration } = E;
const [bell, flight] = POCKET_MOTION_ROUNDS.map(x => x.entry);
const at = (s, logical) => s.since + logical / s.round.speed;
const frame = (s, logical = (s.now - s.since) * s.round.speed) =>
  s.round.entry.game.mechanic.display(s.round.state, { now: logical, before: logical, dt: 0 });
const advance = (s, logical) => step(s, at(s, logical));
const input = (s, logical, i, touch) => touch ? step(s, at(s, logical), { index: i }) : control(s, at(s, logical), i ? 'b' : 'a');

function begin(entry, seed, level = 0) {
  const ready = start({ kind: 'practice', entry }, 0, seed);
  const play = step(ready, readyDuration(ready));
  assert.equal(play.tag, 'play');
  // Match actual Rush's tier-resolved initialization and wall-clock rate.
  return { ...play, round: { ...play.round, speed: 1 + level * .1, duration: entry.game.seconds * 1000,
    state: entry.game.mechanic.initialFor(seed, level) } };
}
function won(s, deadline) {
  assert.equal(s.tag, 'feedback');
  assert.equal(s.outcome, 'clear');
  assert.equal(s.run.wins, 1);
  assert.equal(s.run.misses, 0);
  assert(s.run.score > 0);
  assert(s.resolvedAt <= deadline);
  assert.equal(control(s, s.now, 'a').run.score, s.run.score);
  assert.equal(step(s, s.now + feedbackDuration(s) + 1).tag, 'results');
}

assert.deepEqual(POCKET_MOTION_ROUNDS.map(x => [x.entry.key, x.category]),
  [['music/pocket-belltide', 'timing'], ['roof/pocket-skyparcel', 'planning']]);
assert.equal(controlsFor(bell).scheme, 'single');
assert.equal(controlsFor(flight).scheme, 'dual');
for (const { entry } of POCKET_MOTION_ROUNDS) {
  assert.equal(E.THEMES[entry.chapter].id, entry.key.split('/')[0]);
  assert(E.CATALOG.every(x => x.key !== entry.key && x.game.id !== entry.game.id));
  assert(entry.game.title.every(Boolean) && entry.game.cue.every(Boolean));
}
assert(E.ARDUBOY_CATALOG.some(x => x.title === 'DanceRow' && x.categoryId === '3'));
assert(E.ARDUBOY_CATALOG.some(x => x.title === 'Mystic Balloon' && x.categoryId === '6'));

const beat = 1180;
for (let seed = 0; seed < 16; seed++) for (let tier = 0; tier < 5; tier++) for (const touch of [true, false]) {
  let s = begin(bell, seed, tier), bells = 0, rests = 0;
  for (let slot = 0; slot < 6; slot++) {
    s = advance(s, slot * beat + .1);
    assert.equal(s.tag, 'play');
    const cue = frame(s).props[1];
    if (cue.text[1].includes('REST')) {
      assert.equal(frame(s).zone, undefined);
      rests++;
    } else {
      assert(cue.text[1].includes('BELL'));
      const [lo, hi] = frame(s).zone;
      const when = (slot + (lo + hi) / 2) * beat;
      s = input(s, when, 0, touch);
      assert.equal(s.tag, 'play');
      assert.equal(frame(s).buttons[0].disabled, true);
      const repeated = input(s, when + 20, 0, touch);
      assert.deepEqual(repeated.round.action, s.round.action, 'one scoring edge per bell');
      bells++;
    }
  }
  assert.equal(bells, 4);
  assert.equal(rests, 2);
  won(advance(s, beat * 6 + 1), 7200);
}
assert.equal(input(begin(bell, 0), 100, 0, true).outcome, 'mistake', 'early bell is not a valid hit');
assert.equal(advance(begin(bell, 0), beat * 2).outcome, 'mistake', 'a coarse frame cannot skip a missed beat');
let quiet = input(begin(bell, 0), beat * .8, 0, true);
quiet = advance(quiet, beat + 1);
assert(quiet.round.entry.game.mechanic.display(quiet.round.state, { now: beat + 1, before: beat, dt: 1 }).note[1].includes('REST'));
assert.equal(input(quiet, beat * 1.8, 0, false).outcome, 'mistake', 'pressing on a rest fails');
let frozen = pause(advance(begin(bell, 0), 550), 2050);
assert.equal(step(frozen, 22050), frozen);
frozen = pause(frozen, 22050);
assert.equal(input(frozen, beat * .8, 0, false).tag, 'play', 'wall clock paused without moving the pattern');

const legMs = 2320;
let movedCount = 0;
for (let seed = 0; seed < 32; seed++) for (let tier = 0; tier < 5; tier++) for (const touch of [true, false]) {
  let s = begin(flight, seed, tier), nudges = 0;
  for (let leg = 0; leg < 3; leg++) {
    const target = (leg + 1) * legMs;
    s = advance(s, leg * legMs + .2);
    assert.equal(s.tag, 'play');
    const cue = frame(s).props[0].text[1];
    assert(leg < 2 ? cue.endsWith('GATE') : cue === 'ROOFTOP LANDING');
    for (let now = target - 1180; now < target - 350; now += 230) {
      const { marker, zone: [lo, hi] } = frame(s, target);
      if (marker >= lo + .03 && marker <= hi - .03) break;
      s = input(s, now, marker < (lo + hi) / 2 ? 0 : 1, touch);
      assert.equal(s.tag, 'play');
      nudges++;
    }
    s = advance(s, target + 1);
    if (leg < 2) assert.equal(s.tag, 'play', 'correct altitude crossed an entire gate');
  }
  won(s, 7000);
  assert(nudges > 0 && nudges <= 8);
  movedCount += nudges;
  assert.equal(advance(begin(flight, seed, tier), 6970).outcome, 'mistake', 'idle travel cannot clear all gates');
}
assert(movedCount > 320);
let flightTap = begin(flight, 0);
flightTap = input(flightTap, 600, 0, true);
const old = flightTap.round.action;
flightTap = input(flightTap, 650, 0, true);
assert.deepEqual(old, flightTap.round.action, 'rapid repeated nudge is ignored');
assert.equal(advance(flightTap, 2321).outcome, 'mistake', 'wrong height at the first crossing fails');
let noEarlyLand = begin(flight, 0);
noEarlyLand = input(noEarlyLand, 600, 1, false);
assert.equal(noEarlyLand.tag, 'play', 'landing cannot score early just by setting a low height');

// Old story/learning flow is exercised without registering a candidate as a story round.
for (let chapter = 0; chapter < 10; chapter++) {
  const opening = start({ kind: 'story', chapter }, 0, 17);
  assert.equal(opening.run.deck.length, E.CHAPTER_ROUNDS - 1);
  assert(opening.run.deck.at(-1).game.boss);
  assert(!opening.run.deck.some(x => x.key === bell.key || x.key === flight.key));
}
let originalRush = start({ kind: 'rush' }, 0, 123);
assert.equal(originalRush.round.entry.game.action.family, 'run', 'new player keeps beginner run');
originalRush = { ...originalRush, tag: 'feedback', outcome: 'clear', run: { ...originalRush.run, number: 8, wins: 8, score: 120 } };
const study = step(originalRush, feedbackDuration(originalRush) + 1);
assert.equal(study.tag, 'study');
const resumed = E.resumeAfterStudy(study, 4500);
assert.equal(resumed.run.number, 9);
assert.equal(resumed.run.score, 120);
console.log('PASS: 2 Pocket references in the real catalog; 160 bell and 320 flight clears over 5 speed tiers via actual tap/A/B, mistimed actions, pause, 10 story decks and learning break.');
