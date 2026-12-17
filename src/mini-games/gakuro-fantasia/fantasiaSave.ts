import {normalizeMarshQuest,type MarshQuestState} from './fantasiaMarshQuest';
import {readFantasiaHousing,type FantasiaHousing} from './fantasiaHousing';
import {readFantasiaCampaign,type FantasiaCampaign} from './fantasiaCampaign';
import {normalizeSluiceCompletion,type FantasiaSluiceCompletion} from './fantasiaSluice';
import {normalizeRuinVictory,type RuinVictory} from './fantasiaRuinEncounter';
import {normalizeFantasiaDiscoveries,type FantasiaDiscovery} from './fantasiaDiscoveryIds';
import {normalizeStoredRequestStage,type StoredRequestStage} from './fantasiaVillageRequestData';
import {normalizeFantasiaHero, type FantasiaHero} from './fantasiaHeroes';
import {validFantasiaMinute} from './fantasiaTime';
import {FANTASIA_EXTENT} from './fantasiaEngine';
import {SALT_MARSH_SITES,type FantasiaRegion} from './fantasiaRegions';

import {isCaveStage, type CaveStage} from './fantasiaCave';

const marshSiteIds = new Set<string>(SALT_MARSH_SITES.map(site => site.id));
function readMarshDiscoveries(value:unknown):string[] {
  const found = new Set<string>();
  if (Array.isArray(value)) for (const id of value) {
    if (typeof id === 'string' && marshSiteIds.has(id)) found.add(id);
    if (found.size === marshSiteIds.size) break;
  }
  return [...found];
}

export const FANTASIA_SAVE_KEY = 'gakuro-fantasia:save:v1';
export type FantasiaSavePosition = {x: number; z: number; yaw: number; pitch: number};
export type FantasiaSave = {version: 1; housing?:FantasiaHousing; caveStage?: CaveStage; region?: FantasiaRegion; marshDiscoveries?: readonly string[]; marshQuest?:MarshQuestState; position: FantasiaSavePosition; view: 'first' | 'third'; worldMinute?:number; hero?:FantasiaHero; villageRequest?:StoredRequestStage; discoveries?:readonly FantasiaDiscovery[]; ruinVictory?:RuinVictory; sluiceCompletion?:FantasiaSluiceCompletion; campaign?:FantasiaCampaign};

export function parseFantasiaSave(raw: string | null): FantasiaSave | null {
  if (!raw || raw.length > 16_384) return null;
  try {
    const p = JSON.parse(raw);
    if (p?.version !== 1 || (p.view !== 'first' && p.view !== 'third') || !p.position) return null;
    // Legacy slots implicitly belong to the heartland. Never reinterpret unknown local coordinates.
    if (p.region !== undefined && p.region !== 'heartland' && p.region !== 'salt-marsh' && p.region !== 'tide-cavern' && p.region !== 'windward-home') return null;
    if (p.caveStage !== undefined && !isCaveStage(p.caveStage)) return null;
    const marshDiscoveries = readMarshDiscoveries(p.marshDiscoveries);
    const {x, z, yaw, pitch} = p.position;
    if (![x,z,yaw,pitch].every((v) => typeof v === 'number' && Number.isFinite(v)) ||
        Math.abs(x) >= FANTASIA_EXTENT || Math.abs(z) >= FANTASIA_EXTENT || Math.abs(yaw) > 10_000 || Math.abs(pitch) > Math.PI / 2) return null;
    const hero = normalizeFantasiaHero(p.hero);
    const villageRequest=normalizeStoredRequestStage(p.villageRequest);
    const ruinVictory=normalizeRuinVictory(p.ruinVictory);
    const discoveries=normalizeFantasiaDiscoveries(p.discoveries,Boolean(ruinVictory));
    const sluiceCompletion=normalizeSluiceCompletion(p.sluiceCompletion,discoveries,Boolean(ruinVictory));
    const campaign=readFantasiaCampaign(p.campaign);
    const housing=readFantasiaHousing(p.housing);
    const marshQuest=normalizeMarshQuest(p.marshQuest);
    if(p.marshQuest!==undefined&&(!marshQuest||!campaign))return null;
    if((p.housing!==undefined&&(!housing||!campaign))||(p.region==='windward-home'&&!housing))return null;
    return {version: 1, position: {x,z,yaw,pitch}, view: p.view,
      ...(p.caveStage ? {caveStage:p.caveStage as CaveStage} : {}),
      ...(p.region !== undefined ? {region:p.region} : {}),
      ...(marshDiscoveries.length ? {marshDiscoveries} : {}),
      ...(campaign ? {campaign} : {}),
      ...(marshQuest ? {marshQuest} : {}),
      ...(housing ? {housing} : {}),
      ...(ruinVictory ? {ruinVictory} : {}),
      ...(sluiceCompletion ? {sluiceCompletion} : {}),
      ...(discoveries.length ? {discoveries} : {}),
      ...(villageRequest ? {villageRequest} : {}),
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
