import { CHRONICLE_BODY_HEIGHT, type Point } from './world.ts';

export const PRISM_HP = 8;
export const PRISM_X = 1060;
export const PRISM_GROUND = 300;
export const PRISM_START = 712;
const RETREAT_X = PRISM_START - 90;
const WAVE_SPEED = 18;
const WAVE_FRAMES = 22;
export const PRISM_WAVE_REACH = WAVE_SPEED * WAVE_FRAMES;
export const PRISM_WAVE_ZONES = { low: [269, PRISM_GROUND], high: [134, 214] } as const;

export type WaveHeight = 'low' | 'high';
export type PrismMode = 'dormant' | 'charge' | 'sweep' | 'open' | 'fracture';
export type Prism = {
  hp: number;
  mode: PrismMode;
  timer: number;
  phase: 1 | 2;
  wave: WaveHeight;
  hit: number;
  age: number;
};
export type PrismStrike = 'miss' | 'guarded' | 'hit' | 'fractured' | 'defeated';

export const makePrism = (): Prism =>
  ({ hp: PRISM_HP, mode: 'dormant', timer: 0, phase: 1, wave: 'low', hit: 0, age: 0 });

export function waveDistance(prism: Prism) {
  return prism.mode === 'sweep' ? prism.age * WAVE_SPEED : 0;
}

function setMode(prism: Prism, mode: PrismMode, timer: number) {
  prism.mode = mode;
  prism.timer = timer;
  prism.age = 0;
}

export function stepPrism(prism: Prism, p: Point): -1 | 0 | 1 {
  if (p.x < RETREAT_X && prism.mode !== 'dormant') {
    Object.assign(prism, makePrism());
    return 0;
  }
  if (prism.mode === 'dormant') {
    if (p.x >= PRISM_START) setMode(prism, 'charge', 85);
    return 0;
  }
  if (prism.hit > 0) prism.hit--;
  prism.timer--;
  prism.age++;
  switch (prism.mode) {
    case 'charge':
      if (prism.timer <= 0) setMode(prism, 'sweep', WAVE_FRAMES);
      return 0;
    case 'sweep': {
      const d = Math.abs(p.x - PRISM_X);
      const front = waveDistance(prism);
      if (prism.timer <= 0) setMode(prism, 'open', prism.phase === 1 ? 105 : 87);
      const [top,bottom] = PRISM_WAVE_ZONES[prism.wave];
      const unsafeHeight = p.y > top && p.y - CHRONICLE_BODY_HEIGHT < bottom;
      return unsafeHeight && d + 10 >= front - WAVE_SPEED && d - 10 <= front ? (p.x < PRISM_X ? -1 : 1) : 0;
    }
    case 'open':
      if (prism.timer <= 0) {
        if (prism.phase === 2) prism.wave = prism.wave === 'low' ? 'high' : 'low';
        setMode(prism, 'charge', prism.phase === 1 ? 65 : 49);
      }
      return 0;
    case 'fracture':
      if (prism.timer <= 0) {
        prism.wave = 'high';
        setMode(prism, 'charge', 65);
      }
      return 0;
  }
}

// Sweep both the moving projectile and close-range slash through the core's footprint.
export function strikePrism(prism: Prism, a: number, b: number, y: number): PrismStrike {
  if (prism.mode === 'dormant' || y < 236 || y > 305 ||
    Math.min(a,b) > PRISM_X + 24 || Math.max(a,b) < PRISM_X - 24) return 'miss';
  if (prism.mode !== 'open') return 'guarded';
  prism.hp--;
  prism.hit = 10;
  if (!prism.hp) return 'defeated';
  if (prism.hp <= PRISM_HP / 2 && prism.phase === 1) {
    prism.phase = 2;
    setMode(prism, 'fracture', 38);
    return 'fractured';
  }
  return 'hit';
}
