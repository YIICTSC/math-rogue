type Point=Readonly<{x:number;z:number}>;
type Tile='sea'|'sand'|'grass'|'walkway';
type HarvestSite=Readonly<{id:string;at:Point;approach:Point}>;
export interface BambooMap {
 readonly width:number;readonly height:number;readonly dock:Point;
 readonly tiles:readonly Tile[];readonly harvests:readonly HarvestSite[];
}
export interface BambooTrip {
 readonly key:string; readonly position:Point; readonly picked:readonly string[]; readonly phase:'on-island'|'returned';
}
const WIDTH=15,HEIGHT=11;
const DOCK=Object.freeze({x:7,z:9});
const SITES=[{x:3,z:3},{x:5,z:3},{x:7,z:3},{x:9,z:3},{x:11,z:3},{x:4,z:6},{x:6,z:6},{x:8,z:6},{x:10,z:6}];
const at=(x:number,z:number):Point=>({x,z});
const same=(a:Point,b:Point)=>a.x===b.x&&a.z===b.z;
const dist=(a:Point,b:Point)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const valid=(p:Point)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<WIDTH&&p.z<HEIGHT;
const key=(seed:string,day:number)=>JSON.stringify([seed,day]);
const rank=(text:string)=>{
 let n=2166136261;
 for(const ch of text)n=Math.imul(n^(ch.codePointAt(0)??0),16777619);
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return (n^(n>>>16))>>>0;
};
export function bambooMap(tripKey:string):BambooMap {
 const tiles=Array.from({length:WIDTH*HEIGHT},(_,i):Tile=>{
  const x=i%WIDTH,z=Math.floor(i/WIDTH);
  if((z===8||z===9)&&x===DOCK.x)return 'walkway';
  if(z<1||z>8||x<2||x>12)return 'sea';
  if(z===1||z===8||x===2||x===12)return 'sand';
  return 'grass';
 });
 const harvests=SITES.map((p,i)=>({id:'bamboo-'+i,at:at(p.x,p.z),approach:at(p.x,p.z+1)}))
  .sort((a,b)=>rank(tripKey+a.id)-rank(tripKey+b.id)||a.id.localeCompare(b.id)).slice(0,5);
 return {width:WIDTH,height:HEIGHT,dock:DOCK,tiles,harvests};
}
export function beginBambooTrip(seed:string,day:number):BambooTrip|null {
 if(typeof seed!=='string'||!seed.trim()||seed.length>96||!Number.isSafeInteger(day)||day<0)return null;
 return {key:key(seed,day),position:DOCK,picked:[],phase:'on-island'};
}
export function canWalkBamboo(map:BambooMap,pos:Point) {
 return valid(pos)&&map.tiles[pos.z*WIDTH+pos.x]!=='sea'&&!map.harvests.some(s=>same(s.at,pos));
}
export function moveOnBambooTrip(trip:BambooTrip,target:Point):BambooTrip {
 if(trip.phase!=='on-island'||dist(trip.position,target)!==1||!canWalkBamboo(bambooMap(trip.key),target))return trip;
 return {...trip,position:at(target.x,target.z)};
}
export function gatherOnBambooTrip(trip:BambooTrip,siteId:string):BambooTrip {
 const site=bambooMap(trip.key).harvests.find(s=>s.id===siteId);
 if(trip.phase!=='on-island'||!site||!same(trip.position,site.approach)||trip.picked.includes(siteId))return trip;
 return {...trip,picked:[...trip.picked,siteId]};
}
/** Returning finalizes only the isolated itinerary, never grants home-island inventory here. */
export function finishBambooTrip(trip:BambooTrip):BambooTrip {
 if(trip.phase!=='on-island'||!same(trip.position,DOCK))return trip;
 return {...trip,phase:'returned'};
}
