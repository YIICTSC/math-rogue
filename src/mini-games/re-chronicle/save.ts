export const CHRONICLE_SAVE_KEY = 'learning-rogue:re-chronicle:v1';
export type RoomId = 'hall' | 'court';
export type ChronicleProgress = {
  room: RoomId;
  cleared: boolean;
  leap: boolean;
  recovered: boolean;
  studied: boolean;
};

export const newChronicleProgress = (): ChronicleProgress => ({
  room: 'hall', cleared: false, leap: false, recovered: false, studied: false,
});

export function readChronicleSave(): ChronicleProgress | null {
  try {
    const raw = localStorage.getItem(CHRONICLE_SAVE_KEY);
    if (!raw) return null;
    const save = JSON.parse(raw);
    if (save?.version !== 1 || !['hall', 'court'].includes(save.room)) return null;
    if (['cleared', 'leap', 'recovered', 'studied'].some(flag => typeof save[flag] !== 'boolean')) return null;
    if ((save.recovered && !save.leap) || (save.leap && !save.cleared)) return null;
    const { room, cleared, leap, recovered, studied } = save;
    return { room, cleared, leap, recovered, studied };
  } catch { return null; }
}

export function writeChronicleSave(progress: ChronicleProgress): boolean {
  try {
    localStorage.setItem(CHRONICLE_SAVE_KEY, JSON.stringify({ version: 1, ...progress }));
    return true;
  } catch { return false; }
}

export function clearChronicleSave() {
  try { localStorage.removeItem(CHRONICLE_SAVE_KEY); } catch { /* Storage may be unavailable. */ }
}
