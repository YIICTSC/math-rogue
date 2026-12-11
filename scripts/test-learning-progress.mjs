import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  stdin: {
    contents: "export * from './src/point-exchange/store'; export * from './src/point-exchange/answerReceipt'; export * from './src/utils/unitRotation';",
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', define: { 'import.meta.env': '{}' },
});
const E = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
const values = new Map();
globalThis.localStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
};
globalThis.window = new EventTarget();
const actualCrypto = globalThis.crypto;
Object.defineProperty(globalThis, 'crypto', {
  configurable: true, value: { getRandomValues: actualCrypto.getRandomValues.bind(actualCrypto) },
});
const insecure = Array.from({length: 32}, () => E.createAnswerReceipt());
assert.equal(new Set(insecure).size, insecure.length, 'Non-secure origins still create distinct question receipts');
Object.defineProperty(globalThis, 'crypto', {configurable: true, value: undefined});
assert.notEqual(E.createAnswerReceipt(), E.createAnswerReceipt(), 'Older WebViews still create distinct question receipts');
Object.defineProperty(globalThis, 'crypto', {configurable: true, value: actualCrypto});
const A = 'ADD_1DIGIT', B = 'MATH_G2_U02', C = 'KANJI_2';
values.set(E.MODE_CORRECT_COUNTS_KEY, JSON.stringify({ [A]: 199, [B]: 120, [C]: 0 }));
assert.equal(E.readPoints().unitCorrectCounts[A], 199, 'Existing learning progress is kept');
const event = { correct: true, mode: A, pointReceipt: insecure[0] };
assert.equal(await E.awardAnswer({ ...event, correct: false }), false);
assert.deepEqual(await Promise.all([E.awardAnswer(event), E.awardAnswer(event)]), [true, false]);
const counts = E.readPoints().unitCorrectCounts;
assert.equal(counts[A], 200);
assert.equal(E.readPoints().earned, 1);
assert.equal(E.checkUnitRotation({}, {[A]:199}, A, false).remaining, 0);
assert.equal(E.checkUnitRotation({}, counts, A, true).remaining, 0, 'Configured-grade work has no break');
const lock = E.checkUnitRotation({}, counts, A, false);
assert.equal(lock.remaining, 100);
E.writeUnitRotation(lock.state);
assert.deepEqual(E.readUnitRotation(), lock.state, 'Break survives reload');
assert.equal(E.checkUnitRotation(lock.state, {[A]:300,[B]:170,[C]:50}, A, false).remaining, 50,
  'Progress is in one other unit; old answers and the locked unit do not count');
assert.equal(E.checkUnitRotation(lock.state, {...counts, [B]:219}, A, false).remaining, 1);
const reopen = E.checkUnitRotation(lock.state, {...counts, [B]:220}, A, false);
assert.equal(reopen.remaining, 0);
assert.equal(E.checkUnitRotation(reopen.state, {[A]:399,[B]:220}, A, false).remaining, 0);
assert.equal(E.checkUnitRotation(reopen.state, {[A]:400,[B]:220}, A, false).remaining, 100);
assert.equal(E.configuredUnitGrade('小学1年生'), E.inferredUnitGrade(A));
assert.equal(E.configuredUnitGrade('中学1年生'), E.inferredUnitGrade('MATH_G7_U01'));
assert.equal(E.configuredUnitGrade('Grade 5'), E.inferredUnitGrade('NATIVE_SCIENCE_G5_U01'));
console.log('PASS: insecure receipt, exactly-once credit, preserved progress, 199/200 threshold, 99/100 reopening, re-lock, and configured-grade exemption.');
