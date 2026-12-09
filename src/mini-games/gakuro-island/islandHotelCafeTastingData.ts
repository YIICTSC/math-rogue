import {CAFE_MENU} from './islandCafeData';
export type HotelTastingGuest=0|1|2;
export const HOTEL_TASTING_DISHES=CAFE_MENU.flat();
export type HotelTastingDish=(typeof HOTEL_TASTING_DISHES)[number];
export type HotelTastingLedger=Readonly<{version:1;day:number;guest:HotelTastingGuest;dish:HotelTastingDish;visits:number;bonus:number;lastBonus:0|1}>;

export function readHotelTasting(raw:unknown):HotelTastingLedger|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==7)return;
 const {version,day,guest,dish,visits,bonus,lastBonus}=raw as HotelTastingLedger;
 if(version!==1||!Number.isSafeInteger(day)||day<1||day>1e7||(guest!==0&&guest!==1&&guest!==2)||
   !HOTEL_TASTING_DISHES.includes(dish)||!Number.isSafeInteger(visits)||visits<1||visits>day||
   !Number.isSafeInteger(bonus)||bonus<0||bonus>visits||(lastBonus!==0&&lastBonus!==1)||lastBonus>bonus||bonus-lastBonus>visits-1)return;
 return {version,day,guest,dish,visits,bonus,lastBonus};
}
