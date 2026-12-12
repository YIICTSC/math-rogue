import {useEffect,useRef,useState,type ReactNode} from 'react';
import * as T from 'three';
import type {IslandPoint} from './engine';
import {createIslandIndoorAvatar,type IndoorAppearanceOwner} from './islandIndoorAvatar';
import {islandAvatar} from './islandHeroes';
import {makeHometownDiorama} from './museumHometown3d';
import {HOMETOWN_DOOR,HOMETOWN_ROOM,HOMETOWN_STANDS,type HometownId} from './museumHometownData';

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
  const {width,depth,aisleZ}=HOMETOWN_ROOM,cx=(width-1)/2,cz=(depth-1)/2;
  block('#ad9270',cx,-.15,cz,width+.23,.25,depth+.21);
  block('#e0d0a9',cx,-.035,cz,width,.07,depth);
  // Side-by-side exhibit zones and the open route along their fronts.
  block('#e8dbba',cx,.004,aisleZ,width-.28,.015,1.19);
  block('#e8dbba',HOMETOWN_DOOR.x,.005,(aisleZ+depth-1)/2,1.7,.016,depth-aisleZ);
  for(let x=0;x<width;x++)block('#c2aa7d',x,.016,aisleZ+.66,.33,.016,.035);
  block('#acc3a6',cx,.62,-.57,width+.2,1.24,.17);block('#6d9779',cx,.075,-.46,width+.15,.15,.09);
  for(const x of [-.55,width-.45])block('#87a583',x,.26,cz-.4,.15,.52,depth-.85);
  block('#729683',HOMETOWN_DOOR.x,.027,HOMETOWN_DOOR.z,.87,.026,.9);
  block('#507e69',HOMETOWN_DOOR.x,.047,HOMETOWN_DOOR.z+.29,.69,.016,.065);
  const exhibits=HOMETOWN_STANDS.map(({id,x,z,number,floor,accent})=>{
   block(floor,x,.011,z-.02,2.62,.022,2.33);
   block(accent,x,.027,z+1.14,2.62,.012,.045);
   block(accent,x,.86,-.465,1.75,.43,.08);
   for(let mark=0;mark<number;mark++)block('#fff1d1',x+(mark-(number-1)/2)*.21,.86,-.415,.09,.20,.025);
   const diorama=makeHometownDiorama(id);
   block(accent,x,.275,z,.9,.54,.81);block('#e2ca90',x,.565,z,.99,.085,.9);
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
  cam.position.set(cx+1.8,10.4,cz+13.3);cam.lookAt(cx,.15,cz-.06);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,low?1:1.6));
  renderer.domElement.setAttribute('aria-hidden','true');el.appendChild(renderer.domElement);
  let frame=0,valid=true,lost=false,w=0,h=0,last=0,movingUntil=0,heading=.42,previous:IslandPoint|undefined;
  function request(){if(valid&&!lost&&!frame)frame=requestAnimationFrame(draw);}
  const avatar=createIslandIndoorAvatar(request,{height:1.16});player.add(avatar.root);
  function draw(t:number){
   frame=0;if(!valid||lost)return;
   const width=el!.clientWidth,height=el!.clientHeight;if(!width||!height)return;
   if(w!==width||h!==height){
    w=width;h=height;const ratio=w/h,halfHeight=Math.max(3.66,6.25/ratio);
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
 return <div className="island-hometown-gallery" data-hometown-gallery-renderer={webgl?'webgl':'map'} data-hometown-room-size={HOMETOWN_ROOM.width+'x'+HOMETOWN_ROOM.depth}>
  <div ref={host} role={webgl?'img':undefined} aria-label={webgl?props.label:undefined} hidden={!webgl}/>
  {!webgl&&props.fallback}
 </div>;
}
