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
  if(map.landmarks.some(m=>Math.hypot(m.at.x-x,m.at.z-z)<1.2))continue;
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
 const specimen=map.specialty;
 const specialtyMesh=specimen?new T.Group():undefined;
 if(specimen&&specialtyMesh){
  specialtyMesh.name=specimen.id;specialtyMesh.position.set(specimen.at.x,0,specimen.at.z);scene.add(specialtyMesh);
  const add=(f:number,hue:string,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(specialtyMesh,f,hue,x,y,z,w,h,d);
  add(1,'#ecd199',0,.045,0,.76,.09,.68);
  switch(specimen.kind){
   case 'apple':
    add(1,'#e4b64c',0,.22,0,.39,.34,.40);add(0,'#806344',0,.414,0,.035,.103,.045);add(1,'#619070',.08,.41,.017,.17,.055,.093);
    break;
   case 'wing':
    add(1,'#a36e4d',0,.12,0,.26,.15,.55);add(1,'#bb9268',0,.17,.201,.24,.12,.24);
    for(const z of [-.08,.05,.18])for(const x of [-.155,.155])add(0,'#714942',x,.096,z,.08,.035,.035);
    add(0,'#f2c284',0,.19,-.045,.028,.026,.32);
    break;
   case 'pollen':
    add(0,'#637c51',-.03,.20,.016,.039,.37,.04).rotation.z=-.54;
    for(const [x,y,z] of [[.09,.4,.011],[-.13,.238,.05],[.03,.30,-.12]]){
     for(let k=0;k<5;k++)add(1,'#e79bb0',x+.065*Math.cos(k*1.2566),y,z+.065*Math.sin(k*1.2566),.10,.051,.10);
     add(1,'#f6df8a',x,y+.025,z,.091,.045,.089);
    }
    break;
   case 'mineral':
    add(3,'#9aafbb',-.06,.13,.02,.47,.31,.33);add(3,'#e1e4db',.08,.23,-.02,.49,.15,.32);add(3,'#93c4d5',.12,.31,.03,.28,.085,.28);
    break;
   case 'mushroom':
    add(0,'#765344',0,.16,0,.45,.25,.46);add(0,'#f4e1a8',0,.292,0,.48,.035,.46);
    for(let k=0;k<10;k++){const a=k*.628;add(1,'#a95f49',Math.cos(a)*.11,.322,Math.sin(a)*.11,.08,.024,.067);}
    break;
  }
 }
 const fieldMarks=map.landmarks.map(m=>{
  const g=new T.Group();g.name='voyage-landmark:'+m.id;g.position.set(m.at.x,.018,m.at.z);scene.add(g);
  const add=(f:number,color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(g,f,color,x,y,z,w,h,d);
  const slate='#736776',sand='#dfbb8f',gold='#fee78f';
  switch(m.kind){
   case 'footprint':{
    add(1,'#886551',0,.05,0,1.27,.11,1.38);
    add(1,'#4e3842',0,.108,.16,.43,.05,.53);
    for(const [x,z,angle] of [[-.28,-.26,.53],[0,-.38,0],[.28,-.26,-.53]]){
     add(1,'#4e3842',x,.114,z,.14,.037,.49).rotation.y=angle;
    }
    break;
   }
   case 'fossilWall':{
    add(0,'#6c5360',0,.55,0,1.46,1.1,.51);add(0,sand,0,.7,.18,1.48,.25,.28);
    add(0,'#a18881',0,.26,.18,1.49,.20,.28);add(0,'#a4867c',0,1.01,.18,1.49,.16,.28);
    for(const [x,y] of [[-.42,.67],[-.17,.69],[.08,.72],[.34,.735]]){
     add(1,'#fff4d1',x,y,.341,.32,.058,.085);add(1,'#fff4d1',x+.04,y-.07,.346,.055,.145,.071);
    }
    break;
   }
   case 'crystal':{
    add(1,'#60577c',0,.07,0,1.35,.14,1.24);add(1,'#668fbd',0,.126,0,1.11,.03,.99);
    add(3,'#b28ae2',.07,.58,.02,.48,1.0,.42);
    add(3,'#abdaf2',-.31,.30,-.12,.38,.54,.32);
    add(3,'#abdff4',.42,.27,.22,.26,.43,.30);
    break;
   }
   case 'gate':case 'runeArch':{
    const rune=m.kind==='runeArch',color=rune?'#5b578e':slate;
    for(const x of [-.54,.54]){add(0,color,x,.49,0,.26,.96,.32);add(0,'#a09290',x,.06,0,.36,.12,.42);}
    add(0,color,0,1.01,0,1.43,.24,.38);add(0,rune?'#84729d':'#82727b',0,1.18,0,1.56,.08,.43);
    if(rune){for(const x of [-.37,.37]){add(1,gold,x,1.009,.214,.19,.15,.041);add(1,color,x+.054,1.036,.232,.115,.11,.034);}add(3,gold,0,1.014,.24,.156,.16,.062);}
    break;
   }
   case 'telescope':{
    add(1,'#4d6284',0,.06,0,1.28,.13,1.19);
    for(const x of [-.23,.23])add(0,'#907758',x,.27,.04,.067,.59,.069).rotation.z=x*.84;
    add(0,'#907758',0,.28,-.18,.057,.58,.065).rotation.x=-.41;
    const barrel=new T.Group();barrel.position.set(0,.55,0);barrel.rotation.z=.31;g.add(barrel);
    mesh(barrel,1,'#87d4e3',0,0,0,1.11,.31,.30);
    mesh(barrel,1,'#f3e1a0',.45,0,0,.16,.34,.33);mesh(barrel,1,'#344b6f',-.46,0,0,.15,.23,.23);
    break;
   }
   case 'starDial':{
    add(1,'#446b88',0,.04,0,1.30,.14,1.27);add(1,'#20364d',0,.112,0,1.13,.062,1.10);
    add(3,gold,0,.157,0,.20,.10,.78);add(3,gold,0,.16,0,.76,.1,.20);
    add(3,'#fffbdd',0,.22,-.47,.18,.12,.18);break;
   }
   case 'lantern':case 'beacon':{
    const height=m.kind==='beacon'?1.34:.83;
    add(1,slate,0,.06,0,.84,.16,.8);add(0,'#806674',0,height/2,0,.26,height,.26);
    add(0,gold,0,height+.12,0,.35,.26,.35);add(2,'#615568',0,height+.36,0,.55,.28,.55);
    break;
   }
   case 'tidePool':{
    add(1,slate,0,.02,0,1.42,.11,1.10);add(1,'#6cafc6',0,.078,0,1.10,.036,.83);
    add(1,'#eadcab',.28,.103,-.13,.19,.044,.162);
    for(let j=0;j<8;j++){const angle=j*Math.PI/4;add(1,'#aa8f83',.61*Math.cos(angle),.09,.43*Math.sin(angle),.25,.16,.20);}
    break;
   }
  }
  const ink=mesh(scene,3,'#ffe3a0',m.approach.x,.055,m.approach.z,.29,.075,.29);
  return {id:m.id,ink};
 });
 host.dataset.voyageLandmarks=String(fieldMarks.length);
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
 const hero=createIslandIndoorAvatar(schedule,{height:.91,fitModel:true});token.add(hero.root);
 const observer=new ResizeObserver(schedule);
 const dispose=()=>{if(ended)return;ended=true;cancelAnimationFrame(animation);observer.disconnect();
  renderer.domElement.removeEventListener('webglcontextlost',lost);hero.dispose();scene.clear();for(const g of shapes)g.dispose();for(const m of paints.values())m.dispose();
  renderer.domElement.remove();renderer.dispose();renderer.forceContextLoss();};
 const lost=(ev:Event)=>{ev.preventDefault();dispose();fail();};
 const update=({trip,actors,hour}:Frame)=>{
  token.position.set(trip.position.x,.05,trip.position.z);
  const band=voyageBand(hour);sun.intensity=band==='night'?.65:band==='dusk'?1.4:2.4;sky.intensity=band==='night'?.9:1.68;
  if(specimen&&specialtyMesh)specialtyMesh.visible=!trip.picked.includes(specimen.id);
  for(const m of fieldMarks)m.ink.visible=!trip.inspected?.includes(m.id);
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
