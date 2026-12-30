import type { HomeGame } from './homeGames';

export type Pool = NonNullable<HomeGame['pool']>;
export type Impact = {
  id: number;
  at: number;
  kind: 'cue' | 'hit' | 'rail' | 'pocket';
  x: number;
  speed: number;
};

// Keep a short history so clients can hear several contacts between network snapshots.
export function impact(pool: Pool, kind: Impact['kind'], x: number, speed: number, at: number) {
  if (speed < 0.035 && kind !== 'pocket') return;
  const events = (pool.impacts ??= []);
  const last = events.at(-1);
  events.push({
    id: (last?.id ?? 0) + 1,
    at: Math.round(at * 1000),
    kind,
    x: Math.round(x * 100) / 100,
    speed: Math.round(speed * 100) / 100,
  });
  if (events.length > 20) events.shift();
}
