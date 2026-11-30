import type {RpgWorldSave} from '../worldSave';
import {VOXEL_CATALOG,type CatalogBlock} from '../voxelCatalog';
import {MAP_WIDTH,MAP_HEIGHT} from '../worldDimensions';
type Cell={x:number;y:number;z:number;block:string;rotation?:number};
/** Place imported supported blocks in a fresh local geographic save; no entity or command state. */
export function installImportedBuild(save:RpgWorldSave,cells:Cell[]){
 const t=save.world.earthTerrain,v=save.world.voxels;if(!t||!v||!save.world.creative||Object.keys(v.edits).length||!Array.isArray(cells)||!cells.length||cells.length>18000)throw Error('Fresh local region required');
 const originX=8,originZ=8;
 if(cells.some(c=>!c||![c.x,c.y,c.z].every(n=>Number.isInteger(n)&&n>=0&&n<64)||!Object.hasOwn(VOXEL_CATALOG,c.block)))throw Error('Invalid imported cell');
 const width=Math.max(...cells.map(c=>c.x))+1,depth=Math.max(...cells.map(c=>c.z))+1;
 if(originX+width>=MAP_WIDTH-1||originZ+depth>=MAP_HEIGHT-1)throw Error('Build outside region');
 let base=0;for(let z=originZ;z<originZ+depth;z++)for(let x=originX;x<originX+width;x++){const i=z*MAP_WIDTH+x;base=Math.max(base,t.heights[i]+t.buildingHeights[i]);}
 const spawn=save.world.sites.find(s=>s.id==='earth-spawn');
 const edits:typeof v.edits={};
 for(const c of cells){const x=originX+c.x,z=originZ+c.z,y=base+c.y,k=[x,y,z].join(',');if(y>352||spawn&&Math.abs(x-spawn.x)+Math.abs(z-spawn.y)<=2||Object.hasOwn(edits,k))throw Error('Blocked placement');edits[k]=c.block as CatalogBlock;}
 v.edits=edits;v.revision++;save.world.revision++;return {count:cells.length,base};
}

/** Lay out a bounded Minecraft selection in a new wide-world project. */
export async function installAtlasBuild(world:import('../engine').World,selfId:string,cells:Cell[]) {
 const {worldMaxY,voxelWorldReady}=await import('../voxel');
 const {earthColumn}=await import('./atlasRuntime');
 const v=world.voxels, project=world.earthProject;
 if(!v||!project||!world.creative||Object.keys(v.edits).length||!Array.isArray(cells)||!cells.length||cells.length>18000)throw Error('Fresh Earth project required');
 const originX=8,originZ=8;
 if(cells.some(c=>!c||![c.x,c.y,c.z].every(n=>Number.isInteger(n)&&n>=0&&n<64)||!Object.hasOwn(VOXEL_CATALOG,c.block)))throw Error('Invalid imported cell');
 let base=-Infinity;
 for(const c of cells){
  const x=originX+c.x,z=originZ+c.z;
  const column=earthColumn(world,x,z);
  if(!column||!voxelWorldReady(world,x,z))throw Error('Minecraft selection needs loaded terrain');
  const {chunk,index}=column;
  base=Math.max(base,chunk.heights[index],chunk.roof[index],chunk.deck[index]+1,chunk.water[index]+1);
 }
 const edits:typeof v.edits={},rotations:NonNullable<typeof v.rotations>={},placedBy:NonNullable<typeof v.placedBy>={};
 for(const c of cells){
  const x=originX+c.x,z=originZ+c.z,y=base+c.y,k=[x,y,z].join(',');
  if(y>=worldMaxY(world)||Object.hasOwn(edits,k))throw Error('Invalid Minecraft placement');
  edits[k]=c.block as CatalogBlock;
  if(c.rotation&&Number.isInteger(c.rotation)&&c.rotation>=0&&c.rotation<=3)rotations[k]=c.rotation;
  placedBy[k]=selfId;
 }
 v.edits=edits;v.rotations=rotations;v.placedBy=placedBy;v.revision++;world.revision++;
 return {count:cells.length,base};
}
