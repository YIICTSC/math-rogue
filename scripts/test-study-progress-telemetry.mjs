import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const telemetry = readFileSync(new URL('../src/study-progress/progressTelemetry.ts', import.meta.url), 'utf8');
const bundle = await build({
  stdin: { contents: telemetry, loader: 'ts', resolveDir: fileURLToPath(new URL('../src/study-progress/', import.meta.url)) },
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const { bindStudyProgressTelemetry: bind, recordStudyProgressAnswer: answer, recordStudyProgressStage: stage, studyProgressUnitLabel, STUDY_PROGRESS_NOT_STARTED } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
assert.equal(STUDY_PROGRESS_NOT_STARTED, '未着手');
assert.equal(studyProgressUnitLabel(''), '学習問題');
assert.equal(studyProgressUnitLabel('ASSIGNMENT_CUSTOM'), 'オリジナル問題');
assert.notEqual(studyProgressUnitLabel('SCIENCE_3_1'), '学習問題');
const events = [];
const record = { assignmentId: 'a', mode: 'MULTIPLICATION', correct: true, question: 'private text', selectedAnswer: 'private answer', unitName: 'untrusted title', problemKey: 'problem-1', pointReceipt: 'receipt-1', elapsedMs: 10, answeredAt: '2026-12-18T00:00:00Z' };
answer(record);
assert.equal(events.length, 0);
const close = bind('a', { correct: 3, gameProgress: 20 }, summary => events.push(summary));
answer({ ...record, assignmentId: 'unrelated' });
answer({ ...record, assignmentId: undefined });
stage('unrelated', 70);
assert.equal(events.length, 0);
answer(record);
assert.deepEqual(events.at(-1), { unit: 'かけ算九九', correct: 4, gameProgress: 20 });
answer(record);
answer({ ...record, isRetry: true, retryOfProblemKey: 'problem-1', pointReceipt: 'receipt-2' });
assert.equal(events.length, 1);
answer({ ...record, problemKey: 'problem-2', pointReceipt: 'receipt-3', correct: false });
answer({ ...record, problemKey: 'problem-2', retryOfProblemKey: 'problem-2', isRetry: true, pointReceipt: 'receipt-4' });
assert.equal(events.at(-1).correct, 5);
const custom = { ...record, mode: 'ASSIGNMENT_CUSTOM', problemId: 'custom-1', pointReceipt: undefined };
answer(custom);
answer(custom);
assert.deepEqual(events.at(-1), { unit: 'オリジナル問題', correct: 6, gameProgress: 20 });
answer({ ...record, mode: 'private token', correct: false, pointReceipt: undefined });
assert.equal(events.at(-1).unit, '学習問題');
stage('a', 45.9);
stage('a', 30);
stage('a', NaN);
assert.equal(events.at(-1).gameProgress, 45);
stage('a', 170);
assert.equal(events.at(-1).gameProgress, 100);
const replacementClose = bind('a', { correct: 0, gameProgress: 0 }, summary => events.push(summary));
close();
answer({ ...record, problemKey: 'problem-3', pointReceipt: 'receipt-5' });
assert.equal(events.at(-1).correct, 7);
assert.equal(events.at(-1).gameProgress, 100);
replacementClose();
const stopped = events.length;
answer({ ...record, pointReceipt: 'receipt-6' });
stage('a', 60);
assert.equal(events.length, stopped);
const throwsOnUpdate = bind('a', { correct: 0, gameProgress: 0 }, () => { throw new Error('offline'); });
assert.doesNotThrow(() => answer(record));
throwsOnUpdate();
console.log('study-progress: assignment scope, aggregate privacy, retry/receipt, stage and teardown passed');
