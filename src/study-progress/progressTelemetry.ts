import { ATLAS_CATEGORIES } from '../data/atlasCatalog';
import { SUBJECT_CATEGORIES } from '../subjectConfig';
import { ENGLISH_GRADE_UNITS } from '../englishUnitConfig';
import { NATIVE_ENGLISH_GRADE_UNITS } from '../nativeEnglishUnitConfig';
import { SCIENCE_GRADE_UNITS } from '../scienceUnitConfig';
import { SOCIAL_GRADE_UNITS } from '../socialUnitConfig';
import type { AssignmentAnswerRecord } from '../types';
import { KOKUGO_GRADE_UNITS, MATH_GRADE_UNITS, PROFESSIONAL_CATEGORIES, UPPER_PROBLEM_CATEGORIES } from '../data/studyUnitCatalog';

export type StudyProgressSummary = { unit: string; correct: number; gameProgress: number };
type ProgressBaseline = Omit<StudyProgressSummary, 'unit'> & {unit?:string};
type Binding = {
  roomCode: string;
  summary: StudyProgressSummary;
  publish: (summary: StudyProgressSummary) => void;
  receipts: Set<string>;
  correctKeys: Set<string>;
};

const labels = new Map<string, string>();
for (const category of [...SUBJECT_CATEGORIES,...UPPER_PROBLEM_CATEGORIES,...PROFESSIONAL_CATEGORIES,...ATLAS_CATEGORIES]) {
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

for(const unit of [...Object.values(KOKUGO_GRADE_UNITS).flat(),...Object.values(MATH_GRADE_UNITS).flat()]){
  for(const mode of unit.modes??(unit.mode?[unit.mode]:[]))if(!labels.has(mode))labels.set(mode,unit.name);
}

export const STUDY_PROGRESS_NOT_STARTED = '未着手';
const allowedLabels=new Set([...labels.values()].map(name=>name.slice(0,40)));
allowedLabels.add('オリジナル問題');
allowedLabels.add('学習問題');
allowedLabels.add(STUDY_PROGRESS_NOT_STARTED);
export function isStudyProgressUnitLabel(value:unknown):value is string{
  return typeof value==='string'&&allowedLabels.has(value);
}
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
  roomCode: string,
  baseline: ProgressBaseline,
  publish: (summary: StudyProgressSummary) => void,
): () => void {
  if (!roomCode) return () => {};
  const previous = active?.roomCode === roomCode ? active : undefined;
  const binding: Binding = {
    roomCode,
    summary: {
      unit: previous?.summary.unit || (isStudyProgressUnitLabel(baseline.unit)?baseline.unit:STUDY_PROGRESS_NOT_STARTED),
      correct: Math.max(count(baseline.correct, 9999), previous?.summary.correct ?? 0),
      gameProgress: Math.max(count(baseline.gameProgress, 100), previous?.summary.gameProgress ?? 0),
    },
    publish,
    receipts: previous?.receipts || new Set(),
    correctKeys: previous?.correctKeys || new Set(),
  };
  active = binding;
  try{binding.publish({...binding.summary});}catch{/* A connection must not interrupt learning. */}
  return () => { if (active === binding) active = undefined; };
}

export function recordStudyProgressAnswer(record: AssignmentAnswerRecord) {
  const binding = active;
  if (!binding) return;
  if (record.pointReceipt && binding.receipts.has(record.pointReceipt)) return;
  if (record.pointReceipt) remember(binding.receipts, record.pointReceipt);

  const key = record.mode === 'ASSIGNMENT_CUSTOM' ? record.problemId
    : record.isRetry ? (record.retryOfProblemKey || record.problemKey) : record.problemKey;
  const uniqueKey = key ? JSON.stringify([record.mode, key]) : undefined;
  const isRepeated = !!uniqueKey && binding.correctKeys.has(uniqueKey);
  // A new attempt can count after the class goal, including on custom questions.
  // A repeated receipt, or a review of a previously correct question, cannot.
  const suppressRepeat=record.isRetry||(record.mode==='ASSIGNMENT_CUSTOM'&&!record.pointReceipt);
  const increments=record.correct&&(!suppressRepeat||!isRepeated);
  if (record.correct && uniqueKey) remember(binding.correctKeys, uniqueKey);
  update(binding, {
    unit: studyProgressUnitLabel(record.mode),
    correct: count(binding.summary.correct + (increments ? 1 : 0), 9999),
    gameProgress: binding.summary.gameProgress,
  });
}

export function recordStudyProgressUnit(mode:string) {
  const binding=active;
  if(binding&&mode)update(binding,{...binding.summary,unit:studyProgressUnitLabel(mode)});
}

export function recordStudyProgressStage(roomCode: string, stage: number) {
  const binding = active;
  if (!binding || binding.roomCode !== roomCode) return;
  update(binding, { ...binding.summary, gameProgress: Math.max(binding.summary.gameProgress, count(stage, 100)) });
}
