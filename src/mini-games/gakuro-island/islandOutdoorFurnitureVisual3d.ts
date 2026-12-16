import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {assetUrl} from '../../utils/assetPaths';
import {MAX_ISLAND_OUTDOOR_FIXTURES} from './islandOutdoorTopology';
import {outdoorFurnitureAssets,outdoorFurnitureKinds,sanitizeOutdoorFurnitureVisuals} from './islandOutdoorFurnitureVisual';
import type {OutdoorFurnitureKind,OutdoorFurnitureVisual} from './islandOutdoorFurnitureVisual';
type Part={geometry:T.BufferGeometry;material:T.Material;pose:T.Matrix4;gate?:boolean};
type Placed=OutdoorFurnitureVisual&{y:number};
type Slot={items:Placed[];key:string;fallback?:Part[];model?:Part[];pending?:AbortController;batches:{part:Part;mesh:T.InstancedMesh}[];failed:boolean};
const GLOW='outdoor-lantern-glow';
function disposeParts(parts:readonly Part[]){
 for(const g of new Set(parts.map(p=>p.geometry)))g.dispose();
 for(const m of new Set(parts.map(p=>p.material)))m.dispose();
}

type Box=readonly [number,number,number,number,number,number,string];
const bench:readonly Box[]=[
 [0,.28,0,.84,.075,.36,'#cc9b61'],[0,.46,-.17,.84,.18,.068,'#af804e'],
 [-.29,.126,0,.085,.252,.30,'#876348'],[.29,.126,0,.085,.252,.30,'#876348'],
];
const lamp:readonly Box[]=[
 [0,.05,0,.29,.10,.28,'#74857e'],[0,.175,0,.102,.25,.10,'#396963'],[0,.524,0,.31,.105,.31,'#45776b'],
];
function fromBoxes(boxes:readonly Box[]){
 const shapes=boxes.map(([x,y,z,w,h,d,hex])=>{
  const indexed=new T.BoxGeometry(w,h,d),g=indexed.toNonIndexed();indexed.dispose();g.translate(x,y,z);
  const n=g.getAttribute('position').count,col=new T.Color(hex);
  g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:n},()=>[col.r,col.g,col.b]).flat(),3));return g;
 });
 const joined=mergeGeometries(shapes)!;shapes.forEach(g=>g.dispose());return joined;
}
function lightFallback(kind:OutdoorFurnitureKind):Part[]{
 const pose=new T.Matrix4(), material=new T.MeshLambertMaterial({vertexColors:true});
 if(kind==='outdoor-bench')return [{geometry:fromBoxes(bench),material,pose}];
 const glow=new T.BoxGeometry(.20,.20,.20);glow.translate(0,.403,0);
 return [
  {geometry:fromBoxes(lamp),material,pose},
  {geometry:glow,material:new T.MeshBasicMaterial({color:'#f4c86d'}),pose,gate:true},
  {geometry:glow,material:new T.MeshBasicMaterial({color:'#6a604a'}),pose,gate:false},
 ];
}
/** Standalone owner of furniture view data; the caller owns placement, height, and light state. */
export function createOutdoorFurnitureVisual3d(parent:T.Object3D,{
 lowQuality=false,surfaceY,onChange,
}:{lowQuality?:boolean;surfaceY:(x:number,z:number)=>number|undefined;onChange?:()=>void}){
 const group=new T.Group();group.name='island-outdoor-furniture-visuals';
 const slots=new Map<OutdoorFurnitureKind,Slot>(outdoorFurnitureKinds.map(k=>[k,{items:[],key:'',batches:[],failed:false}]));
 const pos=new T.Vector3(),up=new T.Vector3(0,1,0),rot=new T.Quaternion(),scale=new T.Vector3(1,1,1),matrix=new T.Matrix4();
 let closed=false;
 const clear=(slot:Slot)=>{
  for(const {mesh} of slot.batches){group.remove(mesh);mesh.dispose();}
  slot.batches=[];
 };
 const fit=(kind:OutdoorFurnitureKind,slot:Slot)=>{
  if(!slot.items.length){
   clear(slot);const pending=slot.pending;slot.pending=undefined;pending?.abort();slot.failed=false;return;
  }
  slot.fallback??=lightFallback(kind);
  const parts=(slot.model??slot.fallback);
  for(const part of parts){
   const items=part.gate===undefined?slot.items:slot.items.filter(p=>(p.lit===true)===part.gate);
   const existing=slot.batches.findIndex(b=>b.part===part);
   if(!items.length){
    if(existing!==-1){const [{mesh}]=slot.batches.splice(existing,1);group.remove(mesh);mesh.dispose();}
    continue;
   }
   let mesh=slot.batches[existing]?.mesh;
   if(!mesh){
    mesh=new T.InstancedMesh(part.geometry,part.material,MAX_ISLAND_OUTDOOR_FIXTURES);
    mesh.name=kind+(slot.model?'-model':'-fallback')+(part.gate===undefined?'':part.gate?'-lit':'-unlit');
    group.add(mesh);slot.batches.push({part,mesh});
   }
   items.forEach(({x,y,z,rotation},i)=>mesh.setMatrixAt(i,matrix.compose(pos.set(x,y,z),rot.setFromAxisAngle(up,rotation*Math.PI/2),scale).multiply(part.pose)));
   mesh.count=items.length;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
  }
  if(lowQuality||slot.failed||slot.model||slot.pending)return;
  const pending=new AbortController();slot.pending=pending;
  void (async()=>{
   try{
    const model=await fetch(assetUrl('models/gakuro-island/outdoor/'+outdoorFurnitureAssets[kind]),{signal:pending.signal});
    if(!model.ok)throw Error('Outdoor furniture model unavailable');
    const data=await model.arrayBuffer();if(pending.signal.aborted)return;
    const {scene}=await new GLTFLoader().parseAsync(data,'');scene.updateMatrixWorld(true);
    const parts:Part[]=[];
    scene.traverse(o=>{
     if(!(o instanceof T.Mesh))return;
     for(const material of Array.isArray(o.material)?o.material:[o.material]){
      const pose=o.matrixWorld.clone();
      if(kind==='outdoor-lantern'&&material instanceof T.MeshStandardMaterial&&material.name===GLOW){
       const dark=material.clone();dark.emissiveIntensity=0;dark.color.setHex(0x4f4b43);
       parts.push({geometry:o.geometry,material,pose,gate:true},{geometry:o.geometry,material:dark,pose,gate:false});
      }else parts.push({geometry:o.geometry,material,pose});
     }
    });
    if(closed||slot.pending!==pending){disposeParts(parts);return;}
    if(!parts.length)throw Error('Empty outdoor furniture');
    clear(slot);slot.model=parts;slot.pending=undefined;fit(kind,slot);onChange?.();
   }catch{if(!closed&&slot.pending===pending){slot.pending=undefined;slot.failed=true;}}
  })();
 };
 return {
  update(input:readonly OutdoorFurnitureVisual[]){
   if(closed)return;
   const items=sanitizeOutdoorFurnitureVisuals(input.flatMap(p=>{
    const y=surfaceY(p.x,p.z);return y!==undefined&&Number.isFinite(y)?[{...p,y}]:[];
   }));
   if(items.length){if(group.parent!==parent)parent.add(group);}else group.removeFromParent();
   for(const [k,slot] of slots){
    const subset=items.filter(p=>p.fixture===k);
    const key=subset.map(({x,y,z,rotation,lit})=>[x,y,z,rotation,lit===true].join(',')).join(';');
    if(slot.key!==key){slot.key=key;slot.items=subset;fit(k,slot);}
   }
  },
  summary(){
   return {ready:[...slots.entries()].filter(([,s])=>s.model&&s.items.length).map(([k])=>k),draws:[...slots.values()].reduce((n,s)=>n+s.batches.length,0)};
  },
  dispose(){
   if(closed)return;closed=true;
   for(const slot of slots.values()){
    slot.pending?.abort();clear(slot);disposeParts([...(slot.fallback??[]),...(slot.model??[])]);
   }
   slots.clear();group.removeFromParent();
  },
 };
}
