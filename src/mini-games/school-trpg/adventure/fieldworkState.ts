import { BIOMES, type Biome } from './content';
import { historyLink } from './historyLinks';
import type { LandmarkRecord } from './landmarks';
import { addressKey, townAt, type Address } from './world';

export const CIRCUIT_MODES = ['channel', 'isolate'] as const;
export type CircuitMode = (typeof CIRCUIT_MODES)[number];
export type CircuitRecord = { mode: CircuitMode | null };
export const ARCHIVE_CHOICES = ['publish', 'return'] as const;
export type ArchiveChoice = (typeof ARCHIVE_CHOICES)[number];
export type HistoryRecord = { place: Address; chapters: number; filed?: ArchiveChoice; corroborated?: true };

export type Fieldwork = {
  standing: Partial<Record<Biome, number>>;
  lastFavor: Partial<Record<Biome, number>>;
  circuits: Record<string, CircuitRecord>;
  histories: Record<string, HistoryRecord>;
  landmarks?: Partial<Record<Biome, LandmarkRecord>>;
  habitats?: Partial<Record<Biome, import('./habitatRecovery').HabitatRecord>>;
  ecology?: Partial<Record<Biome, import('./ecology').EcologyRecord>>;
  travelers?: Partial<Record<Biome, import('./traveler').TravelerRecord>>;
  freights?: Partial<Record<Biome, import('./trailFreight').FreightRecord>>;
  wildlifeAtlas?: import('./wildlifeWatch').WildlifeAtlas;
  wildlife?: Partial<Record<Biome, import('./wildlifeWatch').WildlifeRecord>>;
  weatherBulletins?: Partial<Record<Biome, import('./weatherBulletin').BulletinRecord>>;
  weatherStudies?: Partial<Record<Biome, import('./weatherStudy').StudyRecord>>;
  rivers?: Partial<Record<Biome, import('./riverCrossing').RiverRecord>>;
  subregions?: Partial<Record<import('./subregions').Subregion, import('./subregions').SubregionRecord>>;
  rarePatches?: Partial<Record<Biome, import('./rareHarvest').RareRecord>>;
  routeSurveys?: Partial<Record<Biome, import('./routeSurvey').RouteRecord>>;
  caches?: Partial<Record<Biome, import('./cacheTrail').CacheRecord>>;
  outposts?: Partial<Record<Biome, import('./roadsideOutposts').OutpostBatch>>;
  qualityMaterials?: Partial<Record<Biome, import("./regionalMaterials").MaterialRecord>>;
  regionalStories?: Partial<Record<Biome, import('./regionalStories').RegionalStory>>;
  regionalExchanges?: Record<string, import('./regionalExchange').RegionalExchange>;
  shelters?: Partial<Record<Biome, import('./shelter').ShelterRecord>>;
};

export const newFieldwork = (): Fieldwork => ({ standing: {}, lastFavor: {}, circuits: {}, histories: {} });

const integer = (n: unknown, lo: number, hi: number) =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= lo && n <= hi;
const record = (value: unknown) => Boolean(value && typeof value === 'object' && !Array.isArray(value));

export function validFieldwork(survey: Fieldwork, day: number, validAddress: (p: Address) => boolean) {
  if (!survey || ![survey.standing, survey.lastFavor, survey.circuits, survey.histories].every(record)) return false;
  if(survey.landmarks!==undefined&&(!record(survey.landmarks)||!Object.entries(survey.landmarks).every(([key,value])=>Object.hasOwn(BIOMES,key)&&value&&validAddress(value.place)&&townAt(value.place).biome===key&&integer(value.observed,1,day)&&
    (value.attempt===undefined||integer(value.attempt,value.observed,day))&&
    (value.solved===undefined||(integer(value.solved,value.observed,day)&&value.solved===value.attempt))&&
    (value.choice===undefined||(value.solved!==undefined&&['guild','supplies'].includes(value.choice))))))return false;
  return Object.entries(survey.standing).every(([id, value]) => Object.hasOwn(BIOMES, id) && integer(value, -8, 12)) &&
    Object.entries(survey.lastFavor).every(([id, value]) => Object.hasOwn(BIOMES, id) && integer(value, 1, day)) &&
    Object.entries(survey.circuits).every(([key, value]) => key.length <= 90 && value &&
      (value.mode === null || CIRCUIT_MODES.includes(value.mode))) &&
    Object.entries(survey.histories).every(([key, value]) => value && validAddress(value.place) &&
      key === addressKey(value.place) && integer(value.chapters, 1, 7) &&
      (value.filed === undefined || (value.chapters === 7 && ARCHIVE_CHOICES.includes(value.filed))) &&
      (value.corroborated===undefined || (value.corroborated===true && Boolean(value.filed) && Boolean(historyLink(value.place) && (survey.histories[addressKey(historyLink(value.place)!.destination)]?.chapters ?? 0) & 1))));
}
