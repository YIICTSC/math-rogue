import {DISH_CATALOG,DISH_IDS,type DishId} from './farmCatalog';
export type RecipeJournal=Readonly<{version:1;made:readonly DishId[]}>;
export function parseRecipeJournal(raw:unknown):RecipeJournal|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const r=raw as Partial<RecipeJournal>;
 if(r.version!==1||!Array.isArray(r.made)||!r.made.length||r.made.length>DISH_IDS.length||
  !r.made.every(k=>typeof k==='string'&&Object.hasOwn(DISH_CATALOG,k))||new Set(r.made).size!==r.made.length)return;
 return {version:1,made:DISH_IDS.filter(id=>r.made!.includes(id))};
}
export const sameRecipeJournal=(a:RecipeJournal|undefined,b:RecipeJournal|undefined)=>
 (a?.made.length??0)===(b?.made.length??0)&&((a?.made??[]).every((id,i)=>b?.made[i]===id));
export function addMadeRecipe(previous:RecipeJournal|undefined,id:DishId):RecipeJournal{
 if(previous?.made.includes(id))return previous;
 const made=new Set(previous?.made??[]);made.add(id);
 return {version:1,made:DISH_IDS.filter(d=>made.has(d))};
}
