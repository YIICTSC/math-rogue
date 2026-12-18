import { SUBJECT_CATEGORIES } from '../subjectConfig';
import { ENGLISH_GRADE_UNITS } from '../englishUnitConfig';
import { NATIVE_ENGLISH_GRADE_UNITS } from '../nativeEnglishUnitConfig';
import { SCIENCE_GRADE_UNITS } from '../scienceUnitConfig';
import { SOCIAL_GRADE_UNITS } from '../socialUnitConfig';
import type { AssignmentAnswerRecord } from '../types';

export type StudyProgressSummary = { unit: string; correct: number; gameProgress: number };
type ProgressBaseline = Omit<StudyProgressSummary, 'unit'>;
type Binding = {
  assignmentId: string;
  summary: StudyProgressSummary;
  publish: (summary: StudyProgressSummary) => void;
  receipts: Set<string>;
  correctKeys: Set<string>;
};

const labels = new Map<string, string>();
for (const category of SUBJECT_CATEGORIES) {
  for (const subMode of category.subModes) {
    if (!labels.has(subMode.mode)) labels.set(subMode.mode, subMode.name);
  }
}

for (const unit of [
  ...Object.values(ENGLISH_GRADE_UNITS).flat(),
  ...Object.values(NATIVE_ENGLISH_GRADE_UNITS).flatMap(grades => Object.values(grades).flat()),
  ...Object.values(SCIENCE_GRADE_UNITS).flat(),
  ...Object.values(SOCIAL_GRADE_UNITS).flat(),
]) {
  if (!labels.has(unit.mode)) labels.set(unit.mode, unit.name);
}

export const STUDY_PROGRESS_NOT_STARTED = '未着手';
let active: Binding | undefined;

function count(value: number, limit: number): number {
  return Number.isFinite(value) ? Math.min(limit, Math.max(0, Math.floor(value))) : 0;
}

function remember(set: Set<string>, value: string) {
  set.add(value);
  if (set.size > 4096) set.delete(set.values().next().value!);
}

export function studyProgressUnitLabel(mode: string): string {
  return mode === 'ASSIGNMENT_CUSTOM' ? 'オリジナル問題' : (labels.get(mode) || '学習問題').slice(0, 40);
}

function update(binding: Binding, summary: StudyProgressSummary) {
  if (active !== binding) return;
  if (binding.summary.unit === summary.unit && binding.summary.correct === summary.correct
    && binding.summary.gameProgress === summary.gameProgress) return;
  binding.summary = summary;
  try {
    binding.publish({ ...summary });
  } catch {
    // A dashboard callback must not interfere with answering or saving in the game.
  }
}

export function bindStudyProgressTelemetry(
  assignmentId: string,
  baseline: ProgressBaseline,
  publish: (summary: StudyProgressSummary) => void,
): () => void {
  if (!assignmentId) return () => {};
  const previous = active?.assignmentId === assignmentId ? active : undefined;
  const binding: Binding = {
    assignmentId,
    summary: {
      unit: previous?.summary.unit || STUDY_PROGRESS_NOT_STARTED,
      correct: Math.max(count(baseline.correct, 9999), previous?.summary.correct ?? 0),
      gameProgress: Math.max(count(baseline.gameProgress, 100), previous?.summary.gameProgress ?? 0),
    },
    publish,
    receipts: previous?.receipts || new Set(),
    correctKeys: previous?.correctKeys || new Set(),
  };
  active = binding;
  return () => { if (active === binding) active = undefined; };
}

export function recordStudyProgressAnswer(record: AssignmentAnswerRecord) {
  const binding = active;
  if (!binding || record.assignmentId !== binding.assignmentId) return;
  if (record.pointReceipt && binding.receipts.has(record.pointReceipt)) return;
  if (record.pointReceipt) remember(binding.receipts, record.pointReceipt);

  const key = record.mode === 'ASSIGNMENT_CUSTOM' ? record.problemId
    : record.isRetry ? (record.retryOfProblemKey || record.problemKey) : record.problemKey;
  const uniqueKey = key ? JSON.stringify([record.mode, key]) : undefined;
  const isRepeated = !!uniqueKey && binding.correctKeys.has(uniqueKey);
  // Regular recurring questions can count again. Retried already-correct questions and
  // previously solved custom problem IDs must not add a second dashboard point.
  const increments = record.correct && (!(record.isRetry || record.mode === 'ASSIGNMENT_CUSTOM') || !isRepeated);
  if (record.correct && uniqueKey) remember(binding.correctKeys, uniqueKey);
  update(binding, {
    unit: studyProgressUnitLabel(record.mode),
    correct: count(binding.summary.correct + (increments ? 1 : 0), 9999),
    gameProgress: binding.summary.gameProgress,
  });
}

export function recordStudyProgressStage(assignmentId: string, stage: number) {
  const binding = active;
  if (!binding || binding.assignmentId !== assignmentId) return;
  update(binding, { ...binding.summary, gameProgress: Math.max(binding.summary.gameProgress, count(stage, 100)) });
}
