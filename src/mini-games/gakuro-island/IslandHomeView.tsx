import {buildIndoorFurniture,isIndoorFurniture} from './islandIndoorFurniture';
import {buildFestivalFurniture,isFestivalFurniture} from './islandFestivalFurniture';
import React,{useEffect,useRef,useState} from 'react';
import * as T from 'three';
import type {IslandPoint} from './engine';
import {HOME_BED_ITEM,homeRoom,type HomeFurniture} from './home';
import {HOME_DINING_TABLE,tableMealParts} from './homeLayout';
import {makeIslandKitchenDish} from './islandKitchenDish3d';
import {createHomeBedAsset} from './islandHomeBed';
import {createHomeMintBenchAsset} from './islandHomeMintBench';
import {createHomeStudyDeskAsset} from './islandHomeStudyDesk';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import type {IslandAvatar} from './islandHeroes';
import type {HomeDesigns} from './islandHomeDesignData';
import {createHomeDesignPainter} from './islandHomeDesign3d';

type Props={room:ReturnType<typeof homeRoom>;furniture:readonly HomeFurniture[];position:IslandPoint;owner?:IndoorAppearanceOwner;avatar?: IslandAvatar;selected:IslandPoint|null;label:string;lowQuality:boolean;designs?:HomeDesigns;onReady?:(ready:boolean)=>void};
export function IslandHomeView({room,furniture,position,avatar='islander',owner,selected,label,lowQuality,designs,onReady}:Props){
 const host=useRef<HTMLDivElement>(null),world=useRef<null|{update:(props:Props)=>void}>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{onReady?.(ready);},[onReady,ready]);
 useEffect(()=>{
  const el=host.current;if(!el||lowQuality)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}catch{return;}
  renderer.setClearColor('#dfecdf');renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');el.appendChild(renderer.domElement);
  const scene=new T.Scene(),staticRoot=new T.Group(),live=new T.Group();scene.add(staticRoot,live);
  const paint=createHomeDesignPainter(room);scene.add(paint.surfaces);
  const camera=new T.OrthographicCamera(-5,5,3,-3,.1,60);
  const cx=(room.width-1)/2,cz=(room.depth-1)/2,house=room.level===1;
  let currentPosition:IslandPoint={x:cx,z:cz},building=false;
  scene.add(new T.HemisphereLight(0xf8fbf0,0xa88463,2));
  const light=new T.DirectionalLight(0xfff5d8,2.1);light.position.set(-2,8,6);scene.add(light);
  const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(.5,12,8),mat=new Map<string,T.Material>();
  const shape=(parent:T.Object3D,g:T.BufferGeometry,color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
   let m=mat.get(color);if(!m){m=new T.MeshLambertMaterial({color});mat.set(color,m);}
   const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  };
  const tile=(root:T.Object3D,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>shape(root,box,c,x,y,z,w,h,d);
  for(let z=0;z<room.depth;z++)for(let x=0;x<room.width;x++)tile(staticRoot,(x+z)%2?'#d9a86e':'#e9be85',x,-.059,z,.972,.12,.972);
  const wall=house?'#b3aa82':'#93b7a2',trim=house?'#eecb9a':'#e5e2bd';
  for(const [x,z,w,d] of [[cx,-.57,room.width+.15,.18],[-.57,cz,.18,room.depth+.15]]){
   tile(staticRoot,wall,x,.67,z,w,1.45,d);tile(staticRoot,trim,x,.17,z,w+.04,.23,d+.04);
  }
  tile(staticRoot,'#6b8a73',cx,1.26,-.45,2,.14,.03);
  tile(staticRoot,'#b5dce1',cx,.91,-.439,1.82,.57,.04);
  tile(staticRoot,'#f6e6bb',cx,.91,-.41,.075,.57,.05);
  if(house)tile(staticRoot,'#6b8a73',-.435,.92,cz,.035,.58,1.44);
  for(let x=0;x<room.width;x++)if(x!==room.door.x)tile(staticRoot,'#c39f75',x,.075,room.depth-.45,.98,.21,.14);
  tile(staticRoot,'#699d84',room.door.x,.02,room.door.z,.82,.038,.77);
  let contextLost=false,lastWidth=0,lastHeight=0;
  const draw=()=>{
   if(contextLost)return;
   const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);
   const ratio=w/h,tall=!building&&ratio<.82;
   const halfW=tall?(house?4.65:3.9):Math.max(house?6.9:5.5,(house?4.35:3.6)*ratio),halfH=halfW/ratio;
   const focusX=tall?cx+(currentPosition.x-cx)*.42:cx,focusZ=tall?cz+(currentPosition.z-cz)*.42:cz;
   camera.position.set(focusX+8,10,focusZ+11);camera.lookAt(focusX,0,focusZ);
   camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;camera.updateProjectionMatrix();
   if(w!==lastWidth||h!==lastHeight){renderer.setSize(w,h,false);lastWidth=w;lastHeight=h;}
   renderer.render(scene,camera);
  };
  const native=new T.Group(),shadow=new T.Group();scene.add(native,shadow);
  shape(native,sphere,'#386f6b',0,.21,0,.47,.43,.43);
  shape(native,sphere,'#f0bd98',0,.52,0,.44,.46,.42);
  shape(native,sphere,'#504143',0,.68,-.03,.48,.2,.44);
  shape(shadow,sphere,'#b68c64',0,.012,0,.57,.024,.44);
  let resetMotion=0,previousPosition:IslandPoint|undefined,frameTime=performance.now();
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  const hero=createIslandIndoorAvatar(()=>{
   const style=hero.style;
   native.visible=style!=='model'&&style!=='portrait';
   el.dataset.islandHomeAvatarRender=style;
   draw();
  },{height:1.06});
  hero.root.rotation.y=.55;scene.add(hero.root);

  const cursor=tile(scene,'#76c597',0,.019,0,.91,.028,.91);
  let previous:readonly HomeFurniture[]|undefined,last:Props|undefined,previousDesigns:HomeDesigns|undefined;
  const servings:T.Group[]=[];
  const clearServings=()=>{const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
   for(const serving of servings)serving.traverse(obj=>{if(obj instanceof T.Mesh){geometry.add(obj.geometry);for(const m of [obj.material].flat())materials.add(m);}});
   for(const g of geometry)g.dispose();for(const m of materials)m.dispose();servings.length=0;
  };
  const refreshModels=()=>{if(last){previous=undefined;update(last);}};
  const desk=createHomeStudyDeskAsset(refreshModels),bed=createHomeBedAsset(refreshModels),bench=createHomeMintBenchAsset(refreshModels);
  const update=(props:Props)=>{
   last=props;
   const {furniture,position,avatar='islander',selected}=props;
   const dx=previousPosition?position.x-previousPosition.x:0,dz=previousPosition?position.z-previousPosition.z:0;
   const moving=dx*dx+dz*dz>.000001,now=performance.now();
   if(moving)hero.root.rotation.y=Math.atan2(dx,dz);
   previousPosition=position;currentPosition=position;building=Boolean(selected);
   native.position.set(position.x,0,position.z);
   hero.root.position.copy(native.position);shadow.position.copy(native.position);
   hero.setOwner(props.owner);hero.set(avatar);
   hero.update(Math.max(0,Math.min(.05,(now-frameTime)/1000)),moving,reduced);frameTime=now;
   window.clearTimeout(resetMotion);
   if(moving)resetMotion=window.setTimeout(()=>{hero.update(.18,false,reduced);draw();},110);
   el.dataset.islandHomeAvatar=avatar;
   cursor.visible=Boolean(selected);
   if(selected)cursor.position.set(selected.x,.019,selected.z);
   if(previousDesigns!==props.designs){
    previousDesigns=props.designs;paint.update(props.designs);previous=undefined;
    el.dataset.homeDesignSurfaces=Object.keys(props.designs??{}).join(',');
   }
   if(previous!==furniture){
    // Furniture rebuilds must not dispose the independently mounted protagonist.
    clearServings();live.clear();previous=furniture;
    let deskStatus='none',bedStatus='none',benchStatus='none';
    const displayedMeals:string[]=[],festivalModels:string[]=[],indoorModels:string[]=[];
    for(const f of furniture){
    if(f.item==='bench'){
     const rotated=f.rotation%2===1,root=new T.Group();
     root.position.set(f.x+(rotated?0:.5),0,f.z+(rotated ? .5 : 0));root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     const model=bench.clone();
     if(model){root.add(model);benchStatus='glb';}
     else{
      benchStatus='fallback';bench.request();
      tile(root,'#ad6339',0,.29,0,1.78,.17,.46);
      tile(root,'#98522f',0,.59,-.17,1.78,.36,.12);
      for(const dx of [-.66,.66])tile(root,'#694b3a',dx,.14,0,.16,.28,.39);
     }
     paint.accent(root,'bench');
    }else if(f.item==='studyDesk'){
     const root=new T.Group();root.position.set(f.x,0,f.z);root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     const model=desk.clone();
     if(model){root.add(model);deskStatus='glb';}
     else{
      deskStatus='fallback';desk.request();
      tile(root,'#e5b57b',0,.61,0,.88,.09,.62);
      tile(root,'#b7794c',0,.52,.08,.68,.1,.45);
      tile(root,'#f1ddad',0,.53,.31,.05,.04,.022);
      for(const dx of [-.31,.31])for(const dz of [-.2,.2])tile(root,'#77a889',dx,.26,dz,.1,.52,.1);
     }
    }else if(f.item===HOME_DINING_TABLE){
     const root=new T.Group();root.position.set(f.x,0,f.z);root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     shape(root,sphere,'#c98157',0,.573,0,.94,.16,.87);
     shape(root,sphere,'#fff0c9',0,.64,0,.79,.045,.72);
     for(const dx of [-.27,.27])for(const dz of [-.23,.23])tile(root,'#9d633f',dx,.28,dz,.085,.56,.085);
     const meals=tableMealParts(f.meal).flatMap(p=>Array<typeof p.dish>(p.servings).fill(p.dish));
     displayedMeals.push(...meals);
     for(let i=0;i<meals.length;i++){
      const dish=makeIslandKitchenDish(meals[i]),n=meals.length;
      dish.scale.setScalar(n===1?.78:.42);
      dish.position.set(n===1||i===2?0:(i===0?-.19:.19),.671,n<3?0:i<2?-.16:.20);
      root.add(dish);servings.push(dish);
     }
    }else if(isIndoorFurniture(f.item)){
     const root=new T.Group();root.position.set(f.x,0,f.z);root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     indoorModels.push(f.item);buildIndoorFurniture(f.item,(...args)=>tile(root,...args),(...args)=>shape(root,sphere,...args));
    }else if(isFestivalFurniture(f.item)){
     const root=new T.Group();root.position.set(f.x,0,f.z);root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     festivalModels.push(f.item);
     buildFestivalFurniture(f.item,(...args)=>tile(root,...args),(...args)=>shape(root,sphere,...args));
    }else if(f.item===HOME_BED_ITEM){
     const root=new T.Group();root.position.set(f.x,0,f.z);root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     const model=bed.clone();
     if(model){root.add(model);bedStatus='glb';}
     else{
      bedStatus='fallback';bed.request();
      tile(root,'#bd794d',0,.22,.48,.84,.18,1.74);
      tile(root,'#c88a55',0,.49,-.365,.83,.58,.13);
      tile(root,'#f2dfb4',0,.34,.44,.79,.16,1.55);
      tile(root,'#fef0d3',0,.457,-.15,.58,.11,.24);
      tile(root,'#7caa90',0,.44,.72,.80,.13,1.11);
      for(const x of [-.32,.32])for(const z of [-.28,1.24])tile(root,'#895639',x,.10,z,.13,.20,.14);
     }
     paint.accent(root,'bed');
    }else{
     const root=new T.Group();root.position.set(f.x,0,f.z);root.rotation.y=-f.rotation*Math.PI/2;live.add(root);
     tile(root,'#356858',0,.085,0,.38,.16,.38);
     shape(root,sphere,'#ffe8a4',0,.39,0,.32,.54,.32);
     tile(root,'#356858',0,.69,0,.38,.096,.38);
     tile(root,'#275247',.15,.40,.17,.058,.46,.057);
     tile(root,'#94662b',-.09,.17,.196,.09,.095,.055);
    }
   }
    el.dataset.islandHomeMealModels=displayedMeals.join(',');
    el.dataset.islandHomeFestivalModels=festivalModels.join(',');
    el.dataset.islandHomeIndoorModels=indoorModels.join(",");
    el.dataset.islandHomeDeskModel=deskStatus;el.dataset.islandHomeBedModel=bedStatus;el.dataset.islandHomeBenchModel=benchStatus;
   }
   draw();
  };
  world.current={update};
  const resize=new ResizeObserver(draw);resize.observe(el);
  const display=(e:Event)=>{e.preventDefault();contextLost=true;setReady(false);};
  const restore=()=>{contextLost=false;draw();setReady(true);};
  renderer.domElement.addEventListener('webglcontextlost',display);renderer.domElement.addEventListener('webglcontextrestored',restore);setReady(true);
  return()=>{world.current=null;last=undefined;clearServings();live.clear();clearTimeout(resetMotion);hero.dispose();paint.dispose();delete el.dataset.homeDesignSurfaces;desk.dispose();bed.dispose();bench.dispose();delete el.dataset.islandHomeDeskModel;delete el.dataset.islandHomeBedModel;delete el.dataset.islandHomeBenchModel;resize.disconnect();renderer.domElement.removeEventListener('webglcontextlost',display);renderer.domElement.removeEventListener('webglcontextrestored',restore);box.dispose();sphere.dispose();for(const m of mat.values())m.dispose();renderer.dispose();renderer.domElement.remove();setReady(false);};
 },[room.width,room.depth,room.door.x,room.door.z,room.level,lowQuality]);
 useEffect(()=>{world.current?.update({room,furniture,position,avatar,owner,selected,label,lowQuality,designs});},[room,furniture,position,avatar,owner,selected,label,lowQuality,designs]);
 return <div ref={host} className="island-home-view" data-island-home-renderer={ready?'webgl':'grid'} role={ready?'img':undefined} aria-label={ready?label:undefined} hidden={!ready}/>;
}
