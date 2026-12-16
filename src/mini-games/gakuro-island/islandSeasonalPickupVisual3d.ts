import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {ISLAND_SEASONAL_PICKUP_MAX,islandSeasonalPickupKinds,islandSeasonalPickupLook,islandSeasonalPickupOutline,islandSeasonalPickupVisuals} from './islandSeasonalPickupVisual';
import type {IslandSeasonalPickup,IslandSeasonalPickupKind} from './islandSeasonalPickupVisual';

type Part={geometry:T.BufferGeometry;material:T.Material;matrix:T.Matrix4};
type Location={x:number;y:number;z:number};
type Batch={points:Location[];fallback?:T.InstancedMesh;loaded?:T.InstancedMesh[];parts?:Part[];pending?:AbortController;failed:boolean;key:string};
function freeParts(parts:readonly Part[]){
 for(const g of new Set(parts.map(p=>p.geometry)))g.dispose();
 for(const m of new Set(parts.map(p=>p.material)))m.dispose();
}
function fallbackPart(kind:IslandSeasonalPickupKind):Part{
 const shape=new T.Shape();
 islandSeasonalPickupOutline(kind).forEach(([x,y],i)=>i===0?shape.moveTo(x*.21,y*.20+.21):shape.lineTo(x*.21,y*.20+.21));
 shape.closePath();
 const geometry=new T.ShapeGeometry(shape);
 geometry.rotateY(.26);
 const material=new T.MeshBasicMaterial({color:islandSeasonalPickupLook[kind].color,side:T.DoubleSide});
 return {geometry,material,matrix:new T.Matrix4()};
}
/** Owns one group and parsed templates for one lifetime. Use the Canvas helper for non-WebGL. */
export function createIslandSeasonalPickupView(parent:T.Object3D,{
 lowQuality=false,groundY,
}: {lowQuality?:boolean;groundY:(x:number,z:number)=>number|undefined}){
 const group=new T.Group();group.name='island-seasonal-pickups';
 const byKind=new Map<IslandSeasonalPickupKind,Batch>(islandSeasonalPickupKinds.map(kind=>[kind,{points:[],failed:false,key:''}]));
 const fallbackParts=new Map<IslandSeasonalPickupKind,Part>();
 const transform=new T.Matrix4();
 let disposed=false;
 const clearMeshes=(b:Batch)=>{
  for(const mesh of [...(b.loaded??[]),...(b.fallback?[b.fallback]:[])]){
   group.remove(mesh);mesh.dispose();
  }
  b.loaded=undefined;b.fallback=undefined;
 };
 const createMesh=(part:Part,mode:string)=>{
  const mesh=new T.InstancedMesh(part.geometry,part.material,ISLAND_SEASONAL_PICKUP_MAX);
  mesh.name='island-seasonal-'+mode;
  group.add(mesh);return mesh;
 };
 const syncKind=(kind:IslandSeasonalPickupKind,b:Batch)=>{
  const set=(mesh:T.InstancedMesh,part:Part)=>{
   b.points.forEach(({x,y,z},i)=>mesh.setMatrixAt(i,transform.makeTranslation(x,y,z).multiply(part.matrix)));
   mesh.count=b.points.length;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
  };
  if(!b.points.length){
   clearMeshes(b);
   const pending=b.pending;b.pending=undefined;pending?.abort();
   b.failed=false;return;
  }
  if(b.parts?.length){
   if(!b.loaded){clearMeshes(b);b.loaded=b.parts.map(p=>createMesh(p,kind+'-model'));}
   b.parts.forEach((p,i)=>set(b.loaded![i],p));
   return;
  }
  let fallback=fallbackParts.get(kind);
  if(!fallback){fallback=fallbackPart(kind);fallbackParts.set(kind,fallback);}
  b.fallback??=createMesh(fallback,kind+'-fallback');
  set(b.fallback,fallback);
  if(lowQuality||b.pending||b.failed)return;
  const controller=new AbortController();b.pending=controller;
  void (async()=>{
   try{
    const path='models/gakuro-island/winter-night/'+islandSeasonalPickupLook[kind].file;
    const response=await fetch(assetUrl(path),{signal:controller.signal});
    if(!response.ok)throw Error('Seasonal pickup model unavailable');
    const bytes=await response.arrayBuffer();
    if(controller.signal.aborted)return;
    const {scene}=await new GLTFLoader().parseAsync(bytes,'');
    scene.updateMatrixWorld(true);
    const all:Part[]=[];
    scene.traverse(object=>{
     if(!(object instanceof T.Mesh))return;
     for(const material of Array.isArray(object.material)?object.material:[object.material]){
      all.push({geometry:object.geometry,material,matrix:object.matrixWorld.clone()});
     }
    });
    if(disposed||b.pending!==controller){freeParts(all);return;}
    if(!all.length)throw Error('Empty seasonal pickup model');
    b.parts=all;b.pending=undefined;syncKind(kind,b);
   }catch{
    if(!disposed&&b.pending===controller){b.pending=undefined;b.failed=true;}
   }
  })();
 };
 return {
  update(items:readonly IslandSeasonalPickup[]){
   if(disposed)return;
   const valid=islandSeasonalPickupVisuals(items).flatMap(p=>{
    const y=groundY(p.x,p.z);
    return y!==undefined&&Number.isFinite(y)?[{...p,y}]:[];
   });
   if(valid.length){if(group.parent!==parent)parent.add(group);}else group.removeFromParent();
   for(const [kind,b] of byKind){
    const points=valid.filter(p=>p.kind===kind);
    const key=points.map(({x,y,z})=>[x,y,z].join(',')).join(';');
    if(b.key!==key){b.key=key;b.points=points;syncKind(kind,b);}
   }
  },
  displayed(){
   let models=0,shapes=0;
   for(const b of byKind.values()){
    if(b.loaded?.length)models+=b.points.length;
    else if(b.fallback)shapes+=b.points.length;
   }
   return {models,shapes};
  },
  dispose(){
   if(disposed)return;
   disposed=true;
   for(const b of byKind.values()){
    b.pending?.abort();clearMeshes(b);if(b.parts)freeParts(b.parts);
   }
   freeParts([...fallbackParts.values()]);fallbackParts.clear();byKind.clear();group.removeFromParent();
  },
 };
}
