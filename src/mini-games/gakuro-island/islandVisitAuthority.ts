import {createIslandVisitPreview,type IslandVisitPreview} from './islandVisitPreview';
import type {IslandWorld} from './engine';

/** Test-only principal. These values must come from the trusted fixture boundary,
 * never from a URL, user input, request JSON, or the real game's accounts. */
export type VerifiedSyntheticVisitor=Readonly<{subject:symbol}>;
type Ownership=Readonly<{owner:symbol;tenure:symbol}>;
export type IslandVisitOwnerLookup=(island:symbol)=>Ownership|null;
export type IslandVisitTarget=Readonly<{island:symbol;generation:number}>;
type Geometry=Pick<IslandWorld,'width'|'height'|'tiles'>;
type Scope='view-only';
type Grant=Readonly<{
 generation:number;owner:symbol;tenure:symbol;expiresAt:number;subjects:readonly symbol[];projection:IslandVisitPreview;
}>;
export type IslandVisitAuthority=Readonly<{
 island:symbol;generation:number;lastAt:number;grant:Grant|null;
}>;
type Open=Readonly<{
 scope:Scope;confirmed:true;recipients:readonly VerifiedSyntheticVisitor[];
 now:number;expiresAt:number;geometry:Geometry;
}>;
export const MAX_ISLAND_VISIT_WINDOW_MS=30*60*1000;
const validClock=(now:number)=>Number.isSafeInteger(now)&&now>=0;
const principal=(p:VerifiedSyntheticVisitor|null|undefined)=>p&&typeof p.subject==='symbol'?p.subject:null;
const ownerRecord=(ownerOf:IslandVisitOwnerLookup,island:symbol):Ownership|null=>{
 try{
  const found=ownerOf(island);
  return found&&typeof found.owner==='symbol'&&typeof found.tenure==='symbol'?found:null;
 }catch{return null;}
};

export function createIslandVisitAuthority(island:symbol):IslandVisitAuthority{
 return Object.freeze({island,generation:0,lastAt:0,grant:null});
}

/** Pure simulation. The caller must advance one latest state and supply server time and a verified principal. */
export function grantIslandVisit(s:IslandVisitAuthority,ownerOf:IslandVisitOwnerLookup,actor:VerifiedSyntheticVisitor|null,open:Open):IslandVisitAuthority{
 const host=principal(actor),own=ownerRecord(ownerOf,s.island),{now,expiresAt}=open;
 if(!host||own?.owner!==host||open.confirmed!==true||open.scope!=='view-only'
  ||!validClock(now)||now<s.lastAt||!validClock(expiresAt)||expiresAt<=now||expiresAt-now>MAX_ISLAND_VISIT_WINDOW_MS
  ||s.grant&&s.grant.owner===host&&s.grant.tenure===own.tenure&&now<s.grant.expiresAt||!Number.isSafeInteger(s.generation+1)
  ||!Array.isArray(open.recipients)||open.recipients.length<1||open.recipients.length>4)return s;
 const subjects:symbol[]=[];
 for(const person of open.recipients){
  const subject=principal(person);
  if(!subject||subject===host||subjects.includes(subject))return s;
  subjects.push(subject);
 }
 const projection=createIslandVisitPreview(open.geometry);
 if(!projection)return s;
 const generation=s.generation+1;
 return Object.freeze({...s,generation,lastAt:now,grant:Object.freeze({owner:host,tenure:own.tenure,generation,expiresAt,subjects:Object.freeze(subjects),projection})});
}

/** Current owner may close a current or expired grant; callers must drop all previous snapshots. */
export function revokeIslandVisit(s:IslandVisitAuthority,ownerOf:IslandVisitOwnerLookup,actor:VerifiedSyntheticVisitor|null,generation:number,now:number):IslandVisitAuthority{
 const host=principal(actor);
 if(!host||ownerRecord(ownerOf,s.island)?.owner!==host||!validClock(now)||now<s.lastAt||s.grant?.generation!==generation)return s;
 return Object.freeze({...s,lastAt:now,grant:null});
}

/** No identities, grants or denial causes are returned to the visitor. */
export function readAuthorizedIslandVisit(s:IslandVisitAuthority,ownerOf:IslandVisitOwnerLookup,actor:VerifiedSyntheticVisitor|null,target:IslandVisitTarget,now:number):IslandVisitPreview|null{
 const guest=principal(actor),grant=s.grant;
 const own=ownerRecord(ownerOf,s.island);
 if(!guest||!grant||target.island!==s.island||grant.generation!==target.generation||!validClock(now)||now<s.lastAt||now>=grant.expiresAt
  ||own?.owner!==grant.owner||own.tenure!==grant.tenure||!grant.subjects.includes(guest))return null;
 return grant.projection;
}

/** Test-time clock advancement drops expired data instead of retaining a recoverable old grant. */
export function expireIslandVisit(s:IslandVisitAuthority,now:number):IslandVisitAuthority{
 if(!validClock(now)||now<s.lastAt||!s.grant||now<s.grant.expiresAt)return s;
 return Object.freeze({...s,lastAt:now,grant:null});
}
