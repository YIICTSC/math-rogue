import {normalizeWayforkRequest,type StoredWayforkRequest} from './fantasiaWayforkRequest';
import {normalizeSluiceCompletion,type FantasiaSluiceCompletion} from './fantasiaSluice';
import {normalizeRuinVictory,type RuinVictory} from './fantasiaRuinEncounter';
import {normalizeFantasiaDiscoveries,type FantasiaDiscovery} from './fantasiaDiscoveryIds';
import {normalizeStoredRequestStage,type StoredRequestStage} from './fantasiaVillageRequestData';
import {normalizeFantasiaHero, type FantasiaHero} from './fantasiaHeroes';
import {validFantasiaMinute} from './fantasiaTime';

export const FANTASIA_SAVE_KEY = 'gakuro-fantasia:save:v1';
export type FantasiaSavePosition = {x: number; z: number; yaw: number; pitch: number};
export type FantasiaSave = {version: 1; position: FantasiaSavePosition; view: 'first' | 'third'; worldMinute?:number; hero?:FantasiaHero; villageRequest?:StoredRequestStage; wayforkRequest?:StoredWayforkRequest; discoveries?:readonly FantasiaDiscovery[]; ruinVictory?:RuinVictory; sluiceCompletion?:FantasiaSluiceCompletion};

export function parseFantasiaSave(raw: string | null): FantasiaSave | null {
  if (!raw || raw.length > 2048) return null;
  try {
    const p = JSON.parse(raw);
    if (p?.version !== 1 || (p.view !== 'first' && p.view !== 'third') || !p.position) return null;
    const {x, z, yaw, pitch} = p.position;
    if (![x,z,yaw,pitch].every((v) => typeof v === 'number' && Number.isFinite(v)) ||
        Math.abs(x) > 10_000 || Math.abs(z) > 10_000 || Math.abs(yaw) > 10_000 || Math.abs(pitch) > Math.PI / 2) return null;
    const hero = normalizeFantasiaHero(p.hero);
    const wayforkRequest=normalizeWayforkRequest(p.wayforkRequest);
    const villageRequest=normalizeStoredRequestStage(p.villageRequest);
    const ruinVictory=normalizeRuinVictory(p.ruinVictory);
    const discoveries=normalizeFantasiaDiscoveries(p.discoveries,Boolean(ruinVictory));
    const sluiceCompletion=normalizeSluiceCompletion(p.sluiceCompletion,discoveries,Boolean(ruinVictory));
    return {version: 1, position: {x,z,yaw,pitch}, view: p.view,
      ...(ruinVictory ? {ruinVictory} : {}),
      ...(sluiceCompletion ? {sluiceCompletion} : {}),
      ...(discoveries.length ? {discoveries} : {}),
      ...(villageRequest ? {villageRequest} : {}),
      ...(wayforkRequest ? {wayforkRequest} : {}),
      ...(hero !== 'traveler' ? {hero} : {}),
      ...(validFantasiaMinute(p.worldMinute) ? {worldMinute:p.worldMinute} : {})};
  } catch {
    return null;
  }
}

export function readFantasiaSaveSlot():string|null|undefined {
  try {return localStorage.getItem(FANTASIA_SAVE_KEY);} catch {return undefined;}
}

export function readFantasiaSave(): FantasiaSave | null {
  return parseFantasiaSave(readFantasiaSaveSlot()??null);
}

export type FantasiaSaveWrite={status:'saved';raw:string}|{status:'failed'|'foreign'};
export function writeOwnedFantasiaSave(save:FantasiaSave,expected:string|null|undefined):FantasiaSaveWrite {
  try {
    if(expected===undefined)return {status:'failed'};
    if(localStorage.getItem(FANTASIA_SAVE_KEY)!==expected)return {status:'foreign'};
    const normalized=parseFantasiaSave(JSON.stringify(save));
    if(!normalized)return {status:'failed'};
    const raw=JSON.stringify(normalized);
    localStorage.setItem(FANTASIA_SAVE_KEY,raw);
    return {status:'saved',raw};
  } catch {return {status:'failed'};}
}

export function writeFantasiaSave(save: FantasiaSave): boolean {
  try {
    const raw = JSON.stringify(save);
    const normalized=parseFantasiaSave(raw);
    if (!normalized) return false;
    localStorage.setItem(FANTASIA_SAVE_KEY, JSON.stringify(normalized));
    return true;
  } catch { return false; }
}
