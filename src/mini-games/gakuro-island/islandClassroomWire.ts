import type {GardenView} from './islandSharedGarden';
import {readClassroomUnit} from './islandClassroomCatalog';
import {visitRecord} from './islandVisitWire';

export const CLASS_CAP=40,CLASS_TEAMS=8,CLASS_TEAM_CAP=5,CLASS_TILES=16,CLASS_HISTORY=256;
export const CLASS_SUBJECTS=['math','language','science','society','code'] as const;
export const CLASS_KITS=['grass','path','flower','pond','bench','lantern','house'] as const;
export const CLASS_EXHIBITS=['garden','museum','path','pond','study'] as const;
export type ClassroomSubject=typeof CLASS_SUBJECTS[number];
export type ClassroomKit=typeof CLASS_KITS[number];
export type ClassroomExhibit=typeof CLASS_EXHIBITS[number];
export type ClassroomRole='teacher'|'learner';
export type ClassroomAssignment=Readonly<{id:number;subject:ClassroomSubject;team:number|null;target:number;unit?:string}>;
export type ClassroomDisplay=Readonly<{team:number;item:ClassroomExhibit}>;
export type ClassroomTeam=Readonly<{edit:boolean;tiles:readonly ClassroomKit[]}>;
export type ClassroomRoster=Readonly<{seat:number;team:number;enabled:boolean}>;
export type ClassroomEvent=Readonly<{rev:number;seat:number;kind:string}>;
export type LocalizedClassroomText=readonly [string,string,string];
export type ClassroomQuestion=Readonly<{id:number;turn:number;subject:ClassroomSubject;prompt:LocalizedClassroomText;unit?:string;choices:readonly LocalizedClassroomText[]}>;
export type ClassroomReport=Readonly<{id:number;done:number;total:number}>;
export type ClassroomView=Readonly<{
 id:string;rev:number;role:ClassroomRole;seat:number;team:number|null;groups:readonly ClassroomTeam[];
 active:number;farm?:GardenView;farmTeams?:readonly number[];assignments:readonly ClassroomAssignment[];exhibits:readonly ClassroomDisplay[];
 progress?:readonly {id:number;correct:number}[];reports?:readonly ClassroomReport[];
 archived?:boolean;code?:string;joinOpen?:boolean;roster?:readonly ClassroomRoster[];events?:readonly ClassroomEvent[];backups?:readonly number[];
}>;
export type ClassroomSummary=Readonly<{
 schema:1;archived:boolean;total:number;active:number;teams:readonly number[];
 classes:readonly {subject:ClassroomSubject;unit?:string;team:number|null;target:number;done:number;total:number}[];
 harvest:number;farmTeams:readonly number[];events:readonly {rev:number;kind:string}[];
}>;
export const CLASS_ID=/^[a-f0-9]{32}$/;
export const CLASS_INVITE=/^[A-F0-9]{12}$/;
export const CLASS_IDENT=/^[a-f0-9]{64}$/;
export const MAX_CLASS_REV=1_000_000;
export const isInt=(x:unknown,limit:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=limit;
export const classSubject=(x:unknown):x is ClassroomSubject=>CLASS_SUBJECTS.includes(x as ClassroomSubject);
export const classKit=(x:unknown):x is ClassroomKit=>CLASS_KITS.includes(x as ClassroomKit);
export const classExhibit=(x:unknown):x is ClassroomExhibit=>CLASS_EXHIBITS.includes(x as ClassroomExhibit);
export function readClassGroups(x:unknown):ClassroomTeam[]|null{
 if(!Array.isArray(x)||x.length!==CLASS_TEAMS)return null;
 const list:ClassroomTeam[]=[];
 for(const value of x){
  const d=visitRecord(value);
  if(!d||typeof d.edit!=='boolean'||!Array.isArray(d.tiles)||d.tiles.length!==CLASS_TILES||!d.tiles.every(classKit))return null;
  list.push({edit:d.edit,tiles:[...d.tiles]});
 }
 return list;
}
export function readClassAssignments(value:unknown,rev:number):ClassroomAssignment[]|null{
 if(!Array.isArray(value)||value.length>16)return null;
 const list:ClassroomAssignment[]=[];const seen=new Set<number>();
 for(const x of value){
  const d=visitRecord(x);
  if(!d||!isInt(d.id,rev)||d.id===0||seen.has(d.id)||!classSubject(d.subject)
   ||d.team!==null&&!isInt(d.team,CLASS_TEAMS-1)||!isInt(d.target,20)||d.target===0)return null;
  const unit=d.unit===undefined?undefined:readClassroomUnit(d.unit,d.subject);
  if(d.unit!==undefined&&!unit)return null;
  seen.add(d.id);list.push({id:d.id,subject:d.subject,team:d.team as number|null,target:d.target,...(unit?{unit:unit.id}:{})});
 }
 return list;
}
export function readClassExhibits(value:unknown):ClassroomDisplay[]|null{
 if(!Array.isArray(value)||value.length>CLASS_TEAMS)return null;
 const list:ClassroomDisplay[]=[];const seen=new Set<number>();
 for(const x of value){
  const d=visitRecord(x);
  if(!d||!isInt(d.team,CLASS_TEAMS-1)||seen.has(d.team)||!classExhibit(d.item))return null;
  seen.add(d.team);list.push({team:d.team,item:d.item});
 }
 return list;
}

export type ClassroomWalker=Readonly<{seat:number;x:number;z:number}>;
export type ClassroomFacility='museum'|'school'|'shop';
export type ClassroomWalk=Readonly<{self:number;facility:ClassroomFacility|null;walkers:readonly ClassroomWalker[]}>;
export function readClassroomWalk(input:unknown):ClassroomWalk|null{
 const d=visitRecord(input);
 if(!d||!isInt(d.self,CLASS_CAP)||!Array.isArray(d.walkers)||d.walkers.length>CLASS_CAP+1)return null;
 let place:ClassroomFacility|null=null;
 if(d.facility==='museum'||d.facility==='school'||d.facility==='shop')place=d.facility;
 else if(d.facility!=null)return null;
 const min=place===null?23:6;
 const people:ClassroomWalker[]=[],seen=new Set<number>();
 for(const value of d.walkers){
  const p=visitRecord(value);
  if(!p||!isInt(p.seat,CLASS_CAP)||seen.has(p.seat)||!isInt(p.x,min)||!isInt(p.z,min))return null;
  seen.add(p.seat);people.push({seat:p.seat,x:p.x,z:p.z});
 }
 return seen.has(d.self)?{self:d.self,facility:place,walkers:people}:null;
}
