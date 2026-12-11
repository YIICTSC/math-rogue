import type {BufferGeometry,Mesh,MeshLambertMaterial} from 'three';
import {BLOOM_PIECE_LIMIT,originalBloom} from './islandFlowerBuds';
import {FLOWER_POTS,GARDEN_COLORS,type GardenPlant} from './flowerGardenData';

type Piece=Mesh<BufferGeometry,MeshLambertMaterial>;
type Shape=(color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>Piece;
type Builder={box:Shape;orb:Shape;roll:Shape;retain:(mesh:Piece)=>void;paint:(mesh:Piece,ink:string)=>void};
export type FlowerRoomPot={plant?:GardenPlant;shrub?:{ink:string;mature:boolean};stage:'empty'|'bud'|'bloom';watered:boolean};
export function buildFlowerRoom({box,orb,roll,retain,paint}:Builder){
 const jade='#639e84', cream='#fff1d0', leaf='#6d9b56', brass='#e3a75b', soil='#735046';
 // An open-sided nursery with a glass back, timber edges and a central gated arch.
 for(let i=0;i<7;i++){
  const x=i;
  box(jade,x,.71,-.46,.062,1.45,.067);
  if(i===6)continue;
  box(i%2?'#b8dcc6':'#bee2d3',x+.5,1.13,-.506,.92,.51,.028);
  box(cream,x+.5,.875,-.467,.98,.051,.091);
 }
 box(jade,3,1.43,-.47,7.02,.084,.096);
 box('#d8bc85',3,-.032,6.66,6.98,.10,.115);
 for(const x of [.1,5.90]){
  for(const z of [2,4,6])box(jade,x,.283,z,.072,.53,.072);
  box(jade,x,.439,4.04,.055,.049,4.12);
 }
 for(const x of [2.48,3.52]){
  box(jade,x,.84,6.44,.09,1.68,.126);
  roll('#d99b79',x,.13,6.37,.315,.255,.315);
  for(const dx of [-.10,0,.10])orb(leaf,x+dx,.322,6.39,.123,.24,.115).rotation.z=-4*dx;
 }
 box(jade,3,1.68,6.44,1.14,.102,.15);
 box(cream,3,1.51,6.44,.51,.243,.087);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  orb('#cc758f',3+.075*Math.cos(a),1.515+.075*Math.sin(a),6.499,.077,.077,.036);
 }
 orb(brass,3,1.51,6.521,.074,.074,.04);
 // Watering cans and raised planting trays communicate use without a label.
 for(const [x,c] of [[.4,'#639bac'],[5.59,'#7fa477']] as const){
  box('#ac7955',x,.31,.15,.72,.59,.53);box('#daa87b',x,.623,.16,.82,.12,.65);
  roll(c,x,.79,.16,.29,.28,.25);roll(c,x,.925,.16,.35,.037,.275);
  roll(c,x+.195,.815,.16,.053,.27,.05).rotation.z=1.07;
  orb('#bed3d1',x+.305,.888,.16,.075,.077,.082);
  for(let i=0;i<8;i++){const a=i*Math.PI/7;orb(c,x-.08-.115*Math.sin(a),.80+.10*Math.cos(a),.16,.046,.053,.046);}
 }
 const track=(m:Piece)=>{retain(m);return m;};
 const pot=FLOWER_POTS.map(({x,z})=>{
  box('#a98159',x,.04,z,.76,.074,.76);
  roll('#ab6759',x,.204,z,.58,.343,.58);roll('#cb8a70',x,.365,z,.69,.121,.69);
  roll(soil,x,.435,z,.59,.023,.59);
  const stem=track(roll(leaf,x,.594,z,.057,.314,.057));
  const sprigs=[-.125,.125].map(dx=>{const s=track(orb('#7ba866',x+dx,.595,z,.223,.086,.105));s.rotation.z=dx>0?.50:-.50;return s;});
  const bud=track(orb('#90b264',x,.79,z,.164,.208,.169));
  const core=track(orb(brass,x,.864,z,.186,.131,.187));
  const blades=Array.from({length:7},(_,i)=>track(orb(cream,x,.88,z,.16,.15,.18)));
  const originalPieces=Array.from({length:BLOOM_PIECE_LIMIT},()=>track(orb(cream,x,.5,z,.01,.01,.01)));
  let lastStyle: string|undefined;
  const bushLeaves=[[-.16,.66,-.025],[.16,.66,-.025],[0,.79,0],[0,.64,.15],[0,.64,-.15]].map(([dx,y,dz],i)=>track(orb(i%2?'#53875a':'#80a965',x+dx,y,z+dz,.29,.32,.30)));
  const bushBlossoms=Array.from({length:8},(_,i)=>{
   const a=i*Math.PI/4;return track(orb(brass,x+.21*Math.cos(a),.79+.07*Math.sin(a*3),z+.21*Math.sin(a),.118,.106,.11));
  });
  const drop=track(orb('#64b9d2',x+.258,.52,z+.20,.119,.166,.113));
  const ring=Array.from({length:4},(_,i)=>{
   const side=i<2,d=i%2?.396:-.396;
   return track(box(cream,x+(side?d:0),.054,z+(side?0:d),side?.039:.766,.036,side?.766:.039));
  });
  return (data:FlowerRoomPot|undefined,selected:boolean)=>{
   const planted=Boolean(data?.plant),bloom=data?.stage==='bloom',flowerBloom=planted&&bloom,kind=data?.plant?.species;
   const shrub=data?.shrub;
   bushLeaves.forEach((m,i)=>m.visible=Boolean(shrub&&(shrub.mature||i===2)));
   bushBlossoms.forEach(m=>{m.visible=Boolean(shrub&&bloom);if(shrub)paint(m,shrub.ink);});
   stem.visible=planted;sprigs.forEach(m=>m.visible=planted);bud.visible=planted&&!bloom;core.visible=flowerBloom;
   const original=flowerBloom?originalBloom(kind):undefined;
   const style=original&&data?.plant?`${kind}:${data.plant.color}`:'';
   if(style!==lastStyle){
    originalPieces.forEach((m,i)=>{
     const part=original?.[i];m.visible=Boolean(part);
     if(!part)return;
     m.position.set(x+part.x,.446+part.y,z+part.z);
     m.scale.set(part.width,part.height,part.depth);
     m.rotation.set(part.xRot,part.yRot,part.zRot);
     paint(m,part.ink==='petal'&&data?.plant?GARDEN_COLORS[data.plant.color].ink:part.ink);
    });
    lastStyle=style;
   }
   // Use the small common stem for sprouts; the new mature plants supply complete silhouettes.
   if(original){stem.visible=false;sprigs.forEach(m=>m.visible=false);core.visible=false;}
   drop.visible=Boolean(data?.watered);ring.forEach(m=>m.visible=selected);
   const count=kind==='cosmos'?7:5, tulip=kind==='tulip';
   paint(core,kind==='viola'?'#7e587f':brass);
   blades.forEach((m,i)=>{
    const a=Math.PI*2*i/count,d=tulip?.103:.168;
    m.visible=flowerBloom&&!original&&i<count;
    m.position.set(x+Math.cos(a)*d,tulip?.962:.869,z+Math.sin(a)*d);
    m.scale.set(tulip?.146:.226,tulip?.224:.121,tulip?.16:.193);
    m.rotation.y=-a;
    if(data?.plant)paint(m,GARDEN_COLORS[data.plant.color].ink);
   });
  };
 });
 return (plots:readonly FlowerRoomPot[]|undefined,selected:number)=>pot.forEach((update,i)=>update(plots?.[i],selected===i));
}
