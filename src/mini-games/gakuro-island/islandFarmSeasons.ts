import type {Season} from './engine';
import type {CropId} from './farmCatalog';

/** Island gameplay seasons, not instructions for planting outdoors in the real world. */
export const ISLAND_CROP_SEASON={
 tomato:'summer',carrot:'autumn',tomisatoWatermelon:'summer',potato:'spring',
 pumpkin:'autumn',sweetCorn:'summer',cabbage:'winter',strawberry:'spring',eggplant:'summer',
} as const satisfies Record<CropId,Season>;

export const FARM_SEASON_NAMES={
 spring:['春','Spring','はる'],summer:['夏','Summer','なつ'],
 autumn:['秋','Autumn','あき'],winter:['冬','Winter','ふゆ'],
} as const satisfies Record<Season,readonly [string,string,string]>;

export const outdoorHarvestYield=(crop:CropId,season:Season)=>ISLAND_CROP_SEASON[crop]===season?2:1;
