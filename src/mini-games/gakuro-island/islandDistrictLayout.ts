// Fixed surveyed lots. Store a designation, never an untrusted world coordinate.
export const ISLAND_DISTRICT_LOTS=['harbor','garden','lookout'] as const;
export type DistrictLot=(typeof ISLAND_DISTRICT_LOTS)[number];
export type DistrictDestination='original'|DistrictLot;
const offsets:Readonly<Record<DistrictLot,readonly [number,number]>>={
 harbor:[3,-1],garden:[8,2],lookout:[12,2],
};
export const ISLAND_BASE_FACILITY_IDS=[
 'facility-museum','facility-greenhouse','facility-bakery','facility-lunch','facility-bank','facility-post','facility-cafe','facility-library','facility-sky',
] as const;
export const ISLAND_LEGACY_FACILITY_IDS=[...ISLAND_BASE_FACILITY_IDS,
 'facility-school','facility-gym','facility-park','facility-wind-hall','facility-furniture','facility-grocery','facility-tailor','facility-cinema','facility-weather-lab',
] as const;
export const ISLAND_FACILITY_IDS=[...ISLAND_LEGACY_FACILITY_IDS,'facility-seed-shop','facility-camp','facility-hot-spring','facility-town-hall','facility-airport','facility-fair','facility-supermarket','facility-resort','facility-clothes','facility-salon','facility-clinic','facility-villa-yuzuha','facility-villa-mameta','facility-villa-shion'] as const;
export type IslandFacilityId=(typeof ISLAND_FACILITY_IDS)[number];
export type IslandDistrictLayout=Readonly<{version:1;revision:number;sites:Readonly<Partial<Record<IslandFacilityId,DistrictLot>>>}>;
export const DISTRICT_REVISION_MAX=1_000_000_000;
export const isDistrictLot=(value:unknown):value is DistrictLot=>ISLAND_DISTRICT_LOTS.some(lot=>lot===value);
const record=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);
export function parseDistrictLayout(raw:unknown):IslandDistrictLayout|undefined{
 if(!record(raw)||Object.keys(raw).length!==3||raw.version!==1||typeof raw.revision!=='number'||
 !Number.isSafeInteger(raw.revision)||raw.revision<1||raw.revision>DISTRICT_REVISION_MAX||!record(raw.sites))return;
 const ids=Object.keys(raw.sites),sites:Partial<Record<IslandFacilityId,DistrictLot>>={},used=new Set<DistrictLot>();
 if(ids.length>ISLAND_DISTRICT_LOTS.length||ids.some(id=>!ISLAND_LEGACY_FACILITY_IDS.some(facility=>facility===id)))return;
 for(const id of ISLAND_LEGACY_FACILITY_IDS)if(Object.hasOwn(raw.sites,id)){
  const lot=raw.sites[id];if(!isDistrictLot(lot)||used.has(lot))return;
  used.add(lot);sites[id]=lot;
 }
 return Object.freeze({version:1,revision:raw.revision,sites:Object.freeze(sites)});
}
export function sameDistrictLayout(left:IslandDistrictLayout|undefined,right:IslandDistrictLayout|undefined):boolean{
 return left?.revision===right?.revision&&ISLAND_FACILITY_IDS.every(id=>left?.sites[id]===right?.sites[id]);
}
export function districtLotOrigin(lot:DistrictLot,width:number,axis:number){
 return {x:width-16+offsets[lot][0],z:axis+offsets[lot][1]};
}
