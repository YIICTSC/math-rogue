import type {RpgWorldSave} from './worldSave';
import {CREATIVE_SCENARIO_MAX_EDITS,parseCreativeScenario,type CreativeScenarioV1} from './creativeScenario';
import {bodyClear,floorAt,worldMaxY,voxelWater} from './voxel';

export type AuthorWorldResult={code:'ready';world:CreativeScenarioV1['world'];name:string}|{code:'missing'|'unsupported'|'unsafe-start'|'invalid-edits'};
const coordinate=/^-?\d+,-?\d+,-?\d+$/;

/**
 * Copy only the authored voxel geometry. Never spread or send the stored World,
 * profiles, placedBy, containers, programs, inventories, exports, or other
 * players. A rejected source is never rewritten.
 */
export function readCreativeScenarioSource(save:RpgWorldSave|null):AuthorWorldResult{
 if(!save)return {code:'missing'};
 const original=save.world,host=original.players[save.selfId];
 if(!host||!original.creative||original.earthTerrain||original.earthProject||original.dimensionId||
   original.voxels?.legacyFlat?.length||original.voxels&&original.voxels.terrainVersion!==2)return {code:'unsupported'};
 const at=host.position3D;
 const x=Math.floor(at?.x??host.x),z=Math.floor(at?.z??host.y);
 const ceiling=Math.min(worldMaxY(original)+1,(at?.y??worldMaxY(original))+1.01);
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(ceiling))return {code:'unsafe-start'};
 const top=floorAt(original,x,z,ceiling);
 if(top===null||!bodyClear(original,x,z,top))return {code:'unsafe-start'};
 const water=voxelWater(original,x,z,top);
 if(water&&water.surface>top+.02)return {code:'unsafe-start'};
 const blocks=Object.entries(original.voxels?.edits??{});
 if(blocks.length>CREATIVE_SCENARIO_MAX_EDITS)return {code:'invalid-edits'};
 const edits:unknown[]=[];
 for(const [key,block] of blocks){
  if(!coordinate.test(key))return {code:'invalid-edits'};
  const [x,y,z]=key.split(',').map(Number);
  const rotation=original.voxels?.rotations?.[key];
  edits.push({x,y,z,block,...(block!==null&&rotation!==undefined&&rotation!==0?{rotation}:{})});
 }
 const scenario=parseCreativeScenario({
  version:1,world:{seed:original.seed,start:{x:x+.5,y:top,z:z+.5},edits},
  rules:{materials:'gather',allowFlight:false,goal:null,combat:'off'},
 });
 return scenario?{code:'ready',world:scenario.world,name:host.name}:{code:'invalid-edits'};
}
