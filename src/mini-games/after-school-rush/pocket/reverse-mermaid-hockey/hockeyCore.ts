export type HockeyCore = {
  rh_start(court: number, trial: number, seed: number): number;
  rh_step(input: number): number;
  rh_get(field: number): number;
};
export const HockeyPhase = { Serve: 0, Play: 1, Paused: 2, Clear: 3, Loss: 4 } as const;
export type HockeyPalette = 'original' | 'pocket';
export type HockeyScreen = {
  phase: number; court: number; trial: boolean; ticks: number; x: number; y: number;
  vx: number; vy: number; paddleX: number; paddleY: number; rivalY: number;
  score: number; rival: number; active: boolean; charge: number; goal: number;
  lastTouch: number; delay: number; round: number;
};
export function readHockey(c: HockeyCore): HockeyScreen {
  const r = c.rh_get;
  return {
    court:r(0), trial:!!r(1), phase:r(2), ticks:r(3), x:r(4), y:r(5), vx:r(6), vy:r(7),
    paddleX:r(8), paddleY:r(9), rivalY:r(10), score:r(11), rival:r(12), active:!!r(13),
    charge:r(14), goal:r(15), lastTouch:r(16), delay:r(17), round:r(19),
  };
}
export async function loadHockey(url: string, signal?: AbortSignal): Promise<HockeyCore> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Hockey rink could not be loaded.');
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
  const c = instance.exports as unknown as HockeyCore;
  if (typeof c.rh_start !== 'function' || typeof c.rh_step !== 'function' || typeof c.rh_get !== 'function')
    throw new Error('Unexpected hockey core.');
  return c;
}
