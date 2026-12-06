import type {DishId} from './farmCatalog';
type Menu={title:readonly [string,string,string];tray:DishId;extra:DishId;guests:2|3|4};
export const ISLAND_LUNCH_MENUS=[
 {title:['畑の給食','Garden lunch','はたけの きゅうしょく'],tray:'islandCanteenTray',extra:'barleyIcedTea',guests:2},
 {title:['ほっとするおかゆ膳','Orchard porridge lunch','ほっとする おかゆぜん'],tray:'orchardCanteenTray',extra:'islandGreenTea',guests:3},
 {title:['ひんやり夏の献立','Cool summer lunch','ひんやり なつの こんだて'],tray:'summerCanteenTray',extra:'appleCompote',guests:2},
 {title:['パン工房の献立','Bakehouse lunch','パンこうぼうの こんだて'],tray:'bakerCanteenTray',extra:'mandarinJelly',guests:4},
] as const satisfies readonly Menu[];
export const ISLAND_LOCAL_LUNCH_MENUS=[
 {title:['富里にちなんだスイカの給食','Tomisato-inspired watermelon lunch','とみさとに ちなんだ スイカの きゅうしょく'],tray:'tomisatoSummerTray',extra:'freshWatermelonSlice',guests:2},
 {title:['きなこあげパンの給食','Kinako fried-bread lunch','きなこ あげパンの きゅうしょく'],tray:'islandFriedBreadTray',extra:'peachMilkDrink',guests:2},
] as const satisfies readonly Menu[];
export const ISLAND_ALL_LUNCH_MENUS=[...ISLAND_LUNCH_MENUS,...ISLAND_LOCAL_LUNCH_MENUS] as const;
export const LOCAL_MENU_INDEXES=ISLAND_LOCAL_LUNCH_MENUS.map((_,i)=>ISLAND_LUNCH_MENUS.length+i);
export const isLocalLunchMenu=(index:unknown):index is number=>typeof index==='number'&&Number.isInteger(index)&&LOCAL_MENU_INDEXES.includes(index);
export const LUNCH_HOURS={open:9,close:20} as const;
export const LUNCH_BONUS=10;
export type IslandLunchReceipt=Readonly<{version:1;day:number;menu:number}>;
export function parseIslandLunchReceipt(raw:unknown):IslandLunchReceipt|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const d=raw as Partial<IslandLunchReceipt>;
 if(d.version!==1||typeof d.day!=='number'||!Number.isSafeInteger(d.day)||d.day<1||d.day>100_000||
  typeof d.menu!=='number'||!Number.isSafeInteger(d.menu)||d.menu<0||d.menu>=ISLAND_ALL_LUNCH_MENUS.length)return;
 return {version:1,day:d.day,menu:d.menu};
}
export const sameLunchReceipt=(a:IslandLunchReceipt|undefined,b:IslandLunchReceipt|undefined)=>a?.day===b?.day&&a?.menu===b?.menu;
