import {HOTEL_GUESTS} from './islandHotelData';
import {hotelWalkerGuest} from './islandHotelTourists';
import {LODGE_GUESTS,isLodgeGuestId} from './islandLodgeGuests';
import {ISLAND_VISITOR_CHATS} from './islandLodgeVisitorTalk';
import type {IslandVisitorId} from './islandVisitorVisual';
export function islandVisitorDialogue(id:IslandVisitorId,lang:0|1|2){
 if(isLodgeGuestId(id))return {name:LODGE_GUESTS[id].name[lang],text:ISLAND_VISITOR_CHATS[id][lang]};
 const guest=HOTEL_GUESTS[hotelWalkerGuest(id)??0];
 return {name:guest.name[lang],text:guest.clue[lang]};
}
