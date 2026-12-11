import type {CropId} from './farmCatalog';

export const SEED_SHOP='facility-seed-shop' as const;
export const SEED_SHOP_NAME=['若葉の園芸店','Greenleaf Nursery','わかばの えんげいてん'] as const;
export const SEED_SHELVES=[
 ['strawberry','tomato','tomisatoWatermelon'],
 ['potato','carrot','cabbage'],
 ['sweetCorn','eggplant','pumpkin'],
] as const satisfies readonly (readonly CropId[])[];
export const SEED_SHOP_KEEPER={x:.55,z:4.64,color:'#608858'} as const;
export const SEED_SHOP_HOURS=[8,18] as const;
export const SEED_PACK_SIZES=[1,3,5] as const;
export type SeedPackSize=(typeof SEED_PACK_SIZES)[number];
