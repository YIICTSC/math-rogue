export const MODE_CORRECT_COUNTS_KEY = 'pixel_spire_mode_correct_counts_v1';
const STORAGE_KEY = 'pixel_spire_unit_rotation_v1';
export const UNIT_REPEAT_THRESHOLD = 200;
export const OTHER_UNIT_THRESHOLD = 100;
export type UnitCorrectCounts = Record<string, number>;
type Cycle = { allowedUntil: number; snapshot?: UnitCorrectCounts };
export type UnitRotation = Record<string, Cycle>;

export const countForUnit = (counts: UnitCorrectCounts, mode: string) =>
  Object.hasOwn(counts, mode) && Number.isSafeInteger(counts[mode]) ? Math.max(0, counts[mode]) : 0;

export function normalizeUnitCorrectCounts(value: unknown): UnitCorrectCounts {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([mode, count]) =>
    /^[A-Z0-9_]{1,96}$/.test(mode) && Number.isSafeInteger(count) && count >= 0));
}

export function readLegacyUnitCorrectCounts(): UnitCorrectCounts {
  try { return normalizeUnitCorrectCounts(JSON.parse(localStorage.getItem(MODE_CORRECT_COUNTS_KEY) || '{}')); }
  catch { return {}; }
}

export function configuredUnitGrade(profileGrade: string): number | undefined {
  const grade = profileGrade.trim();
  const elementary = /^(?:小学([1-6])年生|Grade ([1-8]))$/i.exec(grade);
  if (elementary) return Number(elementary[1] || elementary[2]);
  const middle = /^中学([1-3])年生$/.exec(grade);
  return middle ? 6 + Number(middle[1]) : undefined;
}

const QUICK_MATH_GRADES = new Map([
  ['ADD_1DIGIT', 1], ['ADD_1DIGIT_CARRY', 1], ['SUB_1DIGIT', 1], ['SUB_1DIGIT_BORROW', 1],
  ['ADDITION', 2], ['SUBTRACTION', 2], ['MULTIPLICATION', 2], ['DIVISION', 3],
]);

export function inferredUnitGrade(mode: string): number | undefined {
  const match = /^(?:(?:MATH|KOKUGO|ENGLISH|NATIVE_[A-Z]+)_G|(?:SCIENCE|SOCIAL|LIFE|KANJI)_)([1-9])(?:_|$)/.exec(mode);
  return match ? Number(match[1]) : QUICK_MATH_GRADES.get(mode);
}

/** Start a review break at 200. Another single unit needs 100 new correct answers.
 *  On return, allow a fresh 200-answer block, not an immediate relock. */
export function checkUnitRotation(
  state: UnitRotation, counts: UnitCorrectCounts, mode: string, exempt: boolean,
): { state: UnitRotation; remaining: number } {
  if (exempt || !mode || mode === 'ASSIGNMENT_CUSTOM') return { state, remaining: 0 };
  const cycle = Object.hasOwn(state, mode) ? state[mode] : { allowedUntil: UNIT_REPEAT_THRESHOLD };
  const correct = countForUnit(counts, mode);
  if (correct < cycle.allowedUntil) return { state, remaining: 0 };
  if (!cycle.snapshot) {
    return {
      state: { ...state, [mode]: { ...cycle, snapshot: { ...counts } } },
      remaining: OTHER_UNIT_THRESHOLD,
    };
  }
  const best = Object.keys(counts).reduce((best, key) =>
    key === mode || key === 'ASSIGNMENT_CUSTOM' ? best
      : Math.max(best, countForUnit(counts, key) - countForUnit(cycle.snapshot!, key)), 0);
  if (best < OTHER_UNIT_THRESHOLD) return { state, remaining: OTHER_UNIT_THRESHOLD - best };
  return { state: { ...state, [mode]: { allowedUntil: correct + UNIT_REPEAT_THRESHOLD } }, remaining: 0 };
}

export function readUnitRotation(): UnitRotation {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, Cycle] => {
      const cycle = entry[1] as Cycle | null;
      return cycle && Number.isSafeInteger(cycle.allowedUntil) && cycle.allowedUntil >= UNIT_REPEAT_THRESHOLD
        && (cycle.snapshot === undefined || (cycle.snapshot && typeof cycle.snapshot === 'object' && !Array.isArray(cycle.snapshot)));
    }));
  } catch { return {}; }
}
export function writeUnitRotation(state: UnitRotation) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* The active screen still retains its state. */ }
}
