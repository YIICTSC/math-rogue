import type {IslandPoint} from './engine';
import type {MuseumRoom} from './museumHabitatLayouts';

export const MUSEUM_TOUR_HOURS=[9,17] as const;
export const MUSEUM_GUIDE_MARKER={x:8.33,z:13.28} as const;
export function museumTourOpen(hour:number){
 return Number.isInteger(hour)&&hour>=MUSEUM_TOUR_HOURS[0]&&hour<MUSEUM_TOUR_HOURS[1];
}
export function isNearMuseumGuide(position:IslandPoint){
 return Math.hypot(position.x-MUSEUM_GUIDE_MARKER.x,position.z-MUSEUM_GUIDE_MARKER.z)<=1.65;
}
export function museumFeaturedRoom(day:number,rooms:readonly {id:MuseumRoom;displayed:number}[]):MuseumRoom|'space'{
 const available=rooms.filter(room=>room.displayed>0);
 if(!available.length)return 'space';
 const index=Number.isSafeInteger(day)&&day>=1?(day-1)%available.length:0;
 return available[index].id;
}
