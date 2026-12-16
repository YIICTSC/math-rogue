import * as T from 'three';
import type {World} from '../engine';
import {blockAt,type TerrainBlock} from '../voxel';
import {VOXEL_CATALOG,type CatalogBlock} from '../voxelCatalog';
import {machineSignal} from '../machinery';
import {earthChunkAt} from './atlas';
import {earthDecoration} from './atlasChunk';
import {earthColumn,earthEditedBlocks} from './atlasRuntime';
import {roadCarAngle} from './roadCarModel';
import {earthVehicleLampPosition} from './roadVehicleDimensions';

type Point={x:number;y:number;z:number};
type Pose=Point&{heading:number};
type Emitter=Point&{range:number;color:string;power:number;switched:boolean;score:number};
const mod=(n:number,d:number)=>((n%d)+d)%d;
const voxelKey=(x:number,y:number,z:number)=>x+','+y+','+z;
const limit=24;
const RADIUS=22;

function emission(block:TerrainBlock,street:boolean){
 if(street)return {range:16,color:'#ffdea3',power:92,switched:false};
 if(block==='lantern')return {range:11,color:'#ffca86',power:38,switched:false};
 if(block==='crystal_lamp'||block==='copper_lamp')
  return {range:10,color:block==='copper_lamp'?'#ffa97a':'#fff0aa',power:35,switched:true};
 const def=VOXEL_CATALOG[block as CatalogBlock];
 if(!def?.light)return undefined;
 const fire=block==='torch'||block==='candle';
 return {range:fire?8:9,color:fire?'#ffca8b':def.color,power:fire?22:28,switched:false};
}

/** Read only the edit-indexed nearby chunks and the deterministic authored lamp lattice.
 * Called on spatial/revision changes (not per animation frame); retain a capped nearest list.
 */
export function nearbyEarthEmitters(w:World,focus:Point):readonly Emitter[]{
 if(!w.earthProject||w.dimensionId)return [];
 const picked=new Map<string,Emitter>();
 const add=(x:number,y:number,z:number,block:TerrainBlock,street=false)=>{
  const score=(x+.5-focus.x)**2+(z+.5-focus.z)**2+(y+.5-focus.y)**2;
  if(score>RADIUS**2)return;
  const spec=emission(block,street);
  if(!spec)return;
  const key=voxelKey(x,y,z);
  if(picked.has(key))return;
  if(picked.size===limit){
   let worst:string|undefined,worstScore=score;
   for(const [id,e] of picked)if(e.score>worstScore){worst=id;worstScore=e.score;}
   if(!worst)return;
   picked.delete(worst);
  }
  picked.set(key,{x,y,z,score,...spec});
 };
 const minX=Math.floor(focus.x-RADIUS),maxX=Math.floor(focus.x+RADIUS);
 const minZ=Math.floor(focus.z-RADIUS),maxZ=Math.floor(focus.z+RADIUS);
 if(w.earthProject.designVersion===1&&w.earthProject.quality!=='light'){
  for(let z=minZ;z<=maxZ;z++){
   // earthDecoration lamp lattice: 3*x+5*z == 0 (mod 67), inverse(3)=45.
   // This radius is narrower than one lattice period: at most one cell per row.
   const x=minX+mod(-225*z-minX,67);
   if(x>maxX)continue;
   const at=earthColumn(w,x,z);
   if(!at)continue;
   const detail=earthDecoration(at.chunk,at.index,x,z,w.earthProject);
   if(detail?.kind!=='lamp')continue;
   const y=at.chunk.heights[at.index]+detail.height-1;
   if(blockAt(w,x,y,z)==='lantern')add(x,y,z,'lantern',true);
  }
 }
 const from=earthChunkAt(minX,minZ),to=earthChunkAt(maxX,maxZ);
 for(let cz=from.cz;cz<=to.cz;cz++)for(let cx=from.cx;cx<=to.cx;cx++){
  for(const edit of earthEditedBlocks(w,cx,cz)){
   const {x,y,z,block}=edit;
   if(!block||!emission(block,false)||(x+.5-focus.x)**2+(y+.5-focus.y)**2+(z+.5-focus.z)**2>RADIUS**2)continue;
   if(blockAt(w,x,y,z)===block)add(x,y,z,block);
  }
 }
 return [...picked.values()].sort((a,b)=>a.score-b.score);
}

export class EarthNightLighting{
 private readonly points:T.PointLight[];
 private readonly headlight=new T.SpotLight('#fff2d5',0,26,.34,.72,2);
 private emitters:readonly Emitter[]=[];
 constructor(scene:T.Object3D,low:boolean){
  this.points=Array.from({length:low?1:3},()=>new T.PointLight('#ffffff',0,12,2));
  scene.add(this.headlight,this.headlight.target,...this.points);
 }
 refresh(w:World,focus:Point){this.emitters=nearbyEarthEmitters(w,focus);}
 update(w:World,night:boolean,dark:boolean,underwater:boolean,car?:Pose){
  const enabled=!!w.earthProject&&!w.dimensionId&&!underwater;
  let count=0;
  if(enabled&&(night||dark))for(const emitter of this.emitters){
   if(emitter.switched&&!machineSignal(w,emitter.x,emitter.y,emitter.z))continue;
   const lamp=this.points[count++];
   lamp.color.set(emitter.color);
   lamp.position.set(emitter.x+.5,emitter.y+.57,emitter.z+.5);
   lamp.distance=emitter.range;
   lamp.intensity=emitter.power;
   if(count===this.points.length)break;
  }
  for(let i=count;i<this.points.length;i++)this.points[i].intensity=0;
  const on=enabled&&night&&!!car;
  if(on&&car){
   const yaw=roadCarAngle(car.heading),dx=Math.sin(yaw),dz=-Math.cos(yaw);
   const mount=earthVehicleLampPosition(w.roadVehicle?.kind??'road');
   this.headlight.position.set(car.x+dx*mount.front,car.y+mount.height,car.z+dz*mount.front);
   this.headlight.target.position.set(car.x+dx*(mount.front+11.44),car.y-1.06,car.z+dz*(mount.front+11.44));
  }
  this.headlight.intensity=on?145:0;
  return {headlight:on,lamps:count};
 }
 dispose(){
  this.headlight.removeFromParent();this.headlight.target.removeFromParent();
  for(const light of this.points)light.removeFromParent();
  this.emitters=[];
 }
}
