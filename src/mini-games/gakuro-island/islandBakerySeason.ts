import type {Season} from './engine';
import {DISH_CATALOG,type CropId,type DishId} from './farmCatalog';

/** A noticeboard activity, not a new recipe, prize, or seasonal restriction. */
export const BAKERY_SEASON_ORDER={
 spring:{crop:'strawberry',choices:['potatoFlatbread','strawberryCreamBun','milkRoll']},
 summer:{crop:'sweetCorn',choices:['cornChewyBun','tomatoFocaccia','strawberryCreamBun']},
 autumn:{crop:'pumpkin',choices:['appleHandPie','pearBraidedBread','pumpkinPocket']},
 winter:{crop:'cabbage',choices:['mandarinRingBread','gardenOpenBread','milkRoll']},
} as const satisfies Record<Season,{crop:CropId;choices:readonly [DishId,DishId,DishId]}>;
export function matchesBakerySeason(season:Season,choice:DishId){
 const {crop,choices}=BAKERY_SEASON_ORDER[season];
 return (choices as readonly DishId[]).includes(choice)&&DISH_CATALOG[choice].ingredients.some(([ingredient])=>ingredient===crop);
}
export const BAKERY_SHOWCASE_SEASONS=['spring','summer','autumn','winter'] as const;
export const BAKERY_KEEPER={x:2.02,z:.48};
export const BAKERY_SHOWCASE={x:4.04,z:.50};
