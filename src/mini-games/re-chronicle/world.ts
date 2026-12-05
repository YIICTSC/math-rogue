import { ALL_RELAYS, type ChronicleProgress, type RoomId, type RouteId } from './save.ts';

export type Block = readonly [x: number, y: number, w: number, h: number];
export type Point = { x: number; y: number };
export type PassageRequirement = 'leap' | 'sluice' | 'prism' | 'roots' | 'archive' | 'index';
export type Passage = {
  link: RouteId;
  at: Point;
  to: RoomId;
  spawn: Point;
  requires?: PassageRequirement;
};
export type Room = {
  width: number;
  floor: number;
  height?: number;
  climbWalls?: readonly Block[];
  oneWayPlatforms?: readonly Block[];
  platforms: Block[];
  save: Point;
  passages: Passage[];
  memory?: Point;
};
export const BASEMENT_GATE: Block = [1076, 115, 25, 185];
export const CHRONICLE_BODY_HEIGHT = 31;
export const PRISM_GATE: Block = [1338, 0, 28, 300];
export const AKARI_MEETING: Point = { x: 284, y: 300 };
export const WALL_KICK_MEMORY = { x: 414, y: 600 };
export const CANOPY_SEED = { x: 376, y: 54 };
export const LIBRARY_ARCHIVE = { x: 1018, y: 214 };
export const STAR_RELAYS = [
  { x: 637, y: 207, bit: 1 },
  { x: 968, y: 281, bit: 2 },
] as const;

export const ROOMS: Record<RoomId, Room> = {
  hall: {
    width: 1232, floor: 300, save: { x: 132, y: 300 },
    memory: { x: 380, y: 166 },
    passages: [
      { link: 'academy', at: { x: 1168, y: 300 }, to: 'court', spawn: { x: 109, y: 300 } },
      { link: 'hatch', at: { x: 999, y: 221 }, to: 'basement', spawn: { x: 125, y: 300 }, requires: 'leap' },
      { link: 'roots', at: { x: 568, y: 300 }, to: 'tree', spawn: { x: 925, y: 300 }, requires: 'roots' },
      { link: 'index', at: { x: 827, y: 300 }, to: 'library', spawn: { x: 1091, y: 214 }, requires: 'index' },
    ],
    platforms: [[232, 254, 64, 11], [339, 166, 112, 12], [738, 252, 82, 12], [923, 221, 120, 12]],
  },
  court: {
    width: 1072, floor: 300, save: { x: 144, y: 300 },
    memory: { x: 930, y: 300 },
    passages: [
      { link: 'academy', at: { x: 68, y: 300 }, to: 'hall', spawn: { x: 1118, y: 300 } },
      { link: 'sluice', at: { x: 1017, y: 300 }, to: 'basement', spawn: { x: 1210, y: 300 }, requires: 'sluice' },
    ],
    platforms: [[228, 239, 101, 15], [393, 208, 76, 14], [877, 252, 123, 13]],
  },
  basement: {
    width: 1336, floor: 300, save: { x: 172, y: 300 },
    passages: [
      { link: 'hatch', at: { x: 75, y: 300 }, to: 'hall', spawn: { x: 950, y: 221 } },
      { link: 'sluice', at: { x: 1265, y: 300 }, to: 'court', spawn: { x: 974, y: 300 }, requires: 'sluice' },
      { link: 'drain', at: { x: 1174, y: 300 }, to: 'cavern', spawn: { x: 157, y: 300 }, requires: 'sluice' },
    ],
    platforms: [[371, 255, 77, 13], [490, 225, 69, 13], [655, 248, 53, 15], [838, 254, 62, 13]],
  },
  cavern: {
    width: 1520, floor: 300, save: { x: 220, y: 300 },
    passages: [
      { link: 'drain', at: { x: 92, y: 300 }, to: 'basement', spawn: { x: 1129, y: 300 }, requires: 'sluice' },
      { link: 'prism', at: { x: 1438, y: 300 }, to: 'tree', spawn: { x: 166, y: 300 }, requires: 'prism' },
    ],
    platforms: [[323, 250, 105, 11], [486, 226, 112, 13], [685, 253, 88, 12],
      [815, 226, 97, 14], [1009, 207, 135, 15], [1214, 226, 92, 14]],
  },
  tree: {
    width: 1072, floor: 300, save: { x: 218, y: 300 }, memory: { x: 683, y: 216 },
    passages: [
      { link: 'prism', at: { x: 100, y: 300 }, to: 'cavern', spawn: { x: 1396, y: 300 }, requires: 'prism' },
      { link: 'roots', at: { x: 980, y: 300 }, to: 'hall', spawn: { x: 622, y: 300 }, requires: 'roots' },
      { link: 'archive', at: { x: 775, y: 300 }, to: 'library', spawn: { x: 142, y: 600 }, requires: 'archive' },
    ],
    platforms: [[350, 254, 116, 14], [490, 252, 89, 14], [630, 216, 116, 16], [802, 254, 75, 12]],
    oneWayPlatforms: [[339, 54, 76, 10]],
    climbWalls: [[294, 45, 26, 151], [427, 56, 25, 150]],
  },
  library: {
    width: 1232, height: 640, floor: 600, save: { x: 210, y: 600 },
    passages: [
      { link: 'archive', at: { x: 82, y: 600 }, to: 'tree', spawn: { x: 730, y: 300 }, requires: 'archive' },
      { link: 'index', at: { x: 1159, y: 214 }, to: 'hall', spawn: { x: 885, y: 300 }, requires: 'index' },
    ],
    platforms: [[258, 551, 108, 13], [487, 550, 127, 14], [667, 479, 54, 14], [858, 214, 374, 18]],
    climbWalls: [[691, 162, 30, 331], [827, 214, 31, 386]],
  },
};

export function canUsePassage(progress: ChronicleProgress, passage: Passage) {
  switch (passage.requires) {
    case 'leap': return progress.leap;
    case 'sluice': return progress.relays === ALL_RELAYS;
    case 'prism': return progress.prismDefeated;
    case 'roots':
    case 'archive': return progress.treeMemory;
    case 'index': return progress.archiveMemory;
    default: return true;
  }
}
