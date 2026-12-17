import * as T from 'three';
import {addFantasiaFord} from "./fantasiaFordScene";
import {HEARTLAND_GATE,SALT_MARSH_GATE,SALT_MARSH_OBSTACLES,SALT_MARSH_ROADS,SALT_MARSH_SITES,
 saltMarshHeight as height,saltMarshRoadDistance} from './fantasiaRegions';
import type {FantasiaSky} from './fantasiaTime';
import type {SluiceFlow} from './fantasiaSluice';

// Batch by primitive, including luminous glass. Every batch belongs to the scene
// and follows the same instanced mesh disposal path as the heartland.
function kit(scene:T.Scene){
 const shapes={
  beam:()=>new T.BoxGeometry(), stone:()=>new T.DodecahedronGeometry(.5),
  drum:()=>new T.CylinderGeometry(.5,.5,1,10), roof:()=>new T.ConeGeometry(.5,1,8),
  jewel:()=>new T.OctahedronGeometry(.5), ring:()=>new T.TorusGeometry(.47,.03,6,24),
 };
 type Shape=keyof typeof shapes;
 const groups=new Map<Shape,{matrix:T.Matrix4;color:T.Color}[]>();
 const node=new T.Object3D();
 function put(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,color:string,yaw=0,tilt=0){
  node.position.set(x,y,z);node.scale.set(w,h,d);node.rotation.set(0,yaw,tilt,'YXZ');node.updateMatrix();
  const list=groups.get(shape)??[];
  list.push({matrix:node.matrix.clone(),color:new T.Color(color)});groups.set(shape,list);
 }
 function finish(){
  for(const [shape,parts] of groups){
   const material=shape==='jewel'||shape==='ring'?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true});
   const mesh=new T.InstancedMesh(shapes[shape](),material,parts.length);
   parts.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
   scene.add(mesh);
  }
 }
 return {put,finish};
}
type Put=ReturnType<typeof kit>['put'];
const oak='#573935',gold='#df9951',jade='#246265',lamp='#ffdc84';
function gate(put:Put,x:number,y:number,z:number){
 for(const side of [-1,1]){
  const u=x+side*2.35;
  put('beam',u,y+2,z,.36,4.6,.42,oak);
  put('drum',u,y+.38,z,.83,1,.83,jade);
  put('beam',u,y+3.54,z,.52,.21,.62,gold);
  put('jewel',u,y+4.86,z,.52,1.22,.52,lamp);
 }
 put('beam',x,y+4.18,z,5.9,.32,.58,jade);
 put('beam',x,y+4.4,z,6.22,.13,.65,gold);
 put('ring',x,y+4.36,z,1.6,1.6,1.6,'#89ffe1');
 put('jewel',x,y+4.36,z,.36,.88,.36,lamp);
}
export function addHeartlandGate(scene:T.Scene,ground:(x:number,z:number)=>number){
 const {put,finish}=kit(scene),{x,z}=HEARTLAND_GATE;
 gate(put,x,ground(x,z),z);finish();
}
function causeways(put:Put){
 // Plank joints follow the same bends as collision. Corners overlap at
 // slightly different heights so no two faces shimmer at a junction.
 let segment=0;
 for(const road of SALT_MARSH_ROADS)for(let i=1;i<road.length;i++){
  const a=road[i-1],b=road[i],dx=b.x-a.x,dz=b.z-a.z;
  const length=Math.hypot(dx,dz),steps=Math.ceil(length/.53),yaw=Math.atan2(dx,dz);
  const y=1.263+.002*segment++;
  for(let j=0;j<steps;j++){
   const t=(j+.5)/steps,x=a.x+t*dx,z=a.z+t*dz;
   put('beam',x,y,z,3.82,.12,length/steps-.018,['#a47752','#99694e','#b88459','#a47354'][j%4],yaw);
   if(j%10!==4||Math.min(t,1-t)*length<3)continue;
   for(const sign of [-1,1]){
    const u=x+sign*dz/length*2.04,v=z-sign*dx/length*2.04;
    put('drum',u,1.3,v,.27,1.65,.27,oak);
    put('drum',u,2,v,.32,.09,.32,gold);
    if(j%30===4)put('jewel',u,2.35,v,.3,.58,.3,lamp);
   }
  }
 }
 gate(put,SALT_MARSH_GATE.x,1.3,SALT_MARSH_GATE.z);
 for(const {id,x,z} of SALT_MARSH_SITES){
  put('drum',x,1.27,z,9,.2,9,'#795345');
  put('drum',x,1.36,z,8.45,.05,8.45,'#b38461');
  if(id==='pier'){
   for(const sign of [-1,1]){
    put('beam',x+sign*3,3.4,z,.3,4.3,.3,jade);
    put('jewel',x+sign*3,5.85,z,.55,1.65,.55,'#b3fbea');
   }
   put('ring',x,5.2,z,4.4,4.4,4.4,'#c1fff3');
   put('ring',x,5.2,z,3.7,3.7,3.7,'#82dcdf',Math.PI/2);
   put('jewel',x,5.2,z,1,2.5,1,'#fcffcc');
   continue;
  }
  const beacon=id==='beacon',top=beacon?14:9;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   put('beam',x+sx*2,1.3+top/2,z+sz*3.1,.48,top,.48,beacon?'#ae5642':oak);
   for(const y of [1.65,4.1,top])put('drum',x+sx*2,y,z+sz*3.1,.78,.46,.78,gold);
  }
  put('roof',x,top+2,z,8.6,3.6,8.6,jade);
  put('roof',x,top+3.8,z,5.9,3.4,5.9,beacon?'#943f36':jade);
  put('drum',x,top+.2,z,7.7,.19,7.7,gold);
  put('jewel',x,top+5.7,z,.92,2,.92,lamp);
  if(beacon){
   put('drum',x,top-4.6,z,6.7,.5,6.7,jade);
   put('jewel',x,top-2,z,3.2,5.4,3.2,'#ffbc46');
   put('ring',x,top-2,z,5,5,5,'#ffda74');
  }else{
   put('drum',x,top-1.8,z,2.4,3.5,2.4,'#c18f48');
   put('drum',x,top-3.48,z,3.1,.35,3.1,gold);
   put('jewel',x,top-3.9,z,.6,1,.6,lamp);
  }
 }
}

export function createSaltMarsh(scene:T.Scene){
 const {put,finish}=kit(scene);
 const land=new T.PlaneGeometry(184,184,184,184).rotateX(-Math.PI/2);
 const vertices=land.attributes.position,colors=new Float32Array(vertices.count*3);
 const silt=new T.Color('#345f59'),rush=new T.Color('#809349'),sand=new T.Color('#d3aa70');
 const tint=new T.Color();
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i),y=height(x,z);
  vertices.setY(i,y);
  tint.copy(silt).lerp(rush,T.MathUtils.smoothstep(y,0,1.6))
   .lerp(sand,1-T.MathUtils.smoothstep(saltMarshRoadDistance(x,z),2,4.8))
   .multiplyScalar(.89+.11*Math.sin(1.3*x+.77*z)).toArray(colors,i*3);
 }
 land.setAttribute('color',new T.BufferAttribute(colors,3));land.computeVertexNormals();
 scene.add(new T.Mesh(land,new T.MeshStandardMaterial({vertexColors:true,flatShading:true})));
 const water=new T.Mesh(new T.PlaneGeometry(186,186).rotateX(-Math.PI/2),
  new T.MeshPhongMaterial({color:'#248d94',specular:'#86e2dc',shininess:34}));
 scene.add(water);
 addFantasiaFord(scene,height);
 causeways(put);
 let seed=82761;
 const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 for(const r of SALT_MARSH_OBSTACLES){
  const y=height(r.x,r.z);
  put('stone',r.x,y+r.height*.37,r.z,r.rx*2.45,r.height*1.37,r.rz*2.45,'#455258');
  put('stone',r.x,y+r.height*.83,r.z,r.rx*1.66,r.height*.41,r.rz*1.65,'#809365');
 }
 for(let i=0;i<1600;i++){
  const x=rand()*169-84.5,z=rand()*169-84.5,y=height(x,z);
  if(y<-.16){
   put('beam',x,.017,z,.4+rand()*1.9,.012,.058,'#83d3bb',.16);
  }else if(y<1.18&&saltMarshRoadDistance(x,z)>3.5){
   const h=.36+rand()*1.31;
   for(let k=-1;k<=1;k++)
    put('roof',x+k*.19,y+h*.4,z,.21,h,.21,k?'#9aa554':'#6e923b',i*.7,k*.29);
   if(i%3===0)put('stone',x,y+h*.92,z,.12,.42,.12,'#deb271');
  }
 }
 for(let i=0;i<48;i++){
  const a=i*2.4,r=130+rand()*17;
  put('roof',r*Math.sin(a),-4,r*Math.cos(a),34+rand()*22,30+rand()*57,36,'#465a66',a);
 }
 finish();
 const sky=new T.Color(),fog=new T.Fog(0,16,148);
 scene.background=sky;scene.fog=fog;
 const hemi=new T.HemisphereLight('#fff8db','#a6bed1',1.4);
 const sun=new T.DirectionalLight('#ffe0b1',2);
 scene.add(hemi,sun);
 const night=new T.Color('#192e4d'),noon=new T.Color('#91d4df'),dusk=new T.Color('#efad81');
 return {setSluiceFlow(_flow:SluiceFlow){/* Heartland channels end at the pass. */},
  update(state:FantasiaSky,reducedMotion:boolean){
   const angle=(state.minuteOfDay-360)*Math.PI/720;
   const day=T.MathUtils.smoothstep(Math.sin(angle),-.25,.38);
   sky.copy(night).lerp(noon,day).lerp(dusk,day*(1-day)*3.35);
   fog.color.copy(sky);fog.far=148-state.mist*60;
   hemi.intensity=.74+day*.86;
   sun.intensity=.25+day*2*(1-state.clouds*.66);
   sun.position.set(Math.cos(angle),Math.max(.24,Math.sin(angle)),-.58);
   water.position.y=reducedMotion?0:.009*Math.sin(state.minute*.19);
  }};
}
