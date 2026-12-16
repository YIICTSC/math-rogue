import {useEffect,useRef,useState} from 'react';
import {Bone,Sprout} from 'lucide-react';
import {createPlantSpecimen} from './islandPlantSpecimens';
import type {CropId} from './farmCatalog';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {buildSmallSpecimen} from './museumHabitatModels';
import {isOriginalFish} from './fishCatalog';
import {EXHIBIT_INFO,type ExhibitId,type MuseumRoom} from './museumHabitatLayouts';

export const fossilModelPath=(id:string)=>assetUrl('models/gakuro-island/fossils/'+id+'.glb');
export function disposeFossilModel(root:T.Object3D){
 const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>();
 root.traverse(o=>{if(o instanceof T.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
 for(const g of gs)g.dispose();for(const m of ms)m.dispose();
}

const observationAngles=[
 {id:'front',direction:[.6,.65,1],labels:['ななめ前','Front angle','ななめ まえ']},
 {id:'side',direction:[1,.28,.14],labels:['横から','Side','よこ から']},
 {id:'above',direction:[.08,1,.16],labels:['上から','Above','うえ から']},
] as const;
type Angle=typeof observationAngles[number]['id'];

// Fit each angle to the visible mesh, not a sphere enclosing empty space
// around thin shells, leaves and long fish. These specimens are static.
const CAMERA_UP=new T.Vector3(0,1,0);
const VIEW_MARGIN=.84;
function observationPoints(root:T.Object3D,center:T.Vector3):T.Vector3[]{
 const points:T.Vector3[]=[];
 root.traverseVisible(object=>{
  if(!(object instanceof T.Mesh))return;
  const positions=object.geometry.getAttribute('position');
  if(!positions)return;
  const point=new T.Vector3();
  for(let index=0;index<positions.count;index++){
   object.getVertexPosition(index,point).applyMatrix4(object.matrixWorld).sub(center);
   if(Number.isFinite(point.lengthSq()))points.push(point.clone());
  }
 });
 return points;
}
function observationDistance(camera:T.PerspectiveCamera,direction:T.Vector3,points:readonly T.Vector3[]):number{
 const right=new T.Vector3().crossVectors(CAMERA_UP,direction).normalize();
 const up=new T.Vector3().crossVectors(direction,right);
 const vertical=Math.tan(T.MathUtils.degToRad(camera.fov*.5))*VIEW_MARGIN;
 const horizontal=vertical*camera.aspect;
 let distance=camera.near*1.25;
 for(const point of points)distance=Math.max(distance,point.dot(direction)+Math.max(
   Math.abs(point.dot(right))/horizontal,Math.abs(point.dot(up))/vertical,camera.near*1.25,
 ));
 return distance;
}
export function IslandFossilPreview({model,label,table=false,habitat,observe,plant,lowQuality}:{model:string;label:string;table?:boolean;habitat?:Exclude<MuseumRoom,'fossil'>;observe?:0|1|2;plant?:CropId;lowQuality?:boolean}){
 const host=useRef<HTMLDivElement>(null);
 const [status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading');
 const allowAngles=observe!==undefined;
 const [angle,setAngle]=useState<Angle>('front');
 const angleRef=useRef<Angle>('front'),redraw=useRef<()=>void>(()=>{});
 const changeAngle=(next:Angle)=>{angleRef.current=next;setAngle(next);redraw.current();};
 useEffect(()=>{
   const div=host.current;if(!div)return;
   let renderer:T.WebGLRenderer;
   try{renderer=new T.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});}
   catch{setStatus('fallback');return;}
   setStatus('loading');angleRef.current='front';setAngle('front');
   let stopped=false,hasModels=false,viewCenter:T.Vector3|null=null,viewRadius=0;
   const roots:T.Object3D[]=[];
   let points:readonly T.Vector3[]=[];
   renderer.domElement.setAttribute('aria-hidden','true');
   renderer.setPixelRatio(Math.min(1.3,window.devicePixelRatio||1));
   div.append(renderer.domElement);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.05,30);
   const light=new T.DirectionalLight('#fff2dc',2.4);light.position.set(-2,4,3);
   scene.add(light,new T.HemisphereLight('#ffffff','#a38b70',2.2));
   const draw=()=>{
    if(stopped||!hasModels||!viewCenter)return;
    const w=Math.max(1,div.clientWidth),h=Math.max(1,div.clientHeight);
    camera.aspect=w/h;
    const d=(observationAngles.find(a=>a.id===angleRef.current)??observationAngles[0]).direction;
    const direction=new T.Vector3(...d).normalize();
    const dist=allowAngles&&points.length?observationDistance(camera,direction,points):Math.max(.65,viewRadius*3.9);
    camera.position.copy(viewCenter).addScaledVector(direction,dist);camera.lookAt(viewCenter);
    camera.far=Math.max(30,dist+viewRadius+2);camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);renderer.render(scene,camera);
   };
   redraw.current=draw;
   const observer=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;observer?.observe(div);
   const onLost=(e:Event)=>{e.preventDefault();setStatus('fallback');};
   renderer.domElement.addEventListener('webglcontextlost',onLost);
   const loader=new GLTFLoader();
   const fetchModel=async(id:string)=>{
     const {scene:object}=await loader.loadAsync(fossilModelPath(id));
     if(stopped){disposeFossilModel(object);throw Error('preview closed');}
     roots.push(object);return object;
   };
   void (async()=>{
     let specimen:T.Object3D;
     if(plant){
       specimen=new T.Mesh(createPlantSpecimen(plant,Boolean(lowQuality)),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92}));
       roots.push(specimen);
     }else if(habitat&&Object.hasOwn(EXHIBIT_INFO,model)){
       const id=model as ExhibitId,materials=new Map<string,T.Material>(),unused=new Set<T.BufferGeometry>();
       specimen=buildSmallSpecimen(id,habitat,EXHIBIT_INFO[id].color,g=>{unused.add(g);return g;},c=>{
         const prior=materials.get(c);if(prior)return prior;
         const m=new T.MeshStandardMaterial({color:c,roughness:.85});materials.set(c,m);return m;
       }).root;
       // The swim meshes face +X; viewer angles assume the face is +Z.
       if(habitat==='fish'&&isOriginalFish(id))specimen.rotation.y=-Math.PI/2;
       specimen.traverse(o=>{if(o instanceof T.Mesh)unused.delete(o.geometry);});
       for(const geo of unused)geo.dispose();
       roots.push(specimen);
     }else specimen=await fetchModel(model);
     const base=table?await fetchModel('museum-identification-table').catch(()=>null):null;
     if(stopped)return;
     if(base){
       const scaleBox=new T.Box3().setFromObject(specimen).getSize(new T.Vector3());
       specimen.scale.setScalar(Math.min(1,.35/Math.max(.01,scaleBox.x),.31/Math.max(.01,scaleBox.z)));
       specimen.position.copy(base.getObjectByName('socket_fossil_sample')?.getWorldPosition(new T.Vector3())??new T.Vector3(-.09,.588,.028));
       scene.add(base);
     }
     scene.add(specimen);
     const bounds=new T.Box3().setFromObject(scene,allowAngles);
     if(bounds.isEmpty()){setStatus('fallback');return;}
     viewCenter=bounds.getCenter(new T.Vector3());viewRadius=bounds.getSize(new T.Vector3()).length()*.5;
     if(allowAngles)points=observationPoints(scene,viewCenter);
     hasModels=true;draw();setStatus('ready');
   })().catch(()=>{if(!stopped)setStatus('fallback');});
   return()=>{stopped=true;redraw.current=()=>{};observer?.disconnect();renderer.domElement.removeEventListener('webglcontextlost',onLost);for(const r of roots)disposeFossilModel(r);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 },[model,table,habitat,allowAngles,plant,lowQuality]);
 const preview=<div ref={host} className="island-fossil-preview" role="img" aria-label={label} data-island-fossil-model={model} data-island-fossil-renderer={status} data-island-specimen-angle={observe!==undefined&&status==='ready'?angle:undefined}>
   {status!=='ready'&&<span>{plant?<Sprout size={26}/>:<Bone size={26}/>}{label}</span>}
 </div>;
 if(observe===undefined)return preview;
 const group=['標本を見る向き','Specimen viewing angle','ひょうほんを みる むき'][observe];
 return <div className="island-specimen-viewer">{preview}
  {status==='ready'&&<div className="island-specimen-viewer-angles" role="group" aria-label={group}>
   {observationAngles.map(a=><button type="button" key={a.id} data-museum-angle={a.id}
    aria-pressed={angle===a.id} onClick={()=>changeAngle(a.id)}>{a.labels[observe]}</button>)}
  </div>}
 </div>;
}
