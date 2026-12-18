// Optional Echo Belfry encounter. All timing is measured in the simulation's 60 Hz ticks.
export const CANTOR_CORE = { x: 840, y: 276 } as const;
export const CANTOR_FORK = { x: 570, y: 300 } as const;
export const CANTOR_LEFT = 622;
export const CANTOR_RIGHT = 1050;
export const CANTOR_MAX_HP = 3;
export const CANTOR_SIGNAL_TICKS = 84;
export const CANTOR_SWEEP_TICKS = 12;
export const CANTOR_OPEN_TICKS = 144;

type Tone = 'low' | 'high';
export type EchoCantor = {
  mode: 'signal'|'sweep'|'open'; tone: Tone; hp: number; timer: number; hit: number;
};
export function wakeCantor(): EchoCantor {
  return { mode: 'signal', tone: 'low', hp: CANTOR_MAX_HP, timer: CANTOR_SIGNAL_TICKS, hit: 0 };
}
export function cantorBand(tone: Tone): readonly [number, number] {
  return tone === 'low' ? [283, 300] : [225, 262];
}
export function tickCantor(b: EchoCantor) {
  if (b.hit > 0) b.hit--;
  if (--b.timer > 0) return;
  if (b.mode === 'signal') { b.mode = 'sweep'; b.timer = CANTOR_SWEEP_TICKS; }
  else if (b.mode === 'sweep') { b.mode = 'open'; b.timer = CANTOR_OPEN_TICKS; }
  else { b.mode = 'signal'; b.timer = CANTOR_SIGNAL_TICKS; } // A missed answer repeats; it never skips a note.
}
export function strikeCantor(b: EchoCantor, star: boolean): 'guard'|'note'|'clear' {
  if (!b.hp || b.mode !== 'open' || star !== (b.tone === 'high')) return 'guard';
  b.hp--; b.hit = 15;
  if (!b.hp) return 'clear';
  b.tone = b.hp === 2 ? 'high' : 'low';
  b.mode = 'signal'; b.timer = CANTOR_SIGNAL_TICKS;
  return 'note';
}
