import React,{useEffect,useRef,useState} from 'react';
import * as T from 'three';
import type {IslandPoint} from './engine';
import {HOME_DEPTH,HOME_DOOR,HOME_WIDTH,type HomeFurniture} from './home';

type Props={furniture:readonly HomeFurniture[];position:IslandPoint;selected:IslandPoint;label:string;lowQuality:boolean};
export function IslandHomeView({furniture,position,selected,label,lowQuality}:Props){
 const host=useRef<HTMLDivElement>(null),world=useRef<null|{update:(props:Props)=>void}>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const el=host.current;if(!el||lowQuality)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}catch{return;}
  renderer.setClearColor('#dfecdf');renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');el.appendChild(renderer.domElement);
  const scene=new T.Scene(),staticRoot=new T.Group(),live=new T.Group();scene.add(staticRoot,live);
  const camera=new T.OrthographicCamera(-5,5,3,-3,.1,60);
  camera.position.set(11,10,14);camera.lookAt(3,0,3);
  scene.add(new T.HemisphereLight(0xf8fbf0,0xa88463,2));
  const light=new T.DirectionalLight(0xfff5d8,2.1);light.position.set(-2,8,6);scene.add(light);
  const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(.5,12,8),mat=new Map<string,T.Material>();
  const shape=(parent:T.Object3D,g:T.BufferGeometry,color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
   let m=mat.get(color);if(!m){m=new T.MeshLambertMaterial({color});mat.set(color,m);}
   const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  };
  const tile=(root:T.Object3D,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>shape(root,box,c,x,y,z,w,h,d);
  for(let z=0;z<HOME_DEPTH;z++)for(let x=0;x<HOME_WIDTH;x++)tile(staticRoot,(x+z)%2?'#d9a86e':'#e9be85',x,-.059,z,.972,.12,.972);
  for(const [x,z,w,d] of [[3,-.57,7.15,.18],[-.57,3,.18,7.15]]){
   tile(staticRoot,'#93b7a2',x,.67,z,w,1.45,d);tile(staticRoot,'#e5e2bd',x,.17,z,w+.04,.23,d+.04);
  }
  tile(staticRoot,'#6b8a73',3,1.26,-.45,2,.14,.03);
  tile(staticRoot,'#b5dce1',3,.91,-.439,1.82,.57,.04);
  tile(staticRoot,'#f6e6bb',3,.91,-.41,.075,.57,.05);
  for(let x=0;x<HOME_WIDTH;x++)if(x!==HOME_DOOR.x)tile(staticRoot,'#c39f75',x,.075,HOME_DEPTH-.45,.98,.21,.14);
  tile(staticRoot,'#699d84',HOME_DOOR.x,.02,HOME_DOOR.z,.82,.038,.77);
  const draw=()=>{
   const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);
   const ratio=w/h,halfW=Math.max(5.5,3.6*ratio),halfH=halfW/ratio;
   camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);renderer.render(scene,camera);
  };
  const update=({furniture,position,selected}:Props)=>{
   live.clear();tile(live,'#76c597',selected.x,.019,selected.z,.91,.028,.91);
   for(const f of furniture){
    if(f.item==='bench'){
     const rotated=f.rotation%2===1,root=new T.Group();
     root.position.set(f.x+(rotated?0:.5),0,f.z+(rotated ? .5 : 0));root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     tile(root,'#ad6339',0,.29,0,1.78,.17,.46);
     tile(root,'#98522f',0,.59,-.17,1.78,.36,.12);
     for(const dx of [-.66,.66])tile(root,'#694b3a',dx,.14,0,.16,.28,.39);
    }else{
     const root=new T.Group();root.position.set(f.x,0,f.z);root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     tile(root,'#356858',0,.085,0,.38,.16,.38);
     shape(root,sphere,'#ffe8a4',0,.39,0,.32,.54,.32);
     tile(root,'#356858',0,.69,0,.38,.096,.38);
     tile(root,'#275247',.15,.40,.17,.058,.46,.057);
     tile(root,'#94662b',-.09,.17,.196,.09,.095,.055);
    }
   }
   shape(live,sphere,'#386f6b',position.x,.21,position.z,.47,.43,.43);
   shape(live,sphere,'#f0bd98',position.x,.52,position.z,.44,.46,.42);
   shape(live,sphere,'#504143',position.x,.68,position.z-.03,.48,.2,.44);
   draw();
  };
  world.current={update};
  const resize=new ResizeObserver(draw);resize.observe(el);
  const display=()=>setReady(false);
  renderer.domElement.addEventListener('webglcontextlost',display);setReady(true);
  return()=>{world.current=null;resize.disconnect();renderer.domElement.removeEventListener('webglcontextlost',display);box.dispose();sphere.dispose();for(const m of mat.values())m.dispose();renderer.dispose();renderer.domElement.remove();setReady(false);};
 },[lowQuality]);
 useEffect(()=>{world.current?.update({furniture,position,selected,label,lowQuality});},[furniture,position,selected,label,lowQuality]);
 return <div ref={host} className="island-home-view" data-island-home-renderer={ready?'webgl':'grid'} role={ready?'img':undefined} aria-label={ready?label:undefined} hidden={!ready}/>;
}
