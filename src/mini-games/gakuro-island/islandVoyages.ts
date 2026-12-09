import {specialtySite,voyageSpecialty} from './islandVoyageSpecialties';
import {designatedLandmarks,parseVoyageFieldNotes} from './islandVoyageLandmarks';
import {matchesVoyageObservation,nearbyVoyageActor,prepareVoyageHabitat,readVoyageObservations} from './islandVoyageLife';
import type {VoyageItem} from './islandVoyageItems';
import {canWalk,getConditions,getIslandForState,INVENTORY_LIMIT,type IslandPoint,type IslandState,type Item} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
type Words=readonly [string,string,string];
type Route={by:'boat'|'plane';name:Words;loot:Item;keepsake?:VoyageItem;label:Words;palette:readonly [string,string,string,string]};
export const ROUTES={
 snow:{by:'plane',name:['雪灯りの岬','Snowlight Cape','ゆきあかりの みさき'],loot:'snowflake',keepsake:'voyage-snow-glass',label:['雪の結晶','Snowflake','ゆきのけっしょう'],palette:['#6593ad','#abcbd9','#ecf9fa','#73a4b7']},
 tropical:{by:'boat',name:['珊瑚の入り江','Coral Cove','さんごの いりえ'],loot:'shell',keepsake:'voyage-tide-glass',label:['貝がら','Seashell','かいがら'],palette:['#4ba0ad','#edcd91','#8bb97e','#b18262']},
 orchard:{"by":"boat","name":["果樹の丘","Orchard Ridge","かじゅの おか"],"loot":"apple","label":["リンゴ","Apple","りんご"],"palette":["#669fb6","#debe87","#97c473","#998c60"]},
 insects:{"by":"boat","name":["虫たちの草原","Insect Meadow","むしたちの そうげん"],"loot":"ladybird","label":["テントウムシ","Ladybird","てんとうむし"],"palette":["#529ca6","#d7bc85","#bcce75","#9a7747"]},
 flowers:{"by":"boat","name":["花風の島","Petalwind Isle","はなかぜの しま"],"loot":"flower","label":["花","Flower","はな"],"palette":["#699cbb","#e6cbaa","#bbd09b","#af8a63"]},
 fossils:{"by":"boat","name":["化石の谷","Fossil Valley","かせきの たに"],"loot":"fossil-ammonite","label":["アンモナイト","Ammonite","あんもないと"],"palette":["#7ba1b8","#e6c899","#c5a379","#9e7958"]},
 minerals:{"by":"boat","name":["鉱石の岩浜","Mineral Shore","こうせきの いわはま"],"loot":"stone","label":["石","Stone","いし"],"palette":["#6288a4","#b9b8ba","#a2a5a6","#706f8a"]},
 stars:{"keepsake":"survey-star","by":"plane","name":["星降る高原","Starfall Plateau","ほしふる こうげん"],"loot":"star-fragment","label":["星のかけら","Star fragment","ほしの かけら"],"palette":["#243760","#776290","#57658c","#565377"]},
 dinosaurs:{"keepsake":"survey-fossil","by":"plane","name":["太古の足跡島","Ancient Footprint Island","たいこの あしあとじま"],"loot":"fossil-vertebra","label":["古代生物の背骨","Ancient vertebra","こだいせいぶつの せぼね"],"palette":["#537a8c","#c1a281","#a79067","#8d705c"]},
 mushrooms:{"by":"boat","name":["きのこの小径","Mushroom Path","きのこの こみち"],"loot":"voyage-mushroom","label":["旅きのこ","Voyage mushroom","たび きのこ"],"palette":["#7f9d93","#c9b698","#a3ac80","#826754"]},
 highschool:{"by":"plane","name":["放課後の丘","After-school Hill","ほうかごの おか"],"loot":"flower","label":["花","Flower","はな"],"palette":["#77a9bf","#dfbb87","#adc684","#a07c55"]},
 dungeon:{"keepsake":"survey-maze","by":"plane","name":["角灯の迷い島","Lantern Maze Isle","かくとうの まよいじま"],"loot":"stone","label":["石","Stone","いし"],"palette":["#525a72","#a49a92","#7f7d83","#666077"]},
 startide:{"keepsake":"survey-tide","by":"plane","name":["星潮の入江","Star Tide Inlet","ほししおの いりえ"],"loot":"star-fragment","label":["星のかけら","Star fragment","ほしの かけら"],"palette":["#31547c","#9f9cbb","#69768f","#5a6691"]},
 boundaries:{"by":"plane","name":["継界の風紋原","Borderwind Field","けいかいの ふうもんはら"],"loot":"shell","label":["貝がら","Seashell","かいがら"],"palette":["#577689","#c6bb90","#8eaa8d","#7f8a69"]},
 magic:{"keepsake":"survey-rune","by":"plane","name":["魔法の秘林","Enchanted Grove","まほうの ひりん"],"loot":"star-fragment","label":["星のかけら","Star fragment","ほしの かけら"],"palette":["#674b8d","#a891b6","#758e98","#706a91"]},
} as const satisfies Record<string,Route>;
export type VoyageDestination=keyof typeof ROUTES;
export const DESTINATIONS=Object.keys(ROUTES) as VoyageDestination[];
type Point=Readonly<IslandPoint>;
export type VoyageTrip=Readonly<{id:string;day:number;destination:VoyageDestination;revision:number;position:Point;home:Point;picked:readonly string[];seen?:readonly string[];inspected?:readonly string[];hostChecked?:true}>;
export type VoyageLedger=Readonly<{version:1;days:Readonly<Partial<Record<VoyageDestination,number>>>;stamps:readonly VoyageDestination[];records?:readonly string[];fieldNotes?:readonly string[];hostTags?:readonly VoyageDestination[];keepsakes?:readonly VoyageDestination[];active?:VoyageTrip}>;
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
 const snow=trip.destination==='snow', dinosaur=trip.destination==='dinosaurs', maze=trip.destination==='dungeon';
 const fixed=[[3,3],[6,3],[9,3],[5,5],[8,5]];
 const reef=[[4,2],[8,2],[3,4],[9,4],[5,6],[8,6]].sort((a,b)=>hash(trip.id+':'+a)-hash(trip.id+':'+b)).slice(0,4);
 const sites=(snow?fixed:dinosaur?[[4,2],[8,2],[3,4],[9,5],[7,6]]:maze?[[3,2],[5,2],[8,3],[5,6],[9,6]]:reef).map(([x,z])=>({id:`${x},${z}`,at:{x,z},approach:{x,z:z+1}}));
 const tiles=Array.from({length:WIDTH*HEIGHT},(_,index)=>{
  const x=index%WIDTH,z=Math.floor(index/WIDTH),edge=snow?2:z===1||z===7?3:2;
  if(x===6&&z>=6&&z<=8)return 3;
  if(x<edge||x>=WIDTH-edge||z<1||z>7)return 0;
  // The snow cape has a fixed western tarn; the coral cove instead has a bite
  // out of its southwestern shore, with a dry inner footpath to the landing.
  if(snow&&((x===3&&z===5)||(x===3&&z===6)))return 0;
  if(trip.destination==='tropical'&&x===2&&z>=5)return 0;
  if(dinosaur&&x===5&&z>=3&&z<=5)return 0;
  if(maze&&x===8&&z>=5&&z<=6)return 0;
  return x===edge||x===WIDTH-edge-1||z===1||z===7?1:2;
 });
 return {tiles,sites,landmarks:designatedLandmarks(trip.destination),specialty:specialtySite(trip.destination)};
}
export function voyageWalkable(map:ReturnType<typeof voyageMap>,point:Point){
 return point.x>=0&&point.x<WIDTH&&point.z>=0&&point.z<HEIGHT&&Boolean(map.tiles[point.z*WIDTH+point.x])&&!map.sites.some(s=>eq(s.at,point));
}
export function voyageActors(trip:VoyageTrip,map=voyageMap(trip)){
 return prepareVoyageHabitat(trip.destination,trip.id,p=>voyageWalkable(map,p),LANDING);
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
export type VoyageAction={move:Point}|{gather:string}|{observe:string;tick:number;reduced?:boolean}|{inspect:string;answer:number}|{hostCheck:true;tick:number;reduced?:boolean}|{return:true};
export type VoyageResult={code:'stale'|'blocked'|'full'|'moved'|'picked'|'observed'|'returned';state:IslandState;count?:number};
export function actOnVoyage(s:IslandState,receipt:Pick<VoyageTrip,'id'|'revision'>,action:VoyageAction):VoyageResult{
 const v=s.voyages,t=v?.active;
 if(!v||!t||t.id!==receipt.id||t.revision!==receipt.revision)return {code:'stale',state:s};
 const map=voyageMap(t),route:Route=ROUTES[t.destination],loot=route.loot;
 const blocked={code:'blocked',state:s} as const;
 const full={code:'full',state:s} as const;
 if('return' in action){
  if(!eq(t.position,LANDING)||!entry(s,t.destination,t.home))return blocked;
  const special=map.specialty,profile=voyageSpecialty(t.destination);
  const hasSpecimen=special&&t.picked.includes(special.id);
  const count=t.picked.length-(hasSpecimen?1:0);
  if(s.inventory[loot]+count>INVENTORY_LIMIT||(hasSpecimen&&special&&s.inventory[special.item]>=INVENTORY_LIMIT))return full;
  const studied=map.landmarks.length?map.landmarks.every(site=>t.inspected?.includes(site.id)):(t.seen?.length??0)>0;
  const earned=route.keepsake&&studied&&!v.keepsakes?.includes(t.destination)&&s.inventory[route.keepsake]<INVENTORY_LIMIT;
  const tag=profile&&hasSpecimen&&t.hostChecked&&!v.hostTags?.includes(t.destination)&&s.inventory[profile.badge]<INVENTORY_LIMIT;
  const inventory=count||earned||hasSpecimen||tag?{...s.inventory,...(count?{[loot]:s.inventory[loot]+count}:{}),
   ...(earned&&route.keepsake?{[route.keepsake]:s.inventory[route.keepsake]+1}:{}),
   ...(hasSpecimen&&special?{[special.item]:s.inventory[special.item]+1}:{}),
   ...(tag&&profile?{[profile.badge]:s.inventory[profile.badge]+1}:{})}:s.inventory;
  const {active:_active,...settled}=v;
  return {code:'returned',count,state:{...s,position:t.home,inventory,
   voyages:{...settled,stamps:DESTINATIONS.filter(d=>d===t.destination||v.stamps.includes(d)),
    ...(earned?{keepsakes:DESTINATIONS.filter(d=>d===t.destination||v.keepsakes?.includes(d))}:{}),
    ...(tag?{hostTags:DESTINATIONS.filter(d=>d===t.destination||v.hostTags?.includes(d))}:{})}}};
 }
 if(t.revision>=100_000)return blocked;
 const update=(delta:Partial<VoyageTrip>,code:'moved'|'picked'):VoyageResult=>({code,state:{...s,voyages:{...v,active:{...t,...delta,revision:t.revision+1}}}});
 if('move' in action){const p=pt(action.move);return p&&dist(t.position,p)===1&&voyageWalkable(map,p)?update({position:p},'moved'):blocked;}
 if('inspect' in action){
  const site=map.landmarks.find(mark=>mark.id===action.inspect);
  if(!site||!eq(t.position,site.approach)||site.answer!==action.answer||t.inspected?.includes(site.id))return blocked;
  const fieldNotes=parseVoyageFieldNotes([...(v.fieldNotes??[]),site.id]);
  return {code:'observed',state:{...s,voyages:{...v,fieldNotes,active:{...t,revision:t.revision+1,inspected:[...(t.inspected??[]),site.id]}}}};
 }
 if('observe' in action){
  const {hour}=getConditions(s);
  if(!Number.isFinite(action.tick)||action.tick<0||action.tick>86400||t.seen?.includes(action.observe)||!matchesVoyageObservation(t.destination,hour,action.observe))return blocked;
  const visible=nearbyVoyageActor(t.position,voyageActors(t,map)(hour,action.tick,action.reduced===true),'wild');
  if(visible?.id!==action.observe)return blocked;
  const records=readVoyageObservations([...(v.records??[]),action.observe]);
  return {code:'observed',state:{...s,voyages:{...v,records,active:{...t,revision:t.revision+1,seen:[...(t.seen??[]),action.observe]}}}};
 }
 if('hostCheck' in action){
  const special=map.specialty;
  if(!special||!t.picked.includes(special.id)||t.hostChecked||!Number.isFinite(action.tick)||action.tick<0||action.tick>86400)return blocked;
  const near=nearbyVoyageActor(t.position,voyageActors(t,map)(getConditions(s).hour,action.tick,action.reduced===true),'resident');
  if(!near)return blocked;
  return {code:'observed',state:{...s,voyages:{...v,active:{...t,hostChecked:true,revision:t.revision+1}}}};
 }
 const special=map.specialty?.id===action.gather?map.specialty:undefined;
 const site=special??map.sites.find(p=>p.id===action.gather);
 if(!site||!eq(site.approach,t.position)||t.picked.includes(site.id))return blocked;
 const room=special?s.inventory[special.item]<INVENTORY_LIMIT:s.inventory[loot]+t.picked.filter(id=>id!==map.specialty?.id).length<INVENTORY_LIMIT;
 return room?update({picked:[...t.picked,site.id]},'picked'):full;
}
/** Save stays in the same authoritative island slot. Reloading never repeats a grant. */
export function readVoyages(raw:unknown,s:IslandState):VoyageLedger|undefined{
 if(!rec(raw)||raw.version!==1||!rec(raw.days))return;
 const days:Partial<Record<VoyageDestination,number>>={};
 for(const d of DESTINATIONS){const n=raw.days[d];if(int(n)&&n>=1&&n<=100_000)days[d]=n;}
 if(Object.keys(days).length===0)return;
 const list=raw.stamps,keepsakes=raw.keepsakes,records=readVoyageObservations(raw.records);
 const earned=DESTINATIONS.filter(d=>days[d]&&Array.isArray(keepsakes)&&keepsakes.includes(d));
 const fieldNotes=parseVoyageFieldNotes(raw.fieldNotes).filter(id=>DESTINATIONS.some(d=>days[d]&&designatedLandmarks(d).some(s=>s.id===id)));
 const tags=raw.hostTags;const hostTags=DESTINATIONS.filter(d=>days[d]&&voyageSpecialty(d)&&Array.isArray(tags)&&tags.includes(d));
 const header={version:1 as const,days,stamps:DESTINATIONS.filter(d=>days[d]&&Array.isArray(list)&&list.includes(d)),...(records.length?{records}:{}),...(fieldNotes.length?{fieldNotes}:{}),...(hostTags.length?{hostTags}:{}),...(earned.length?{keepsakes:earned}:{})};
 const t=raw.active;
 if(s.bambooExpedition.active||!rec(t)||!known(t.destination)||!int(t.day)||t.day!==days[t.destination]||t.id!==tripId(s,t.destination,t.day)||!int(t.revision)||t.revision<0||t.revision>100_000)return header;
 const home=pt(t.home);
 if(!home||!entry(s,t.destination,home))return header;
 const map=voyageMap({destination:t.destination,id:t.id as string}),position=pt(t.position),valid=new Set([...map.sites.map(site=>site.id),...(map.specialty?[map.specialty.id]:[])]);
 const picked=Array.isArray(t.picked)?[...new Set(t.picked.slice(0,16).filter((v):v is string=>typeof v==='string'&&valid.has(v)))].slice(0,t.revision):[];
 const seen=readVoyageObservations(t.seen).filter(id=>records.includes(id)&&[0,6,12,18].some(hour=>matchesVoyageObservation(t.destination as VoyageDestination,hour,id))).slice(0,t.revision);
 const inspected=parseVoyageFieldNotes(t.inspected).filter(id=>fieldNotes.includes(id)&&map.landmarks.some(site=>site.id===id)).slice(0,t.revision);
 return {...header,active:{id:t.id as string,destination:t.destination,day:t.day,revision:t.revision,position:position&&voyageWalkable(map,position)?position:LANDING,home,picked,...(seen.length?{seen}:{}),...(inspected.length?{inspected}:{}),...(t.hostChecked===true&&map.specialty&&picked.includes(map.specialty.id)?{hostChecked:true as const}:{})}};
}
