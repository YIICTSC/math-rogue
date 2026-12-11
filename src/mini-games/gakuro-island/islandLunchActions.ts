import {atIslandFacility} from './islandFacilityApproach';
import {getConditions,MAX_COINS,type IslandPoint,type IslandState} from './engine';
import {DISH_CATALOG} from './farmCatalog';
import {freePositionAllowed,movementCell} from './freeMovement';
import {orchardEntrance} from './orchardActions';
import {ISLAND_ALL_LUNCH_MENUS,ISLAND_LUNCH_MENUS,LOCAL_MENU_INDEXES,isLocalLunchMenu,LUNCH_BONUS,LUNCH_HOURS,parseIslandLunchReceipt,sameLunchReceipt,type IslandLunchReceipt} from './islandLunchMenu';
export const LUNCH_ENTRY={x:3,z:5};
export const LUNCH_COUNTER={x:3,z:1};
export const LUNCH_TABLES=[{x:1,z:3},{x:5,z:3}] as const;
const distance=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const lunchWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<6&&
 [LUNCH_COUNTER,...LUNCH_TABLES].every(q=>distance(p,q)!==0);
export const atLunchCounter=(p:IslandPoint)=>freePositionAllowed(p,lunchWalkable)&&distance(movementCell(p),LUNCH_COUNTER)===1;
export function lunchMenu(s:IslandState,preferred?:number){
 const {day,hour}=getConditions(s),daily=((day-1+[...s.seed].reduce((n,c)=>(n+(c.codePointAt(0)??0))%ISLAND_LUNCH_MENUS.length,0))%ISLAND_LUNCH_MENUS.length);
 const servedReceipt=s.lunchReceipt?.day===day?parseIslandLunchReceipt(s.lunchReceipt):undefined;
 const index=servedReceipt?.menu??(isLocalLunchMenu(preferred)?preferred:daily);
 const menu=ISLAND_ALL_LUNCH_MENUS[index];
 return {day,daily,index,menu,choices:[daily,...LOCAL_MENU_INDEXES],reward:(DISH_CATALOG[menu.tray].price+DISH_CATALOG[menu.extra].price)*menu.guests+LUNCH_BONUS,
  open:hour>=LUNCH_HOURS.open&&hour<LUNCH_HOURS.close,served:s.lunchReceipt?.day===day};
}
export type LunchTicket=Readonly<{seed:string;createdAt:number;mode:IslandState['mode'];day:number;menu:number;trayStock:number;extraStock:number;coins:number;prior?:IslandLunchReceipt}>;
export type LunchCode='served'|'too-far'|'closed'|'clock'|'already'|'stock'|'wallet-full'|'stale'|'save-failed';
export function lunchTicketMatches(s:IslandState,t:LunchTicket){
 const menu=ISLAND_ALL_LUNCH_MENUS[t.menu];
 return Boolean(menu&&s.seed===t.seed&&s.createdAt===t.createdAt&&s.mode===t.mode&&s.coins===t.coins&&
   s.inventory[menu.tray]===t.trayStock&&s.inventory[menu.extra]===t.extraStock&&sameLunchReceipt(s.lunchReceipt,t.prior));
}
export function reviewIslandLunch(s:IslandState,p:IslandPoint,preferred?:number):{ticket:LunchTicket}|{code:LunchCode}{
 if((!orchardEntrance(s)&&!atIslandFacility(s,'facility-lunch'))||!atLunchCounter(p))return {code:'too-far'};
 const v=lunchMenu(s,preferred);
 if(isLocalLunchMenu(v.index)&&!atIslandFacility(s,'facility-lunch'))return {code:'too-far'};
 if(!v.open)return {code:'closed'};
 if(v.day>100_000||s.lunchReceipt&&(!parseIslandLunchReceipt(s.lunchReceipt)||s.lunchReceipt.day>v.day))return {code:'clock'};
 if(v.served)return {code:'already'};
 const trayStock=s.inventory[v.menu.tray],extraStock=s.inventory[v.menu.extra];
 if(trayStock<v.menu.guests||extraStock<v.menu.guests)return {code:'stock'};
 if(s.coins+v.reward>MAX_COINS)return {code:'wallet-full'};
 return {ticket:{seed:s.seed,createdAt:s.createdAt,mode:s.mode,day:v.day,menu:v.index,trayStock,extraStock,coins:s.coins,prior:s.lunchReceipt}};
}
export function serveIslandLunch(s:IslandState,p:IslandPoint,t:LunchTicket):{code:LunchCode;next?:IslandState}{
 const v=lunchMenu(s,t.menu);
 if(v.day!==t.day||v.index!==t.menu||!lunchTicketMatches(s,t))return {code:'stale'};
 const checked=reviewIslandLunch(s,p,t.menu);if('code'in checked)return checked;
 const inventory={...s.inventory};
 inventory[v.menu.tray]-=v.menu.guests;inventory[v.menu.extra]-=v.menu.guests;
 return {code:'served',next:{...s,inventory,coins:s.coins+v.reward,lunchReceipt:{version:1,day:v.day,menu:v.index}}};
}
