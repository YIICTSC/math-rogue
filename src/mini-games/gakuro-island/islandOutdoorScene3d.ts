import {isOutdoorThemeFixture,OUTDOOR_THEME_FIXTURES,type OutdoorThemeFixtureId} from './islandOutdoorThemeCatalog';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {islandOutdoorKinds,outdoorVisualFixtures,outdoorYaw} from './islandOutdoorVisual';
import {tileHeight} from './islandTerrain3d';
import type {IslandOutdoorFixture,IslandSceneWorld} from './islandSceneTypes';
import {isOutdoorFurniture} from './islandOutdoorFurnitureVisual';
import {createOutdoorFurnitureVisual3d} from './islandOutdoorFurnitureVisual3d';
type Kind=(typeof islandOutdoorKinds)[number];
type Part={geometry:T.BufferGeometry;material:T.Material;pose:T.Matrix4};
type Transfer={bytes:Promise<ArrayBuffer>;signal:AbortController;count:number;pending:boolean};
const cache=new Map<Kind,Transfer>();

function getOriginal(kind:Kind){
 let entry=cache.get(kind);
 if(!entry){
  const signal=new AbortController();
  const transfer:Transfer={signal,count:0,pending:true,bytes:fetch(assetUrl('models/gakuro-island/landscape/island-landscape-'+kind+'.glb'),{signal:signal.signal}).then(r=>{
   if(!r.ok)throw Error('Landscape model unavailable');
   return r.arrayBuffer();
  })};
  entry=transfer;cache.set(kind,transfer);
  void transfer.bytes.then(()=>{transfer.pending=false;},()=>{transfer.pending=false;if(cache.get(kind)===transfer)cache.delete(kind);});
 }
 const owner=entry;owner.count++;
 return {bytes:owner.bytes,release(){
  owner.count--;
  if(!owner.count&&owner.pending)setTimeout(()=>{
   if(!owner.count&&owner.pending&&cache.get(kind)===owner){cache.delete(kind);owner.signal.abort();}
  },0);
 }};
}

const simple:Record<Exclude<Kind,OutdoorThemeFixtureId>,readonly (readonly [number,number,number,number,number,number,string])[]>={
 'low-fence':[
  [-.405,.14,0,.095,.28,.115,'#9f7854'],[.405,.14,0,.095,.28,.115,'#9f7854'],[0,.15,0,.81,.13,.090,'#c19661'],
 ],
 'flower-planter':[
  [0,.078,0,.72,.156,.39,'#b28b64'],[0,.156,0,.61,.023,.29,'#5e4738'],
  [-.19,.21,-.045,.11,.09,.115,'#ef9c7b'],[.17,.227,.045,.12,.12,.12,'#f5bf77'],
 ],
 'wayfinding-sign':[[0,.195,0,.099,.39,.11,'#a17b58'],[.025,.369,.025,.46,.186,.10,'#efce90']],
};
const groundY=tileHeight('grass');
function lightPart(kind:Kind){
 const vertices:number[]=[],colors:number[]=[];
 for(const [x,y,z,w,h,d,hex] of (isOutdoorThemeFixture(kind)?OUTDOOR_THEME_FIXTURES[kind].boxes:simple[kind])){
  const indexed=new T.BoxGeometry(w,h,d), geometry=indexed.toNonIndexed();indexed.dispose();
  geometry.translate(x,y,z);
  const position=geometry.getAttribute('position'),color=new T.Color(hex);
  for(let i=0;i<position.count;i++){vertices.push(position.getX(i),position.getY(i),position.getZ(i));colors.push(color.r,color.g,color.b);}
  geometry.dispose();
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 return {geometry,material:new T.MeshLambertMaterial({vertexColors:true}),pose:new T.Matrix4()};
}
function releaseRoot(root:T.Object3D){
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
 root.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
 for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
}
type Slot={items:IslandOutdoorFixture[];fallback:Part;parts?:Part[];root?:T.Object3D;release?:()=>void;instances:T.InstancedMesh[]};
export function createOutdoorFixturesView(scene:T.Scene,host:HTMLDivElement,world:IslandSceneWorld,low:boolean){
 const slots=new Map<Kind,Slot>(),loader=low?null:new GLTFLoader();
 let disposed=false,last:readonly IslandOutdoorFixture[]|undefined,key='';
 let shadows:T.InstancedMesh|undefined;
 let furniture:ReturnType<typeof createOutdoorFurnitureVisual3d>|undefined;
 let furnitureCount=0;
 const pos=new T.Vector3(),angle=new T.Quaternion(),scale=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0),m=new T.Matrix4();
 const clearSlot=(slot:Slot)=>{
  for(const o of slot.instances){scene.remove(o);o.dispose();}
  slot.instances=[];
 };
 const erase=(kind:Kind,slot:Slot)=>{
  slots.delete(kind);slot.release?.();clearSlot(slot);
  if(slot.root)releaseRoot(slot.root);
  slot.fallback.geometry.dispose();slot.fallback.material.dispose();
 };
 const syncStatus=()=>{
  if(!slots.size&&!furnitureCount){delete host.dataset.islandOutdoorFixtures;delete host.dataset.islandOutdoorReady;delete host.dataset.islandOutdoorDraws;delete host.dataset.islandOutdoorThemed;return;}
  host.dataset.islandOutdoorFixtures=String([...slots.values()].reduce((n,slot)=>n+slot.items.length,furnitureCount));
  host.dataset.islandOutdoorThemed=[...slots.keys()].filter(isOutdoorThemeFixture).sort().join(',');
  const extra=furniture?.summary();
  host.dataset.islandOutdoorReady=[...[...slots.entries()].filter(([,slot])=>slot.parts).map(([kind])=>kind),...(extra?.ready??[])].sort().join(',');
  host.dataset.islandOutdoorDraws=String([...slots.values()].reduce((n,slot)=>n+slot.instances.length,0)+(shadows?1:0)+(extra?.draws??0));
 };
 const stamp=(slot:Slot)=>{
  clearSlot(slot);
  for(const part of slot.parts??[slot.fallback]){
   const o=new T.InstancedMesh(part.geometry,part.material,slot.items.length);
   slot.items.forEach(({x,z,rotation},i)=>o.setMatrixAt(i,m.compose(pos.set(x,groundY,z),angle.setFromAxisAngle(up,outdoorYaw(rotation)),scale.set(1,1,1)).multiply(part.pose)));
   o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();scene.add(o);slot.instances.push(o);
  }
 };
 const read=(kind:Kind,slot:Slot)=>{
  if(!loader||isOutdoorThemeFixture(kind))return;
  const fetch=getOriginal(kind);slot.release=fetch.release;
  void fetch.bytes.then(async data=>{
   if(disposed||slots.get(kind)!==slot)return;
   const {scene:root}=await loader.parseAsync(data,'');
   if(disposed||slots.get(kind)!==slot){releaseRoot(root);return;}
   root.updateMatrixWorld(true);
   const parts:Part[]=[];
   root.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material))parts.push({geometry:o.geometry,material:o.material,pose:o.matrixWorld.clone()});});
   if(!parts.length){releaseRoot(root);return;}
   slot.parts=parts;slot.root=root;stamp(slot);syncStatus();
  }).catch(()=>{/* Simple version stays when transport or decode fails. */});
 };
 const clearShadow=()=>{
  if(!shadows)return;scene.remove(shadows);shadows.geometry.dispose();(shadows.material as T.Material).dispose();shadows.dispose();shadows=undefined;
 };
 return {
  update(next:readonly IslandOutdoorFixture[]|undefined){
   if(last===next||disposed)return;last=next;
   const accepted=outdoorVisualFixtures(world,next);
   const fresh=accepted.filter(isOutdoorFurniture);furnitureCount=fresh.length;
   if(furnitureCount&&!furniture)furniture=createOutdoorFurnitureVisual3d(scene,{lowQuality:low,surfaceY:()=>groundY,onChange:syncStatus});
   furniture?.update(fresh);
   const items=accepted.filter(p=>!isOutdoorFurniture(p));
   const signature=items.map(i=>[i.x,i.z,i.fixture,i.rotation].join(',')).sort().join(';');
   if(key===signature){syncStatus();return;}key=signature;
   for(const kind of islandOutdoorKinds){
    const subset=items.filter(i=>i.fixture===kind),prior=slots.get(kind);
    if(!subset.length){if(prior)erase(kind,prior);continue;}
    if(prior){prior.items=subset;stamp(prior);continue;}
    const slot:Slot={items:subset,instances:[],fallback:lightPart(kind)};
    slots.set(kind,slot);stamp(slot);read(kind,slot);
   }
   clearShadow();
   if(!low&&items.length){
    const geo=new T.CircleGeometry(1,12);geo.rotateX(-Math.PI/2);
    const mat=new T.MeshBasicMaterial({color:'#3f5950',opacity:.18,transparent:true,depthWrite:false,forceSinglePass:true});
    shadows=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(({x,z,rotation,fixture},i)=>{
     const fence=fixture==='low-fence';
     shadows!.setMatrixAt(i,m.compose(pos.set(x+.04,groundY+.004,z-.025),angle.setFromAxisAngle(up,outdoorYaw(rotation)),scale.set(fence?.46:.28,1,fence?.083:.17)));
    });
    shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();scene.add(shadows);
   }
   syncStatus();
  },
  dispose(){if(disposed)return;disposed=true;for(const [kind,slot] of slots)erase(kind,slot);clearShadow();furniture?.dispose();furniture=undefined;furnitureCount=0;syncStatus();},
 };
}
