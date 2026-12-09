import {useEffect,useRef,type ReactNode} from 'react';
import * as T from 'three';
import type {IslandPoint} from './engine';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import {islandAvatar} from './islandHeroes';
import {DEEP_ROOM_ENTRY,DEEP_ROOM_SIZE,DEEP_ROOM_WINDOWS} from './museumDeepSeaRoom';
import type {DeepSeaStop} from './museumDeepSeaData';

type Props={point:IslandPoint;avatar:unknown;owner?:IndoorAppearanceOwner;near?:DeepSeaStop;observed:readonly DeepSeaStop[];label:string;lowQuality?:boolean;fallback:ReactNode};

/** Small cutaway room. The marine models still render only inside the inspected window. */
export function IslandDeepSeaLobby3d(props:Props){
 const host=useRef<HTMLDivElement>(null),drawNext=useRef<()=>void>(undefined),live=useRef(props);live.current=props;
 const {lowQuality}=props;
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:!lowQuality,powerPreference:'low-power'});}catch{return;}
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-7,7,4,-4,.1,45);
  scene.background=new T.Color('#152f43');
  scene.add(new T.HemisphereLight('#cde8f1','#8b8390',1.8));
  const sun=new T.DirectionalLight('#dffff8',1.8);sun.position.set(-4,8,7);scene.add(sun);
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,lowQuality?9:14,9),ring=new T.TorusGeometry(.75,.115,8,lowQuality?20:36),
   glass=new T.CircleGeometry(.71,lowQuality?18:34);
  const materials=new Map<string,T.MeshLambertMaterial>();
  const material=(color:string)=>{let m=materials.get(color);if(!m){m=new T.MeshLambertMaterial({color});materials.set(color,m);}return m;};
  const put=(parent:T.Object3D,g:T.BufferGeometry,c:string,x:number,y:number,z:number,sx=1,sy=1,sz=1)=>{
   const obj=new T.Mesh(g,material(c));obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);parent.add(obj);return obj;
  };
  const box=(...args:[string,number,number,number,number,number,number])=>put(scene,cube,...args);
  const {width,height}=DEEP_ROOM_SIZE,mid=(width-1)/2;
  box('#304e60',mid,-.15,2.5,width+.18,.28,height+.16);
  for(let z=0;z<height;z++)for(let x=0;x<width;x++)box(z===1?'#47777b':(x+z)%2?'#526f7b':'#63838d',x,-.045,z,.98,.09,.98);
  box('#315673',mid,1.13,-.53,width+.12,2.26,.19);
  box('#4c8290',mid,2.26,-.50,width+.23,.17,.28);
  box('#244253',-.52,.28,2.5,.16,.58,height);
  box('#244253',width-.48,.28,2.5,.16,.58,height);
  for(const x of [3.5,6.5]){box('#6c96a1',x,1.13,-.37,.11,2.27,.22);box('#c2b684',x,1.69,-.23,.21,.16,.11);}
  box('#548f7a',DEEP_ROOM_ENTRY.x,.009,DEEP_ROOM_ENTRY.z,1.18,.028,.8);
  for(const x of [4.42,5.58])box('#9a805a',x,.29,5.43,.13,.58,.15);
  const lamps=DEEP_ROOM_WINDOWS.map(({x,color},i)=>{
   put(scene,ring,'#ddbb77',x,1.38,-.26,1.19,1,1);
   put(scene,glass,color,x,1.38,-.33,1.20,1,1);
   for(let j=0;j<5;j++)put(scene,ball,i===0?'#8fe7e3':i===1?'#8ab4c4':'#75b1ac',x-.46+j*.22,1.21+(j%3)*.16,-.31,.065,.084,.04);
   box('#9fb7b9',x,.66,-.05,1.60,.15,.54);
   box('#344858',x,.36,.06,1.27,.49,.47);
   box('#274858',x,.047,1.23,1.20,.05,.86);
   return box('#91a6a2',x,.755,.20,.35,.07,.14);
  });
  const hero=createIslandIndoorAvatar(()=>requestDraw(),{height:1.21}),player=new T.Group(),resident=new T.Group();
  player.add(hero.root,resident);scene.add(player);
  put(resident,ball,'#347568',0,.43,0,.45,.52,.39);
  put(resident,ball,'#edb990',0,.88,0,.52,.47,.44);
  put(resident,ball,'#6a493b',0,1.05,-.03,.53,.25,.47);
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');el.appendChild(canvas);
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,lowQuality?1:1.5));renderer.outputColorSpace=T.SRGBColorSpace;
  let active=true,frame=0,prev:IslandPoint|undefined,heading=0,last=0,size='';
  function requestDraw(){if(active&&!frame&&!document.hidden)frame=requestAnimationFrame(render);}
  const render=(now:number)=>{
   frame=0;if(!active)return;
   const {point,avatar,near,observed}=live.current;
   const w=el.clientWidth,h=el.clientHeight;if(w<2||h<2)return;
   if(size!==w+'x'+h){
    size=w+'x'+h;renderer.setSize(w,h,false);
    const radius=Math.max(6.15,w/h*3.45),v=radius*h/w;
    cam.left=-radius;cam.right=radius;cam.top=v;cam.bottom=-v;
    cam.position.set(mid+.70,9.0,14);cam.lookAt(mid,.55,2.30);cam.updateProjectionMatrix();
   }
   const dx=prev?point.x-prev.x:0,dz=prev?point.z-prev.z:0,moving=dx*dx+dz*dz>1e-5;prev=point;
   if(moving)heading=Math.atan2(dx,dz);
   hero.setOwner(latest.current.owner);hero.set(avatar);player.position.set(point.x,0,point.z);player.rotation.y=heading;
   hero.update(last?Math.min(.045,(now-last)/1000):0,moving,Boolean(lowQuality)||matchMedia('(prefers-reduced-motion: reduce)').matches);last=now;
   resident.visible=hero.style!=='model'&&hero.style!=='portrait';
   el.dataset.deepHero=islandAvatar(avatar);el.dataset.deepHeroRender=hero.style;
   DEEP_ROOM_WINDOWS.forEach(({id},i)=>lamps[i].material=material(near===id?'#ffe2a2':observed.includes(id)?'#a4e1af':'#91a6a2'));
   renderer.render(scene,cam);el.dataset.deepLobby='webgl';
   if(moving)requestDraw();
  };
  const resize=new ResizeObserver(requestDraw);resize.observe(el);
  function release(){
   if(!active)return;active=false;cancelAnimationFrame(frame);resize.disconnect();
   document.removeEventListener('visibilitychange',requestDraw);canvas.removeEventListener('webglcontextlost',lost);
   canvas.remove();hero.dispose();[cube,ball,ring,glass].forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
   renderer.dispose();renderer.forceContextLoss();
   el.dataset.deepLobby='plan';
  }
  function lost(e:Event){e.preventDefault();release();}
  canvas.addEventListener('webglcontextlost',lost);document.addEventListener('visibilitychange',requestDraw);
  drawNext.current=requestDraw;requestDraw();
  return()=>{drawNext.current=undefined;release();};
 },[lowQuality]);
 useEffect(()=>{drawNext.current?.();},[props]);
 return <div ref={host} className="island-deep-lobby-stage" data-deep-lobby="plan" role="img" aria-label={props.label}>
  <div className="island-deep-lobby-fallback" aria-hidden="true">{props.fallback}</div>
 </div>;
}
