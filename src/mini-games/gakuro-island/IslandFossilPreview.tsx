import {useEffect,useRef,useState} from 'react';
import {Bone} from 'lucide-react';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assetUrl} from '../../utils/assetPaths';
import {buildSmallSpecimen} from './museumHabitatModels';
import {EXHIBIT_INFO,type ExhibitId,type MuseumRoom} from './museumHabitatLayouts';

export const fossilModelPath=(id:string)=>assetUrl('models/gakuro-island/fossils/'+id+'.glb');
export function disposeFossilModel(root:T.Object3D){
 const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>();
 root.traverse(o=>{if(o instanceof T.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
 for(const g of gs)g.dispose();for(const m of ms)m.dispose();
}

export function IslandFossilPreview({model,label,table=false,habitat}:{model:string;label:string;table?:boolean;habitat?:Exclude<MuseumRoom,'fossil'>}){
 const host=useRef<HTMLDivElement>(null);
 const [status,setStatus]=useState<'loading'|'ready'|'fallback'>('loading');
 useEffect(()=>{
   const div=host.current;if(!div)return;
   let renderer:T.WebGLRenderer;
   try{renderer=new T.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});}
   catch{setStatus('fallback');return;}
   setStatus('loading');
   let stopped=false,hasModels=false;
   const roots:T.Object3D[]=[];
   renderer.domElement.setAttribute('aria-hidden','true');
   renderer.setPixelRatio(Math.min(1.3,window.devicePixelRatio||1));
   div.append(renderer.domElement);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.05,30);
   const light=new T.DirectionalLight('#fff2dc',2.4);light.position.set(-2,4,3);
   scene.add(light,new T.HemisphereLight('#ffffff','#a38b70',2.2));
   const draw=()=>{if(stopped||!hasModels)return;const w=Math.max(1,div.clientWidth),h=Math.max(1,div.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);};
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
     if(habitat&&Object.hasOwn(EXHIBIT_INFO,model)){
       const id=model as ExhibitId,materials=new Map<string,T.Material>(),unused=new Set<T.BufferGeometry>();
       specimen=buildSmallSpecimen(id,habitat,EXHIBIT_INFO[id].color,g=>{unused.add(g);return g;},c=>{
         const prior=materials.get(c);if(prior)return prior;
         const m=new T.MeshStandardMaterial({color:c,roughness:.85});materials.set(c,m);return m;
       }).root;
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
     const bounds=new T.Box3().setFromObject(scene),center=bounds.getCenter(new T.Vector3());
     const dist=Math.max(.65,bounds.getSize(new T.Vector3()).length()*1.95);
     camera.position.copy(center).add(new T.Vector3(.6,.65,1).normalize().multiplyScalar(dist));
     camera.lookAt(center);hasModels=true;draw();setStatus('ready');
   })().catch(()=>{if(!stopped)setStatus('fallback');});
   return()=>{stopped=true;observer?.disconnect();renderer.domElement.removeEventListener('webglcontextlost',onLost);for(const r of roots)disposeFossilModel(r);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 },[model,table,habitat]);
 return <div ref={host} className="island-fossil-preview" role="img" aria-label={label} data-island-fossil-model={model} data-island-fossil-renderer={status}>
   {status!=='ready'&&<span><Bone size={26}/>{label}</span>}
 </div>;
}
