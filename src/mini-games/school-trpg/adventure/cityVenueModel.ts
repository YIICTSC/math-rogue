import {BIOMES,type Text,type ResidentRole} from './content';
import type {Adventure} from './state';
import {festivalOffer} from './festival';
import {propFor} from './plot';
import {hourAt,residentRoutine,residentsAt,townAt,type Resident} from './world';
import type {QuarterMaterial} from './QuarterMaterials';

export type CityVenue='inn'|'market'|'dining'|`site-${number}`;
export type CityPlace=CityVenue|'square'|'homes'|'party';
export const isCityVenue=(id:string):id is CityVenue=>id==='inn'||id==='market'||id==='dining'||/^site-[0-3]$/.test(id);
export const INTERIOR_WIDTH=9,INTERIOR_HEIGHT=7,INTERIOR_ENTRY=58;
const staffSpots=[22,20,24,10,16,13],guestSpots=[38,42,47,51,29,33];
export const INTERIOR_DESK=31; // Legacy direct service route arrives by the counter.
export type InteriorFurniture={cell:number;id:number;size?:number};
export const interiorFurnitureSpan=(item:InteriorFurniture)=>propFor(item.id)?.span??[1,1] as const;
export function interiorFurnitureCells(item:InteriorFurniture){
 const [w,h]=interiorFurnitureSpan(item),x=item.cell%INTERIOR_WIDTH,y=Math.floor(item.cell/INTERIOR_WIDTH);
 if(x+w>INTERIOR_WIDTH||y+h>INTERIOR_HEIGHT)return [];
 return Array.from({length:w*h},(_,i)=>item.cell+(i%w)+Math.floor(i/w)*INTERIOR_WIDTH);
}
type InteriorTheme={floor:QuarterMaterial;wall:QuarterMaterial;furniture:InteriorFurniture[]};
const row=(...entries:[number,number,number?][])=>entries.map(([cell,id,size])=>({cell,id,size}));
const COMMON=row([0,20000048,56],[8,20000048,56],[54,10000128,57],[62,10000032,55]);
const THEMES={
 inn:{floor:'timber',wall:'plaster',furniture:row([11,10000180,96],[3,10000184,92],[5,20000040,76],[6,10000208,68],[1,10000196,70],[27,10000188,90],[36,32,60],[44,20000020,65],[53,10000192,75],[60,10000128,60])},
 market:{floor:'stone',wall:'brick',furniture:row([11,10000216,76],[1,10000204,70],[3,10000100,92],[6,10000104,70],[27,10000160,66],[34,10000108,90],[36,10000164,66],[44,10000220,68],[52,10000044,84],[60,20000280,61])},
 dining:{floor:'mosaic',wall:'timber',furniture:row([11,10000180,85],[1,10000112,67],[6,10000100,84],[27,10000188,80],[34,10000188,80],[36,32,55],[44,32,55],[53,10000160,67],[60,20000016,65],[3,10000192,78])},
 smith:{floor:'brick',wall:'stone',furniture:row([11,10000020,90],[1,20000268,85],[6,10000120,68],[27,10000020,82],[34,10000024,66],[52,10000116,72],[36,20000180,64],[60,20000204,66])},
 reader:{floor:'slate',wall:'plaster',furniture:row([11,10000216,76],[1,10000196,76],[6,10000196,76],[27,20000028,84],[34,20000072,72],[53,20000240,60],[36,10000132,70],[60,20000248,66])},
 keeper:{floor:'stone',wall:'brick',furniture:row([11,10000216,76],[1,10000012,74],[6,10000008,68],[27,10000036,80],[34,10000024,66],[53,10000060,62],[36,20000032,68],[60,20000280,67])},
 grower:{floor:'bamboo',wall:'celadon',furniture:row([11,10000216,76],[1,10000028,70],[6,10000024,70],[27,10000160,68],[34,20000160,80],[53,10000172,80],[36,10000056,72],[60,20000252,66])},
} satisfies Record<string,InteriorTheme>;

export function cityVenueTitle(s:Adventure,id:CityVenue):Text{
 if(id==='inn')return ['月灯りの宿','Moonlit Inn','つきあかりの やど'];
 if(id==='market')return ['交易所','Trading post','こうえきじょ'];
 if(id==='dining')return ['食堂','Dining hall','しょくどう'];
 return BIOMES[townAt(s.location).biome].sites[Number(id.slice(5))];
}
function mealStaff(resident:Resident,h:number){return resident.role==='host'&&h===12||resident.role==='keeper'&&h===19;}
function assignment(s:Adventure,r:Resident,time:number):{place:CityPlace;staff:boolean}{
 if(s.followers.includes(r.id))return {place:'party',staff:false};
 const routine=residentRoutine(r,time),h=hourAt(time);
 if(!routine.present)return {place:'homes',staff:false};
 // During the fair, the actual broker covers the lunch-hour stall. The
 // inn closes for lunch; at 12 and 19 the dining hall has a rostered resident.
 if(r.role==='broker'&&(routine.working||h===12&&festivalOffer(s.location,time).open))return {place:'market',staff:true};
 if(r.role==='host'&&routine.working)return {place:'inn',staff:true};
 if(mealStaff(r,h))return {place:'dining',staff:true};
 if(h===12||r.role==='reader'&&h===19)return {place:'dining',staff:false};
 if(routine.working){
  const index=BIOMES[townAt(s.location).biome].sites.findIndex(site=>site[0]===r.site[0]);
  if(index>=0)return {place:`site-${index}`,staff:true};
 }
 return {place:'square',staff:false};
}
export function cityPeople(s:Adventure,time=s.time){
 const roster=residentsAt(s.location).map(resident=>({resident,...assignment(s,resident,time)}));
 const staffed=(venue:CityVenue)=>roster.some(p=>p.place===venue&&p.staff);
 return roster.map(p=>p.place!=='square'?p:staffed('market')&&['reader','grower'].includes(p.resident.role)?{...p,place:'market' as const}:staffed('inn')&&['keeper','smith'].includes(p.resident.role)?{...p,place:'inn' as const}:p);
}
export function cityVenueState(s:Adventure,id:CityVenue){
 const people=cityPeople(s),staff=people.filter(p=>p.place===id&&p.staff).map(p=>p.resident);
 const patrons=people.filter(p=>p.place===id&&!p.staff).map(p=>p.resident);
 const open=staff.length>0;
 let opens:number|null=null,closes:number|null=null;
 for(let n=1;n<=24;n++){
  const openNext=cityPeople(s,s.time+n).some(p=>p.place===id&&p.staff);
  if(opens===null&&openNext)opens=s.time+n;
  if(closes===null&&!openNext)closes=s.time+n;
 }
 return {open,staff,patrons,opens,closes};
}
export function cityVenueHours(s:Adventure,id:CityVenue,t:(text:Text)=>string){
 const schedule=cityVenueState(s,id);
 const time=(at:number)=>String(hourAt(at)).padStart(2,'0')+':00';
 return schedule.open?t(['営業中','Open','えいぎょうちゅう'])+(schedule.closes!==null?' · '+t(['閉店','Closes','へいてん'])+' '+time(schedule.closes):''):
 schedule.opens!==null?t(['閉店中','Closed','へいてんちゅう'])+' · '+t(['再開','Reopens','あく じかん'])+' '+time(schedule.opens):
 t(['店員が不在です','No staff available','みせの ひとが いません']);
}
export function cityInteriorLayout(s:Adventure,id:CityVenue){
 const assigned=cityPeople(s).filter(p=>p.place===id&&p.staff);
 const roles:ResidentRole[]=['smith','reader','keeper','grower'];
 const local=roles.find(role=>assigned.some(p=>p.resident.role===role))??roles.find(role=>residentsAt(s.location).some(r=>r.role===role&&r.site[0]===cityVenueTitle(s,id)[0]))??'keeper';
 const theme=THEMES[id==='inn'||id==='market'||id==='dining'?id:local];
 const props=[...COMMON,...theme.furniture],furniture=new Set(props.flatMap(interiorFurnitureCells));
 const {staff,patrons}=cityVenueState(s,id);
 const occupied=new Set(furniture),actors:{resident:Resident;cell:number;staff:boolean}[]=[];
 for(const [list,spots,isStaff] of [[staff,staffSpots,true],[patrons,guestSpots,false]] as const){
  for(const [i,resident] of list.entries()){
   const cell=[spots[i],...spots,...Array.from({length:INTERIOR_WIDTH*INTERIOR_HEIGHT},(_,c)=>c)].find(c=>c!==undefined&&c>=0&&c<INTERIOR_WIDTH*INTERIOR_HEIGHT&&!occupied.has(c)&&c!==INTERIOR_ENTRY&&c!==INTERIOR_DESK);
   if(cell===undefined)continue;
   occupied.add(cell);actors.push({resident,cell,staff:isStaff});
  }
 }
 const blocked=new Set([...furniture,...actors.map(a=>a.cell)]);
 const can=(cell:number)=>Number.isInteger(cell)&&cell>=0&&cell<INTERIOR_WIDTH*INTERIOR_HEIGHT&&!blocked.has(cell);
 return {theme,props,actors,can};
}
export type CityInteriorLayout=ReturnType<typeof cityInteriorLayout>;
export function interiorNeighbor(cell:number,dir:number){
 const x=cell%INTERIOR_WIDTH+[0,1,0,-1][dir],y=Math.floor(cell/INTERIOR_WIDTH)+[-1,0,1,0][dir];
 return x>=0&&x<INTERIOR_WIDTH&&y>=0&&y<INTERIOR_HEIGHT?x+y*INTERIOR_WIDTH:-1;
}
export function interiorDistance(a:number,b:number){return Math.abs(a%INTERIOR_WIDTH-b%INTERIOR_WIDTH)+Math.abs(Math.floor(a/INTERIOR_WIDTH)-Math.floor(b/INTERIOR_WIDTH));}
export function interiorRoute(map:CityInteriorLayout,start:number,end:number){
 if(!map.can(start)||!map.can(end))return [];
 const queue=[[start]],seen=new Set([start]);
 for(let i=0;i<queue.length;i++){
  const path=queue[i],here=path.at(-1)!;if(here===end)return path;
  for(let d=0;d<4;d++){const next=interiorNeighbor(here,d);if(map.can(next)&&!seen.has(next)){seen.add(next);queue.push([...path,next]);}}
 }
 return [];
}
