import * as T from 'three';
import type {DinosaurId} from './museumDinosaurData';

type P=readonly [number,number,number];
const dimensions:Record<DinosaurId,{spine:P[];skull:P;hip:number;shoulder:number;rise:number}>={
 trike:{spine:[[-1.62,.88,0],[-.96,1.16,0],[-.2,1.24,0],[.55,1.12,0],[.93,1.08,0]],skull:[1.23,1.02,0],hip:-.58,shoulder:.42,rise:.9},
 stego:{spine:[[-1.65,.95,0],[-1.06,1.22,0],[-.3,1.39,0],[.38,1.26,0],[.9,.93,0]],skull:[1.09,.78,0],hip:-.6,shoulder:.48,rise:1.05},
 rex:{spine:[[-1.83,.87,0],[-1.2,1.22,0],[-.4,1.55,0],[.31,1.63,0],[.73,1.94,0]],skull:[1.09,1.94,0],hip:-.37,shoulder:.31,rise:1.36},
 apato:{spine:[[-2.18,.97,0],[-1.48,1.13,0],[-.65,1.33,0],[.07,1.39,0],[.57,1.49,0],[1.02,1.96,0],[1.35,2.48,0],[1.57,2.63,0]],skull:[1.75,2.61,0],hip:-.65,shoulder:.34,rise:1.2},
};
/** Simplified original model, not a scan or museum likeness. +X is the head. */
export function createDinoModel(id:DinosaurId){
 const root=new T.Group(),owned:T.BufferGeometry[]=[];
 const save=(g:T.BufferGeometry)=>{owned.push(g);return g;};
 const bone=new T.MeshStandardMaterial({color:'#f0d7a1',roughness:.83});
 const high=new T.MeshStandardMaterial({color:'#fff0cc',roughness:.74});
 const shadow=new T.MeshStandardMaterial({color:'#9c754f',roughness:.86});
 const socket=new T.MeshStandardMaterial({color:'#312331',roughness:.82});
 const base=new T.MeshStandardMaterial({color:'#263a45',roughness:.65,metalness:.18});
 const sphere=save(new T.SphereGeometry(1,12,8)),tube=save(new T.CylinderGeometry(1,1,1,9));
 const cone=save(new T.ConeGeometry(1,1,9));
 const vector=(p:P)=>new T.Vector3(...p);
 const blob=(p:P,s:P,m=bone,g=sphere)=>{
  const o=new T.Mesh(g,m);o.position.copy(vector(p));o.scale.set(...s);root.add(o);return o;
 };
 const link=(a:P,b:P,r:number,m=bone,geom=tube)=>{
  const delta=vector(b).sub(vector(a)),o=blob([0,0,0],[r,delta.length(),r],m,geom);
  o.position.copy(vector(a).lerp(vector(b),.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;
 };
 const d=dimensions[id];
 blob([0,.08,0],[id==='apato'?2.2:1.86,.16,.66],base,tube);
 link([d.hip,.15,0],[d.hip,d.rise+.05,0],.026,base);
 const spline=new T.CatmullRomCurve3(d.spine.map(vector));
 const length=id==='apato'?31:24;
 for(let i=0;i<=length;i++){
  const p=spline.getPoint(i/length),weight=i<length*.41 ? .026+i*.005 : .09;
  blob([p.x,p.y,p.z],[weight*.9,weight,weight*.92],i%3===0?high:bone);
  if(i>0){const earlier=spline.getPoint((i-1)/length);link([earlier.x,earlier.y,earlier.z],[p.x,p.y,p.z],weight*.47,shadow);}
  if(i>length*.43&&i<length*.70)for(const sign of [-1,1]){
   const width=(id==='rex' ? .29 : .33)*Math.sin(Math.PI*((i/length-.37)*2.65));
   const b:P=[p.x-.04,p.y-.21,sign*width],c:P=[p.x-.09,p.y-.48,sign*width*.66],e:P=[p.x-.13,p.y-.51,sign*.028];
   link([p.x,p.y,p.z],b,.026);link(b,c,.02);link(c,e,.015,high);
  }
 }
 for(const sign of [-1,1]){
  const hip:P=[d.hip,d.rise,sign*.24],knee:P=[d.hip+.17,d.rise*.53,sign*.28],foot:P=[d.hip-.05,.19,sign*.33];
  blob(hip,[.23,.13,.14]);link(hip,knee,.075);link(knee,foot,.052);blob(knee,[.086,.078,.073]);
  for(let toe=0;toe<3;toe++)link(foot,[foot[0]+.19,.15,foot[2]+(toe-1)*.058],.022,high);
  const shoulder:P=[d.shoulder,d.rise*.83,sign*.21];
  const spineHeight=id==='apato'?1.44:id==='rex'?1.64:id==='stego'?1.19:1.14;
  const spineJoint:P=[d.shoulder-.13,spineHeight-.05,sign*.04],scapula:P=[d.shoulder+.04,spineHeight-.18,sign*.20];
  link(spineJoint,scapula,.065);link(scapula,shoulder,id==='rex' ? .042 : .069);blob(shoulder,[.077,.075,.066],bone);
  link([d.hip,spineHeight-.07,sign*.06],hip,.052);
  const elbow:P=[d.shoulder+.14,id==='rex'?d.rise*.74:d.rise*.43,sign*.29];
  const palm:P=[d.shoulder+(id==='rex' ? .29 : .08),id==='rex'?d.rise*.69:.18,sign*.32];
  link(shoulder,elbow,id==='rex' ? .033 : .056);link(elbow,palm,id==='rex' ? .027 : .044);
  for(let toe=0;toe<(id==='rex'?2:3);toe++)link(palm,[palm[0]+.115,palm[1]-.018,palm[2]+(toe-.5)*.047],.018,high);
 }
 const [x,y]=d.skull;
 if(id==='trike'){
  blob([x-.16,y+.18,0],[.14,.36,.34],bone).rotation.z=.31;
  for(let i=0;i<11;i++){const a=i*Math.PI/5;blob([x-.20,y+.18+Math.sin(a)*.30,Math.cos(a)*.30],[.064,.048,.044],high);}
  blob([x+.04,y,0],[.29,.21,.18]);
  for(const side of [-1,1]){
   blob([x+.09,y+.083,side*.154],[.057,.053,.019],socket);
   link([x+.05,y+.16,side*.13],[x+.39,y+.48,side*.19],.083,high,cone);
  }
  link([x+.26,y+.08,0],[x+.39,y+.29,0],.060,high,cone);
  blob([x+.26,y-.098,0],[.14,.08,.10],shadow);
 }else if(id==='rex'){
  blob([x,y+.1,0],[.31,.22,.20]);blob([x+.24,y+.045,0],[.22,.128,.15]);
  for(const side of [-1,1]){
   blob([x-.10,y+.12,side*.181],[.077,.073,.036],socket);
   blob([x+.30,y+.061,side*.137],[.047,.035,.015],shadow);
   link([x-.24,y-.08,side*.12],[x+.41,y-.19,side*.10],.061,bone);
   for(let i=0;i<6;i++)link([x+.40-i*.074,y-.014,side*.12],[x+.39-i*.074,y-.11+(i%2)*.020,side*.12],.026,high,cone);
  }
 }else{
  blob([x,y,0],[id==='apato' ? .175 : .169,id==='apato' ? .096 : .112,.099]);
  link([x-.05,y-.055,-.055],[x+.162,y-.071,.045],.034,high);
  for(const side of [-1,1])blob([x+.01,y+.046,side*.078],[.038,.026,.016],socket);
  if(id==='stego'){
   const plate=new T.Shape();plate.moveTo(-.15,0);plate.lineTo(-.19,.19);plate.lineTo(0,.54);plate.lineTo(.19,.37);plate.lineTo(.18,.05);plate.closePath();
   const g=save(new T.ExtrudeGeometry(plate,{depth:.038,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.01,bevelThickness:.01}));
   for(let i=0;i<9;i++){
    const p=spline.getPoint(.27+i*.061);
    const factor=.44+.64*Math.sin(i/8*Math.PI);
    blob([p.x,p.y,(i%2?1:-1)*.145],[factor,factor,1],i%2?high:bone,g);
   }
   for(const side of [-1,1])for(let i=0;i<2;i++)link([-1.46+i*.21,.97+i*.08,side*.05],[-1.60+i*.22,1.20+i*.10,side*.29],.057,high,cone);
  }
 }
 return {root,dispose(){owned.forEach(g=>g.dispose());[bone,high,shadow,socket,base].forEach(m=>m.dispose());}};
}
