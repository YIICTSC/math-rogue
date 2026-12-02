export const CROP_CATALOG={
  tomato:{names:['トマト','Tomato','トマト'],seedItem:'tomatoSeed',seedPrice:12,price:24,wateringDays:2,color:'#e95d56'},
  carrot:{names:['ニンジン','Carrot','ニンジン'],seedItem:'carrotSeed',seedPrice:10,price:20,wateringDays:2,color:'#e98e44'},
  tomisatoWatermelon:{names:['富里のスイカ','Tomisato watermelon','とみさとの スイカ'],seedItem:'tomisatoWatermelonSeed',seedPrice:18,price:54,wateringDays:3,color:'#53a55b'},
} as const;
export type CropId=keyof typeof CROP_CATALOG;
export const CROP_IDS=Object.keys(CROP_CATALOG) as CropId[];
export type CropSeed=(typeof CROP_CATALOG)[CropId]['seedItem'];
export interface FarmPlant {crop:CropId;plantedDay:number;waterings:number;lastWaterDay:number}
export const DISH_CATALOG={
  tomatoSalad:{names:['トマトサラダ','Tomato salad','トマトサラダ'],ingredient:'tomato',price:40},
  carrotSoup:{names:['ニンジンスープ','Carrot soup','ニンジンスープ'],ingredient:'carrot',price:34},
  watermelonSorbet:{names:['スイカシャーベット','Watermelon sorbet','スイカシャーベット'],ingredient:'tomisatoWatermelon',price:68},
} as const;
export type DishId=keyof typeof DISH_CATALOG;
export const DISH_IDS=Object.keys(DISH_CATALOG) as DishId[];
