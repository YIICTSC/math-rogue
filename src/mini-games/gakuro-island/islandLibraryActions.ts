import {getConditions,type IslandPoint,type IslandState} from './engine';
import {freePositionAllowed,movementCell} from './freeMovement';
import {atIslandFacility} from './islandFacilityApproach';
import {isLibraryBook,LIBRARY_BOOK_IDS,LIBRARY_HOURS,LIBRARY_LOAN_DAYS,LIBRARY_MAX_LOANS,parseIslandLibrary,type IslandLibrary,type LibraryBook} from './islandLibraryData';

export const LIBRARY_DOOR={x:3,z:5};
export const LIBRARY_STATIONS={shelf:{x:1,z:1},desk:{x:3,z:1},seat:{x:5,z:1}} as const;
const stations=Object.values(LIBRARY_STATIONS);
const dist=(a:IslandPoint,b:IslandPoint)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
export const libraryWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<6&&!stations.some(s=>dist(p,s)===0);
export const atLibraryStation=(p:IslandPoint,k:keyof typeof LIBRARY_STATIONS)=>freePositionAllowed(p,libraryWalkable)&&dist(movementCell(p),LIBRARY_STATIONS[k])===1;
export function libraryView(s:IslandState){
 const c=getConditions(s),open=c.hour>=LIBRARY_HOURS.open&&c.hour<LIBRARY_HOURS.close;
 return {open,day:c.day,featured:LIBRARY_BOOK_IDS[c.day%LIBRARY_BOOK_IDS.length],loans:(s.library?.loans??[]).map(l=>({...l,due:l.day+LIBRARY_LOAN_DAYS,overdue:c.day>l.day+LIBRARY_LOAN_DAYS}))};
}
export type LibraryAction=({kind:'borrow'|'return';id:LibraryBook}|{kind:'bookmark';id:LibraryBook;page:number})&{serial:number;day:number};
export type LibraryCode='borrowed'|'returned'|'bookmarked'|'already'|'unavailable'|'full'|'far'|'closed'|'not-loaned'|'stale'|'save-failed';
export function useIslandLibrary(s:IslandState,p:IslandPoint,a:LibraryAction):{code:LibraryCode;next?:IslandState}{
 if(!atIslandFacility(s,'facility-library')||s.library&&!parseIslandLibrary(s.library)||!isLibraryBook(a.id))return {code:'unavailable'};
 const v=libraryView(s),serial=s.library?.serial??0;
 if(serial>=1_000_000)return {code:'unavailable'};
 if(a.serial!==serial||a.day!==v.day||v.loans.some(l=>l.day>v.day))return {code:'stale'};
 if(!atLibraryStation(p,a.kind==='bookmark'?'seat':'desk'))return {code:'far'};
 if(a.kind!=='return'&&!v.open)return {code:'closed'};
 let loans=[...(s.library?.loans??[])],returned=[...(s.library?.returned??[])];let code:LibraryCode;
 const exists=loans.find(l=>l.id===a.id);
 if(a.kind==='borrow'){
  if(exists)return {code:'already'};
  if(loans.length>=LIBRARY_MAX_LOANS)return {code:'full'};
  loans.push({id:a.id,day:v.day,page:0});code='borrowed';
 }else if(a.kind==='return'){
  if(!exists)return {code:'not-loaned'};
  loans=loans.filter(l=>l.id!==a.id);
  if(!returned.includes(a.id))returned.push(a.id);
  code='returned';
 }else if(a.kind==='bookmark'){
  if(!exists)return {code:'not-loaned'};
  if(!Number.isInteger(a.page)||a.page<0||a.page>=3)return {code:'unavailable'};
  if(exists.page===a.page)return {code:'already'};
  loans=loans.map(l=>l.id===a.id?{...l,page:a.page}:l);code='bookmarked';
 }else return {code:'unavailable'};
 const ledger:IslandLibrary={version:1,serial:serial+1,loans,returned};
 const library=parseIslandLibrary(ledger);
 return library?{code,next:{...s,library}}:{code:'unavailable'};
}
