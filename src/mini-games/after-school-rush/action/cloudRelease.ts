import type { ActionSpec } from './types';

export type ReleaseEdge = 'press' | 'release' | 'cancel';
export const cloudRate = .00046;
const targets = [.36, .72] as const;
export function cloudReading(spec: ActionSpec, seed: number, pressedAt: number, now: number) {
  const tier = spec.tier ?? 0;
  const targetIndex = tier <= 1 ? 0 : (seed >>> 3) & 1;
  const target = targets[targetIndex];
  const height = pressedAt < 0 ? 0 : Math.min(.96, Math.max(0, now - pressedAt) * cloudRate);
  const fit = Math.abs(height - target) <= .072;
  const roof = tier < 3 || (now + (seed % 5) * 140) % 1500 >= 520;
  return { target, targetIndex, height, fit, roof, multiple: tier >= 2, checkRoof: tier >= 3 };
}
export function judgeCloud(spec: ActionSpec, seed: number, pressedAt: number, now: number) {
  const view = cloudReading(spec, seed, pressedAt, now);
  return view.height < .14 ? 1 : !view.fit ? 2 : !view.roof ? 3 : 0;
}
/** Structural guard for this individual game. All other games retain their input contract. */
export const cloudSpec = (spec?: ActionSpec): spec is ActionSpec & { cloudRelease: true } => spec?.cloudRelease === true;
