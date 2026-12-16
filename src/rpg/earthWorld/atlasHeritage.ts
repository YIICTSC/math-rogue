import type {Adventurer,World} from '../engine';
import {EARTH_CHUNK,earthXY,type EarthProject} from './atlas';
import type {EarthChunk} from './atlasChunk';
import type {VectorShape} from './vectorAtlas';

type Building=Extract<VectorShape,{type:'area'}>;
// Center of the observed 20261027 vector footprint, not a fictional point of interest.
const KHUFU_CENTER={lat:29.97917002756381,lon:31.134210538954108};
const KHUFU_VECTOR_VERSION='20261027';
const KHUFU_ID='buildings:44203972';
const KHUFU_HEIGHT=139;

export type EarthPyramidProfile=Readonly<{x:number;z:number;halfWidth:number;halfDepth:number;height:number}>;

/** Only the measured Khufu envelope from the named map source. Never infer
 * pyramids from a name, country, generic height, or a nearby building. */
export function earthKnownPyramid(project:EarthProject,shape:Building):EarthPyramidProfile|undefined{
 const {tags,bounds:[left,front,right,back],rings}=shape;
 if(project.designVersion!==1||String(project.vectorVersion)!==KHUFU_VECTOR_VERSION||shape.kind!=='building'
  ||tags['earth:vector-id']!==KHUFU_ID||tags.building!=='yes'||tags.height!==KHUFU_HEIGHT
  ||tags['roof:shape']!==undefined
  ||tags['roof:height']!==undefined
  ||tags['plateau:building']!==undefined||tags['plateau:roof']!==undefined||Number(tags.min_height||0)!==0
  ||rings.length!==1||rings[0].length<5||rings[0].length>20)return;
 const width=right-left,depth=back-front;
 // Refuse a clipped fragment, hole, or revised source outline instead of
 // fitting an incorrect apex. This complete footprint measured 225 × 231 m.
 if(!Number.isFinite(width)||!Number.isFinite(depth)||width<215||width>235||depth<220||depth>241)return;
 let area=0;
 for(let i=0;i<rings[0].length;i++){
  const a=rings[0][i],b=rings[0][(i+1)%rings[0].length];
  area+=(a.x-left)*(b.z-front)-(b.x-left)*(a.z-front);
 }
 if(!(Math.abs(area)/2>=width*depth*.94))return;
 const anchor=earthXY(project,KHUFU_CENTER),x=(left+right)/2,z=(front+back)/2;
 if(Math.hypot(x-anchor.x,z-anchor.z)>12)return;
 return {x,z,halfWidth:width/2,halfDepth:depth/2,height:KHUFU_HEIGHT};
}

/** Four sloping faces, clipped by the original rasterized footprint. The
 * 1 m voxel sample can still reach the tagged summit despite grid alignment. */
export function earthPyramidHeight(profile:EarthPyramidProfile,x:number,z:number):number{
 const u=Math.max(0,Math.abs(x-profile.x)-.5)/profile.halfWidth;
 const v=Math.max(0,Math.abs(z-profile.z)-.5)/profile.halfDepth;
 return Math.round(2+(profile.height-2)*Math.max(0,1-Math.max(u,v)));
}

// Local-only provenance for freshly loaded chunks. It is never part of the
// chunk wire format or saved world, and is released when the chunk unloads.
const oldRoofs=new WeakMap<EarthChunk,Map<number,number>>();
export function recordKhufuLegacyRoof(chunk:EarthChunk,index:number,legacyRoof:number){
 let previous=oldRoofs.get(chunk);
 if(!previous){previous=new Map();oldRoofs.set(chunk,previous);}
 previous.set(index,legacyRoof);
}
export const khufuLegacyRoof=(chunk:EarthChunk,index:number)=>oldRoofs.get(chunk)?.get(index);
export function nearKhufuRestore(project:EarthProject,x:number,z:number){
 if(project.designVersion!==1||String(project.vectorVersion)!==KHUFU_VECTOR_VERSION)return false;
 const center=earthXY(project,KHUFU_CENTER);
 return Math.abs(center.x-x)<140&&Math.abs(center.z-z)<140;
}

type LegacyPose=Readonly<{id:string;oldY:number;x:number;y:number;z:number;moves:number;}>;
const resumePose=new WeakMap<World,LegacyPose>();
export function recordKhufuResume(world:World,player:Adventurer,id:string,oldY:number,y:number){
 const {x,z}=player.position3D!;
 resumePose.set(world,{id,oldY,x,y,z,moves:player.moveCount});
}
/** Keep the old serialized Y until the player actually moves. Preserve all
 * other ordinary autosave changes; neither the running world nor disk is
 * touched here. */
export function preserveKhufuSavedY(world:World,clone:World,id:string){
 const before=resumePose.get(world),p=world.players[id],now=p?.position3D,to=clone.players[id]?.position3D;
 if(!before||before.id!==id||!now||!to)return;
 if(now.x===before.x&&now.y===before.y&&now.z===before.z&&p.moveCount===before.moves)to.y=before.oldY;
 else resumePose.delete(world);
}

// Only private/solo generated chunks have this marker. Shared chunk writes
// and reads intentionally keep the unchanged legacy geometry.
const masonryColumns=new WeakMap<EarthChunk,Uint8Array>();
export function recordKhufuMasonry(chunk:EarthChunk,index:number){
 let columns=masonryColumns.get(chunk);
 if(!columns){columns=new Uint8Array(EARTH_CHUNK**2);masonryColumns.set(chunk,columns);}
 columns[index]=1;
}
export const isKhufuMasonry=(chunk:EarthChunk,index:number)=>masonryColumns.get(chunk)?.[index]===1;
export const hasKhufuMasonry=(chunk:EarthChunk)=>masonryColumns.has(chunk);
