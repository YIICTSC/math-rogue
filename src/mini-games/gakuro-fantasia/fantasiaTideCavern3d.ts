import * as T from 'three';
import {CAVERN_SHELF,CAVERN_COLUMNS} from './fantasiaTideCavern';
import type {FantasiaSky} from './fantasiaTime';
import type {SluiceFlow} from './fantasiaSluice';

/** One draw per primitive. Gold marks the return passage, blue and pink mark the two echoes. */
export function createTideCavern(scene:T.Scene){
 const s=CAVERN_SHELF;
 const shapes={
  rock:new T.DodecahedronGeometry(.5), slab:new T.BoxGeometry(),
  spire:new T.ConeGeometry(.5,1,6), pillar:new T.CylinderGeometry(.42,.5,1,9),
  ray:new T.OctahedronGeometry(.5), halo:new T.TorusGeometry(.483,.017,5,32),
 };
 type Shape=keyof typeof shapes;
 const batches=new Map<Shape,{m:T.Matrix4,c:T.Color}[]>();
 const node=new T.Object3D();
 const add=(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,color:string,tilt=0,pitch=0,yaw=0)=>{
  node.position.set(x,y+s.y,z);node.rotation.set(pitch,yaw,tilt);node.scale.set(w,h,d);node.updateMatrix();
  const batch=batches.get(shape)??[];
  batch.push({m:node.matrix.clone(),c:new T.Color(color)});batches.set(shape,batch);
 };
 let seed=971;
 const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 const aqua='#75ffef',amber='#ffd17b',orchid='#ff9bea';
 const stone=['#405675','#36425a','#545574','#2c455a'];
 const mineral=()=>stone[Math.floor(rand()*stone.length)];
 add('slab',0,-.62,4,2*s.halfWidth,1.24,s.front-s.back,'#64768a');
 // Closed backing shell behind the fractured basalt.
 for(const sign of [-1,1]){
  add('slab',sign*15,5,4,1,16,48,'#13263e');
  add('slab',0,5,4+sign*22,32,16,1,'#16283e');
  for(let i=0;i<24;i++){
   const z=-18+i*1.92;
   add('rock',sign*13,3,z,5,13+rand()*9,6,mineral(),rand()*.25);
   add('rock',i*1.2-14,3,4+sign*21,6,13+rand()*10,5,mineral());
   const x=sign*(9.4+rand());
   add('rock',x,-.56,z,2,1+rand()*2,2,mineral());
   if(i%3===0)for(let j=-1;j<=1;j++)
    add('ray',x+j*.35,.42,z,.42,1+rand()*2,.48,j?aqua:'#dafdff',-.35*j);
  }
 }
 add('slab',0,10,4,32,1,48,'#172239');
 for(let i=0;i<200;i++){
  const x=rand()*26-13,z=rand()*40-16;
  add('spire',x,8.6,z,1.2+rand()*3,2+rand()*5,2,mineral(),Math.PI);
  add('ray',x,5.7+rand()*2,z,.048,.14,.048,aqua);
 }
 for(const {x,z,r} of CAVERN_COLUMNS){
  add('pillar',x,4,z,r*2,9,r*2,mineral());
  for(const y of [.4,4.8,6.8])add('rock',x,y,z,r*2,2,r*2,mineral());
  for(const y of [1.4,1.58])add('pillar',x,y,z,r*2,.05,r*2,'#54e5db');
 }
 const seals:T.Mesh<T.OctahedronGeometry,T.MeshBasicMaterial>[]=[];
 for(const [x,z,color] of [[-4,4,aqua],[4,4,orchid],[0,-8,amber],[0,17,amber]] as const){
  add('pillar',x,.016,z,2.7,.04,2.7,'#293d57');
  add('halo',x,.05,z,2.45,2.45,1,color,0,Math.PI/2);
  add('halo',x,.06,z,1.75,1.75,1,color,0,Math.PI/2);
  // Hover above head height; the engraved floor remains fully walkable.
  if(z!==17){
   const seal=new T.Mesh(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({color}));
   seal.scale.set(.58,1.2,.58);seal.position.set(x,s.y+3.1,z);scene.add(seal);seals.push(seal);
   add('halo',x,3.1,z,1.6,1.6,1,color);
  }
  if(!x){
   for(let k=-4;k<=4;k++){
    const a=k*Math.PI/8;
    add('rock',3.8*Math.sin(a),1.8+3.5*Math.cos(a),z===17?21:-13.6,2.3,2.55,1.4,mineral(),-a);
    add('ray',3.5*Math.sin(a),1.8+3.2*Math.cos(a),z===17?20.2:-12.8,.26,.58,.32,color,-a);
   }
  }
 }
 for(let i=0;i<18;i++)for(const sign of [-1,1]){
  const z=13-i*1.12,x=sign*Math.max(0,4-Math.abs(z-4)*.45);
  add('ray',x,.03,z,.16,.04,.35,sign===1?orchid:aqua);
 }
 for(const [shape,parts] of batches){
  const mesh=new T.InstancedMesh(shapes[shape],shape==='ray'||shape==='halo'?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true}),parts.length);
  parts.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});scene.add(mesh);
 }
 const pool=new T.Mesh(new T.PlaneGeometry(30,44),new T.MeshStandardMaterial({color:'#08738c',emissive:'#044657'}));
 pool.rotation.x=-Math.PI/2;pool.position.set(0,.87,4);
 const light=new T.DirectionalLight('#e1edff',1.4);light.position.set(3,7,5);
 const glow=new T.PointLight('#ffc16b',34,12);glow.position.set(0,4,-9);
 scene.add(pool,light,glow,new T.HemisphereLight('#c6ecff','#288f95',1.55));
 scene.background=new T.Color('#112846');scene.fog=new T.Fog('#173951',8,38);
 return {setCaveStage(stage:number){
   for(let i=0;i<2;i++){
    const lit=stage===4||Boolean(stage&(1<<i));
    seals[i].rotation.z=lit?Math.PI/2:0;
    seals[i].material.color.set(lit?'#f7ffe8':i===0?aqua:orchid);
   }
   seals[2].visible=stage<4;
   seals[2].material.color.set(stage>=3?amber:'#514867');
   glow.intensity=stage===3?54:12;
  },setSluiceFlow(_flow:SluiceFlow){/* Underground tide is independent. */},
  update(state:FantasiaSky,reducedMotion:boolean){
   pool.position.y=.87+(reducedMotion?0:.045*Math.sin(state.minute*.23));
  }};
}
