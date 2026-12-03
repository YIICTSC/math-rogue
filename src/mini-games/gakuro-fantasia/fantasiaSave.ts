import {normalizeFantasiaHero, type FantasiaHero} from './fantasiaHeroes';
import {validFantasiaMinute} from './fantasiaTime';

export const FANTASIA_SAVE_KEY = 'gakuro-fantasia:save:v1';
export type FantasiaSavePosition = {x: number; z: number; yaw: number; pitch: number};
export type FantasiaSave = {version: 1; position: FantasiaSavePosition; view: 'first' | 'third'; worldMinute?:number; hero?:FantasiaHero};

export function parseFantasiaSave(raw: string | null): FantasiaSave | null {
  if (!raw || raw.length > 2048) return null;
  try {
    const p = JSON.parse(raw);
    if (p?.version !== 1 || (p.view !== 'first' && p.view !== 'third') || !p.position) return null;
    const {x, z, yaw, pitch} = p.position;
    if (![x,z,yaw,pitch].every((v) => typeof v === 'number' && Number.isFinite(v)) ||
        Math.abs(x) > 10_000 || Math.abs(z) > 10_000 || Math.abs(yaw) > 10_000 || Math.abs(pitch) > Math.PI / 2) return null;
    const hero = normalizeFantasiaHero(p.hero);
    return {version: 1, position: {x,z,yaw,pitch}, view: p.view,
      ...(hero !== 'traveler' ? {hero} : {}),
      ...(validFantasiaMinute(p.worldMinute) ? {worldMinute:p.worldMinute} : {})};
  } catch {
    return null;
  }
}

export function readFantasiaSave(): FantasiaSave | null {
  try { return parseFantasiaSave(localStorage.getItem(FANTASIA_SAVE_KEY)); } catch { return null; }
}

export function writeFantasiaSave(save: FantasiaSave): boolean {
  try {
    const raw = JSON.stringify(save);
    if (!parseFantasiaSave(raw)) return false;
    localStorage.setItem(FANTASIA_SAVE_KEY, raw);
    return true;
  } catch { return false; }
}
