export const breakoutAssetUrl = (path: string) => (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/') + path;

export const BV = { up: 1, down: 2, turbo: 4, demo: 8, a: 16, b: 32 } as const;
export const BALL_LOST = 0;
export const GAME_PLAY = 1;
export const REFILL = 2;
export const GAME_OVER = 3;

export type BreakoutFrame = {
  status: number; x: number; y: number; vx: number; vy: number; racket: number;
  score: number; balls: number; fps: number; demo: boolean; sound: boolean;
  boardsCleared: number; cues: number; bricksLeft: number; bricks: readonly boolean[];
};
type Exports = { bv_boot(): void; bv_tick(input: number): void; bv_read(index: number): number };
export type BreakoutPort = ReturnType<typeof attachBreakoutV>;
function attachBreakoutV(exports: Exports) {
  const { bv_boot, bv_tick, bv_read: get } = exports;
  bv_boot();
  const snapshot = (): BreakoutFrame => ({
    status:get(0),x:get(1),y:get(2),vx:get(3),vy:get(4),racket:get(5),score:get(6),balls:get(7),
    fps:get(8),demo:!!get(9),sound:!!get(10),boardsCleared:get(11),cues:get(12),
    bricksLeft:get(13),bricks:Array.from({length:50},(_,i)=>!!get(i+14)),
  });
  return {
    snapshot,
    tick(mask=0) { bv_tick(mask); return snapshot(); },
    start({fast=false,demo=false,muted=false}={}) {
      // Original game starts on the A or B release edge. Hold the native
      // speed/demo chords across both input samples before resuming movement.
      const modifiers = (fast ? BV.turbo : 0) | (demo ? BV.demo : 0);
      bv_tick(modifiers | (muted ? BV.b : BV.a));
      bv_tick(modifiers);
      return snapshot();
    },
  };
}
let modulePromise: Promise<WebAssembly.Module> | undefined;
export async function loadBreakoutV(bytes?: BufferSource): Promise<BreakoutPort> {
  if (!bytes) modulePromise ??= fetch(breakoutAssetUrl('arcade/breakout-v/core.wasm')).then(r=>{
    if(!r.ok)throw Error('Breakout-V core could not be loaded ('+r.status+')');
    return r.arrayBuffer();
  }).then(x=>WebAssembly.compile(x)).catch(e=>{modulePromise=undefined;throw e;});
  const mod = bytes ? await WebAssembly.compile(bytes) : await modulePromise!;
  if (WebAssembly.Module.imports(mod).length) throw Error('Unexpected Breakout-V kernel imports');
  const native = await WebAssembly.instantiate(mod);
  const e = native.exports as unknown as Exports;
  if (typeof e.bv_boot !== 'function'||typeof e.bv_tick !== 'function'||typeof e.bv_read !== 'function')
    throw Error('Invalid Breakout-V kernel');
  return attachBreakoutV(e);
}
