import {type IslandPoint,type IslandState,type IslandTraversalBlock} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {cafeMenu,cafeWalkable} from './islandCafeActions';
import {freePositionAllowed,movementCell} from './freeMovement';
import {HOTEL_CAFE_SEAT,hotelSightseeingMinute,planHotelSightseeing,sampleHotelSightseeing} from './islandHotelSightseeing';
import {HOTEL_TASTING_DISHES,type HotelTastingDish,type HotelTastingGuest} from './islandHotelCafeTastingData';

export type HotelTastingResult='done'|'closed'|'unavailable'|'too-far'|'no-stock'|'duplicate'|'stale'|'save-failed';
export const nearHotelCafeGuest=(p:IslandPoint)=>{
 if(!freePositionAllowed(p,cafeWalkable))return false;
 const q=movementCell(p);
 return Math.abs(q.x-HOTEL_CAFE_SEAT.x)+Math.abs(q.z-HOTEL_CAFE_SEAT.z)<=1;
};
export function hotelCafeOffer(s:IslandState,guest:HotelTastingGuest){
 const menu=cafeMenu(s),dish=menu.orders[guest]?.dish as HotelTastingDish|undefined;
 const booked=s.hotel?.day===menu.day&&s.hotel.stays.find(stay=>stay.guest===guest);
 if(!dish||!HOTEL_TASTING_DISHES.includes(dish)||!booked)return;
 const stock=s.inventory[dish],served=s.hotel?.tasting?.day===menu.day;
 return {guest,dish,stock,served,open:menu.open,key:JSON.stringify([s.seed,s.mode,s.createdAt,menu.day,guest,dish,stock,s.hotel]),day:menu.day};
}
export function applyHotelTasting(s:IslandState,p:IslandPoint,guest:HotelTastingGuest,key:string,now=Date.now(),blocks?:IslandTraversalBlock):{code:HotelTastingResult;next?:IslandState}{
 if(!atIslandFacility(s,'facility-cafe')||!s.hotel)return {code:'unavailable'};
 const offer=hotelCafeOffer(s,guest),h=s.hotel;
 if(!offer)return {code:'unavailable'};
 if(h.tasting&&h.tasting.day>offer.day)return {code:'stale'};
 if(offer.key!==key)return {code:'stale'};
 if(offer.served)return {code:'duplicate'};
 if(!offer.open)return {code:'closed'};
 const current=sampleHotelSightseeing(planHotelSightseeing(s,blocks,'cafe'),hotelSightseeingMinute(s,now));
 if(current?.zone!=='cafe'||current.guest!==guest||current.phase!=='visiting')return {code:'unavailable'};
 if(!nearHotelCafeGuest(p))return {code:'too-far'};
 if(!Number.isSafeInteger(offer.stock)||offer.stock<1)return {code:'no-stock'};
 const stay=h.stays.find(row=>row.guest===guest)!;
 const care=h.care?.day===offer.day?h.care.guests.find(row=>row.guest===guest)?.bonus??0:0;
 const park=h.park?.day===offer.day&&h.park.guest===guest?(h.park.lastBonus??Number(h.park.bonus>0)):0;
 const lastBonus=stay.stars+care+park>=5?0:1;
 return {code:'done',next:{...s,inventory:{...s.inventory,[offer.dish]:offer.stock-1},hotel:{
  ...h,tasting:{version:1,day:offer.day,guest,dish:offer.dish,visits:(h.tasting?.visits??0)+1,bonus:(h.tasting?.bonus??0)+lastBonus,lastBonus},
 }}};
}
