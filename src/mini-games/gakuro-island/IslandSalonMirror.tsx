import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {createIslandIndoorAvatar,IslandIndoorPortrait} from './islandIndoorAvatar';
import {islandAvatar} from './islandHeroes';
import type {IslandState} from './engine';
import type {HairLook} from './islandSalonData';

type Props={state:IslandState;look?:HairLook;label:string;lang:0|1|2;lowQuality?:boolean;angle?:number};
/** A single still-image WebGL mirror. Reuses the real hero, camera and renderer between before and after. */
export function IslandSalonMirror({state,look,label,lang,lowQuality,angle=0}:Props){
 const host=useRef<HTMLDivElement>(null),draw=useRef<()=>void>(undefined);
 const latest=useRef({state,look,angle});latest.current={state,look,angle};
 const native=islandAvatar(state.avatar)==='islander';
 const [ready,setReady]=useState<'loading'|'model'|'fallback'>('loading');
 useEffect(()=>{
  const el=host.current;if(!el||native||lowQuality){setReady('fallback');return;}
  setReady('loading');
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}
  catch{setReady('fallback');return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');
  el.appendChild(renderer.domElement);
  const scene=new T.Scene();scene.background=new T.Color('#e4e8fb');
  scene.add(new T.HemisphereLight(0xffffff,0xc5cfbc,2.0));
  const key=new T.DirectionalLight(0xfff4df,2.6);key.position.set(-2,4,4);scene.add(key);
  const fill=new T.DirectionalLight(0xe0f4ff,.78);fill.position.set(3,1,-3);scene.add(fill);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,50);
  let frame=0,stopped=false,style:ReturnType<typeof createIslandIndoorAvatar>['style']|undefined;
  const queue=()=>{if(!frame&&!stopped)frame=requestAnimationFrame(render);};
  const model=createIslandIndoorAvatar(queue);
  scene.add(model.root);
  let appliedState:IslandState|undefined,appliedLook:HairLook|undefined;
  function render(){
   frame=0;if(stopped||!el)return;
   const value=latest.current;
   model.set(value.state.avatar);
   if(value.state!==appliedState||value.look!==appliedLook){
    appliedState=value.state;appliedLook=value.look;
    const {salonStyle,...rest}=value.state;
    model.setOwner({...rest,...(value.look?{salonStyle:{version:1,revision:salonStyle?.revision??1,look:value.look}}:{})});
   }
   if(style!==model.style){
    style=model.style;setReady(style==='model'?'model':style==='loading'?'loading':'fallback');
   }
   const w=el.clientWidth,h=el.clientHeight;if(w<4||h<4||model.style!=='model')return;
   model.update(0,false,true);model.root.updateMatrixWorld(true);
   const bone=model.root.getObjectByName('head');
   const focus=bone?bone.getWorldPosition(new T.Vector3()):new T.Vector3(0,Math.min(1.25,model.modelHeight*.82),0);
   if(bone)focus.y+=.14;
   const ratio=w/h,span=Math.max(.36,.31/ratio);
   camera.left=-span*ratio;camera.right=span*ratio;camera.top=span;camera.bottom=-span;
   camera.position.set(focus.x+Math.sin(value.angle)*3.3,focus.y+.12,focus.z+Math.cos(value.angle)*3.3);camera.lookAt(focus);camera.updateProjectionMatrix();
   if(renderer.domElement.style.width!==w+'px'||renderer.domElement.style.height!==h+'px')renderer.setSize(w,h);
   renderer.render(scene,camera);
  }
  const lost=(e:Event)=>{e.preventDefault();setReady('fallback');};
  renderer.domElement.addEventListener('webglcontextlost',lost);
  const resize=typeof ResizeObserver==='function'?new ResizeObserver(queue):undefined;
  resize?.observe(el);draw.current=queue;queue();
  return()=>{
   stopped=true;draw.current=undefined;resize?.disconnect();if(frame)cancelAnimationFrame(frame);
   renderer.domElement.removeEventListener('webglcontextlost',lost);
   model.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  };
 },[native,lowQuality]);
 useEffect(()=>draw.current?.(),[state,look,angle]);
 const caption=ready==='model'?undefined:ready==='loading'?['3Dを読み込み中','Loading 3D preview','3Dを よみこみちゅう'][lang]:['軽量表示では詳細な3D比較はできません','Detailed 3D comparison is unavailable in lightweight view','かるい がしつでは 3Dを くらべられません'][lang];
 return <figure className="island-salon-mirror" data-salon-mirror={ready} aria-label={label}>
  <div ref={host} className="island-salon-mirror-view" hidden={ready==='fallback'}/>
  {ready==='fallback'&&<IslandIndoorPortrait avatar={state.avatar} lang={lang}/>}
  <figcaption>{label}{caption&&<small> · {caption}</small>}</figcaption>
 </figure>;
}
