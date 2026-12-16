import type {IslandPoint, IslandWorld} from './engine';

export const SEASONAL_PICKUP_ITEMS={
  snowflake:{name:'雪の結晶',price:16,names:['雪の結晶','Snowflake','ゆきのけっしょう']},
  'star-fragment':{name:'星のかけら',price:30,names:['星のかけら','Star fragment','ほしのかけら']},
} as const;
export type IslandSeasonalKind=keyof typeof SEASONAL_PICKUP_ITEMS;
export const MAX_ISLAND_SEASONAL_PICKUPS=6;
export interface IslandSeasonalLedger {readonly day:number;readonly collected:readonly string[]}
export const seasonalTileKey=(p:IslandPoint)=>p.x+','+p.z;

export function parseIslandSeasonalLedger(raw:unknown,world:IslandWorld):IslandSeasonalLedger|undefined {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return undefined;
  const {day,collected}=raw as Partial<IslandSeasonalLedger>;
  if(typeof day!=='number'||!Number.isInteger(day)||day<1||day>100_000)return undefined;
  const valid=new Set(world.tiles.filter(t=>t.terrain==='grass').map(seasonalTileKey));
  const keys=Array.isArray(collected)?[...new Set(collected.filter((v):v is string=>typeof v==='string'&&valid.has(v)))].slice(0,MAX_ISLAND_SEASONAL_PICKUPS):[];
  return {day,collected:keys.sort()};
}


export function isStaleIslandSeasonalLedger(persisted?:IslandSeasonalLedger,expected?:IslandSeasonalLedger):boolean {
  if(!persisted)return false;
  const day=expected?.day??0;
  if(persisted.day!==day)return persisted.day>day;
  return persisted.collected.length!==expected?.collected.length||persisted.collected.some((key,i)=>key!==expected?.collected[i]);
}
