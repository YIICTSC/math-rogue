import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';

const BED_PATH='models/gakuro-island/housing/island-home-round-bed.glb';
let bedBytes:Promise<ArrayBuffer>|undefined;
function loadBed(){
 if(!bedBytes){
  bedBytes=fetch(assetUrl(BED_PATH)).then(response=>{
   if(!response.ok)throw new Error('Bed model unavailable');
   return response.arrayBuffer();
  }).catch(error=>{bedBytes=undefined;throw error;});
 }
 return bedBytes.then(bytes=>new GLTFLoader().parseAsync(bytes,''));
}
function releaseModel(root:T.Object3D){
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  geometries.add(o.geometry);
  for(const material of Array.isArray(o.material)?o.material:[o.material])materials.add(material);
 });
 for(const geometry of geometries)geometry.dispose();
 for(const material of materials)material.dispose();
}
export function isRoundBedModel(root:T.Object3D){
 const {min,max}=new T.Box3().setFromObject(root,true);
 return [min.x,min.y,min.z,max.x,max.y,max.z].every(Number.isFinite)&&
  min.x>=-.5&&max.x<=.5&&Math.abs(min.y)<.002&&max.y>.25&&max.y<.95&&
  min.z>=-.5&&min.z<0&&max.z>1&&max.z<=1.5&&
  !!root.getObjectByName('socket_lie')&&!!root.getObjectByName('socket_approach');
}
/** Lazily share the tiny download, not GPU objects. Clones use this room's resources. */
export function createHomeBedAsset(onReady:()=>void,load=loadBed){
 let attempted=false,disposed=false,source:T.Object3D|undefined;
 return {
  clone:()=>source?.clone(true),
  request(){
   if(attempted||disposed)return;
   attempted=true;
   void load().then(({scene})=>{
    if(disposed||!isRoundBedModel(scene)){releaseModel(scene);return;}
    source=scene;onReady();
   },()=>{/* The simple bed stays visible when the model cannot load. */});
  },
  dispose(){disposed=true;if(source){releaseModel(source);source=undefined;}},
 };
}
