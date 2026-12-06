import type {Season} from './engine';
import {PANTRY_STOCK} from './islandKitchenFamilies';
export const SUPER_SITE='facility-supermarket' as const;
export const SUPER_NAME=['みのりスーパー','Harvest Supermarket','みのり スーパー'] as const;
export const SUPER_SHELVES=[
 ['islandRice','misoPaste','kelpStock','freshGinger'],
 ['firmTofu','islandNoodles','barleyTea','greenTeaLeaves'],
] as const;
export type SuperItem=(typeof SUPER_SHELVES)[number][number];
export const SUPER_ITEMS=SUPER_SHELVES.flat() as SuperItem[];
export const SUPER_STANDS=[['乾物と調味料の棚','Pantry aisle','かんぶつと ちょうみりょうの たな'],['豆腐・麺・お茶の棚','Tofu, noodles and tea','とうふ・めん・おちゃの たな'],['レジ','Checkout','レジ']] as const;
export const SUPER_HOURS=[8,20] as const;
export const SUPER_SPECIALS:Record<Season,{item:SuperItem;label:readonly[string,string,string]}>={
 spring:{item:'greenTeaLeaves',label:['春のお茶まつり','Spring tea fair','はるの おちゃまつり']},
 summer:{item:'barleyTea',label:['夏の麦茶フェア','Summer barley tea fair','なつの むぎちゃフェア']},
 autumn:{item:'islandRice',label:['秋の新米まつり','Autumn rice fair','あきの しんまいまつり']},
 winter:{item:'misoPaste',label:['冬のみそフェア','Winter miso fair','ふゆの みそフェア']},
};
export const superPrice=(id:SuperItem,season:Season)=>PANTRY_STOCK[id].price-(SUPER_SPECIALS[season].item===id?3:0);
export const validSuperQuantity=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=1&&n<=6;
export type SuperLine=Readonly<{id:SuperItem;quantity:number;unit:number}>;
export type SuperReceipt=Readonly<{version:1;revision:number;day:number;season:Season;lines:readonly SuperLine[];total:number}>;
export function readSuperReceipt(raw:unknown):SuperReceipt|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==6)return;
 const {version,revision,day,season,lines,total}=raw as Partial<SuperReceipt>;
 if(version!==1||typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<1||revision>1_000_000||
    typeof day!=='number'||!Number.isSafeInteger(day)||day<1||!season||!Object.hasOwn(SUPER_SPECIALS,season)||
    !Array.isArray(lines)||lines.length<1||lines.length>8)return;
 // A paid receipt is a historical display, not a price quote or a source of coins.
 let count=0,cost=0;const seen=new Set<SuperItem>();
 for(const line of lines){
  if(!line||typeof line!=='object'||Array.isArray(line)||Object.keys(line).length!==3||
     !SUPER_ITEMS.includes(line.id)||seen.has(line.id)||!validSuperQuantity(line.quantity)||!Number.isSafeInteger(line.unit)||line.unit<1||line.unit>999)return;
  count+=line.quantity;cost+=line.quantity*line.unit;seen.add(line.id);
 }
 if(count>12||cost!==total)return;
 return {version,revision,day,season,total,lines:SUPER_ITEMS.flatMap(id=>lines.filter(l=>l.id===id).map(l=>({id,quantity:l.quantity,unit:l.unit})))};
}
export const sameSuperReceipt=(a:SuperReceipt|undefined,b:SuperReceipt|undefined)=>
 a===b||!!a&&!!b&&a.revision===b.revision&&a.day===b.day&&a.season===b.season&&a.total===b.total&&
 a.lines.length===b.lines.length&&a.lines.every((l,i)=>l.id===b.lines[i].id&&l.quantity===b.lines[i].quantity&&l.unit===b.lines[i].unit);
