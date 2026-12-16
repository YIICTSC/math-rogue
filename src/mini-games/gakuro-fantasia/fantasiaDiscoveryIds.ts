export const DISCOVERY_IDS=['inscription','lookout','northOverlook','courtRelief','waterDivider'] as const;
export type FantasiaDiscovery=typeof DISCOVERY_IDS[number];

export function normalizeFantasiaDiscoveries(value:unknown,allowCourt=false):FantasiaDiscovery[]{
  if(!Array.isArray(value))return [];
  const allowDivider=canUnlockWaterDivider(value,allowCourt);
  return DISCOVERY_IDS.filter(id=>(id!=='courtRelief'||allowCourt)&&(id!=='waterDivider'||allowDivider)&&value.includes(id));
}

export function isFantasiaDiscovery(value:unknown):value is FantasiaDiscovery{
  return DISCOVERY_IDS.some(id=>value===id);
}

export function canUnlockWaterDivider(discoveries:readonly unknown[],allowCourt:boolean):boolean{
  return allowCourt&&discoveries.includes('courtRelief');
}
export function fantasiaDiscoveryTotal(discoveries:readonly FantasiaDiscovery[],allowCourt:boolean):number{
  return DISCOVERY_IDS.length-(allowCourt?0:1)-(canUnlockWaterDivider(discoveries,allowCourt)?0:1);
}
