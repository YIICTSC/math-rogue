import {BUILD_EDGE,groundAt,type BuildView} from './islandVisitBuildState';
import {visitRecord} from './islandVisitWire';
import type {Point} from './islandCreativeStudioData';
export type FacilityKind='museum'|'shop';
export type InteriorKind=FacilityKind|'school';
export type Facility=Readonly<{i:number;kind:FacilityKind}>;
export const PLAZA_OFFSET=5,ROOM_SIDE=7;
export const plazaFacility=(board:BuildView,i:unknown):Facility|null=>{
 if(typeof i!=='number'||!Number.isInteger(i)||i<0||i>=BUILD_EDGE**2)return null;
 const kind=groundAt(board,i).prop;
 return kind==='museum'||kind==='shop'?{i,kind}:null;
};
export function readFacility(value:unknown):Facility|null{
 const d=visitRecord(value);
 return d&&typeof d.i==='number'&&Number.isInteger(d.i)&&d.i>=0&&d.i<BUILD_EDGE**2&&(d.kind==='museum'||d.kind==='shop')
  ?{i:d.i,kind:d.kind}:null;
}
export function plazaDoorway(board:BuildView,i:number,point:Point):Facility|null{
 const found=plazaFacility(board,i);
 return found&&Math.abs(PLAZA_OFFSET+i%BUILD_EDGE-point.x)+Math.abs(PLAZA_OFFSET+Math.floor(i/BUILD_EDGE)-point.z)===1?found:null;
}
export function plazaNearbyFacilities(board:BuildView,point:Point):Facility[]{
 const found=board.patches.flatMap(({i})=>{const f=plazaDoorway(board,i,point);return f?[f]:[];});
 return found;
}
export function roomWalkable(kind:InteriorKind,x:number,z:number){
 if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0||x>=ROOM_SIDE||z>=ROOM_SIDE)return false;
 return kind==='museum'?!(z===2&&(x===1||x===3||x===5)):kind==='school'?!(z===1&&x>=2&&x<=4||[2,3].includes(z)&&(x===1||x===5)):!(z===1&&x>=1&&x<=5||z===3&&x===1);
}
export function indoorStep(kind:InteriorKind,from:Point,dx:unknown,dz:unknown):Point|null{
 if((dx!==-1&&dx!==0&&dx!==1)||(dz!==-1&&dz!==0&&dz!==1)||Math.abs(dx)+Math.abs(dz)!==1)return null;
 const target={x:from.x+dx,z:from.z+dz};return roomWalkable(kind,target.x,target.z)?target:null;
}
export function newRoomSpot(used:readonly Point[],kind:InteriorKind='museum'):Point{
 return [5,6,4,3,2,1,0].flatMap(z=>[3,2,4,1,5,0,6].map(x=>({x,z})))
  .find(p=>roomWalkable(kind,p.x,p.z)&&!used.some(x=>x.x===p.x&&x.z===p.z))??{x:3,z:6};
}
