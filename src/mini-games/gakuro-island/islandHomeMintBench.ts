import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';

const PATH='models/gakuro-island/housing/island-home-mint-bench.glb';
type Download={controller:AbortController;clients:number;settled:boolean;bytes:Promise<ArrayBuffer|null>};
let download:Download|undefined;
function getDownload(){
 if(!download){
  const controller=new AbortController();
  // Keep success and ordinary failure for this document; only a canceled request can be retried.
  const entry:Download={controller,clients:0,settled:false,bytes:Promise.resolve(null)};
  entry.bytes=fetch(assetUrl(PATH),{signal:controller.signal}).then(response=>
   response.ok?response.arrayBuffer():null
  ).catch(()=>null).finally(()=>{entry.settled=true;});
  download=entry;
 }
 const entry=download;
 entry.clients++;
 return {bytes:entry.bytes,release(){
  entry.clients--;
  if(!entry.clients&&!entry.settled){
   if(download===entry)download=undefined;
   entry.controller.abort();
  }
 }};
}
function releaseModel(root:T.Object3D){
 const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  geos.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material])mats.add(mat);
 });
 for(const geometry of geos)geometry.dispose();
 for(const material of mats)material.dispose();
}
function fitsBench(model:T.Object3D){
 const {min,max}=new T.Box3().setFromObject(model,true);
 return [min.x,min.y,min.z,max.x,max.y,max.z].every(Number.isFinite)&&min.x>=-1&&max.x<=1&&max.x-min.x>1.5&&
  Math.abs(min.y)<.002&&max.y>.3&&max.y<.95&&min.z>=-.5&&max.z<=.5&&
  !!model.getObjectByName('socket_sit')&&!!model.getObjectByName('socket_approach');
}

/** Share only asset bytes across rooms; a room owns each resource its clones use. */
export function createHomeMintBenchAsset(onReady:()=>void){
 let disposed=false,lease:ReturnType<typeof getDownload>|undefined,source:T.Object3D|undefined;
 return {
  clone:()=>source?.clone(true),
  request(){
   if(disposed||lease)return;
   lease=getDownload();
   void lease.bytes.then(async bytes=>{
    if(!bytes||disposed)return;
    const {scene}=await new GLTFLoader().parseAsync(bytes,'');
    if(disposed||!fitsBench(scene)){releaseModel(scene);return;}
    source=scene;onReady();
   }).catch(()=>{/* Missing/invalid art keeps the original bench. */});
  },
  dispose(){
   if(disposed)return;
   disposed=true;lease?.release();
   if(source){releaseModel(source);source=undefined;}
  }
 };
}
