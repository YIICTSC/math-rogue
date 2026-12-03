import * as T from 'three';
import type {IslandPoint} from './engine';
import {islandHash} from './islandSceneModels';
import {tileHeight,tileLookup} from './islandTerrain3d';
import type {IslandSceneTerrain,IslandSceneWorld} from './islandSceneTypes';

/** Matches the shared ocean/river plane; a pond must not draw a second water surface. */
export const ISLAND_POND_WATER_Y=-.131;
const BANK_BOTTOM=-.153;
const isDry=(tile:IslandSceneTerrain|undefined)=>tile==='grass'||tile==='sand'||tile==='plaza'||tile==='path';

// Both renderers must distinguish explicit pond cells from rivers using the same validation.
export function islandPondVisualCells(world:IslandSceneWorld,ponds:readonly IslandPoint[]){
 const get=tileLookup(world),occupied=new Set<string>();
 const accepted:{x:number;z:number;sandy:boolean}[]=[];
 for(const {x,z} of ponds.slice(0,6)){
  const key=x+','+z;
  if(!Number.isInteger(x)||!Number.isInteger(z)||occupied.has(key)||get(x,z)!=='river')continue;
  let clear=true,sandNeighbors=0;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   if(dx===0&&dz===0)continue;
   const t=get(x+dx,z+dz);
   if(!isDry(t))clear=false;
   if(t==='sand')sandNeighbors++;
  }
  if(!clear)continue;
  occupied.add(key);
  accepted.push({x,z,sandy:sandNeighbors>=4});
 }
 return accepted;
}

export function createIslandPondGeometry(world:IslandSceneWorld,ponds:readonly IslandPoint[],season:string,low:boolean):T.BufferGeometry|null{
 const get=tileLookup(world),positions:number[]=[],colors:number[]=[];
 const palette=season.match(/winter|冬/)?'#b9d7b4':season.match(/autumn|fall|秋/)?'#b0be74':season.match(/spring|春/)?'#91c584':'#85bd79';
 const corners=low?16:24;
 const put=(vertices:readonly T.Vector3[],color:T.Color)=>{
  for(const v of vertices){positions.push(v.x,v.y,v.z);colors.push(color.r,color.g,color.b);}
 };
 for(const {x,z,sandy} of islandPondVisualCells(world,ponds)){
  const key=x+','+z;
  const top=tileHeight(sandy?'sand':'grass');
  const grass=new T.Color(sandy?'#efcd9c':palette);
  const variation=(islandHash(key)-.47)*.06;
  grass.offsetHSL(variation/3,variation/3,variation/3);
  const damp=new T.Color(sandy?'#c2a17e':'#a78c62'),soil=new T.Color('#a8836e');
  const rings=[[],[],[],[]] as T.Vector3[][];
  for(let i=0;i<corners;i++){
   const a=i/corners*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
   // Both segment counts include the true corners; tile seams stay exact.
   const edge=.5/Math.max(Math.abs(c),Math.abs(s));
   const radial=1+.028*Math.cos(3*a)+.012*Math.sin(5*a);
   const cardinalX=tileHeight(get(x+Math.sign(c),z)),cardinalZ=tileHeight(get(x,z+Math.sign(s)));
   const atCorner=Math.abs(Math.abs(c)-Math.abs(s))<1e-8;
   const edgeY=atCorner?Math.min(cardinalX,cardinalZ):Math.abs(c)>Math.abs(s)?cardinalX:cardinalZ;
   rings[0].push(new T.Vector3(x+c*edge,edgeY,z+s*edge));
   rings[1].push(new T.Vector3(x+c*.419*radial,top,z+s*.419*radial));
   rings[2].push(new T.Vector3(x+c*.361*radial,top-.053,z+s*.361*radial));
   rings[3].push(new T.Vector3(x+c*.307*radial,BANK_BOTTOM,z+s*.307*radial));
  }
  for(const [section,color] of [grass,damp,soil].entries()){
   const upper=rings[section],lower=rings[section+1];
   for(let i=0;i<corners;i++){
    const j=(i+1)%corners;
    put([upper[i],lower[i],lower[j],upper[i],lower[j],upper[j]],color);
   }
  }
 }
 if(!positions.length)return null;
 const result=new T.BufferGeometry();
 result.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 result.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 result.computeVertexNormals();result.computeBoundingSphere();
 return result;
}
