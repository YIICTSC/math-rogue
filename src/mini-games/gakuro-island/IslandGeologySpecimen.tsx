import {useEffect,useRef,useState} from 'react';
import type * as Three from 'three';
import {GEOLOGY,type GeologyId} from './museumGeologyData';
export function GeologySilhouette({id,side=false}:{id:GeologyId;side?:boolean}){
 return <svg viewBox="0 0 100 72" aria-hidden="true">
  <ellipse cx="50" cy="62" rx="34" ry="6" fill="#6c6956" opacity=".22"/>
  {id==='angular'?<><path d={side?'M18 52L30 26 52 12 77 25 84 54 57 61 31 60Z':'M15 46L27 21 49 12 74 23 87 46 70 61 32 59Z'} fill="#aa9c82"/><path d="M27 21L49 15 74 23 60 39 31 34Z" fill="#d8c6a1"/><path d="M32 59L31 34 60 39 70 61Z" fill="#877b6c"/><path d="M60 39L74 23 87 46 70 61Z" fill="#a69985"/></>:id==='pebble'?<><ellipse cx="50" cy={side?42:39} rx="33" ry={side?15:21} fill="#819ca7"/><path d={side?'M22 42Q30 29 59 30Q75 31 78 42Q53 53 22 42':'M20 37Q38 16 65 21Q82 25 78 44Q48 50 20 37'} fill="#a8bdc1"/><path d="M28 48Q47 53 63 43" fill="none" stroke="#617a87" strokeWidth="3" strokeLinecap="round"/></>:<><path d="M15 56Q20 50 26 46Q34 32 52 25Q64 28 78 49Q84 50 88 59Q39 68 15 56Z" fill="#dab575"/>{Array.from({length:27},(_,i)=><circle key={i} cx={28+(i*17)%49} cy={44+(i*13)%14} r={1.4+i%3*.38} fill={['#fff0b2','#ad823e','#ead0a0'][i%3]}/>)}</>}
 </svg>;
}
export function IslandGeologySpecimen({id,side,low}:{id:GeologyId;side:boolean;low:boolean}){
 const stage=useRef<HTMLDivElement>(null),[failed,setFailed]=useState(false),[ready,setReady]=useState(false),render=useRef<((side:boolean)=>void)|undefined>(undefined),angle=useRef(side);angle.current=side;
 useEffect(()=>{
  if(low||failed||!stage.current)return;
  setReady(false);const host=stage.current;let dead=false,release:undefined|(()=>void);
  void import('three').then(T=>{
   if(dead)return;
   const renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(1);renderer.setSize(260,154,false);host.appendChild(renderer.domElement);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,260/154,.1,10),group=new T.Group();
   camera.position.set(2,1.6,2.5);camera.lookAt(0,.17,0);
   scene.add(group,new T.HemisphereLight('#fff7e2','#91816f',2.1));
   const sun=new T.DirectionalLight('#fff1d1',2.2);sun.position.set(-2,4,3);scene.add(sun);
   const geometries:Three.BufferGeometry[]=[],materials=new Map<string,Three.MeshStandardMaterial>();
   const add=(g:Three.BufferGeometry,color:string,x=0,y=0,z=0)=>{
    geometries.push(g);let m=materials.get(color);
    if(!m){m=new T.MeshStandardMaterial({color,roughness:.84});materials.set(color,m);}
    const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);group.add(mesh);return mesh;
   };
   add(new T.CylinderGeometry(.68,.68,.055,28),'#d5b98b',0,.03);
   if(id==='angular'){
    const rock=add(new T.IcosahedronGeometry(.49,0).scale(1.14,.74,.85),GEOLOGY[id].color,0,.37);
    rock.rotation.set(.22,.42,.26);
    add(new T.DodecahedronGeometry(.16,0).scale(1,.72,.9),'#c8b597',.38,.18,.05);
   }else if(id==='pebble'){
    const rock=add(new T.SphereGeometry(.48,24,14).scale(1.17,.60,.86),GEOLOGY[id].color,0,.34);
    rock.rotation.z=.13;add(new T.SphereGeometry(.14,14,10).scale(1.1,.53,1),'#afb9b4',-.4,.13,.20);
   }else{
    add(new T.SphereGeometry(.47,24,16).scale(1,.33,.95),'#e0bd7a',0,.145);
    for(let i=0;i<42;i++){
     const t=i*2.39996,r=.41*Math.sqrt((i+1)/42);
     add(new T.SphereGeometry(.021+(i%3)*.004,7,5),['#fff0bf','#b58346','#e4a759'][i%3],Math.cos(t)*r,.159+.137*Math.sqrt(1-r*r/.2),Math.sin(t)*r);
    }
   }
   const draw=(side:boolean)=>{group.rotation.y=side?Math.PI*.43:0;renderer.render(scene,camera);};
   release=()=>{render.current=undefined;for(const g of geometries)g.dispose();for(const m of materials.values())m.dispose();renderer.dispose();renderer.domElement.remove();};
   render.current=draw;draw(angle.current);setReady(true);
  }).catch(()=>{if(!dead)setFailed(true);});
  return()=>{dead=true;release?.();};
 },[id,low,failed]);
 useEffect(()=>{render.current?.(side);},[side]);
 return <div className="island-geology-specimen" ref={stage} data-geology-model={low||failed?'illustrated':ready?'webgl':'loading'} aria-hidden="true">
  {(low||failed)&&<GeologySilhouette id={id} side={side}/>}
 </div>;
}
