// Old saves cannot contain rooms authored in a later era. Fix fixtures at the last
// real ID for that version rather than accidentally granting all future regions.
import {ROOM_IDS,ROUTE_IDS} from '../src/mini-games/re-chronicle/save.ts';
function through(ids,last){const i=ids.indexOf(last);if(i<0)throw Error('Missing historic frontier '+last);return ids.slice(0,i+1);}
export const atForty={rooms:through(ROOM_IDS,'canopyExchange'),routes:through(ROUTE_IDS,'saltglassFerry')};
export const atSixty={rooms:through(ROOM_IDS,'skywatchLedge'),routes:through(ROUTE_IDS,'summitBeaconReturn')};

export const atEighty={rooms:through(ROOM_IDS,'vesperIndex'),routes:through(ROUTE_IDS,'vesperCastle')};
