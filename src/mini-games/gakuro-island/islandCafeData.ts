import {DISH_CATALOG,type DishId} from './farmCatalog';
export const CAFE_HOURS={open:10,close:19} as const;
export const CAFE_MENU=[
 ['tomatoSalad','carrotSoup','watermelonSorbet'],
 ['cabbageSlaw','potatoMash','strawberrySundae'],
 ['tomatoCornSalad','pumpkinPotage','eggplantTomatoBake'],
] as const satisfies readonly (readonly DishId[])[];
export interface CafeReceipt {menu:0|1|2;order:0|1|2;dish:DishId;servings:1|2;coins:number}
export interface IslandCafeLedger{version:1;day:number;receipts:CafeReceipt[]}
export function cafeRecipe(menu:number,order:number):CafeReceipt|undefined{
 if((menu!==0&&menu!==1&&menu!==2)||(order!==0&&order!==1&&order!==2))return;
 const dish=CAFE_MENU[menu][order],servings=order===1?2:1;
 // Reward prepared food at its market value, plus a small service bonus.
 return {menu,order,dish,servings,coins:DISH_CATALOG[dish].price*servings+6};
}
export function parseIslandCafe(v:unknown):IslandCafeLedger|undefined{
 if(!v||typeof v!=='object'||Array.isArray(v))return;
 const r=v as Partial<IslandCafeLedger>;
 if(r.version!==1||typeof r.day!=='number'||!Number.isInteger(r.day)||r.day<1||r.day>100_000||
    !Array.isArray(r.receipts)||r.receipts.length<1||r.receipts.length>3)return;
 const receipts:CafeReceipt[]=[];
 for(const row of r.receipts){
  if(!row||typeof row!=='object'||Array.isArray(row))return;
  const entry=cafeRecipe(row.menu,row.order);
  if(!entry||entry.dish!==row.dish||entry.servings!==row.servings||entry.coins!==row.coins||
     receipts.some(prior=>prior.menu!==entry.menu||prior.order===entry.order))return;
  receipts.push(entry);
 }
 return {version:1,day:r.day,receipts};
}
export function sameIslandCafe(a?:IslandCafeLedger,b?:IslandCafeLedger){
 return a===b||Boolean(a&&b&&a.day===b.day&&a.receipts.length===b.receipts.length&&a.receipts.every((e,i)=>{
  const r=b.receipts[i];return e.menu===r.menu&&e.order===r.order&&e.dish===r.dish&&e.servings===r.servings&&e.coins===r.coins;
 }));
}
