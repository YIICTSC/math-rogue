import { ALL_RELAYS, type ChronicleProgress, type RoomId } from './save.ts';

export type Block = readonly [x: number, y: number, w: number, h: number];
export type Point = { x: number; y: number };
export type Passage = {
  id: string;
  at: Point;
  to: RoomId;
  spawn: Point;
  requires?: 'leap' | 'sluice';
};
export type Room = {
  width: number;
  floor: number;
  platforms: Block[];
  save: Point;
  passages: Passage[];
  memory?: Point;
};
export const BASEMENT_GATE: Block = [1076, 115, 25, 185];
export const AKARI_MEETING: Point = { x: 284, y: 300 };
export const STAR_RELAYS = [
  { x: 637, y: 207, bit: 1 },
  { x: 968, y: 281, bit: 2 },
] as const;

export const ROOMS: Record<RoomId, Room> = {
  hall: {
    width: 1232, floor: 300, save: { x: 132, y: 300 },
    memory: { x: 380, y: 166 },
    passages: [
      { id: 'court', at: { x: 1168, y: 300 }, to: 'court', spawn: { x: 109, y: 300 } },
      { id: 'hatch', at: { x: 999, y: 221 }, to: 'basement', spawn: { x: 125, y: 300 }, requires: 'leap' },
    ],
    platforms: [[232, 254, 64, 11], [339, 166, 112, 12], [738, 252, 82, 12], [923, 221, 120, 12]],
  },
  court: {
    width: 1072, floor: 300, save: { x: 144, y: 300 },
    memory: { x: 930, y: 300 },
    passages: [
      { id: 'gallery', at: { x: 68, y: 300 }, to: 'hall', spawn: { x: 1118, y: 300 } },
      { id: 'shortcut', at: { x: 1017, y: 300 }, to: 'basement', spawn: { x: 1210, y: 300 }, requires: 'sluice' },
    ],
    platforms: [[228, 239, 101, 15], [393, 208, 76, 14], [877, 252, 123, 13]],
  },
  basement: {
    width: 1336, floor: 300, save: { x: 172, y: 300 },
    passages: [
      { id: 'ladder', at: { x: 75, y: 300 }, to: 'hall', spawn: { x: 950, y: 221 } },
      { id: 'outflow', at: { x: 1265, y: 300 }, to: 'court', spawn: { x: 974, y: 300 }, requires: 'sluice' },
    ],
    platforms: [[371, 255, 77, 13], [490, 225, 69, 13], [655, 248, 53, 15], [838, 254, 62, 13]],
  },
};

export function canUsePassage(progress: ChronicleProgress, passage: Passage) {
  switch (passage.requires) {
    case 'leap': return progress.leap;
    case 'sluice': return progress.relays === ALL_RELAYS;
    default: return true;
  }
}
