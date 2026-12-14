import type { AssignmentPayload } from '../types';

export const isAssignmentDeadlineActive = (assignment: AssignmentPayload | null | undefined) => {
    if (!assignment) return false;
    if (!assignment.dueAt) return true;
    const dueTime = new Date(assignment.dueAt).getTime();
    return Number.isNaN(dueTime) ? true : Date.now() <= dueTime;
};

export const isTypingMasteryMode = (modeKey: string) => modeKey.startsWith('TYPING_') || modeKey.startsWith('typing:');
export const webPlayLimitSeconds = (mastered: string[]) =>
    3600 + mastered.filter(modeKey => !isTypingMasteryMode(modeKey)).length * 300;

export const STORAGE_KEY_DAILY_PLAY_TIME = 'pixel_spire_daily_play_time_v1';

/**
 * ローカルの現在日付を取得する（YYYY-MM-DD）
 * toISOString() は UTC になるため使用しない
 */
export const getLocalDateString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getDailyPlayTime = (): number => {
  try {
      const today = getLocalDateString();
      const stored = localStorage.getItem(STORAGE_KEY_DAILY_PLAY_TIME);
      if (!stored) return 0;
      const data = JSON.parse(stored);
      if (data.date !== today) return 0;
      return data.seconds || 0;
  } catch { return 0; }
};

export const saveDailyPlayTime = (seconds: number) => {
  try {
    const today = getLocalDateString();
    localStorage.setItem(STORAGE_KEY_DAILY_PLAY_TIME, JSON.stringify({ date: today, seconds }));
  } catch {
    // Play-time persistence is optional and must not break the running app.
  }
};
