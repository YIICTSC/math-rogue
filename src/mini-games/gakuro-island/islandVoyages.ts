import {canWalk,getConditions,getIslandForState,INVENTORY_LIMIT,type IslandPoint,type IslandState,type Item} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
type Words=readonly [string,string,string];
type Route={by:'boat'|'plane';name:Words;loot:Item;label:Words;palette:readonly [string,string,string,string]};
export const ROUTES={
 snow:{by:'plane',name:['雪灯りの岬','Snowlight Cape','ゆきあかりの みさき'],loot:'snowflake',label:['雪の結晶','Snowflake','ゆきのけっしょう'],palette:['#6593ad','#abcbd9','#ecf9fa','#73a4b7']},
 tropical:{by:'boat',name:['珊瑚の入り江','Coral Cove','さんごの いりえ'],loot:'shell',label:['貝がら','Seashell','かいがら'],palette:['#4ba0ad','#edcd91','#8bb97e','#b18262']},
} as const satisfies Record<string,Route>;
export type VoyageDestination=keyof typeof ROUTES;
export const DESTINATIONS=Object.keys(ROUTES) as VoyageDestination[];
type Point=Readonly<IslandPoint>;
export type VoyageTrip=Readonly<{id:string;day:number;destination:VoyageDestination;revision:number;position:Point;home:Point;picked:readonly string[]}>;
export type VoyageLedger=Readonly<{version:1;days:Readonly<Partial<Record<VoyageDestination,number>>>;stamps:readonly VoyageDestination[];active?:VoyageTrip}>;
export const LANDING:Point=Object.freeze({x:6,z:8});
export const WIDTH=13,HEIGHT=10;
const EMPTY:VoyageLedger={version:1,days:{},stamps:[]};
const eq=(a:Point,b:Point)=>a.x===b.x&&a.z===b.z;
const dist=(a:Point,b:Point)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const rec=(val:unknown):val is Record<string,unknown>=>Boolean(val)&&typeof val==='object'&&!Array.isArray(val);
const int=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n);
const pt=(p:unknown):Point|undefined=>rec(p)&&int(p.x)&&int(p.z)?{x:p.x,z:p.z}:undefined;
const known=(d:unknown):d is VoyageDestination=>DESTINATIONS.some(x=>x===d);
const tripId=(s:IslandState,d:VoyageDestination,day:number)=>JSON.stringify([s.seed,s.mode,s.createdAt,d,day]);
const hash=(value:string)=>{let n=2166136261;for(const c of value)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
export function voyageMap(trip:Pick<VoyageTrip,'id'|'destination'>){
 const snow=trip.destination==='snow';
 const fixed=[[3,3],[6,3],[9,3],[5,5],[8,5]];
 const reef=[[4,2],[8,2],[3,4],[9,4],[5,6],[8,6]].sort((a,b)=>hash(trip.id+':'+a)-hash(trip.id+':'+b)).slice(0,4);
 const sites=(snow?fixed:reef).map(([x,z])=>({id:`${x},${z}`,at:{x,z},approach:{x,z:z+1}}));
 const tiles=Array.from({length:WIDTH*HEIGHT},(_,index)=>{
  const x=index%WIDTH,z=Math.floor(index/WIDTH),edge=snow?2:z===1||z===7?3:2;
  if(x===6&&z>=6&&z<=8)return 3;
  if(x<edge||x>=WIDTH-edge||z<1||z>7)return 0;
  return x===edge||x===WIDTH-edge-1||z===1||z===7?1:2;
 });
 return {tiles,sites};
}
export function voyageWalkable(map:ReturnType<typeof voyageMap>,point:Point){
 return point.x>=0&&point.x<WIDTH&&point.z>=0&&point.z<HEIGHT&&Boolean(map.tiles[point.z*WIDTH+point.x])&&!map.sites.some(s=>eq(s.at,point));
}
function entry(s:IslandState,d:VoyageDestination,p:Point){
 if(ROUTES[d].by==='plane')return atIslandFacility({...s,position:p},'facility-airport');
 const w=getIslandForState(s),dock=w.entities.find(e=>e.id==='dock'&&e.kind==='dock');
 return Boolean(dock&&canWalk(w,p)&&dist(p,dock)<=1);
}
export function voyageGate(s:IslandState,d:VoyageDestination){
 if(s.voyages?.active||s.bambooExpedition.active)return 'busy';
 const {day,hour}=getConditions(s);
 if(!entry(s,d,s.position)||!int(day)||day<1||day>100_000)return 'unavailable';
 if(ROUTES[d].by==='plane'&&(hour<7||hour>=19))return 'closed';
 return day<=(s.voyages?.days[d]??0)?'used':'ready';
}
export function departVoyage(s:IslandState,d:VoyageDestination):IslandState{
 if(voyageGate(s,d)!=='ready')return s;
 const day=getConditions(s).day,ledger=s.voyages??EMPTY;
 return {...s,voyages:{...ledger,days:{...ledger.days,[d]:day},active:{id:tripId(s,d,day),day,destination:d,revision:0,position:LANDING,home:{...s.position},picked:[]}}};
}
export type VoyageAction={move:Point}|{gather:string}|{return:true};
export type VoyageResult={code:'stale'|'blocked'|'full'|'moved'|'picked'|'returned';state:IslandState;count?:number};
export function actOnVoyage(s:IslandState,receipt:Pick<VoyageTrip,'id'|'revision'>,action:VoyageAction):VoyageResult{
 const v=s.voyages,t=v?.active;
 if(!v||!t||t.id!==receipt.id||t.revision!==receipt.revision)return {code:'stale',state:s};
 const map=voyageMap(t),loot=ROUTES[t.destination].loot;
 const blocked={code:'blocked',state:s} as const;
 const full={code:'full',state:s} as const;
 if('return' in action){
  if(!eq(t.position,LANDING)||!entry(s,t.destination,t.home))return blocked;
  const count=t.picked.length;
  if(s.inventory[loot]+count>INVENTORY_LIMIT)return full;
  return {code:'returned',count,state:{...s,position:t.home,inventory:count?{...s.inventory,[loot]:s.inventory[loot]+count}:s.inventory,
   voyages:{version:1,days:v.days,stamps:DESTINATIONS.filter(d=>d===t.destination||v.stamps.includes(d))}}};
 }
 if(t.revision>=100_000)return blocked;
 const update=(delta:Partial<VoyageTrip>,code:'moved'|'picked'):VoyageResult=>({code,state:{...s,voyages:{...v,active:{...t,...delta,revision:t.revision+1}}}});
 if('move' in action){const p=pt(action.move);return p&&dist(t.position,p)===1&&voyageWalkable(map,p)?update({position:p},'moved'):blocked;}
 const site=map.sites.find(p=>p.id===action.gather);
 if(!site||!eq(site.approach,t.position)||t.picked.includes(site.id))return blocked;
 return s.inventory[loot]+t.picked.length<INVENTORY_LIMIT?update({picked:[...t.picked,site.id]},'picked'):full;
}
/** Save stays in the same authoritative island slot. Reloading never repeats a grant. */
export function readVoyages(raw:unknown,s:IslandState):VoyageLedger|undefined{
 if(!rec(raw)||raw.version!==1||!rec(raw.days))return;
 const days:Partial<Record<VoyageDestination,number>>={};
 for(const d of DESTINATIONS){const n=raw.days[d];if(int(n)&&n>=1&&n<=100_000)days[d]=n;}
 if(Object.keys(days).length===0)return;
 const list=raw.stamps,header={version:1 as const,days,stamps:DESTINATIONS.filter(d=>days[d]&&Array.isArray(list)&&list.includes(d))};
 const t=raw.active;
 if(s.bambooExpedition.active||!rec(t)||!known(t.destination)||!int(t.day)||t.day!==days[t.destination]||t.id!==tripId(s,t.destination,t.day)||!int(t.revision)||t.revision<0||t.revision>100_000)return header;
 const home=pt(t.home);
 if(!home||!entry(s,t.destination,home))return header;
 const map=voyageMap({destination:t.destination,id:t.id as string}),position=pt(t.position),valid=new Set(map.sites.map(site=>site.id));
 const picked=Array.isArray(t.picked)?[...new Set(t.picked.slice(0,16).filter((v):v is string=>typeof v==='string'&&valid.has(v)))].slice(0,t.revision):[];
 return {...header,active:{id:t.id as string,destination:t.destination,day:t.day,revision:t.revision,position:position&&voyageWalkable(map,position)?position:LANDING,home,picked}};
}
