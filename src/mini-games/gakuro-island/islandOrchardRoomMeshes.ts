import type {BufferGeometry,Mesh,MeshLambertMaterial} from 'three';
import {FRUIT,ORCHARD_COUNTER,ORCHARD_SITES,type Fruit} from './orchardData';

type Piece=Mesh<BufferGeometry,MeshLambertMaterial>;
type Shape=(color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>Piece;
type Builder={box:Shape;orb:Shape;roll:Shape;retain:(mesh:Piece)=>void;paint:(mesh:Piece,ink:string)=>void};
export type OrchardPlot=Readonly<{fruit?:Fruit;stage:'empty'|'sapling'|'growing'|'ripe'}>;

export function buildOrchardRoom({box,orb,roll,retain,paint}:Builder){
 const wood='#947154',tan='#e8c38b',leaf='#79a757',deep='#4d804e',soil='#805c48';
 for(const x of [0,1,2,3,4,5,6]){
  box(wood,x,.26,-.43,.096,.55,.105);
  for(const y of [.22,.42])box(tan,x,.02+y,-.43,.98,.07,.055);
 }
 for(const z of [1,3,5]){
  box(wood,-.43,.25,z,.105,.52,.11);
  for(const y of [.22,.42])box(tan,-.43,y,z,.055,.072,1.63);
 }
 const {x:cx,z:cz}=ORCHARD_COUNTER;
 box(wood,cx,.32,cz,.83,.63,.79);box(tan,cx,.66,cz,.94,.13,.91);
 for(const dx of [-.37,.37])box(wood,cx+dx,.96,cz-.28,.074,.69,.073);
 for(let i=0;i<6;i++)box(i%2?'#f5d9a8':'#e89e77',cx+(i-2.5)*.16,1.31,cz-.065,.164,.075,.67).rotation.x=-.16;
 for(const dx of [-.24,.20]){
  box('#ce8c64',cx+dx,.77,cz+.06,.31,.17,.30);
  box(soil,cx+dx,.86,cz+.06,.26,.026,.24);
  for(const a of [-1,1])orb(leaf,cx+dx+a*.052,.955,cz+.055,.16,.088,.113).rotation.z=a*.35;
 }
 box('#eee0a3',3,.026,6.34,.62,.045,.18);
 const track=(m:Piece)=>(retain(m),m);
 const beds=ORCHARD_SITES.map(({x,z})=>{
  roll('#bc9262',x,.022,z,.95,.07,.89);roll(soil,x,.067,z,.83,.045,.77);
  const rim=track(roll('#f5d886',x,.008,z,.981,.025,.945));
  const stem=track(roll(wood,x,.25,z,.081,.36,.086));
  const sprigs=[-.10,.10].map((dx,i)=>{const p=track(orb(i?leaf:deep,x+dx,.42,z,.21,.105,.168));p.rotation.z=dx*4;return p;});
  const trunk=track(roll(wood,x,.46,z,.19,.78,.18));
  const crown=[[-.19,.85,-.04,.5],[.19,.90,-.055,.51],[0,1.13,-.02,.57],[.045,.84,.18,.51]].map(([dx,y,dz,w],i)=>track(orb(i%2?leaf:deep,x+dx,y,z+dz,w,w*.88,w)));
  const fruitPos=[[-.27,.86,.224],[.04,1.16,.256],[.259,.91,.236]];
  const fruit=fruitPos.map(([dx,y,dz])=>track(orb('#e35c59',x+dx,y,z+dz,.138,.146,.136)));
  const shine=fruitPos.map(([dx,y,dz])=>track(orb('#fff1d0',x+dx-.024,y+.04,z+dz+.052,.035,.038,.018)));
  return (plot:OrchardPlot|undefined,selected:boolean)=>{
   const s=plot?.stage??'empty',young=s==='sapling',mature=s==='growing'||s==='ripe',ripe=s==='ripe';
   rim.visible=selected;stem.visible=young;sprigs.forEach(o=>o.visible=young);
   trunk.visible=mature;crown.forEach(o=>o.visible=mature);
   fruit.forEach(o=>{o.visible=ripe;if(plot?.fruit)paint(o,FRUIT[plot.fruit].color);});
   shine.forEach(o=>o.visible=ripe);
  };
 });
 return (plots:readonly OrchardPlot[]|undefined,selected:number)=>beds.forEach((update,i)=>update(plots?.[i],selected===i));
}
