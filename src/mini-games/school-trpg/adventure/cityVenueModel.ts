import {BIOMES,type Text,type ResidentRole} from './content';
import type {Adventure} from './state';
import {marketGuest} from './marketGuests';
import {festivalOffer} from './festival';
import {propFor} from './plot';
import {hourAt,residentRoutine,residentsAt,townAt,type Resident} from './world';
import type {QuarterMaterial} from './QuarterMaterials';

export type CityVenue='inn'|'market'|'dining'|`site-${number}`;
import {activeShopBuyer} from './homeShop';
export type CityPlace=CityVenue|'square'|'homes'|'party'|'home-shop';
export const isCityVenue=(id:string):id is CityVenue=>id==='inn'||id==='market'||id==='dining'||/^site-[0-3]$/.test(id);
export const INTERIOR_WIDTH=9,INTERIOR_HEIGHT=7,INTERIOR_ENTRY=58;
const staffSpots=[22,20,24,10,16,13],guestSpots=[38,42,47,51,29,33];
export const INTERIOR_DESK=31; // Legacy direct service route arrives by the counter.
// Only pre-authored city interiors use this orientation table. Player-built
// furniture IDs, plot rotation semantics and save data remain untouched.
export type InteriorDirection=0|1|2|3; // N, E, S, W on the room grid
export type InteriorFurniture={cell:number;id:number;size?:number;dir:InteriorDirection;front?:InteriorDirection;backWall?:InteriorDirection;headWall?:InteriorDirection;table?:number};
type InteriorTheme={floor:QuarterMaterial;wall:QuarterMaterial;furniture:InteriorFurniture[]};
// Audited against the actual ordered WebP frames (p.order is already applied
// by CityProp). N/E/S/W directions are world-grid directions, not image flips.
const E_SW_N:readonly InteriorDirection[]=[1,2,3,0];
const E_SN_W:readonly InteriorDirection[]=[1,2,0,3];
const S_EN_W:readonly InteriorDirection[]=[2,1,0,3];
const sidewaysFronts=new Set([10000008,10000024,10000036,10000128,10000132,10000196,10000204,10000216,20000020,20000028,20000240,20000252]);
const southFronts=new Set([10000020,10000032,10000180,20000072,20000160,20000180,20000268]);
export const interiorFrontFor=(id:number,dir:InteriorDirection)=>(
 id===20000280?[2,1,3,0] as const:southFronts.has(id)?S_EN_W:sidewaysFronts.has(id)?E_SN_W:E_SW_N
)[dir];
export const interiorFacingDirection=(id:number,front:InteriorDirection):InteriorDirection=>([0,1,2,3] as const).find(d=>interiorFrontFor(id,d)===front)!;
// Elongated frames have a measured visual long axis, and some atlases put
// the two back views in a different order. Do not infer from raw frame parity.
const yAxes:Partial<Record<number,readonly InteriorDirection[]>>={
 10000020:[1,3],10000036:[0,3],10000044:[1,3],10000100:[0,2],10000108:[1,3],
 10000116:[0,2],10000180:[1,3],10000184:[1,2],10000188:[0,2],20000028:[0,3],
};
export function interiorFurnitureSpan(item:InteriorFurniture):readonly [number,number]{
 const [w,h]=propFor(item.id)?.span??[1,1];
 const swap=yAxes[item.id]?.includes(item.dir)??Boolean(item.dir%2);
 return swap?[h,w]:[w,h];
}
export function interiorFurnitureCells(item:InteriorFurniture){
 const [w,h]=interiorFurnitureSpan(item),x=item.cell%INTERIOR_WIDTH,y=Math.floor(item.cell/INTERIOR_WIDTH);
 if(x<0||y<0||x+w>INTERIOR_WIDTH||y+h>INTERIOR_HEIGHT)return [];
 return Array.from({length:w*h},(_,i)=>item.cell+(i%w)+Math.floor(i/w)*INTERIOR_WIDTH);
}
const opposite=(dir:InteriorDirection)=>((dir+2)%4) as InteriorDirection;
const free=(cell:number,id:number,size:number,dir:InteriorDirection=0):InteriorFurniture=>({cell,id,size,dir});
const face=(cell:number,id:number,size:number,front:InteriorDirection):InteriorFurniture=>({...free(cell,id,size,interiorFacingDirection(id,front)),front});
const wall=(cell:number,id:number,size:number,backWall:InteriorDirection):InteriorFurniture=>({...face(cell,id,size,opposite(backWall)),backWall});
const seat=(cell:number,id:number,size:number,front:InteriorDirection,table:number):InteriorFurniture=>({...face(cell,id,size,front),table});
const bed=(cell:number,id:number,size:number,headWall:InteriorDirection):InteriorFurniture=>({...free(cell,id,size,([3,0,2,1] as const).indexOf(headWall) as InteriorDirection),headWall});
export function interiorFurnitureAccess(item:InteriorFurniture){
 const cells=interiorFurnitureCells(item),owned=new Set(cells);
 const sides:InteriorDirection[]=item.headWall!==undefined?[((item.headWall+1)%4) as InteriorDirection,((item.headWall+3)%4) as InteriorDirection]:
 item.table!==undefined?[((item.front!+1)%4) as InteriorDirection,opposite(item.front!),((item.front!+3)%4) as InteriorDirection]:
 item.front!==undefined?[item.front]:[0,1,2,3];
 return [...new Set(cells.flatMap(c=>sides.map(d=>interiorNeighbor(c,d))).filter(c=>c>=0&&!owned.has(c)))];
}
const COMMON=[free(0,20000048,56),free(8,20000048,56),wall(54,10000128,57,2),wall(62,10000032,55,2)];
const THEMES={
 inn:{floor:'timber',wall:'plaster',furniture:[face(11,10000180,96,2),bed(5,10000184,92,0),wall(7,10000032,76,0),wall(18,10000208,68,3),wall(1,10000196,70,0),free(28,10000188,90,1),seat(37,32,60,0,28),wall(44,20000020,65,1),free(50,10000192,75,1),wall(60,10000128,60,2)]},
 market:{floor:'stone',wall:'brick',furniture:[face(11,10000216,76,1),wall(1,10000204,70,0),wall(3,10000100,92,0),wall(6,10000104,70,0),free(27,10000160,66),free(34,10000108,90,0),free(36,10000164,66),wall(26,10000220,68,1),free(47,10000044,84,0),wall(61,20000280,61,2)]},
 dining:{floor:'mosaic',wall:'timber',furniture:[face(11,10000180,85,2),wall(1,10000112,67,0),wall(6,10000100,84,0),free(28,10000188,80,1),free(33,10000188,80,1),seat(37,32,55,0,28),seat(43,32,55,0,33),free(52,10000160,67),free(60,20000016,65,1),free(3,10000192,78,1)]},
 smith:{floor:'brick',wall:'stone',furniture:[face(11,10000020,90,2),wall(1,20000268,85,0),free(6,10000120,68,1),wall(27,10000020,82,3),wall(17,10000024,66,1),wall(26,10000116,72,1),face(37,20000180,64,1),wall(4,20000204,66,0)]},
 reader:{floor:'slate',wall:'plaster',furniture:[face(11,10000216,76,1),wall(1,10000196,76,0),wall(6,10000196,76,0),wall(27,20000028,84,3),free(34,20000072,72,0),seat(43,20000240,60,0,34),face(37,10000132,70,1),wall(60,20000248,66,2)]},
 keeper:{floor:'stone',wall:'brick',furniture:[face(11,10000216,76,1),wall(1,10000012,74,0),wall(6,10000008,68,0),wall(27,10000036,80,3),wall(35,10000024,66,1),free(52,10000060,62),wall(18,20000032,68,3),wall(60,20000280,67,2)]},
 grower:{floor:'bamboo',wall:'celadon',furniture:[face(11,10000216,76,1),wall(1,10000028,70,0),wall(6,10000024,70,0),free(27,10000160,68),free(34,20000160,80,1),free(52,10000172,80),free(36,10000056,72),wall(60,20000252,66,2)]},
} satisfies Record<string,InteriorTheme>;

export function cityVenueTitle(s:Adventure,id:CityVenue):Text{
 if(id==='inn')return ['月灯りの宿','Moonlit Inn','つきあかりの やど'];
 if(id==='market')return ['交易所','Trading post','こうえきじょ'];
 if(id==='dining')return ['食堂','Dining hall','しょくどう'];
 return BIOMES[townAt(s.location).biome].sites[Number(id.slice(5))];
}
export function cityPlaceTitle(s:Adventure,id:CityPlace):Text{
 if(isCityVenue(id))return cityVenueTitle(s,id);
 if(id==='square')return ['広場','Town square','ひろば'];
 if(id==='homes')return ['住居・休息','Homes and rest','すまい・きゅうそく'];
 if(id==='home-shop')return ['自宅の店','Home shop','じたくの みせ'];
 return ['同行中','Traveling with you','どうこうちゅう'];
}

function mealStaff(resident:Resident,h:number){return resident.role==='host'&&h===12||resident.role==='keeper'&&h===19;}
function assignment(s:Adventure,r:Resident,time:number):{place:CityPlace;staff:boolean}{
 if(s.followers.includes(r.id))return {place:'party',staff:false};
 if(activeShopBuyer(s,time)?.buyer.id===r.id)return {place:'home-shop',staff:false};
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
 const guest=id==='market'&&open?marketGuest(s):undefined;
 if(guest)patrons.push(guest.resident);
 let opens:number|null=null,closes:number|null=null;
 for(let n=1;n<=24;n++){
  const openNext=cityPeople(s,s.time+n).some(p=>p.place===id&&p.staff);
  if(opens===null&&openNext)opens=s.time+n;
  if(closes===null&&!openNext)closes=s.time+n;
 }
 return {open,staff,patrons,opens,closes};
}
// Site numbering varies by town; derive actual services from the working
// resident's assigned workplace rather than assuming a global site index.
export type CityService='inn'|'market'|'dining'|'smith'|'keeper'|'reader'|'grower';
const localServiceRoles=['smith','keeper','reader','grower'] as const;
const serviceNames:Record<CityService,Text>={
 inn:['宿','Inn','やど'],market:['交易所','Trading post','こうえきじょ'],dining:['食堂','Dining hall','しょくどう'],
 smith:['工房','Workshop','こうぼう'],keeper:['依頼・旅支度','Commissions & supplies','いらい・たびじたく'],
 reader:['学習・研究','Study & research','がくしゅう・けんきゅう'],grower:['仕事受付','Work desk','しごと うけつけ']
};
export function cityFacilityKind(s:Adventure,id:CityVenue):CityService|undefined{
 if(id==='inn'||id==='market'||id==='dining')return id;
 const site=cityVenueTitle(s,id)[0];
 return localServiceRoles.find(role=>residentsAt(s.location).some(r=>r.role===role&&r.site[0]===site));
}
export function cityFacilityName(s:Adventure,id:CityVenue):Text|undefined{
 const kind=cityFacilityKind(s,id);return kind?serviceNames[kind]:undefined;
}
export function cityFacilityService(s:Adventure,id:CityVenue):CityService|undefined{
 const staff=cityPeople(s).filter(p=>p.place===id&&p.staff).map(p=>p.resident);
 if(!staff.length)return;
 if(id==='inn'||id==='market'||id==='dining')return id;
 return staff.map(r=>r.role).find((role):role is Exclude<CityService,'inn'|'market'|'dining'>=>
  role==='smith'||role==='keeper'||role==='reader'||role==='grower');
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
