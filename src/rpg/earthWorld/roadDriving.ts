import type {World} from '../engine';
import {blockAt,bodyClear,floorAt,voxelWorldReady,voxelWater} from '../voxel';
import {placedWater} from '../placedFluids';
import {machineCarts} from '../machinery';
import {EarthCover} from './atlasChunk';
import {MISSING_HEIGHT} from './rasterAtlas';
import {earthColumn} from './atlasRuntime';
import {earthCrossingTraffic} from './atlasScenery';
import {earthRoadCell,earthRoadNeighbor,type RoadCell} from './roadConnectivity';

export type RoadVehicleKind='road'|'buggy';
const lookupLoaded=(w:World)=>(x:number,z:number)=>voxelWorldReady(w,x,z)?earthColumn(w,x,z):undefined;
type Lookup=ReturnType<typeof lookupLoaded>;
const buggyCovers=new Set<number>([EarthCover.grass,EarthCover.park,EarthCover.sand,EarthCover.pavement]);
const drySoils=new Set(['dirt','grass','gravel','sand']);
/** The source floor, not the top of player-built furniture, defines an off-road cell.
 * Paths/fields/woods/rails are not assumed to be open off-road terrain. */
function buggyCell(w:World,x:number,z:number,lookup:Lookup,yHint?:number):RoadCell|undefined{
 const col=lookup(x,z);
 if(!col)return;
 const {chunk:c,index:i}=col;
 if(c.status!=='ready'&&c.status!=='imported'||c.track[i])return;
 const road=earthRoadCell(x,z,lookup,yHint);
 if(road)return road;
 // Use the same headroom-aware road check before the off-road building veto.
 if(c.building[i])return;
 const cover=c.cover[i],y=c.deck[i]!==MISSING_HEIGHT&&cover===EarthCover.pavement?c.deck[i]:c.heights[i];
 if(!buggyCovers.has(cover)||y===MISSING_HEIGHT||c.water[i]!==MISSING_HEIGHT&&c.water[i]>y)return;
 if(cover!==EarthCover.pavement&&!drySoils.has(blockAt(w,x,y-1,z)??''))return;
 return {x,y,z,crossingAxis:0};
}
const vehicleCell=(w:World,x:number,z:number,lookup:Lookup,kind:RoadVehicleKind,yHint?:number)=>
 kind==='buggy'?buggyCell(w,x,z,lookup,yHint):earthRoadCell(x,z,lookup,yHint);
const localRail=(w:World,cell:RoadCell)=>blockAt(w,cell.x,cell.y,cell.z)==='rail';
export const BUGGY_MAX_RISE=1; // integer metres between cardinal atlas cells
/** Classify only the generated deck under the car, not an adjacent or stacked roadway. */
export function earthRoadIsMotorway(w:World,point:RoadDrivePoint):boolean{
 if(!w.earthProject||w.dimensionId||!voxelWorldReady(w,point.x,point.z))return false;
 const x=Math.floor(point.x),z=Math.floor(point.z);
 const c=earthColumn(w,x,z);
 if(!c||!c.chunk.motorwayDecks?.[c.index])return false;
 const {chunk,index}=c, flags=chunk.motorwayDecks?.[index]??0;
 if(chunk.status!=='ready'&&chunk.status!=='imported')return false;
 if(point.y===chunk.deck[index])return Boolean(flags&1);
 return point.y===chunk.roadBelow?.[index]&&Boolean(flags&2);
}

/** The game treats an actual mapped road deck as paved. Parking lots,
 * fields, and a road above or below the current surface do not raise the cap. */
export function earthRoadIsMappedDeck(w:World,point:RoadDrivePoint):boolean{
 if(!w.earthProject||w.dimensionId||![point.x,point.y,point.z].every(Number.isFinite))return false;
 const cell=earthRoadCell(Math.floor(point.x),Math.floor(point.z),lookupLoaded(w),point.y);
 return !!cell&&!cell.crossingAxis&&cell.y===point.y;
}

export type RoadDrivePoint={x:number;y:number;z:number};
export type RoadDriveResult={ok:true;point:RoadDrivePoint}|{ok:false;reason:'invalid'|'road'|'obstacle'|'crossing'};

/** Prototype one-cell road motion. A 1 m game footprint is intentionally conservative
 * in speed, but not a full-size vehicle collision model. No save/action changes here. */
export function earthRoadDriveStep(w:World,from:RoadDrivePoint,dx:number,dz:number,kind:RoadVehicleKind='road'):RoadDriveResult{
 if(!w.earthProject||w.dimensionId||![from.x,from.y,from.z,dx,dz].every(Number.isFinite)||
   !Number.isSafeInteger(dx)||!Number.isSafeInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1||
   !Number.isSafeInteger(from.x-.5)||!Number.isSafeInteger(from.z-.5))return {ok:false,reason:'invalid'};
 const lookup=lookupLoaded(w);
 const start=vehicleCell(w,Math.floor(from.x),Math.floor(from.z),lookup,kind,from.y);
 if(!start||Math.abs(start.y-from.y)>.001)return {ok:false,reason:'road'};
 const next=kind==='buggy'?buggyCell(w,start.x+dx,start.z+dz,lookup,start.y):earthRoadNeighbor(start,dx,dz,lookup);
 if(!next||kind==='buggy'&&Math.abs(next.y-start.y)>BUGGY_MAX_RISE)return {ok:false,reason:'road'};
 if(kind==='buggy'&&(localRail(w,start)||localRail(w,next)))return {ok:false,reason:'crossing'};
 const carts=machineCarts(w);
 if(carts.some(cart=>cart.x===next.x&&cart.z===next.z&&Math.abs(cart.y-next.y)<1)||
   !start.crossingAxis&&next.crossingAxis&&earthCrossingTraffic(next.x+.5,next.y,next.z+.5,lookup,carts))
   return {ok:false,reason:'crossing'};
 if(!roadCellClear(w,start)||!roadCellClear(w,next))return {ok:false,reason:'obstacle'};
 // For a grade transition, check both columns at the higher body level as well.
 const high=Math.max(start.y,next.y);
 if(!bodyClear(w,start.x,start.z,high,high+2)||!bodyClear(w,next.x,next.z,high,high+2))
   return {ok:false,reason:'obstacle'};
 return {ok:true,point:{x:next.x+.5,y:next.y,z:next.z+.5}};
}

/** Use authoritative floor and fluid queries for both parking and motion. */
function roadCellClear(w:World,cell:RoadCell){
 const water=voxelWater(w,cell.x,cell.z,cell.y);
 const placed=placedWater(w,cell.x,cell.z,cell.y);
 return (!water||water.surface<=cell.y)&&(!placed||placed.surface<=cell.y)&&
   floorAt(w,cell.x,cell.z,cell.y,cell.y)===cell.y&&bodyClear(w,cell.x,cell.z,cell.y,cell.y+2);
}

/** A parking/boarding point cannot occupy an inferred railway crossing. */
export function earthRoadParkingPoint(w:World,point:RoadDrivePoint,kind:RoadVehicleKind='road'):RoadDrivePoint|undefined{
 if(!w.earthProject||w.dimensionId||![point.x,point.y,point.z].every(Number.isFinite)||
    !voxelWorldReady(w,point.x,point.z))return undefined;
 const lookup=lookupLoaded(w);
 const cell=vehicleCell(w,Math.floor(point.x),Math.floor(point.z),lookup,kind,point.y);
 if(!cell||cell.crossingAxis||kind==='buggy'&&localRail(w,cell)||Math.abs(cell.y-point.y)>.25||!roadCellClear(w,cell))return undefined;
 if(machineCarts(w).some(c=>c.x===cell.x&&c.z===cell.z&&Math.abs(c.y-cell.y)<1))return undefined;
 return {x:cell.x+.5,y:cell.y,z:cell.z+.5};
}

/** Outside the center cell, also keep the buggy's near-half-metre body
 * off unloaded ground, water, obstacles and cliffs. A centered 2D step
 * stays within its own tile. This does not change the road-car footprint. */
function buggyFootprintClear(w:World,p:RoadDrivePoint):boolean{
 const x=Math.floor(p.x),z=Math.floor(p.z),r=.49;
 const loX=Math.floor(p.x-r),hiX=Math.floor(p.x+r),loZ=Math.floor(p.z-r),hiZ=Math.floor(p.z+r);
 if(loX===hiX&&loZ===hiZ)return true;
 const lookup=lookupLoaded(w),carts=machineCarts(w);
 for(let bx=loX;bx<=hiX;bx++)for(let bz=loZ;bz<=hiZ;bz++){
  if(bx===x&&bz===z)continue;
  const cell=buggyCell(w,bx,bz,lookup,p.y);
  if(!cell||Math.abs(p.y-cell.y)>BUGGY_MAX_RISE||localRail(w,cell)||!roadCellClear(w,cell)||
    carts.some(cart=>cart.x===bx&&cart.z===bz&&Math.abs(cart.y-cell.y)<1))return false;
  const high=Math.max(p.y,cell.y);
  if(!bodyClear(w,bx,bz,high,high+2))return false;
 }
 return true;
}

/** Sweep-sized 3D travel. Cardinal road checks remain authoritative, including
 * grade, traffic and loaded terrain. A simultaneous corner crossing must be
 * clear along both cardinal routes; it may not cut across a blocked corner. */
export function earthRoadDriveSlice(w:World,from:RoadDrivePoint,dx:number,dz:number,kind:RoadVehicleKind='road'):RoadDriveResult{
 if(!w.earthProject||w.dimensionId||![from.x,from.y,from.z,dx,dz].every(Number.isFinite)||
  Math.hypot(dx,dz)>.15)return {ok:false,reason:'invalid'};
 const x=Math.floor(from.x),z=Math.floor(from.z),nextX=from.x+dx,nextZ=from.z+dz;
 const ix=Math.floor(nextX)-x,iz=Math.floor(nextZ)-z;
 const centered={x:x+.5,y:from.y,z:z+.5};
 const fail=(reason:'road'|'obstacle'):RoadDriveResult=>({ok:false,reason});
 const finish=(point:RoadDrivePoint):RoadDriveResult=>
  kind==='buggy'&&!buggyFootprintClear(w,point)?fail('obstacle'):{ok:true,point};
 if(!ix&&!iz){
  const lookup=lookupLoaded(w);
  const c=vehicleCell(w,x,z,lookup,kind,from.y);
  if(!c||Math.abs(c.y-from.y)>.001)return fail('road');
  if(kind==='buggy'&&(localRail(w,c)||machineCarts(w).some(cart=>cart.x===x&&cart.z===z&&Math.abs(cart.y-c.y)<1)))return {ok:false,reason:'crossing'};
  if(!roadCellClear(w,c))return fail('obstacle');
  return finish({x:nextX,y:from.y,z:nextZ});
 }
 const first=earthRoadDriveStep(w,centered,ix,ix?0:iz,kind);
 if(!first.ok)return first;
 if(!ix||!iz)return finish({x:nextX,y:first.point.y,z:nextZ});
 const cross=earthRoadDriveStep(w,centered,0,iz,kind);
 if(!cross.ok)return cross;
 const a=earthRoadDriveStep(w,first.point,0,iz,kind);
 if(!a.ok)return a;
 const b=earthRoadDriveStep(w,cross.point,ix,0,kind);
 if(!b.ok)return b;
 if(a.point.y!==b.point.y)return fail('road');
 return finish({x:nextX,y:a.point.y,z:nextZ});
}
