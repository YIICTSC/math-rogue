import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';

const DESK_PATH='models/gakuro-island/housing/island-home-study-desk.glb';
function disposeModel(root:T.Object3D){
 const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  geometry.add(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
 });
 for(const g of geometry)g.dispose();
 for(const m of materials)m.dispose();
}
export function isStudyDeskModel(root:T.Object3D){
 const bounds=new T.Box3().setFromObject(root,true);
 const extents=[bounds.min.x,bounds.max.x,bounds.min.z,bounds.max.z];
 return !bounds.isEmpty()&&extents.every(n=>Number.isFinite(n)&&Math.abs(n)<=.5)&&
   Math.abs(bounds.min.y)<.002&&bounds.max.y>.1&&bounds.max.y<.91&&
   !!root.getObjectByName('socket_study_book')&&!!root.getObjectByName('socket_study_interact');
}
/** A single model/geometry owner per room view, clones share the same GPU resources. */
export function createHomeStudyDeskAsset(onReady:()=>void,
 load=()=>new GLTFLoader().loadAsync(assetUrl(DESK_PATH))){
 let source:T.Object3D|null=null,attempted=false,disposed=false;
 return {
  clone:()=>source?.clone(true),
  request(){
   if(attempted||disposed)return;
   attempted=true;
   void load().then(({scene})=>{
    if(disposed||!isStudyDeskModel(scene)){disposeModel(scene);return;}
    source=scene;onReady();
   },()=>{/* The built-in simple desk stays visible during a failed request. */});
  },
  dispose(){
   disposed=true;
   if(source){disposeModel(source);source=null;}
  },
 };
}
