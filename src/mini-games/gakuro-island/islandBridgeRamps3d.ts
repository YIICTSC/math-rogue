import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {tileHeight} from './islandTerrain3d';
import type {IslandSceneProps,IslandSceneTerrain} from './islandSceneTypes';

type Axis='x'|'z';
type Terrain=(x:number,z:number)=>IslandSceneTerrain|undefined;
type End={x:number;y:number;z:number;yaw:number;scaleY:number};
const shore=new Set<IslandSceneTerrain>(['grass','sand','path','plaza']);
const deckTop=.226,rampTop=.104,overlapClearance=.007;

/** Only the saved bridge's outer contacts, not seams or any natural bridge. */
export function bridgeRampEndpoints(axes:IslandSceneProps['bridgeAxes'],get:Terrain):End[]{
 const ends:End[]=[];
 if(!axes)return ends;
 for(const [key,axis] of Object.entries(axes)){
  const [x,z]=key.split(',').map(Number);
  if(get(x,z)!=='bridge')continue;
  for(const sign of [-1,1]){
   const dx=axis==='x'?sign:0,dz=axis==='z'?sign:0;
   const bank=get(x+dx,z+dz);
   if(axes[(x+dx)+','+(z+dz)]||!bank||!shore.has(bank))continue;
   const y=tileHeight(bank),scaleY=(deckTop-overlapClearance-y)/rampTop;
   if(scaleY>0)ends.push({x:x+dx/2,y,z:z+dz/2,yaw:Math.atan2(-dx,-dz),scaleY});
  }
 }
 return ends;
}

type Download={read:Promise<ArrayBuffer>;users:number;pending:boolean;abort:AbortController};
let download:Download|undefined;
function acquire(){
 if(!download){
  const abort=new AbortController();
  const job:Download={users:0,pending:true,abort,read:fetch(assetUrl('models/gakuro-island/bridges/island-bridge-shore-threshold.glb'),{signal:abort.signal}).then(res=>{
   if(!res.ok)throw Error('Bridge ramp unavailable');
   return res.arrayBuffer();
  })};
  download=job;
  void job.read.then(()=>{job.pending=false;},()=>{job.pending=false;if(download===job)download=undefined;});
 }
 const job=download;job.users++;
 return {read:job.read,release(){
  job.users--;
  // A terrain rebuild immediately replaces this subscriber; the next scene can reuse the same request.
  if(job.users===0&&job.pending)setTimeout(()=>{
   if(job.users===0&&job.pending&&download===job){download=undefined;job.abort.abort();}
  },0);
 }};
}

export function attachIslandBridgeRamps(scene:T.Scene,host:HTMLDivElement,axes:Readonly<Record<string,Axis>>|undefined,get:Terrain,low:boolean){
 let dispose=()=>{};
 if(low)return dispose;
 const ends=bridgeRampEndpoints(axes,get);
 if(!ends.length)return dispose;
 const request=acquire();
 let closed=false,instanced:T.InstancedMesh|undefined,gltRoot:T.Object3D|undefined;
 const free=(root:T.Object3D)=>{
  const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>();
  root.traverse(o=>{if(o instanceof T.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
  for(const g of gs)g.dispose();for(const m of ms)m.dispose();
 };
 void request.read.then(async bytes=>{
  if(closed)return;
  const {scene:root}=await new GLTFLoader().parseAsync(bytes,'');
  if(closed){free(root);return;}
  gltRoot=root;
  const mesh=root.children[0];
  if(!(mesh instanceof T.Mesh)||Array.isArray(mesh.material)){free(root);gltRoot=undefined;return;}
  instanced=new T.InstancedMesh(mesh.geometry,mesh.material,ends.length);
  const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),up=new T.Vector3(0,1,0);
  ends.forEach((end,i)=>{
   m.compose(p.set(end.x,end.y,end.z),q.setFromAxisAngle(up,end.yaw),s.set(1,end.scaleY,1));
   instanced!.setMatrixAt(i,m);
  });
  instanced.instanceMatrix.needsUpdate=true;instanced.computeBoundingSphere();
  scene.add(instanced);
  host.dataset.islandBridgeRamps=String(ends.length);
 }).catch(()=>{/* Main bridge deck remains available. */});
 dispose=()=>{
  closed=true;request.release();
  if(instanced){scene.remove(instanced);instanced.dispose();}
  if(gltRoot)free(gltRoot);
  delete host.dataset.islandBridgeRamps;
 };
 return dispose;
}
