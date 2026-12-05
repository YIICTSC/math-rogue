export const CHRONICLE_SAVE_KEY = 'learning-rogue:re-chronicle:v1';
export const ROOM_IDS = ['hall', 'court', 'basement', 'cavern', 'tree', 'library'] as const;
export type RoomId = typeof ROOM_IDS[number];
export type HeroId = 'ronin' | 'akari';
export const ALL_RELAYS = 0b11;
export const ROUTE_IDS = ['academy', 'hatch', 'sluice', 'drain', 'prism', 'roots', 'archive', 'index'] as const;
export type RouteId = typeof ROUTE_IDS[number];

export const roomBit = (room: RoomId) => 1 << ROOM_IDS.indexOf(room);
export const routeBit = (route: RouteId) => 1 << ROUTE_IDS.indexOf(route);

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
  prismDefeated: boolean;
  treeMemory: boolean;
  wallKick: boolean;
  archiveMemory: boolean;
  canopySeed: boolean;
  visited: number;
  discovered: number;
};

export const newChronicleProgress = (): ChronicleProgress => ({
  room: 'hall', cleared: false, leap: false, recovered: false, studied: false,
  akariJoined: false, hero: 'ronin', relays: 0, rootDefeated: false,
  prismDefeated: false, treeMemory: false, wallKick: false, archiveMemory: false, canopySeed: false, visited: roomBit('hall'), discovered: 0,
});

function validMask(value: unknown, count: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < (1 << count);
}

export function readChronicleSave(): ChronicleProgress | null {
  try {
    const raw = localStorage.getItem(CHRONICLE_SAVE_KEY);
    if (!raw) return null;
    const save = JSON.parse(raw);
    if (![1, 2, 3, 4].includes(save?.version) || !ROOM_IDS.includes(save.room)) return null;
    if (['cleared', 'leap', 'recovered', 'studied'].some(flag => typeof save[flag] !== 'boolean')) return null;
    const { room, cleared, leap, recovered, studied } = save;
    if ((recovered && !leap) || (leap && !cleared) || (room === 'basement' && !leap)) return null;
    if (save.version < 4 && room === 'library') return null;
    if (save.version < 3 && (room === 'cavern' || room === 'tree')) return null;
    const oldSawCourt = cleared || room === 'court' || room === 'basement';
    const base = {
      ...newChronicleProgress(), room, cleared, leap, recovered, studied,
      visited: roomBit('hall') | roomBit(room) | (oldSawCourt ? roomBit('court') : 0),
      discovered: oldSawCourt ? routeBit('academy') : 0,
    };
    if (save.version === 1) return room === 'basement' ? null : base;

    const { akariJoined, hero, relays, rootDefeated } = save;
    if (typeof akariJoined !== 'boolean' || typeof rootDefeated !== 'boolean') return null;
    if (hero !== 'ronin' && hero !== 'akari') return null;
    if (!validMask(relays, 2)) return null;
    if ((!leap && (akariJoined || rootDefeated)) || (!akariJoined && (hero === 'akari' || relays > 0))) return null;
    const party = { ...base, akariJoined, hero, relays, rootDefeated };
    if (save.version === 2) {
      if (room === 'basement' || akariJoined || rootDefeated) {
        party.visited |= roomBit('basement');
        party.discovered |= routeBit('hatch');
      }
      if (relays === ALL_RELAYS) party.discovered |= routeBit('sluice');
      return party;
    }

    const { prismDefeated, treeMemory, visited, discovered } = save;
    if (typeof prismDefeated !== 'boolean' || typeof treeMemory !== 'boolean') return null;
    if (!validMask(visited, ROOM_IDS.length) || !validMask(discovered, ROUTE_IDS.length)) return null;
    if (!(visited & roomBit(room)) || !(visited & roomBit('hall'))) return null;
    if ((room === 'cavern' || (visited & roomBit('cavern')) || prismDefeated) && relays !== ALL_RELAYS) return null;
    if ((room === 'tree' || (visited & roomBit('tree')) || treeMemory) && !prismDefeated) return null;
    const explored = { ...party, prismDefeated, treeMemory, visited, discovered };
    if (save.version === 3) {
      return (visited & roomBit('library')) || (discovered & (routeBit('archive') | routeBit('index'))) ? null : explored;
    }
    const { wallKick, archiveMemory, canopySeed } = save;
    if ([wallKick, archiveMemory, canopySeed].some(flag => typeof flag !== 'boolean')) return null;
    if ((room === 'library' || (visited & roomBit('library')) || wallKick) && !treeMemory) return null;
    if ((archiveMemory || canopySeed) && !wallKick) return null;
    return { ...explored, wallKick, archiveMemory, canopySeed };
  } catch { return null; }
}

export function writeChronicleSave(progress: ChronicleProgress): boolean {
  try {
    localStorage.setItem(CHRONICLE_SAVE_KEY, JSON.stringify({ version: 4, ...progress }));
    return true;
  } catch { return false; }
}

export function clearChronicleSave() {
  try { localStorage.removeItem(CHRONICLE_SAVE_KEY); } catch { /* Storage may be unavailable. */ }
}
