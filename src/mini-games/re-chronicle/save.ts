export const CHRONICLE_SAVE_KEY = 'learning-rogue:re-chronicle:v1';
export const ROOM_IDS = ['hall', 'court', 'basement'] as const;
export type RoomId = typeof ROOM_IDS[number];
export type HeroId = 'ronin' | 'akari';
export const ALL_RELAYS = 0b11;

export type ChronicleProgress = {
  room: RoomId;
  cleared: boolean;
  leap: boolean;
  recovered: boolean;
  studied: boolean;
  akariJoined: boolean;
  hero: HeroId;
  relays: number;
  rootDefeated: boolean;
};

export const newChronicleProgress = (): ChronicleProgress => ({
  room: 'hall', cleared: false, leap: false, recovered: false, studied: false,
  akariJoined: false, hero: 'ronin', relays: 0, rootDefeated: false,
});

export function readChronicleSave(): ChronicleProgress | null {
  try {
    const raw = localStorage.getItem(CHRONICLE_SAVE_KEY);
    if (!raw) return null;
    const save = JSON.parse(raw);
    if (![1, 2].includes(save?.version) || !ROOM_IDS.includes(save.room)) return null;
    if (['cleared', 'leap', 'recovered', 'studied'].some(flag => typeof save[flag] !== 'boolean')) return null;
    const { room, cleared, leap, recovered, studied } = save;
    if ((recovered && !leap) || (leap && !cleared) || (room === 'basement' && !leap)) return null;
    const base = { ...newChronicleProgress(), room, cleared, leap, recovered, studied };
    if (save.version === 1) return room === 'basement' ? null : base;

    const { akariJoined, hero, relays, rootDefeated } = save;
    if (typeof akariJoined !== 'boolean' || typeof rootDefeated !== 'boolean') return null;
    if (hero !== 'ronin' && hero !== 'akari') return null;
    if (!Number.isInteger(relays) || relays < 0 || relays > ALL_RELAYS) return null;
    if ((!leap && (akariJoined || rootDefeated)) || (!akariJoined && (hero === 'akari' || relays > 0))) return null;
    return { ...base, akariJoined, hero, relays, rootDefeated };
  } catch { return null; }
}

export function writeChronicleSave(progress: ChronicleProgress): boolean {
  try {
    localStorage.setItem(CHRONICLE_SAVE_KEY, JSON.stringify({ version: 2, ...progress }));
    return true;
  } catch { return false; }
}

export function clearChronicleSave() {
  try { localStorage.removeItem(CHRONICLE_SAVE_KEY); } catch { /* Storage may be unavailable. */ }
}
