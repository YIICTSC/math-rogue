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
    const v=T.MathUtils.degToRad(camera.fov*.5),horizon=Math.atan(Math.tan(v)*camera.aspect);
    const dist=Math.max(.65,viewRadius*3.9,allowAngles?viewRadius*1.07/Math.sin(Math.min(v,horizon)):0);
    const d=(observationAngles.find(a=>a.id===angleRef.current)??observationAngles[0]).direction;
    camera.position.copy(viewCenter).add(new T.Vector3(...d).normalize().multiplyScalar(dist));camera.lookAt(viewCenter);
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
     const bounds=new T.Box3().setFromObject(scene);
     if(bounds.isEmpty()){setStatus('fallback');return;}
     viewCenter=bounds.getCenter(new T.Vector3());viewRadius=bounds.getSize(new T.Vector3()).length()*.5;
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
