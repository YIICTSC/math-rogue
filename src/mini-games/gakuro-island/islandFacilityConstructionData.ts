import {ISLAND_BASE_FACILITY_IDS,ISLAND_FACILITY_IDS,type IslandFacilityId} from './islandDistrictLayout';
export const STARTER_FACILITY='facility-museum';
export const CONSTRUCTIBLE_FACILITIES=ISLAND_FACILITY_IDS.filter(id=>id!==STARTER_FACILITY);
// Keep the original 28 indices stable for existing saved lots. Extra
// shoreline parcels give players more choices without changing the terrain.
export const CONSTRUCTION_PARCELS=[
 ...[-4,-2,1,3].flatMap(z=>[1,3,5,7,9,11,13].map(x=>({x,z}))),
 ...[-6,5].flatMap(z=>[6,8].map(x=>({x,z}))),
 ...[-2,1].flatMap(z=>[0,14].map(x=>({x,z}))),
 // Additional surveyed parcels for the vacation district, appended so saves
 // retain the same coordinates. Normal frontage/path validation still applies.
 ...[-4,-2,1,3].flatMap(z=>[2,4,6,8,10,12].map(x=>({x,z}))),
];
export const isParcel=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<CONSTRUCTION_PARCELS.length;
export type FacilityConstruction=Readonly<{version:1;revision:number;lots:Readonly<Partial<Record<IslandFacilityId,number>>>;retained?:readonly IslandFacilityId[];legacy?:true}>;
export const newFacilityConstruction=():FacilityConstruction=>({version:1,revision:0,lots:{}});
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function parseFacilityConstruction(raw:unknown):FacilityConstruction|undefined {
 if(!object(raw)||raw.version!==1||typeof raw.revision!=='number'||!Number.isSafeInteger(raw.revision)||raw.revision<0||raw.revision>1_000_000_000||!object(raw.lots)||
    Object.keys(raw).some(k=>!['version','revision','lots','retained','legacy'].includes(k))||Object.keys(raw.lots).some(k=>!CONSTRUCTIBLE_FACILITIES.some(id=>id===k)))return;
 const lots:Partial<Record<IslandFacilityId,number>>={},used=new Set<number>();
 for(const id of CONSTRUCTIBLE_FACILITIES){
  if(!Object.hasOwn(raw.lots,id))continue;
  const n=raw.lots[id];if(!isParcel(n)||used.has(n))return;
  used.add(n);lots[id]=n;
 }
 if(raw.revision<used.size)return;
 const retained=raw.retained;
 if(Object.hasOwn(raw,'legacy')&&(raw.legacy!==true||retained!==undefined||!used.size))return;
 if(retained!==undefined&&(!Array.isArray(retained)||retained.length<1||retained.length>=ISLAND_BASE_FACILITY_IDS.length||
  new Set(retained).size!==retained.length||retained.some(id=>id===STARTER_FACILITY||Object.hasOwn(lots,id)||!ISLAND_BASE_FACILITY_IDS.some(f=>f===id))))return;
 const keep=retained===undefined?undefined:ISLAND_BASE_FACILITY_IDS.filter(id=>(retained as unknown[]).includes(id));
 return Object.freeze({version:1,revision:raw.revision,lots:Object.freeze(lots),...(raw.legacy===true?{legacy:true as const}:{}),...(keep?{retained:Object.freeze(keep)}:{})});
}
export const sameFacilityConstruction=(a:FacilityConstruction|undefined,b:FacilityConstruction|undefined)=>
 a===b||!!a&&!!b&&a.revision===b.revision&&a.legacy===b.legacy&&JSON.stringify(a.retained??[])===JSON.stringify(b.retained??[])&&CONSTRUCTIBLE_FACILITIES.every(id=>a.lots[id]===b.lots[id]);
export function constructionParcel(n:number,width:number,axis:number){
 const p=CONSTRUCTION_PARCELS[n];return p?{x:width-16+p.x,z:axis+p.z}:undefined;
}
const tiers=[
 ['facility-park','facility-post','facility-greenhouse','facility-cafe','facility-seed-shop','facility-town-hall'],
 ['facility-furniture','facility-grocery','facility-bank','facility-library','facility-supermarket','facility-clothes'],
 ['facility-bakery','facility-lunch','facility-tailor','facility-school','facility-gym','facility-camp','facility-hot-spring','facility-salon','facility-clinic','facility-villa-yuzuha','facility-villa-mameta','facility-villa-shion'],
 ['facility-sky','facility-wind-hall','facility-cinema','facility-weather-lab','facility-airport','facility-fair','facility-resort'],
] as const;
export function facilityTier(id:IslandFacilityId){return tiers.findIndex(ids=>ids.some(f=>f===id))+1;}
