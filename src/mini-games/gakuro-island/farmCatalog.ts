import {ISLAND_KITCHEN_FINAL_RECIPES} from './islandKitchenFinalRecipes';
import {ISLAND_TABLE_RECIPES} from './islandTableRecipes';
import {TOMISATO_LUNCH_RECIPES} from './islandTomisatoRecipes';
import {ISLAND_CHAPTER_RECIPES} from './islandCookbookChapters';
import {COASTAL_AND_SEASONAL_RECIPES} from './islandCoastalRecipes';
import type {FishId} from './fishCatalog';
import type {SeaId} from './seaCatalog';
import {KITCHEN_FAMILY_RECIPES,type PantryItem,type TrayIngredient} from './islandKitchenFamilies';
import type {BakingSupply} from './islandBakeryData';
import type {Fruit} from './orchardData';
export const CROP_CATALOG={
  tomato:{names:['トマト','Tomato','トマト'],seedItem:'tomatoSeed',seedPrice:12,price:24,wateringDays:2,color:'#e95d56'},
  carrot:{names:['ニンジン','Carrot','ニンジン'],seedItem:'carrotSeed',seedPrice:10,price:20,wateringDays:2,color:'#e98e44'},
  tomisatoWatermelon:{names:['富里のスイカ','Tomisato watermelon','とみさとの スイカ'],seedItem:'tomisatoWatermelonSeed',seedPrice:18,price:54,wateringDays:3,color:'#53a55b'},
  potato:{names:['ジャガイモ','Potato','ジャガイモ'],seedItem:'potatoSeed',seedPrice:11,price:24,wateringDays:2,color:'#b88a59'},
  pumpkin:{names:['カボチャ','Pumpkin','カボチャ'],seedItem:'pumpkinSeed',seedPrice:17,price:45,wateringDays:3,color:'#f5a141'},
  sweetCorn:{names:['トウモロコシ','Sweet corn','トウモロコシ'],seedItem:'sweetCornSeed',seedPrice:15,price:36,wateringDays:3,color:'#f4cd59'},
  cabbage:{names:['キャベツ','Cabbage','キャベツ'],seedItem:'cabbageSeed',seedPrice:12,price:28,wateringDays:2,color:'#80b972'},
  strawberry:{names:['イチゴ','Strawberry','イチゴ'],seedItem:'strawberrySeed',seedPrice:14,price:38,wateringDays:2,color:'#eb5b69'},
  eggplant:{names:['ナス','Eggplant','ナス'],seedItem:'eggplantSeed',seedPrice:13,price:32,wateringDays:3,color:'#765999'},
} as const;
export type CropId=keyof typeof CROP_CATALOG;
export const CROP_IDS=Object.keys(CROP_CATALOG) as CropId[];
/** Keep the established starter inventory unchanged on existing and new slots. */
export const STARTER_CROP_IDS=['tomato','carrot','tomisatoWatermelon'] as const satisfies readonly CropId[];
export type CropSeed=(typeof CROP_CATALOG)[CropId]['seedItem'];
export interface FarmPlant {crop:CropId;plantedDay:number;waterings:number;lastWaterDay:number}
export const DISH_GROUPS=['fresh','soup','hot','sweet','rice','side','drink','set','sea','noodle','season'] as const;
export type DishGroup=(typeof DISH_GROUPS)[number];
export type DishIngredient=readonly [CropId|Fruit|BakingSupply|PantryItem|TrayIngredient|FishId|SeaId,1|2|3];
const meal=(names:readonly [string,string,string],group:DishGroup,price:number,...ingredients:DishIngredient[])=>({names,group,price,ingredients});
const baked=(names:readonly [string,string,string],group:DishGroup,price:number,...extra:DishIngredient[])=>({...meal(names,group,price,['proofedDough',1],...extra),venue:'bakery' as const});
export const DISH_CATALOG={
  tomatoSalad:meal(['トマトサラダ','Tomato salad','トマトサラダ'],'fresh',40,['tomato',1]),
  carrotSoup:meal(['ニンジンスープ','Carrot soup','ニンジンスープ'],'soup',34,['carrot',1]),
  watermelonSorbet:meal(['スイカシャーベット','Watermelon sorbet','スイカシャーベット'],'sweet',68,['tomisatoWatermelon',1]),
  potatoMash:meal(['マッシュポテト','Mashed potato','マッシュポテト'],'hot',39,['potato',1]),
  pumpkinPotage:meal(['カボチャのポタージュ','Pumpkin potage','カボチャの ポタージュ'],'soup',64,['pumpkin',1]),
  grilledCorn:meal(['焼きトウモロコシ','Grilled corn','やき トウモロコシ'],'hot',52,['sweetCorn',1]),
  cabbageSlaw:meal(['キャベツのコールスロー','Cabbage slaw','キャベツの コールスロー'],'fresh',42,['cabbage',1]),
  strawberrySundae:meal(['イチゴサンデー','Strawberry sundae','イチゴサンデー'],'sweet',55,['strawberry',1]),
  roastedEggplant:meal(['焼きナス','Roasted eggplant','やきナス'],'hot',47,['eggplant',1]),
  tomatoCornSalad:meal(['トマトとコーンのサラダ','Tomato and corn salad','トマトと コーンの サラダ'],'fresh',82,['tomato',1],['sweetCorn',1]),
  crunchyGardenSalad:meal(['シャキシャキ畑サラダ','Crunchy garden salad','シャキシャキ はたけサラダ'],'fresh',70,['carrot',1],['cabbage',1]),
  strawberryTomatoSalad:meal(['赤い実のサラダ','Red harvest salad','あかい みの サラダ'],'fresh',84,['strawberry',1],['tomato',1]),
  potatoCornSalad:meal(['ポテトとコーンのサラダ','Potato and corn salad','ポテトと コーンの サラダ'],'fresh',82,['potato',1],['sweetCorn',1]),
  cabbagePotatoSoup:meal(['キャベツとポテトのスープ','Cabbage and potato soup','キャベツと ポテトの スープ'],'soup',72,['cabbage',1],['potato',1]),
  tomatoEggplantSoup:meal(['トマトとナスのスープ','Tomato and eggplant soup','トマトと ナスの スープ'],'soup',77,['tomato',1],['eggplant',1]),
  pumpkinCarrotSoup:meal(['カボチャとニンジンのスープ','Pumpkin and carrot soup','カボチャと ニンジンの スープ'],'soup',87,['pumpkin',1],['carrot',1]),
  goldenCornSoup:meal(['コーンとポテトのポタージュ','Corn and potato potage','コーンと ポテトの ポタージュ'],'soup',84,['sweetCorn',1],['potato',1]),
  islandMinestrone:meal(['島のミネストローネ','Island minestrone','しまの ミネストローネ'],'soup',101,['tomato',1],['carrot',1],['potato',1]),
  gardenRatatouille:meal(['畑のラタトゥイユ','Garden ratatouille','はたけの ラタトゥイユ'],'hot',115,['tomato',1],['eggplant',1],['cabbage',1]),
  pumpkinCornGratin:meal(['カボチャとコーンのグラタン','Pumpkin and corn gratin','カボチャと コーンの グラタン'],'hot',105,['pumpkin',1],['sweetCorn',1]),
  roastRootPlate:meal(['根菜のロースト','Roasted root vegetable plate','こんさいの ロースト'],'hot',64,['carrot',1],['potato',1]),
  eggplantTomatoBake:meal(['ナスとトマトのオーブン焼き','Baked eggplant and tomato','ナスと トマトの オーブンやき'],'hot',78,['eggplant',1],['tomato',1]),
  harvestSkewers:meal(['収穫祭の野菜串','Harvest vegetable skewers','しゅうかくさいの やさいぐし'],'hot',145,['pumpkin',1],['sweetCorn',1],['eggplant',1]),
  strawberryWatermelonIce:meal(['イチゴとスイカの氷菓','Strawberry and watermelon ice','イチゴと スイカの こおりがし'],'sweet',120,['strawberry',1],['tomisatoWatermelon',1]),
  strawberryJam:meal(['イチゴジャム','Strawberry jam','イチゴジャム'],'sweet',98,['strawberry',2]),
  pumpkinPudding:meal(['カボチャプリン','Pumpkin pudding','カボチャプリン'],'sweet',66,['pumpkin',1]),
  carrotPumpkinCake:meal(['キャロットパンプキンケーキ','Carrot and pumpkin cake','キャロットパンプキンケーキ'],'sweet',88,['carrot',1],['pumpkin',1]),
  appleCompote:meal(['リンゴのコンポート','Apple compote','リンゴの コンポート'],'sweet',32,['apple',1]),
  pearSalad:meal(['ナシとキャベツのサラダ','Pear and cabbage salad','ナシと キャベツの サラダ'],'fresh',67,['pear',1],['cabbage',1]),
  peachSorbet:meal(['モモのシャーベット','Peach sorbet','モモの シャーベット'],'sweet',37,['peach',1]),
  mandarinJelly:meal(['ミカンのゼリー','Mandarin jelly','ミカンの ゼリー'],'sweet',35,['orange',1]),
  orchardFruitBowl:meal(['果樹園のフルーツ盛り','Orchard fruit bowl','かじゅえんの フルーツもり'],'fresh',91,['apple',1],['pear',1],['peach',1]),
  applePumpkinRoast:meal(['リンゴとカボチャのオーブン焼き','Apple and pumpkin roast','リンゴと カボチャの オーブンやき'],'hot',79,['apple',1],['pumpkin',1]),
  mandarinCarrotSoup:meal(['ミカン香るニンジンスープ','Mandarin carrot soup','ミカンかおる ニンジンスープ'],'soup',57,['orange',1],['carrot',1]),
  peachStrawberryParfait:meal(['モモとイチゴのパフェ','Peach and strawberry parfait','モモと イチゴの パフェ'],'sweet',79,['peach',1],['strawberry',1]),
  milkRoll:baked(['島のミルクロール','Island milk roll','しまの ミルクロール'],'hot',27,['islandMilk',1]),
  tomatoFocaccia:baked(['トマトのフォカッチャ','Tomato focaccia','トマトの フォカッチャ'],'hot',46,['tomato',1]),
  cornChewyBun:baked(['コーンのもちもちパン','Chewy corn bun','コーンの もちもちパン'],'hot',58,['sweetCorn',1]),
  pumpkinPocket:baked(['カボチャの包みパン','Pumpkin pocket bun','カボチャの つつみパン'],'hot',67,['pumpkin',1]),
  potatoFlatbread:baked(['ジャガイモの平焼きパン','Potato flatbread','ジャガイモの ひらやきパン'],'hot',47,['potato',1]),
  gardenOpenBread:baked(['畑野菜のオープンサンド','Garden vegetable open sandwich','はたけやさいの オープンサンド'],'fresh',77,['carrot',1],['cabbage',1]),
  eggplantTomatoPizza:baked(['ナスとトマトのピザ','Eggplant and tomato pizza','ナスと トマトの ピザ'],'hot',79,['tomato',1],['eggplant',1]),
  appleHandPie:baked(['リンゴの小さなパイ','Apple hand pie','リンゴの ちいさな パイ'],'sweet',43,['apple',1]),
  pearBraidedBread:baked(['ナシの編み込みパン','Pear braid','ナシの あみこみパン'],'sweet',45,['pear',1]),
  peachMilkBrioche:baked(['モモのミルクブリオッシュ','Peach milk brioche','モモの ミルクブリオッシュ'],'sweet',57,['peach',1],['islandMilk',1]),
  mandarinRingBread:baked(['ミカンのリングパン','Mandarin ring bread','ミカンの リングパン'],'sweet',45,['orange',1]),
  strawberryCreamBun:baked(['イチゴのクリームパン','Strawberry cream bun','イチゴの クリームパン'],'sweet',68,['strawberry',1],['islandMilk',1]),
  ...KITCHEN_FAMILY_RECIPES,
  ...COASTAL_AND_SEASONAL_RECIPES,
  ...ISLAND_CHAPTER_RECIPES,
  ...TOMISATO_LUNCH_RECIPES,
  ...ISLAND_TABLE_RECIPES,
  ...ISLAND_KITCHEN_FINAL_RECIPES,
} as const;
export type DishId=keyof typeof DISH_CATALOG;
export const DISH_IDS=Object.keys(DISH_CATALOG) as DishId[];
export const isBakeryDish=(id:DishId)=>'venue' in DISH_CATALOG[id];
export const KITCHEN_DISH_IDS=DISH_IDS.filter(id=>!isBakeryDish(id));
export const BAKERY_DISH_IDS=DISH_IDS.filter(isBakeryDish);
export const DISH_BATCHES=[1,3,5] as const;
