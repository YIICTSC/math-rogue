import {type IslandState,getConditions} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {RESORT_SITE} from './islandResortData';
import {emptyIslandHotel,HOTEL_GUESTS,HOTEL_GOODS,HOTEL_GOODS_IDS,HOTEL_STAFF_IDS,HOTEL_THEME_IDS,HOTEL_UPGRADE,hotelStayReward,islandHotelRating,type HotelGoods,type HotelStaff,type HotelTheme} from './islandHotelData';
export type HotelCommand={kind:'theme';room:number;theme:HotelTheme}|{kind:'staff';staff:HotelStaff}|{kind:'host';guest:number;room:number}|{kind:'ship';item:HotelGoods}|{kind:'expand'};
export type HotelResult='done'|'unavailable'|'closed'|'stale'|'duplicate'|'occupied'|'requirements'|'not-enough'|'save-failed';

export function hotelRound(s:IslandState){
 const {day,hour}=getConditions(s),stored=s.hotel,today=stored?.day===day;
 const ledger=!stored?emptyIslandHotel(day):today?stored:{...stored,day,stays:[],shipped:false};
 return {ledger,day,guests:HOTEL_GUESTS.map((_,i)=>(day-1+i)%HOTEL_GUESTS.length).slice(0,ledger.rooms.length),
  open:hour>=7&&hour<22&&(!stored||day>=stored.day),key:JSON.stringify([s.seed,s.createdAt,s.mode,day,stored])};
}
export function applyIslandHotel(s:IslandState,key:string,cmd:HotelCommand):{code:HotelResult;next?:IslandState}{
 if(!atIslandFacility(s,RESORT_SITE))return {code:'unavailable'};
 const r=hotelRound(s);
 if(key!==r.key)return {code:'stale'};
 if(!r.open)return {code:'closed'};
 const h=r.ledger,paid=(change:Partial<IslandState>)=>({code:'done' as const,next:{...s,...change}});
 const save=(next:Partial<typeof h>)=>paid({hotel:{...h,...next}});
 const validRoom=(i:number)=>Number.isInteger(i)&&i>=0&&i<h.rooms.length;
 const occupied=(room:number)=>h.stays.some(stay=>stay.room===room);
 switch(cmd.kind){
 case 'theme':
  if(!validRoom(cmd.room)||!HOTEL_THEME_IDS.includes(cmd.theme))return {code:'unavailable'};
  if(occupied(cmd.room))return {code:'occupied'};
  if(h.rooms[cmd.room]===cmd.theme)return {code:'duplicate'};
  return save({rooms:h.rooms.map((theme,i)=>i===cmd.room?cmd.theme:theme)});
 case 'staff':
  if(!HOTEL_STAFF_IDS.includes(cmd.staff))return {code:'unavailable'};
  if(h.staff===cmd.staff)return {code:'duplicate'};
  return save({staff:cmd.staff});
 case 'host': {
  if(!validRoom(cmd.room)||!r.guests.includes(cmd.guest))return {code:'unavailable'};
  if(h.stays.some(stay=>stay.guest===cmd.guest))return {code:'duplicate'};
  if(occupied(cmd.room))return {code:'occupied'};
  const guest=HOTEL_GUESTS[cmd.guest],stars=2+(guest.theme===h.rooms[cmd.room]?2:0)+(guest.staff===h.staff?1:0),reward=hotelStayReward(stars);
  return paid({hotel:{...h,guests:h.guests+1,stars:h.stars+stars,stays:[...h.stays,{guest:cmd.guest,room:cmd.room,stars,reward}]},coins:s.coins+reward});
 }
 case 'ship':
  if(!HOTEL_GOODS_IDS.includes(cmd.item))return {code:'unavailable'};
  if(!h.stays.length)return {code:'requirements'};
  if(h.shipped)return {code:'duplicate'};
  if(s.inventory[cmd.item]<1)return {code:'not-enough'};
  return paid({hotel:{...h,shipped:true,shipments:h.shipments+1},coins:s.coins+HOTEL_GOODS[cmd.item].reward,inventory:{...s.inventory,[cmd.item]:s.inventory[cmd.item]-1}});
 case 'expand':
  if(h.rooms.length>1)return {code:'duplicate'};
  if(h.guests<HOTEL_UPGRADE.minStays||islandHotelRating(h)<HOTEL_UPGRADE.minStars)return {code:'requirements'};
  if(s.coins<HOTEL_UPGRADE.coins||s.inventory.wood<HOTEL_UPGRADE.wood||s.inventory.stone<HOTEL_UPGRADE.stone)return {code:'not-enough'};
  return paid({hotel:{...h,rooms:[...h.rooms,'wood']},coins:s.coins-HOTEL_UPGRADE.coins,
    inventory:{...s.inventory,wood:s.inventory.wood-HOTEL_UPGRADE.wood,stone:s.inventory.stone-HOTEL_UPGRADE.stone}});
 default:return {code:'unavailable'};
 }
}
