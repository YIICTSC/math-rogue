import {createWorld,addPlayer,type World,type NativeProfile} from '../engine';
import type {Player} from '../../types';
import type {RpgAdventureSetup} from '../setup';
import type {ImportBuild} from './LargeBuildPicker';
import {openCreativeWorld} from '../creative';
import {MAP_WIDTH,MAP_HEIGHT} from '../worldDimensions';
import {validateWorldSave,type RpgWorldSave} from '../worldSave';
import {createRegion,toGeo} from './core.mjs';
import {loadTerrain} from './providers/gsi.mjs';
import {earthRegionId,validEarthTerrain,type EarthTerrain} from './localTerrain';
export type LocalEarthDraft={terrain:EarthTerrain;build?:ImportBuild['blueprint']['cells']};

/** A new geographic region uses the hero and learning setup just chosen at entry. */
export function prepareLocalEarthSave(draft:LocalEarthDraft,player:Player,profile:NativeProfile,name:string,setup?:RpgAdventureSetup,now=Date.now()):RpgWorldSave{
 const terrain=draft.terrain,selfId='local';
 const world=createWorld(Math.round((terrain.lat+90)*1e6)^Math.round((terrain.lon+180)*1e6),setup,0,now,'COOP');
 world.localSaveId=crypto.getRandomValues(new Uint32Array(4)).join('-');
 if(!addPlayer(world,selfId,name))throw Error('Could not initialize player');
 const p=world.players[selfId];openCreativeWorld(world,p);const {x,z}=installLocalTerrain(world,terrain);
 p.x=x;p.y=z;p.position3D={x:x+.5,y:terrain.heights[z*MAP_WIDTH+x],z:z+.5,surface2D:true,layered2D:true};
 p.profile=profile;p.hp=profile.hp;p.maxHp=profile.maxHp;p.gold=profile.gold;p.mutationRevision=profile.mutationRevision||0;
 if(player.customHero)p.hero=player.customHero;
 p.message='Earth World';world.revision++;
 return {version:1,savedAt:now,selfId,world,player};
}

type Feature={kind:string;path:{x:number;z:number}[];polygon:boolean;height:number};
export function rasterizeFeatures(features:Feature[],offset:{x:number;z:number}){
 const count=MAP_WIDTH*MAP_HEIGHT,kinds=new Array<number>(count).fill(0),buildingHeights=new Array<number>(count).fill(0);
 const pos=(p:{x:number;z:number})=>({x:p.x-offset.x+MAP_WIDTH/2,z:p.z-offset.z+MAP_HEIGHT/2});
 const mark=(x:number,z:number,kind:number)=>{if(x<1||x>=MAP_WIDTH-1||z<1||z>=MAP_HEIGHT-1)return;const i=z*MAP_WIDTH+x;if(kinds[i]<3)kinds[i]=kind;};
 let operations=0;
 for(const feature of features.slice(0,500)){if(feature.path.length>256||feature.path.length<2)continue;const path=feature.path.map(pos);if(path.some(v=>!Number.isFinite(v.x)||!Number.isFinite(v.z)))continue;
  if(feature.kind==='building'&&feature.polygon){const minX=Math.max(1,Math.floor(Math.min(...path.map(v=>v.x)))),maxX=Math.min(MAP_WIDTH-2,Math.ceil(Math.max(...path.map(v=>v.x)))),minZ=Math.max(1,Math.floor(Math.min(...path.map(v=>v.z)))),maxZ=Math.min(MAP_HEIGHT-2,Math.ceil(Math.max(...path.map(v=>v.z))));const inside=new Set<number>();
   for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){if((operations+=path.length)>2000000)throw Error('Feature raster budget');let hit=false;for(let i=0,j=path.length-1;i<path.length;j=i++){const a=path[i],b=path[j];if((a.z>z+.5)!==(b.z>z+.5)&&x+.5<(b.x-a.x)*(z+.5-a.z)/(b.z-a.z)+a.x)hit=!hit;}if(hit)inside.add(z*MAP_WIDTH+x);}
   const h=Math.max(2,Math.min(48,Math.round(Number.isFinite(feature.height)?feature.height:6)));for(const i of inside){const wall=[-1,1,-MAP_WIDTH,MAP_WIDTH].some(d=>!inside.has(i+d));kinds[i]=wall?3:4;buildingHeights[i]=h;}
  }else if(feature.kind==='road'||feature.kind==='rail'){for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z));if(n>4096)continue;for(let k=0;k<=n;k++){if(++operations>2000000)throw Error('Feature raster budget');const t=n?k/n:0,x=Math.floor(a.x+(b.x-a.x)*t),z=Math.floor(a.z+(b.z-a.z)*t);mark(x,z,feature.kind==='road'?1:2);if(feature.kind==='road'){mark(x+1,z,1);mark(x-1,z,1);mark(x,z+1,1);mark(x,z-1,1);}}}}
 }
 return {features:kinds,buildingHeights};
}
export async function fetchLocalTerrain(region:ReturnType<typeof createRegion>,center:{x:number;z:number},features:Feature[],mode:'standard'|'detail',offline:boolean,signal:AbortSignal):Promise<EarthTerrain>{
 const anchor=toGeo(region,center.x,center.z),r=createRegion(anchor.lat,anchor.lon,512);
 const left=await loadTerrain(r,-48,0,{width:96,mode,offline,signal}),right=await loadTerrain(r,48,0,{width:96,mode,offline,signal});
 const heights:number[]=[];for(let z=-MAP_HEIGHT/2;z<MAP_HEIGHT/2;z++)for(let x=-MAP_WIDTH/2;x<MAP_WIDTH/2;x++){const d=x<0?left:right,i=(z-d.startZ)*d.width+x-d.startX;if(!d.valid[i])throw Error('Incomplete elevation data');heights.push(d.heights[i]);}
 const baseElevation=Math.min(...heights),max=Math.max(...heights);if(max-baseElevation>64)throw Error('Terrain elevation range exceeds local limit');
 const data:EarthTerrain={version:1,regionId:earthRegionId(anchor.lat,anchor.lon),lat:anchor.lat,lon:anchor.lon,source:mode,baseElevation,heights:heights.map(h=>h-baseElevation),...rasterizeFeatures(features,center)};if(!validEarthTerrain(data))throw Error('Invalid terrain');return data;
}
export function makeLocalEarthSave(template:RpgWorldSave,terrain:EarthTerrain,now=Date.now()):RpgWorldSave{
 if(!validateWorldSave(template)||!template.world.creative||template.world.earthTerrain||template.world.ended||!validEarthTerrain(terrain))throw Error('A valid Creative Workshop save is required');
 const player=structuredClone(template.player),selfId=template.selfId,old=template.world.players[selfId];if(!old.profile)throw Error('Creative character profile missing');
 const world=createWorld(template.world.seed,template.world.setup,0,now,'COOP');if(!addPlayer(world,selfId,old.name))throw Error('Could not initialize player');
 const p=world.players[selfId];openCreativeWorld(world,p);const {x,z}=installLocalTerrain(world,terrain);
 p.x=x;p.y=z;p.position3D={x:x+.5,y:terrain.heights[z*MAP_WIDTH+x],z:z+.5,surface2D:true,layered2D:true};p.profile=structuredClone(old.profile);p.hp=old.hp;p.maxHp=old.maxHp;p.gold=old.gold;p.mutationRevision=player.rpgMutationRevision||0;p.hero=old.hero;p.message='Earth World';world.revision++;
 return {version:1,savedAt:now,selfId,world,player};
}

/** Fresh shared room uses terrain only: never uploads local builds, bags, player saves or history. */
export function installLocalTerrain(world:World,terrain:EarthTerrain){if(!validEarthTerrain(terrain))throw Error('Invalid terrain');world.creative=true;world.activities.event.finished=true;world.earthTerrain=structuredClone(terrain);world.terrainStyle=undefined;world.terrainPeaks=[];world.caverns=[];world.compactMapVersion=1;world.voxels={edits:{},revision:0,terrainVersion:2};world.tiles=terrain.features.map(f=>f===1||f===2?'road':'grass');world.logs=['Earth World'];world.sites=[];
 let spawn:{x:number;z:number}|undefined;for(let radius=0;radius<40&&!spawn;radius++)for(let dz=-radius;dz<=radius&&!spawn;dz++)for(let dx=-radius;dx<=radius;dx++){const x=MAP_WIDTH/2+dx,z=MAP_HEIGHT/2+dz,i=z*MAP_WIDTH+x;if(Math.max(Math.abs(dx),Math.abs(dz))!==radius||x<3||z<3||x>=MAP_WIDTH-3||z>=MAP_HEIGHT-3||terrain.features[i]>=3)continue;if([i-1,i+1,i-MAP_WIDTH,i+MAP_WIDTH].some(n=>terrain.features[n]>=3||Math.abs(terrain.heights[n]-terrain.heights[i])>1))continue;spawn={x,z};break;}
 if(!spawn)throw Error('No safe spawn');const {x,z}=spawn;world.sites=[{id:'earth-spawn',kind:'town',name:'Earth World',x,y:z,hp:0,maxHp:0,cleared:false}];

 return {x,z};
}
