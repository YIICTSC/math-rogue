import {useEffect,useRef} from 'react';
import * as T from 'three';
import {VISIT_MAX_PLAYERS,VISIT_MAX_SEAT_ID} from './islandVisitWire';
import type {IslandVisitGuestMap} from './IslandVisitGuestWalk';

type Player=Readonly<{slot:number;x:number;z:number}>;
type Plot=Readonly<{x:number;z:number;style:'mint'|'cedar'|'navy'}>;
type View=Readonly<{self:number;players:readonly Player[];plots:readonly Plot[]}>;
type Props={map:IslandVisitGuestMap;view:View;label:string;onUnavailable?:()=>void};

const terrainColors={
 grass:[0x77b865,0x84c370,0x7dbd69],sand:[0xe7c88f,0xecd199,0xeacd96],sea:[0x3e94ba,0x4498be,0x4297bd],
 river:[0x55b0cd,0x5db9d1,0x59b6cf],bridge:[0xb47b51,0xbc8259,0xbe855a],
 plaza:[0xc7b995,0xd1c4a6,0xcdbf9e],path:[0xd8ac79,0xe0b685,0xdcaf7c],
} as const;
const palettes={
 mint:{wall:0xf6e8c9,roof:0x378e79,trim:0xf8f2de,door:0x895a43},
 cedar:{wall:0xd7a079,roof:0x9e4c35,trim:0xffe6bf,door:0x6d4b39},
 navy:{wall:0xe3edf4,roof:0x314369,trim:0xf9e9bc,door:0x506377},
} as const;
const playerColors=[0xf5a34e,0x637bc7,0xd876ac,0x3f9b89];
const skinColors=[0xf4be94,0xc78e61,0xf2d4ae,0xb6826e];
const hairColors=[0x543a30,0x353341,0x745041,0x452a32];
const variant=(x:number,z:number)=>((x*131+z*59)^(x*z*17))&255;
const pointIn=(map:IslandVisitGuestMap,p:{x:number;z:number})=>Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.z)&&p.x>=0&&p.z>=0&&p.x<map.width&&p.z<map.height;
function surface(map:IslandVisitGuestMap,x:number,z:number){
 const tag=map.terrain[z*map.width+x];
 return tag==='sea'?-.15:tag==='river'?-.11:tag==='bridge'?.055:tag==='sand'?-.025:0;
}
const ease=(delta:number)=>1-Math.exp(-delta*14);

/** Visual projection only. Movement and placement belong to the host session;
 * this canvas has no interaction handlers or access to native save data. */
export function IslandVisitSharedScene({map,view,label,onUnavailable}:Props){
 const host=useRef<HTMLDivElement>(null),current=useRef(view),notify=useRef(onUnavailable);
 current.current=view;notify.current=onUnavailable;
 const terrainSignature=map.terrain.join(',');
 useEffect(()=>{
  const el=host.current;
  if(!el)return;
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({alpha:false,antialias:true,powerPreference:'low-power'});}
  catch{notify.current?.();return;}
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  canvas.dataset.islandVisitLiveWebgl='';
  canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
  el.appendChild(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  const scene=new T.Scene();
  scene.background=new T.Color(0xa1cbd8);
  scene.fog=new T.Fog(0xa1cbd8,19,42);
  scene.add(new T.HemisphereLight(0xfff5e3,0x88ad91,1.32));
  const sun=new T.DirectionalLight(0xfff0cf,2);sun.position.set(-3,9,6);scene.add(sun);
  const camera=new T.OrthographicCamera(-5,5,5,-5,.1,52);
  const center=new T.Vector3(),eye=new T.Vector3(),offset=new T.Vector3(3.2,8.8,12.5);
  const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const materials=new Map<number,T.MeshStandardMaterial>();
  const geos=new Set<T.BufferGeometry>();
  const mat=(color:number)=>{
   let m=materials.get(color);
   if(!m){m=new T.MeshStandardMaterial({color,roughness:.92});materials.set(color,m);}
   return m;
  };
  const mesh=(g:T.BufferGeometry,c:number,x:number,y:number,z:number,parent:T.Object3D)=>{
   geos.add(g);const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);parent.add(m);return m;
  };
  const unitBox=new T.BoxGeometry(1,1,1),unitSphere=new T.SphereGeometry(1,11,8);
  const box=(w:number,h:number,d:number,c:number,x:number,y:number,z:number,p:T.Object3D)=>{
   const m=mesh(unitBox,c,x,y,z,p);m.scale.set(w,h,d);return m;
  };
  const sphere=(w:number,h:number,d:number,c:number,x:number,y:number,z:number,p:T.Object3D)=>{
   const m=mesh(unitSphere,c,x,y,z,p);m.scale.set(w,h,d);return m;
  };
  const terrainGeometry=new T.BoxGeometry(1,.36,1);geos.add(terrainGeometry);
  const tileMaterial=mat(0xffffff);
  const tiles=new T.InstancedMesh(terrainGeometry,tileMaterial,map.width*map.height);
  const flowers:T.Vector3[]=[];
  const plankPositions:T.Vector3[]=[],foamPositions:T.Vector3[]=[];
  const matrix=new T.Matrix4(), tint=new T.Color();
  for(let z=0;z<map.height;z++)for(let x=0;x<map.width;x++){
   const i=z*map.width+x,tag=map.terrain[i],v=variant(x,z),y=surface(map,x,z);
   tiles.setMatrixAt(i,matrix.makeTranslation(x,y-.18,z));
   tiles.setColorAt(i,tint.setHex(terrainColors[tag][v%3]));
   if(tag==='bridge')for(let j=-1;j<=1;j++)plankPositions.push(new T.Vector3(x,y+.01,z+j*.31));
   if(tag==='grass'&&v%9===2)flowers.push(new T.Vector3(x+.28,y,z-.24));
   if((tag==='sea'||tag==='river')&&v%4===1)foamPositions.push(new T.Vector3(x-.16,y+.004,z+.22));
  }
  scene.add(tiles);
  const batches:T.InstancedMesh[]=[tiles];
  const instances=(points:T.Vector3[],geo:T.BufferGeometry,color:number,dy=0)=>{
   geos.add(geo);const m=new T.InstancedMesh(geo,mat(color),points.length);
   points.forEach((p,i)=>m.setMatrixAt(i,matrix.makeTranslation(p.x,p.y+dy,p.z)));
   batches.push(m);scene.add(m);
  };
  instances(plankPositions,new T.BoxGeometry(.93,.028,.23),0xcd9c67);
  instances(foamPositions,new T.BoxGeometry(.34,.006,.051),0x98d7dc);
  instances(flowers,new T.CylinderGeometry(.016,.023,.15,5),0x418451,.075);
  instances(flowers,new T.SphereGeometry(.052,7,5),0xffe9a8,.146);
  box(map.width+28,.08,map.height+28,0x489abc,(map.width-1)/2,-.54,(map.height-1)/2,scene);

  const shape=new T.Shape();
  shape.moveTo(-.45,0);shape.lineTo(0,.34);shape.lineTo(.45,0);shape.closePath();
  const roofG=new T.ExtrudeGeometry(shape,{depth:.83,bevelEnabled:false});
  const shade=new T.CircleGeometry(.39,18);
  const ringG=new T.RingGeometry(.30,.34,24);
  const putHouse=(plot:Plot)=>{
   const p=palettes[plot.style], house=new T.Group();scene.add(house);
   house.position.set(plot.x,surface(map,plot.x,plot.z),plot.z);
   box(.95,.044,.88,0xbba375,0,.021,0,house);
   box(.77,.53,.68,p.wall,0,.296,0,house);
   mesh(roofG,p.roof,0,.54,-.42,house);
   box(.11,.27,.11,p.trim,.24,.725,-.17,house);
   box(.14,.035,.14,p.roof,.24,.865,-.17,house);
   box(.23,.33,.035,p.trim,.127,.205,.344,house);
   box(.177,.296,.035,p.door,.127,.191,.366,house);
   sphere(.015,.015,.015,0xf6c777,.178,.185,.39,house);
   box(.28,.045,.16,p.trim,.127,.038,.40,house);
   const window=new T.Group();window.position.set(-.19,.333,.352);house.add(window);
   box(.22,.22,.025,p.trim,0,0,0,window);
   box(.167,.154,.022,0x6eadd0,0,0,.014,window);
   box(.016,.158,.022,p.trim,0,0,.025,window);
   box(.173,.018,.022,p.trim,0,0,.027,window);
   return house;
  };
  const houses=new Map<string,T.Group>();
  type Actor={body:T.Group;footprint:T.Group;marker:T.Mesh;legs:T.Mesh[];color:number;x:number;z:number};
  const actors=new Map<number,Actor>();
  const putActor=(player:Player)=>{
   const footprint=new T.Group(),body=new T.Group();footprint.add(body);scene.add(footprint);
   const used=new Set([...actors.values()].map(a=>a.color));
   const color=player.slot===0?0:[1,2,3].find(n=>!used.has(n))??1;
   const c=playerColors[color],skin=skinColors[color],hair=hairColors[color];
   const disk=mesh(shade,0x4f754b,0,.012,0,footprint);disk.scale.setScalar(.64);disk.rotation.x=-Math.PI/2;
   const marker=mesh(ringG,0xfff8c7,0,.017,0,footprint);marker.rotation.x=-Math.PI/2;
   sphere(.175,.225,.135,c,0,.355,0,body);
   sphere(.154,.155,.139,skin,0,.589,.002,body);
   sphere(.156,.104,.142,hair,0,.633,-.015,body);
   sphere(.035,.09,.039,skin,-.179,.36,.003,body);sphere(.035,.09,.039,skin,.179,.36,.003,body);
   for(const side of [-1,1]){
    sphere(.015,.019,.012,0x343332,side*.056,.578,.13,body);
    sphere(.023,.013,.014,0xce7973,side*.088,.538,.114,body);
   }
   const legs=[-.073,.073].map(x=>sphere(.052,.115,.055,0x4d5871,x,.17,0,body));
   for(const x of [-.073,.073])sphere(.061,.048,.08,0x523f36,x,.088,.037,body);
   const actor={body,marker,footprint,legs,color,x:player.x,z:player.z};
   footprint.position.set(player.x,surface(map,player.x,player.z),player.z);
   return actor;
  };
  // Create marker/house geometry ownership even if a session is empty.
  for(const g of [roofG,unitBox,unitSphere,shade,ringG])geos.add(g);
  let width=0,height=0,frame=0,last=0,active=true,initialized=false,dirty=true;
  let previousView:View|null=null,settleUntil=0;
  let plotsSignature='';
  const resize=new ResizeObserver(()=>{
   width=el.clientWidth;height=el.clientHeight;
   if(!width||!height)return;
   const ratio=width/height,h=ratio>=1?3.7:4.55;
   const w=Math.max(2.6,h*ratio);
   camera.left=-w;camera.right=w;camera.top=w/ratio;camera.bottom=-camera.top;
   camera.updateProjectionMatrix();renderer.setSize(width,height,false);dirty=true;
  });
  resize.observe(el);
  const fail=(e:Event)=>{
   e.preventDefault();active=false;cancelAnimationFrame(frame);notify.current?.();
  };
  canvas.addEventListener('webglcontextlost',fail);
  const run=(now:number)=>{
   if(!active)return;
   frame=requestAnimationFrame(run);
   if(last&&now-last>300)settleUntil=now+620;
   const delta=Math.min(.05,last?(now-last)/1000:0);last=now;
   if(!width||!height||document.hidden)return;
   const data=current.current;
   if(data!==previousView){
    previousView=data;
    settleUntil=now+620;
    dirty=true;
   }
   if(!dirty&&now>settleUntil)return;
   dirty=false;
   const publicPlots=data.plots.slice(0,3).filter(p=>pointIn(map,p)&&Object.hasOwn(palettes,p.style));
   const signature=publicPlots.map(p=>p.x+':'+p.z+':'+p.style).join('/');
   if(signature!==plotsSignature){
    const next=new Set<string>();
    for(const p of publicPlots){
     const key=p.x+':'+p.z+':'+p.style;next.add(key);
     if(!houses.has(key))houses.set(key,putHouse(p));
    }
    for(const [key,house] of houses)if(!next.has(key)){scene.remove(house);houses.delete(key);}
    plotsSignature=signature;
   }
   const players=data.players.slice(0,VISIT_MAX_PLAYERS).filter(info=>
    pointIn(map,info)&&Number.isInteger(info.slot)&&info.slot>=0&&info.slot<=VISIT_MAX_SEAT_ID);
   const next=new Set(players.map(info=>info.slot));
   for(const [slot,person] of actors)if(!next.has(slot)){scene.remove(person.footprint);actors.delete(slot);}
   for(const info of players){
    let person=actors.get(info.slot);
    if(!person){person=putActor(info);actors.set(info.slot,person);}
    const pos=person.footprint.position,dx=info.x-person.x,dz=info.z-person.z;
    if(dx||dz){person.body.rotation.y=Math.atan2(dx,dz);person.x=info.x;person.z=info.z;}
    const factor=reduced?1:ease(delta),moving=Math.hypot(info.x-pos.x,info.z-pos.z)>.025;
    pos.x+=(info.x-pos.x)*factor;pos.z+=(info.z-pos.z)*factor;
    pos.y+=(surface(map,info.x,info.z)-pos.y)*factor;
    person.marker.visible=info.slot===data.self;
    person.body.position.y=moving&&!reduced?.035*Math.abs(Math.sin(now*.021)):0;
    for(const [i,leg] of person.legs.entries())leg.rotation.x=moving&&!reduced?Math.sin(now*.021+i*Math.PI)*.45:0;
   }
   const self=actors.get(data.self)?.footprint.position;
   const cx=self?.x??(map.width-1)/2,cz=self?.z??(map.height-1)/2;
   const move=!initialized||reduced?1:ease(delta);
   center.x+=(cx-center.x)*move;center.z+=(cz-center.z)*move;center.y=.25;initialized=true;
   eye.copy(center).add(offset);camera.position.copy(eye);camera.lookAt(center);
   if(!renderer.getContext().isContextLost())renderer.render(scene,camera);
  };
  frame=requestAnimationFrame(run);
  return()=>{
   active=false;cancelAnimationFrame(frame);resize.disconnect();canvas.removeEventListener('webglcontextlost',fail);
   batches.forEach(m=>m.dispose());geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
   renderer.dispose();renderer.forceContextLoss();canvas.remove();
  };
 // Snapshots are updated through the ref; rebuilding terrain during every step
 // would restart interpolation and allocate a new WebGL context.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[map.width,map.height,terrainSignature]);
 return <div ref={host} role="img" aria-label={label} data-island-visit-live-scene="" style={{
  width:'100%',height:'clamp(150px,42dvh,430px)',minWidth:0,overflow:'hidden',borderRadius:12,
  background:'#a1cbd8',position:'relative',
 }}/>;
}
