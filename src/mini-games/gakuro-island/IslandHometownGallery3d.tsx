import {useEffect,useRef,useState,type ReactNode} from 'react';
import * as T from 'three';
import type {IslandPoint} from './engine';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import {islandAvatar} from './islandHeroes';
import {makeHometownDiorama} from './museumHometown3d';
import {HOMETOWN_DOOR,HOMETOWN_STANDS,type HometownId} from './museumHometownData';

type Props={point:IslandPoint;avatar:unknown;owner?:IndoorAppearanceOwner;active?:HometownId;donated:boolean;recorded:readonly HometownId[];low:boolean;label:string;fallback:ReactNode};

/** Uses the same room coordinates and displayed dioramas as the map and the close-up. */
export function IslandHometownGallery3d(props:Props){
 const host=useRef<HTMLDivElement>(null),latest=useRef(props),redraw=useRef<()=>void>(undefined);
 const [webgl,setWebgl]=useState(false);
 latest.current=props;
 const {low}=props;
 useEffect(()=>{
  const el=host.current;if(!el)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:!low,powerPreference:'low-power'});}catch{return;}
  const scene=new T.Scene(),room=new T.Group(),player=new T.Group();
  scene.background=new T.Color('#3b6154');
  scene.add(room,player,new T.HemisphereLight('#fff3d4','#6f9781',2.25));
  const sun=new T.DirectionalLight('#ffe3ac',2.15);sun.position.set(1,7,5);scene.add(sun);
  const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8),mat=new Map<string,T.MeshLambertMaterial>();
  const paint=(color:string)=>{let m=mat.get(color);if(!m){m=new T.MeshLambertMaterial({color});mat.set(color,m);}return m;};
  const mesh=(group:T.Object3D,g:T.BufferGeometry,c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
   const m=new T.Mesh(g,paint(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);group.add(m);return m;
  };
  const block=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>mesh(room,box,c,x,y,z,sx,sy,sz);
  block('#ad9270',3,-.15,2.5,7.23,.25,6.21);
  for(let z=0;z<6;z++)for(let x=0;x<7;x++)block((x+z)%2?'#cdc6a3':'#e1d4ab',x,-.035,z,.99,.07,.99);
  block('#acc3a6',3,.62,-.57,7.2,1.24,.17);block('#6d9779',3,.075,-.46,7.15,.15,.09);
  block('#87a583',-.55,.26,1.92,.15,.52,5.11);block('#87a583',6.55,.26,1.92,.15,.52,5.11);
  for(const x of [1,3,5]){
   block('#4d7565',x,.88,-.465,1.52,.43,.08);block('#cbb98c',x,.88,-.416,1.42,.34,.037);
  }
  block('#729683',HOMETOWN_DOOR.x,.014,HOMETOWN_DOOR.z,.87,.023,.9);
  block('#507e69',HOMETOWN_DOOR.x,.024,HOMETOWN_DOOR.z+.29,.69,.016,.065);
  const colors={watermelon:'#669272',bank:'#a77951',suehiro:'#bf765d'};
  const exhibits=HOMETOWN_STANDS.map(({id,x,z})=>{
   const diorama=makeHometownDiorama(id);
   block(colors[id],x,.275,z,.9,.54,.81);block('#e2ca90',x,.565,z,.99,.085,.9);
   const tile=block('#c9bea0',x,.021,z+.51,.33,.026,.1),badge=block('#5c9274',x+.34,.63,z+.34,.085,.085,.085);
   diorama.root.scale.setScalar(.24);diorama.root.position.set(x,.606,z);room.add(diorama.root);
   return {id,diorama,tile,badge};
  });
  const shadow=mesh(player,sphere,'#aa9d7e',0,.018,0,.27,.02,.21);
  const fallback=new T.Group();player.add(fallback);
  mesh(fallback,sphere,'#506c52',0,.35,0,.22,.28,.18);
  mesh(fallback,sphere,'#edc69d',0,.69,0,.22,.23,.21);
  mesh(fallback,sphere,'#815840',0,.87,-.015,.25,.095,.23);
  const cam=new T.OrthographicCamera(-5,5,4,-4,.1,60);
  cam.position.set(5.3,8.05,12.1);cam.lookAt(3,.15,2.45);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,low?1:1.6));
  renderer.domElement.setAttribute('aria-hidden','true');el.appendChild(renderer.domElement);
  let frame=0,valid=true,lost=false,w=0,h=0,last=0,movingUntil=0,heading=.42,previous:IslandPoint|undefined;
  function request(){if(valid&&!lost&&!frame)frame=requestAnimationFrame(draw);}
  const avatar=createIslandIndoorAvatar(request,{height:1.16});player.add(avatar.root);
  function draw(t:number){
   frame=0;if(!valid||lost)return;
   const width=el!.clientWidth,height=el!.clientHeight;if(!width||!height)return;
   if(w!==width||h!==height){
    w=width;h=height;const ratio=w/h,halfHeight=Math.max(2.94,4.3/ratio);
    cam.top=halfHeight;cam.bottom=-halfHeight;cam.left=-halfHeight*ratio;cam.right=halfHeight*ratio;cam.updateProjectionMatrix();
    renderer.setSize(w,h,false);
   }
   const {point,avatar:raw,active,donated,recorded}=latest.current,hero=islandAvatar(raw);
   if(previous&&Math.hypot(point.x-previous.x,point.z-previous.z)>.002){heading=Math.atan2(point.x-previous.x,point.z-previous.z);movingUntil=t+145;}
   previous=point;player.position.set(point.x,0,point.z);player.rotation.y=heading;shadow.rotation.y=-heading;
   const moving=t<movingUntil;
   avatar.setOwner(latest.current.owner);avatar.set(hero);avatar.update(last?Math.min(.04,(t-last)/1000):0,moving,low);last=t;
   fallback.visible=avatar.style!=='model'&&avatar.style!=='portrait';
   for(const {id,diorama,tile,badge} of exhibits){
    const displayed=id!=='watermelon'||donated;
    diorama.root.visible=displayed;
    tile.material=paint(id===active?'#e9c36c':displayed?'#8fa787':'#a09278');badge.visible=recorded.includes(id);
   }
   el!.dataset.hometownHero=hero;el!.dataset.hometownHeroRender=avatar.style;
   el!.dataset.hometownMuseumModels=exhibits.filter(e=>e.diorama.root.visible).map(e=>e.id).join(',');
   renderer.render(scene,cam);
   if(moving)request();
  }
  const resize=new ResizeObserver(request);resize.observe(el);redraw.current=request;
  const onLost=(e:Event)=>{e.preventDefault();lost=true;setWebgl(false);};
  const onRestored=()=>{lost=false;w=h=0;setWebgl(true);request();};
  renderer.domElement.addEventListener('webglcontextlost',onLost);
  renderer.domElement.addEventListener('webglcontextrestored',onRestored);
  setWebgl(true);request();
  return ()=>{
   valid=false;redraw.current=undefined;resize.disconnect();cancelAnimationFrame(frame);
   renderer.domElement.removeEventListener('webglcontextlost',onLost);renderer.domElement.removeEventListener('webglcontextrestored',onRestored);
   avatar.dispose();for(const {diorama} of exhibits)diorama.dispose();
   box.dispose();sphere.dispose();for(const m of mat.values())m.dispose();
   renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();setWebgl(false);
  };
 },[low]);
 useEffect(()=>redraw.current?.(),[props.point,props.avatar,props.active,props.donated,props.recorded,webgl]);
 return <div className="island-hometown-gallery" data-hometown-gallery-renderer={webgl?'webgl':'map'}>
  <div ref={host} role={webgl?'img':undefined} aria-label={webgl?props.label:undefined} hidden={!webgl}/>
  {!webgl&&props.fallback}
 </div>;
}
