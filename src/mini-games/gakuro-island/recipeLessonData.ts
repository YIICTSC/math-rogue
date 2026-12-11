import {CROP_CATALOG,DISH_CATALOG,type DishId,type DishIngredient} from './farmCatalog';
import {PANTRY_STOCK,isPantryItem} from './islandKitchenFamilies';
import {BAKING_SUPPLIES,type BakingSupply} from './islandBakeryData';
import {FISH_CATALOG,type FishId} from './fishCatalog';
import {SEA_CATALOG,type SeaId} from './seaCatalog';
import {FRUIT,isFruit} from './orchardData';

type Ingredient=DishIngredient[0];
export const FOOD_CLUES=['grain','produce','protein','dairy','fruit'] as const;
export type FoodClue=(typeof FOOD_CLUES)[number];
export type Measure='weight'|'volume'|'count';
export const PRACTICE_UNITS=['g','mL','count'] as const;

export function islandIngredientColor(id:Ingredient):string{
 if(isFruit(id))return FRUIT[id].color;
 if(isPantryItem(id))return PANTRY_STOCK[id].color;
 if(Object.hasOwn(CROP_CATALOG,id))return CROP_CATALOG[id as keyof typeof CROP_CATALOG].color;
 if(Object.hasOwn(BAKING_SUPPLIES,id))return BAKING_SUPPLIES[id as BakingSupply].color;
 if(Object.hasOwn(FISH_CATALOG,id))return FISH_CATALOG[id as FishId].color;
 if(Object.hasOwn(SEA_CATALOG,id))return SEA_CATALOG[id as SeaId].color;
 return '#d5b981';
}

export function recipeLearningCard(dish:DishId,qty:number){
 const portions=[1,2,3,5].includes(qty)?qty:1;
 const recipe=DISH_CATALOG[dish];
 const ingredients=recipe.ingredients.map(([id,perPlate])=>({id,perPlate,total:perPlate*portions}));
 const kinds=new Set<FoodClue>(),seen=new Set<string>([dish]);
 const add=(id:Ingredient)=>{
  if(isFruit(id)||id==='tomisatoWatermelon'||id==='strawberry')kinds.add('fruit');
  else if(Object.hasOwn(CROP_CATALOG,id)||id==='seaLettuce')kinds.add('produce');
  else if(id==='islandRice'||id==='islandNoodles'||id==='wheatFlour'||id==='sweetRiceFlour')kinds.add('grain');
  else if(id==='islandMilk')kinds.add('dairy');
  else if(id==='proofedDough'){kinds.add('grain');kinds.add('dairy');}
  else if(id==='firmTofu'||id==='chickenThigh'||id==='kinako'||Object.hasOwn(FISH_CATALOG,id)||Object.hasOwn(SEA_CATALOG,id))kinds.add('protein');
  else if(!seen.has(id)&&Object.hasOwn(DISH_CATALOG,id)){
   seen.add(id);
   for(const [sub] of DISH_CATALOG[id as DishId].ingredients)add(sub);
  }
 };
 for(const {id} of ingredients)add(id);
 const liquid=ingredients.find(({id})=>id==='islandMilk'||id==='kelpStock')?.id;
 const dry=ingredients.find(({id})=>id==='islandRice'||id==='islandNoodles'||id==='wheatFlour'||id==='sweetRiceFlour'||id==='kinako')?.id;
 const countable=ingredients.find(({id})=>isFruit(id)||Object.hasOwn(CROP_CATALOG,id))?.id;
 const measure:Measure=liquid||recipe.group==='drink'||recipe.group==='soup'?'volume':dry?'weight':countable?'count':recipe.group==='set'?'count':'weight';
 const mathExample={
  volume:{number:100,unit:'mL'},weight:{number:50,unit:'g'},count:{number:1,unit:'count'},
 }[measure] as {number:number;unit:(typeof PRACTICE_UNITS)[number]};
 return {portions,ingredients,clues:FOOD_CLUES.filter(c=>kinds.has(c)),measure,mathExample};
}
