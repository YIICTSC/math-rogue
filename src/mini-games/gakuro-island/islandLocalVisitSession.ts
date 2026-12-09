import {createIslandVisitPreview,type IslandVisitPreview} from './islandVisitPreview';

type Host=symbol;
export type IslandLocalVisitSeat=Readonly<{kind:'local-preview-seat'}>;
type SeatStatus=Readonly<{seat:IslandLocalVisitSeat;until:number|null}>;
type Session=Readonly<{
 host:Host; capacity:2|3|4; lastAt:number; expiresAt:number;
 preview:IslandVisitPreview|null; seats:readonly SeatStatus[];
}>;
const validTime=(time:number)=>Number.isSafeInteger(time)&&time>=0;
const active=(s:Session,now:number)=>s.preview!==null&&validTime(now)&&now>=s.lastAt&&now<s.expiresAt;
const liveSeats=(s:Session,now:number)=>s.seats.filter(slot=>slot.until===null||now<slot.until);
const change=(s:Session,now:number,seats:SeatStatus[])=>Object.freeze({...s,lastAt:now,seats:Object.freeze(seats)});
const validSeat=(slot:SeatStatus,seat:IslandLocalVisitSeat)=>slot.seat===seat;

/** Local simulation only. Advance a single current snapshot in order; do not serialize it or use it as authorization. */
export function openIslandLocalVisit(owner:Host,preview:IslandVisitPreview,capacity:2|3|4,now:number,expiresAt:number):Session|null{
 if(typeof owner!=='symbol'||![2,3,4].includes(capacity)||!validTime(now)||!validTime(expiresAt)||expiresAt<=now
  ||preview.version!==1||preview.access!=='view-only'
  ||!Number.isSafeInteger(preview.width)||!Number.isSafeInteger(preview.height)
  ||preview.width<1||preview.height<1||preview.width>64||preview.height>64
  ||!Array.isArray(preview.terrain)||preview.terrain.length!==preview.width*preview.height)return null;
 const snapshot=createIslandVisitPreview({width:preview.width,height:preview.height,
  tiles:preview.terrain.map((terrain,i)=>({x:i%preview.width,z:Math.floor(i/preview.width),terrain}))});
 if(!snapshot)return null;
 return Object.freeze({host:owner,capacity,lastAt:now,expiresAt,preview:snapshot,seats:Object.freeze([])});
}

export function closeIslandLocalVisit(s:Session,owner:Host,now:number):Session{
 if(owner!==s.host||!validTime(now)||now<s.lastAt||!s.preview)return s;
 return Object.freeze({...s,preview:null,lastAt:now,seats:Object.freeze([])});
}
export function joinIslandLocalVisit(s:Session,now:number):{session:Session;seat:IslandLocalVisitSeat|null}{
 if(!active(s,now))return Object.freeze({session:s,seat:null});
 const live=liveSeats(s,now);
 if(live.length>=s.capacity)return Object.freeze({session:s,seat:null});
 // The seat is only an object reference in this local simulation, not a transferable ID or credential.
 const seat:IslandLocalVisitSeat=Object.freeze({kind:'local-preview-seat'});
 return Object.freeze({session:change(s,now,[...live,Object.freeze({seat,until:null})]),seat});
}
export function disconnectIslandLocalVisit(s:Session,seat:IslandLocalVisitSeat,now:number,graceMs:number):Session{
 if(!active(s,now)||!Number.isSafeInteger(graceMs)||graceMs<=0)return s;
 const live=liveSeats(s,now);
 if(!live.some(slot=>validSeat(slot,seat)&&slot.until===null))return s;
 const until=now+Math.min(graceMs,s.expiresAt-now);
 return change(s,now,live.map(slot=>validSeat(slot,seat)?Object.freeze({seat,until}):slot));
}
export function reconnectIslandLocalVisit(s:Session,seat:IslandLocalVisitSeat,now:number):Session{
 if(!active(s,now))return s;
 const live=liveSeats(s,now);
 if(!live.some(slot=>validSeat(slot,seat)&&slot.until!==null))return s;
 return change(s,now,live.map(slot=>validSeat(slot,seat)?Object.freeze({seat,until:null}):slot));
}
export function readIslandLocalVisit(s:Session,seat:IslandLocalVisitSeat,now:number):IslandVisitPreview|null{
 if(!active(s,now)||!s.seats.some(slot=>validSeat(slot,seat)&&slot.until===null))return null;
 return s.preview;
}
