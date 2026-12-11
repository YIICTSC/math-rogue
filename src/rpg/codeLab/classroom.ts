import { fillCreativeStock } from '../creative';
import type { Adventurer, World } from '../engine';
import { GATHER_ENERGY_MAX } from '../energy';
import { recordMachineEdit } from '../machinery';
import { isMachinePart } from '../machineryParts';
import { MAX_HEIGHT, MIN_DEPTH, blockAt, floorAt, protectedVoxel, terrainHeight, voxelKey, type Block } from '../voxel';
import { VOXEL_CATALOG } from '../voxelCatalog';
import { landscapeRegion, legacyRegion } from '../worldLandscape';

type ClassroomBlock = [x:number,y:number,z:number,block:Block|null,rotation:number];
export interface ClassroomLayout {
  version:1;
  name:string;
  blocks:ClassroomBlock[];
}
export interface LabClassroom {
  revision:number;
  layout?:ClassroomLayout;
}

const maxBlocks=4096;
export const classroomFileLimit=240_000;
const supported=(x:number,y:number,z:number)=>[x,y,z].every(Number.isSafeInteger)&&
  y>MIN_DEPTH&&y<=MAX_HEIGHT&&(legacyRegion(x,z)||landscapeRegion(x,z));

export function readClassroomLayout(input:unknown):ClassroomLayout|null {
  const value=input as ClassroomLayout|undefined;
  if(!value||value.version!==1||typeof value.name!=='string'||!value.name.trim()||value.name.length>72||
    !Array.isArray(value.blocks)||value.blocks.length>maxBlocks)return null;
  const layout:ClassroomLayout={version:1,name:value.name.trim(),blocks:[]};
  const positions=new Set<string>();
  let devices=0;
  for(const entry of value.blocks){
    if(!Array.isArray(entry)||entry.length!==5)return null;
    const [x,y,z,block,rotation]=entry;
    if(!supported(x,y,z)||block!==null&&(typeof block!=='string'||!Object.hasOwn(VOXEL_CATALOG,block))||
      !Number.isInteger(rotation)||rotation<0||rotation>3)return null;
    const key=voxelKey(x,y,z);
    if(positions.has(key))return null;
    if(isMachinePart(block)&&++devices>512)return null;
    positions.add(key);
    layout.blocks.push([x,y,z,block,rotation]);
  }
  return layout;
}

/** Save the surface's construction without players, storage, runtime, or credentials. */
export function captureClassroomLayout(world:World,name:string):ClassroomLayout|null {
  const entries=Object.entries(world.voxels?.edits??{});
  if(entries.length>maxBlocks)return null;
  return readClassroomLayout({version:1,name,blocks:entries.flatMap(([key,block])=>{
    const [x,y,z]=key.split(',').map(Number);
    if(!supported(x,y,z)||protectedVoxel(world,x,z))return [];
    return [[x,y,z,block,world.voxels?.rotations?.[key]??0]];
  })});
}

export const classroomLayoutFits=(world:World,layout:ClassroomLayout)=>layout.blocks.every(([x,,z])=>!protectedVoxel(world,x,z));

export function applyClassroomLayout(world:World,owner:string,layout:ClassroomLayout) {
  const voxels=world.voxels??={revision:0,edits:{},terrainVersion:2};
  const owners=voxels.placedBy??={},rotations=voxels.rotations??={};
  for(const [x,y,z,block,rotation] of layout.blocks){
    if(protectedVoxel(world,x,z))continue;
    const key=voxelKey(x,y,z), before=blockAt(world,x,y,z);
    voxels.edits[key]=block;
    if(block)owners[key]=owner;
    else delete owners[key];
    if(rotation&&block)rotations[key]=rotation;
    else delete rotations[key];
    if(voxels.containers)delete voxels.containers[key];
    recordMachineEdit(world,x,y,z,before,block);
  }
  voxels.revision++;
  world.revision++;
}

export function prepareClassroomPlayer(world:World,p:Adventurer,now:number) {
  const town=world.sites.find(site=>site.kind==='town');
  if(!town)return;
  const index=Object.keys(world.players).indexOf(p.id);
  const area=world.codeLabClass?.areas?.[p.id];
  const nearTown={x:town.x+(index%5)-2,z:town.y+Math.floor(index/5)+2};
  const candidates=area?[{x:Math.floor((area.left+area.right)/2),z:Math.floor((area.front+area.back)/2)},nearTown]:[nearTown];
  candidates.push({x:town.x,z:town.y});
  for(const {x,z} of candidates){
    if(!legacyRegion(x,z)&&!landscapeRegion(x,z))continue;
    const y=floorAt(world,x,z,terrainHeight(world,x,z)+2);
    if(y===null)continue;
    p.x=x;p.y=z;
    p.position3D={x:x+.5,y,z:z+.5,surface2D:p.position3D?.surface2D??true,layered2D:true};
    break;
  }
  p.life={energy:GATHER_ENERGY_MAX,bag:{},lastAction:0,crafted:[]};
  p.lastMove=now;
  delete p.codeLabAgent;
  delete p.creativeFlight;
  delete p.voxelDiscoveries;
  delete p.realm;
  fillCreativeStock(p);
}

export function resetLabClassroom(world:World,owner:string,now:number) {
  const classroom=world.codeLabClassroom;
  if(!classroom)return;
  world.creative=true;
  delete world.codeLabCourse;
  world.timeLimitMinutes=0;
  world.deadlineAt=0;
  world.sites=world.sites.filter(site=>site.kind==='town');
  world.activities.event.finished=true;
  world.life={...world.life,nodes:{},houses:[],games:{},furnitureLearning:{}};
  for(const field of ['realms','caverns','farm','town','city','social','transport','packAnimals','voxelRooms','buildingGoalRewards'] as const)delete world[field];
  if(world.sandbox)world.sandbox={...world.sandbox,history:[]};
  world.voxels={revision:(world.voxels?.revision??0)+1,edits:{},terrainVersion:2,placedBy:{},rotations:{}};
  world.revision++;
  if(classroom.layout)applyClassroomLayout(world,owner,classroom.layout);
  world.codeLabClassroom={...classroom,revision:classroom.revision+1};
  for(const p of Object.values(world.players))prepareClassroomPlayer(world,p,now);
}

export function restoreClassroomMetadata(world:World) {
  const saved=world.codeLabClassroom;
  if(!saved)return;
  if(world.gameMode!=='COOP'||world.started&&!world.creative||!Number.isSafeInteger(saved.revision)||saved.revision<0){
    delete world.codeLabClassroom;
    return;
  }
  const layout=readClassroomLayout(saved.layout);
  world.codeLabClassroom={revision:saved.revision,...(layout?{layout}:{})};
}
