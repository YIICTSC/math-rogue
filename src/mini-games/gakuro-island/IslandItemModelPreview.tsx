import {useEffect,useRef,useState} from 'react';
import {Box,X} from 'lucide-react';
import type {Item} from './engine';
import type {BufferGeometry,Material,Object3D,Texture} from 'three';
import {assetUrl} from '../../utils/assetPaths';
import './islandItemModelPreview.css';

type Phase='loading'|'ready'|'fallback';
type Stage={show(id:Item,setPhase:(state:Phase)=>void):()=>void;angle(index:number):void;destroy():void};
const angles=[{names:['ななめ前','Front','ななめ まえ'],dir:[.74,.54,1]},
 {names:['横','Side','よこ'],dir:[1,.23,-.10]},
 {names:['上','Top','うえ'],dir:[.08,1,.13]}] as const;

async function createStage(host:HTMLDivElement,signal:AbortSignal,onLost:()=>void):Promise<Stage>{
 const [T,{GLTFLoader},{createIslandItemModel,islandItemModelPath}]=await Promise.all([
  import('three'),import('three/addons/loaders/GLTFLoader.js'),import('./islandItemModel3d')
 ]);
 if(signal.aborted)throw Error('Model viewer cancelled');
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));renderer.setClearColor(0,0);
 renderer.domElement.setAttribute('aria-hidden','true');
 host.append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.03,24),holder=new T.Group();
 const key=new T.DirectionalLight('#fff0d5',2.5);key.position.set(-3,5,4);
 const fill=new T.DirectionalLight('#e0f3f0',.9);fill.position.set(2,1,-3);
 scene.add(holder,key,fill,new T.HemisphereLight('#fff9ee','#8f9a86',2.25));
 const loader=new GLTFLoader();
 let model:Object3D|undefined,destroyed=false,index=0;
 function dispose(root:Object3D){
  const gs=new Set<BufferGeometry>(),ms=new Set<Material>(),ts=new Set<Texture>();
  root.traverse(node=>{
   if(!(node instanceof T.Mesh))return;
   gs.add(node.geometry);
   for(const m of Array.isArray(node.material)?node.material:[node.material]){
    ms.add(m);for(const value of Object.values(m))if(value instanceof T.Texture)ts.add(value);
   }
  });
  for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts)t.dispose();
 }
 const clear=()=>{if(model){holder.remove(model);dispose(model);model=undefined;}};
 const draw=()=>{
  if(destroyed||!model||host.clientWidth<1||host.clientHeight<1)return;
  const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;
  const vert=Math.tan(T.MathUtils.degToRad(camera.fov*.5));
  const [x,y,z]=angles[index].dir;camera.position.set(x,y,z).normalize().multiplyScalar(Math.max(2.36,.74/Math.min(vert,vert*camera.aspect)));
  camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);renderer.render(scene,camera);
 };
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(draw):undefined;
 observer?.observe(host);
 if(!observer)window.addEventListener('resize',draw);
 const lost=(event:Event)=>{event.preventDefault();onLost();};
 renderer.domElement.addEventListener('webglcontextlost',lost);
 const load=async(id:Item,request:AbortSignal)=>{
  const path=islandItemModelPath(id);
  if(path){
   try{
    const url=assetUrl(path),r=await fetch(url,{signal:request});if(!r.ok)throw Error('Island asset unavailable');
    const data=await r.arrayBuffer();if(request.aborted)return;
    return (await loader.parseAsync(data,url.slice(0,url.lastIndexOf('/')+1))).scene;
   }catch{if(request.aborted)return;}
  }
  return createIslandItemModel(id);
 };
 return {
  show(id,setPhase){
   const request=new AbortController();
   clear();renderer.clear();setPhase('loading');index=0;
   void load(id,request.signal).then(root=>{
    if(destroyed||request.signal.aborted){if(root)dispose(root);return;}
    if(!root){setPhase('fallback');return;}
    // All inventory assets use the same inspection volume regardless of source scale.
    const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()),diameter=size.length();
    if(bounds.isEmpty()||!Number.isFinite(diameter)||diameter<1e-6){dispose(root);setPhase('fallback');return;}
    const center=bounds.getCenter(new T.Vector3());
    holder.scale.setScalar(1.34/diameter);holder.position.copy(center).multiplyScalar(-holder.scale.x);
    holder.add(root);model=root;draw();setPhase('ready');
   }).catch(()=>{if(!request.signal.aborted&&!destroyed)setPhase('fallback');});
   return()=>request.abort();
  },
  angle(next){index=next;draw();},
  destroy(){
   destroyed=true;observer?.disconnect();window.removeEventListener('resize',draw);
   renderer.domElement.removeEventListener('webglcontextlost',lost);clear();scene.clear();
   renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }
 };
}

export function IslandItemModelPreview({id,name,lang,lowQuality,onClose,scrollOnItemChange=true}:{id:Item;name:string;lang:0|1|2;lowQuality:boolean;onClose:()=>void;scrollOnItemChange?:boolean}){
 const host=useRef<HTMLDivElement>(null),didScroll=useRef(false);
 const [stage,setStage]=useState<Stage|null>(null);
 const [failure,setFailure]=useState(false);
 const [shown,setShown]=useState<{id:Item;phase:Phase}>({id,phase:'loading'});
 const [angle,setAngle]=useState(0);
 useEffect(()=>{
  if(!didScroll.current||scrollOnItemChange){
   host.current?.parentElement?.scrollIntoView({block:"nearest",inline:"nearest"});didScroll.current=true;
  }
 },[id,scrollOnItemChange]);
 useEffect(()=>{
  const node=host.current;if(!node||lowQuality||failure)return;
  const lifetime=new AbortController();let view:Stage|undefined;
  void createStage(node,lifetime.signal,()=>setFailure(true)).then(next=>{
   if(lifetime.signal.aborted){next.destroy();return;}view=next;setStage(next);
  }).catch(()=>{if(!lifetime.signal.aborted)setFailure(true);});
  return()=>{lifetime.abort();view?.destroy();setStage(null);};
 },[lowQuality,failure]);
 useEffect(()=>{
  if(!stage||lowQuality||failure)return;
  setAngle(0);
  return stage.show(id,phase=>setShown({id,phase}));
 },[stage,id,lowQuality,failure]);
 const phase=lowQuality||failure?'fallback':shown.id===id?shown.phase:'loading';
 return <section className="island-item-model-preview" aria-label={['持ち物の3D表示','Item inspection','もちものの 3D ひょうじ'][lang]}>
  <header><strong>{name}</strong><button type="button" data-island-item-preview-close onClick={onClose} aria-label={['3D表示を閉じる','Close item view','3Dを とじる'][lang]}><X size={16}/></button></header>
  <div ref={host} className="island-item-model-stage" role="img" aria-label={name}
   data-island-item-model={id} data-island-item-renderer={phase} data-island-item-angle={phase==='ready'?angle:undefined}>
   {phase!=='ready'&&<span><Box size={20}/>{lowQuality?['軽量表示中','Lightweight view','けいりょう ひょうじ'][lang]:
    phase==='loading'?['読み込み中','Loading 3D model','よみこみちゅう'][lang]:['3Dを表示できません','3D unavailable','3Dを ひょうじ できません'][lang]}</span>}
  </div>
  {phase==='ready'&&<div className="island-item-model-angles" role="group" aria-label={['見る向き','Viewing angle','みる むき'][lang]}>
   {angles.map((a,i)=><button type="button" data-island-item-set-angle={i} key={i} aria-pressed={angle===i} onClick={()=>{setAngle(i);stage?.angle(i);}}>{a.names[lang]}</button>)}
  </div>}
 </section>;
}
