import * as T from 'three';
import {createIslandIndoorAvatar} from './islandIndoorAvatar';
import type {VoyageActor} from './islandVoyageLife';
import {voyageBand} from './islandVoyageLife';
import {voyageMap,ROUTES,WIDTH,HEIGHT,type VoyageTrip} from './islandVoyages';
type Frame={trip:VoyageTrip;actors:readonly VoyageActor[];hour:number};
export function createVoyageScene(host:HTMLDivElement,initial:Frame,avatar:unknown,fail:()=>void){
 const route=ROUTES[initial.trip.destination],map=voyageMap(initial.trip);
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.35,window.devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(route.palette[0]);
 const sun=new T.DirectionalLight('#fff1dd',2.4);sun.position.set(-4,8,3);
 const sky=new T.HemisphereLight('#d4effb','#76856b',1.68);scene.add(sun,sky);
 const shapes=[new T.BoxGeometry(1,1,1),new T.SphereGeometry(.5,9,6),new T.ConeGeometry(.5,1,7),new T.OctahedronGeometry(.5)];
 const paints=new Map<string,T.MeshStandardMaterial>();
 const mesh=(parent:T.Object3D,g:number,hue:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  let m=paints.get(hue);if(!m){m=new T.MeshStandardMaterial({color:hue,roughness:.86});paints.set(hue,m);}
  const node=new T.Mesh(shapes[g],m);node.position.set(x,y,z);node.scale.set(w,h,d);parent.add(node);return node;
 };
 mesh(scene,0,route.palette[0],6,-.29,4.5,72,.25,70);
 map.tiles.forEach((tile,i)=>{const x=i%WIDTH,z=Math.floor(i/WIDTH);
  if(tile)mesh(scene,0,route.palette[tile],x,-.075,z,1.005,tile===3?.19:.17,1.005);
  else if(i%5===0)mesh(scene,1,'#d4f3ef',x,-.151,z,.57,.028,.072);
 });
 const snow=initial.trip.destination==='snow',plane=route.by==='plane';
 const forest=snow?'snow':initial.trip.destination==='tropical'?'palm':'grove';
 const points=[[3,1.25],[6.1,1.27],[9.4,1.42],[10.1,6.12]];
 for(const [x,z] of points){
  mesh(scene,0,'#886149',x,.24,z,.13,.50,.14);
  if(forest==='snow')for(const [y,w] of [[.48,.57],[.75,.48],[.99,.34]]){mesh(scene,2,'#42617e',x,y,z,w,.47,w);mesh(scene,2,'#f1fbff',x,y+.13,z,w*.67,.32,w*.67);}
  else for(let i=0;i<5;i++){const a=i*2*Math.PI/5,node=mesh(scene,1,forest==='palm'?'#428c67':'#758247',x+.22*Math.cos(a),.65,z+.22*Math.sin(a),.7,forest==='palm'?.15:.35,.33);node.rotation.y=-a;}
 }
 const ride=new T.Group();ride.position.set(6,.11,8.85);scene.add(ride);
 if(plane){mesh(ride,1,'#fcf6e7',0,.16,0,.46,.38,1.29);mesh(ride,0,'#f2d886',0,.15,0,1.4,.052,.28);mesh(ride,1,'#6ba3c0',0,.3,-.18,.32,.20,.49);}
 else{mesh(ride,1,'#865544',0,.06,0,1.04,.4,.52);mesh(ride,0,'#f1c37e',0,.24,0,.77,.06,.34);mesh(ride,1,'#fff4cf',-.22,.33,0,.35,.26,.40);}
 const pickups=map.sites.map(s=>{
  mesh(scene,1,'#d7ba99',s.at.x,.05,s.at.z,.53,.105,.53);
  const collectible=mesh(scene,snow?3:1,snow?'#b2f7ff':'#eb8b66',s.at.x,.28,s.at.z,.48,snow?.58:.37,.48);
  const mark=mesh(scene,1,'#ffedb4',s.approach.x,.014,s.approach.z,.42,.022,.42);
  return {id:s.id,collectible,mark};
 });
 const token=new T.Group();scene.add(token);
 const fallback=new T.Group();token.add(fallback);
 mesh(fallback,1,'#3b738c',0,.24,0,.40,.46,.37);mesh(fallback,1,'#f2c8a4',0,.56,0,.38,.39,.38);
 let ended=false,animation=0,oldW=0,oldH=0;
 const camera=new T.OrthographicCamera(-9,9,7,-7,.1,80),center=new T.Vector3(6,0,4.5);
 camera.position.copy(center).add(new T.Vector3(2.8,12,12));camera.lookAt(center);
 const actorMeshes=new Map<string,T.Group>();
 function draw(){
  animation=0;if(ended)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
  if(w!==oldW||h!==oldH){oldW=w;oldH=h;const ratio=w/h,x=Math.max(7.6,6.4*ratio),y=x/ratio;camera.left=-x;camera.right=x;camera.top=y;camera.bottom=-y;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  fallback.visible=hero.style!=='model'&&hero.style!=='portrait';host.dataset.voyageHero=hero.style;hero.update(.03,false,true);
  renderer.render(scene,camera);
 }
 function schedule(){if(!ended&&!animation)animation=requestAnimationFrame(draw);}
 const hero=createIslandIndoorAvatar(schedule,{height:.91});token.add(hero.root);
 const observer=new ResizeObserver(schedule);
 const dispose=()=>{if(ended)return;ended=true;cancelAnimationFrame(animation);observer.disconnect();
  renderer.domElement.removeEventListener('webglcontextlost',lost);hero.dispose();scene.clear();for(const g of shapes)g.dispose();for(const m of paints.values())m.dispose();
  renderer.domElement.remove();renderer.dispose();renderer.forceContextLoss();};
 const lost=(ev:Event)=>{ev.preventDefault();dispose();fail();};
 const update=({trip,actors,hour}:Frame)=>{
  token.position.set(trip.position.x,.05,trip.position.z);
  const band=voyageBand(hour);sun.intensity=band==='night'?.65:band==='dusk'?1.4:2.4;sky.intensity=band==='night'?.9:1.68;
  for(const el of pickups)el.mark.visible=el.collectible.visible=!trip.picked.includes(el.id);
  for(const group of actorMeshes.values())group.visible=false;
  for(const a of actors){
   let group=actorMeshes.get(a.id);
   if(!group){group=new T.Group();actorMeshes.set(a.id,group);scene.add(group);
    if(a.kind==='resident'){mesh(group,1,a.style[0],0,.25,0,.36,.47,.32);mesh(group,1,a.style[1],0,.54,0,.34,.39,.33);}
    else {
     mesh(group,1,a.style[0],0,.10,0,a.kind==='crab'?.43:.29,.22,a.kind==='lizard'?.48:.32);
     mesh(group,1,a.style[1],0,.16,.13,.19,a.kind==='hare'?.23:.15,.17);
     if(a.kind==='bird'||a.kind==='moth'||a.kind==='firefly')for(const x of [-.17,.17])mesh(group,1,a.style[1],x,.187,0,.24,.08,.21);
    }
   }
   group.visible=true;group.position.set(a.position.x,.03,a.position.z);group.rotation.y=a.heading;
  }
  schedule();
 };
 renderer.domElement.addEventListener('webglcontextlost',lost);host.append(renderer.domElement);observer.observe(host);
 hero.set(avatar);update(initial);return {update,dispose};
}
