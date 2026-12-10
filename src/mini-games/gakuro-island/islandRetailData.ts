import {INDOOR_FURNITURE,INDOOR_FURNITURE_IDS} from './islandIndoorFurniture';
import type {DishId} from './farmCatalog';
import type {HomeItem} from './homeLayout';
import type {FestivalFurniture} from './islandFestivalFurniture';
export const RETAIL_FACILITIES=['facility-furniture','facility-grocery'] as const;
export type RetailFacility=(typeof RETAIL_FACILITIES)[number];
export const RETAIL_NAMES={
 'facility-furniture':['こもれび家具店','Komorebi Furniture','こもれび かぐてん'],
 'facility-grocery':['島の朝市ストア','Island Market Basket','しまの あさいち ストア'],
} as const;
export const RETAIL_SITES={north:[[3,-5],[5,-5]],east:[[10,-5],[12,-3]],west:[[0,-2],[2,-2]],south:[[7,4],[12,3]]} as const;
export type RetailSite=keyof typeof RETAIL_SITES|'deferred';
export const isRetailSite=(v:unknown):v is RetailSite=>typeof v==='string'&&(v==='deferred'||Object.hasOwn(RETAIL_SITES,v));

// Seasonal keepsakes can furnish homes, but only their events award them.
export type RetailFurnitureItem=Exclude<HomeItem,FestivalFurniture>;
const furniture=(names:readonly[string,string,string],coin:number)=>({names,coin});
export const RETAIL_FURNITURE={
 ...INDOOR_FURNITURE,
 bench:furniture(['木のベンチ','Wooden bench','きの ベンチ'],98),
 lantern:furniture(['ランタン','Lantern','ランタン'],48),
 studyDesk:furniture(['学習机','Study desk','がくしゅうづくえ'],74),
 bed:furniture(['まるい島のベッド','Round island bed','まるい しまの ベッド'],89),
 diningTable:furniture(['島の食卓','Island dining table','しまの しょくたく'],84),
} as const satisfies Record<RetailFurnitureItem,ReturnType<typeof furniture>>;
const additions=(stand:0|1|2)=>INDOOR_FURNITURE_IDS.filter(id=>INDOOR_FURNITURE[id].stand===stand);
export const FURNITURE_DISPLAY=[['bench','lantern',...additions(0)],['studyDesk','bed',...additions(1)],['diningTable',...additions(2)]] as const satisfies readonly (readonly RetailFurnitureItem[])[];
export const GROCERY_DISHES=['dawnCarrotCongee','tomatoCabbageThickSauce','watermelonSorbet'] as const satisfies readonly DishId[];
export type GroceryDish=(typeof GROCERY_DISHES)[number];
export const RETAIL_QUANTITIES=[1,3,5] as const;
export type RetailQuantity=(typeof RETAIL_QUANTITIES)[number];
export const validRetailRevision=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1&&v<=1_000_000;
