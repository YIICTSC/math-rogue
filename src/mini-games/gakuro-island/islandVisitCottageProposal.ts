import {islandOutdoorContext,type IslandPoint,type IslandState} from './engine';
import {fossilSites} from './fossils';
import {rampLandings} from './islandHighlandRamp';
import {islandOutdoorSiteIssue,type IslandOutdoorFixture} from './islandOutdoorTopology';
import {createIslandVisitHostPreview,type IslandVisitPreview} from './islandVisitPreview';

/** A private, identity-free marker proposal. Not a save schema or wire message. */
const styles=['cedar','mint','navy'] as const;
type Style=typeof styles[number];
export type LocalCottageMarker=Readonly<IslandPoint&{style:Style}>;
export type LocalCottageDraft=Readonly<{revision:number;markers:readonly LocalCottageMarker[]}>;
type Room=Readonly<{session:object; revision:number;plots:readonly Readonly<{tile:number;seat:number|null;style:Style}>[]}>;
type Layout=Readonly<{preview:IslandVisitPreview}>;
type Review=Readonly<{marker:LocalCottageMarker;revision:number}>;
const origins=new WeakMap<Layout,Readonly<{owner:string;session:object;occupied:ReadonlySet<string>}>>();
const approvals=new WeakMap<Review,Readonly<{layout:Layout;tile:number;seat:number;base:LocalCottageDraft}>>();
const key=(p:Readonly<IslandPoint>)=>p.x+','+p.z;
const same=(a:Readonly<IslandPoint>,b:Readonly<IslandPoint>)=>a.x===b.x&&a.z===b.z;
const revision=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const validStyle=(s:unknown):s is Style=>styles.some(style=>style===s);
const owner=(s:IslandState)=>JSON.stringify([s.mode,s.createdAt,s.seed,s.cottageSaveGeneration]);
const sameMap=(a:IslandVisitPreview,b:IslandVisitPreview)=>a.width===b.width&&a.height===b.height&&
 a.terrain.length===b.terrain.length&&a.terrain.every((value,i)=>value===b.terrain[i]);
const context=(s:IslandState)=>s.bambooExpedition.active?null:islandOutdoorContext(s);
const project=(ctx:NonNullable<ReturnType<typeof context>>)=>createIslandVisitHostPreview(ctx.walk,'whole');

/** Bind the same immutable whole-island projection the host started the room with.
 * Relative indexes from near/around visits must not be interpreted as absolute coordinates. */
export function captureIslandCottageLayout(s:IslandState,scope:string,opened:IslandVisitPreview,session:object):Layout|null {
 const ctx=context(s),actual=ctx&&project(ctx);
 if(scope!=='whole'||!ctx||!actual||!sameMap(actual,opened))return null;
 const layout=Object.freeze({preview:actual});
 const ramp=s.highlandRamp,landings=ramp&&rampLandings(ramp);
 origins.set(layout,{owner:owner(s),session,occupied:new Set([...ctx.protectedKeys,
  ...[s.position,...(s.outdoorFixtures??[]),...(s.raisedTerrain??[]),...fossilSites(s),...(landings?[landings.low,landings.high]:[])].map(key)])});
 return layout;
}
function pointAt(layout:Layout,tile:number){
 const {width,height}=layout.preview;
 return Number.isSafeInteger(tile)&&tile>=0&&tile<width*height?{x:tile%width,z:Math.floor(tile/width)}:null;
}
function validateSite(s:IslandState,layout:Layout,p:IslandPoint,others:readonly LocalCottageMarker[]){
 const ctx=context(s),actual=ctx&&project(ctx);
 const origin=origins.get(layout);
 if(!origin||origin.owner!==owner(s)||!ctx||!actual||!sameMap(layout.preview,actual))return 'stale-layout' as const;
 if(origin.occupied.has(key(p)))return 'occupied' as const;
 const ramp=s.highlandRamp,landings=ramp&&rampLandings(ramp);
 if(fossilSites(s).some(point=>same(point,p))||(ramp&&landings&&(same(landings.low,p)||same(landings.high,p)||same(ramp,p))))return 'occupied' as const;
 // Borrow the actual traversal and occupancy checks without creating inventory items or fixtures.
 const obstacles:IslandOutdoorFixture[]=[...(s.outdoorFixtures??[]),...others.map(({x,z})=>({x,z,fixture:'low-fence' as const,rotation:0 as const}))];
 return islandOutdoorSiteIssue(ctx,p,obstacles,s.position);
}
function readDraft(d:LocalCottageDraft,layout:Layout):LocalCottageDraft|null{
 if(!revision(d.revision)||!Array.isArray(d.markers)||d.markers.length>3)return null;
 const {width,height}=layout.preview,markers:LocalCottageMarker[]=[];
 for(const m of d.markers){
  if(!m||!validStyle(m.style)||!Number.isSafeInteger(m.x)||!Number.isSafeInteger(m.z)||
   m.x<0||m.z<0||m.x>=width||m.z>=height||markers.some(p=>same(p,m)))return null;
  markers.push(Object.freeze({x:m.x,z:m.z,style:m.style}));
 }
 return Object.freeze({revision:d.revision,markers:Object.freeze(markers)});
}
function readPlot(room:Room,tile:number){
 if(!revision(room.revision)||!Array.isArray(room.plots)||room.plots.length>3)return null;
 const plots=room.plots.filter(p=>p?.tile===tile),p=plots[0],seat=p?.seat;
 return plots.length===1&&p&&typeof seat==='number'&&Number.isSafeInteger(seat)&&seat>0&&seat<=1000&&validStyle(p.style)
  ?{seat,style:p.style}:null;
}
export function reviewIslandCottageMarker(s:IslandState,layout:Layout,room:Room,draft:LocalCottageDraft,tile:number):Review|null{
 const point=pointAt(layout,tile),plot=readPlot(room,tile),base=readDraft(draft,layout);
 if(!point||!plot||!base||origins.get(layout)?.session!==room.session||base.markers.length>=3||validateSite(s,layout,point,base.markers))return null;
 const review=Object.freeze({revision:room.revision,marker:Object.freeze({...point,style:plot.style})});
 approvals.set(review,{layout,tile,seat:plot.seat,base});
 return review;
}

/** Only call from host confirmation, with the latest room and private draft.
 * No write happens here; a future private store must compare expectedRevision
 * atomically and report write failure. Session seats never enter the marker. */
export function prepareApprovedIslandCottageMarker(s:IslandState,room:Room,draft:LocalCottageDraft,review:Review,intent:'confirm'|'cancel'){
 if(intent!=='confirm')return {code:'cancelled'} as const;
 const record=approvals.get(review);
 if(!record||origins.get(record.layout)?.session!==room.session||room.revision!==review.revision)return {code:'stale-room'} as const;
 const plot=readPlot(room,record.tile);
 if(!plot||plot.seat!==record.seat||plot.style!==review.marker.style)return {code:'stale-room'} as const;
 const current=readDraft(draft,record.layout),base=record.base;
 if(!current||current.revision!==base.revision||current.revision>=Number.MAX_SAFE_INTEGER||
    current.markers.length!==base.markers.length||current.markers.some((m,i)=>!same(m,base.markers[i])||m.style!==base.markers[i].style))
  return {code:'stale-draft'} as const;
 const issue=validateSite(s,record.layout,review.marker,current.markers);
 if(issue)return {code:issue} as const;
 return {code:'ready',expectedRevision:current.revision,next:Object.freeze({
  revision:current.revision+1,markers:Object.freeze([...current.markers,review.marker]),
 })} as const;
}
