import type {Garden} from './state';
import type {Goods,Text} from './content';
import {owner,propFor} from './plot';

export const FURNITURE_DYES={
 sage:{name:['若葉の布','Sage fabric','わかばの ぬの'] as Text,resource:'ore',cost:1},
 wine:{name:['葡萄色の布','Wine fabric','ぶどういろの ぬの'] as Text,resource:'ore',cost:1},
 walnut:{name:['胡桃色の木','Walnut stain','くるみいろの き'] as Text,resource:'timber',cost:1},
 ash:{name:['白木の仕上げ','Pale ash finish','しらきの しあげ'] as Text,resource:'timber',cost:1},
} as const;
export type FurnitureDye=keyof typeof FURNITURE_DYES;
export type FurnitureDyes=Record<number,FurnitureDye>;
const choices:Readonly<Record<number,readonly FurnitureDye[]>>={
 10000184:['sage','wine'], // bed: blanket only
 10000040:['sage','wine'], // stall: colored canopy bands only
 10000036:['walnut','ash'], // bench: wood slats, metal unchanged
};
export function furnitureDyeChoices(piece:number){const p=propFor(piece);return p?choices[p.id]??[]:[];}
export function furnitureDye(home:Pick<Garden,'furnitureDyes'>,anchor:number){return home.furnitureDyes?.[anchor]??null;}
export function furnitureDyeSheet(piece:number,dye:FurnitureDye|null){
 const p=propFor(piece);if(!p)return '';
 return dye&&furnitureDyeChoices(piece).includes(dye)?'dyes/'+p.id+'-'+dye:'webp/'+p.file;
}
export function validFurnitureDyes(value:unknown,plot:Garden['plot']):value is Garden['furnitureDyes']{
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value)||!Object.keys(value).length)return false;
 return Object.entries(value).every(([key,dye])=>{
  const anchor=Number(key);
  return Number.isInteger(anchor)&&String(anchor)===key&&anchor>=0&&anchor<(plot?.length??0)&&owner(plot,anchor)===anchor&&
   furnitureDyeChoices(plot![anchor].at(-1)??-1).includes(dye as FurnitureDye);
 });
}
export function removeFurnitureDye(home:Garden,anchor:number){
 if(!home.furnitureDyes||!Object.hasOwn(home.furnitureDyes,anchor))return;
 const next={...home.furnitureDyes};delete next[anchor];
 if(Object.keys(next).length)home.furnitureDyes=next;else delete home.furnitureDyes;
}
export function transferFurnitureDye(home:Garden,from:number,to:number){
 if(from===to)return;
 const dye=furnitureDye(home,from);removeFurnitureDye(home,from);
 if(dye)home.furnitureDyes={...home.furnitureDyes,[to]:dye};
}
export function applyFurnitureDye(home:Garden,goods:Goods,anchor:number,piece:number,dye:FurnitureDye|null){
 if(!Number.isInteger(anchor)||owner(home.plot,anchor)!==anchor||home.plot?.[anchor]?.at(-1)!==piece||
  !furnitureDyeChoices(piece).length||(dye!==null&&!furnitureDyeChoices(piece).includes(dye))||
  !validFurnitureDyes(home.furnitureDyes,home.plot)||furnitureDye(home,anchor)===dye)return false;
 if(dye===null){removeFurnitureDye(home,anchor);return true;}
 const {resource,cost}=FURNITURE_DYES[dye];
 if(!Number.isSafeInteger(goods[resource])||goods[resource]<cost)return false;
 goods[resource]-=cost;home.furnitureDyes={...home.furnitureDyes,[anchor]:dye};
 return true;
}
