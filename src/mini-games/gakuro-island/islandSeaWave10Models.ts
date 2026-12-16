import * as T from 'three';
import type {SeaWave10Id} from './seaCatalog';

type P=readonly [number,number,number];
const tau=2*Math.PI;
/** Original textured-by-geometry miniatures shared by the bag and aquarium. */
export function buildSeaWave10Specimen(id:SeaWave10Id,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),wings:T.Group[]=[],fronds:T.Group[]=[];
 const mesh=(g:T.BufferGeometry,c:string,p:P,s:P=[1,1,1])=>{const m=new T.Mesh(g,paint(c));m.position.set(...p);m.scale.set(...s);root.add(m);return m;};
 let round:T.BufferGeometry|undefined;
 const ball=(c:string,p:P,s:P)=>mesh(round??=own(new T.SphereGeometry(1,10,7)),c,p,s);
 const curve=(c:string,r:number,points:readonly P[],segments=Math.max(6,points.length*2))=>
  mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),segments,r,5,false)),c,[0,0,0]);
 // Flexible blade geometry with a wavering margin and a raised central rib.
 const blade=(points:readonly P[],b:(t:number)=>number,c:string,ink:string)=>{
  const guide=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x))),pos:number[]=[],ind:number[]=[];
  for(let i=0;i<=15;i++){
   const t=i/15,P=guide.getPoint(t),V=guide.getTangent(t);
   const u=new T.Vector3(0,V.z,-V.y).normalize();
   for(const side of [-1,0,1]){
    const w=side*b(t),p=P.clone().addScaledVector(u,w);p.x+=side?Math.sin(i*1.79)*.009*t:0;
    pos.push(p.x,p.y,p.z);
   }
  }
  for(let i=0;i<15;i++)for(let j=0;j<2;j++){const a=i*3+j;ind.push(a,a+1,a+3,a+1,a+4,a+3,a,a+3,a+1,a+1,a+3,a+4);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);const both=g.toNonIndexed();g.dispose();both.computeVertexNormals();
  mesh(own(both),c,[0,0,0]);curve(ink,.0028,points);
 };
 switch(id){
  case 'islandCowrie':{
   ball('#f0caa6',[0,.043,0],[.127,.054,.069]);ball(color,[0,.068,0],[.129,.076,.073]);
   for(let i=0;i<16;i++){
    const a=i*2.39996,y=.033+(i%5)*.016,x=.102*Math.cos(a),z=.052*Math.sin(a);
    ball(i%3===0?'#f1c39d':'#744a56',[x,y+.033,z],[.009,.015,.008]);
   }
   curve('#513745',.009,[[-.102,.022,.034],[-.056,.013,.056],[.032,.012,.058],[.1,.022,.033]]);
   for(let i=0;i<11;i++){const x=-.085+.017*i;ball('#e6bb94',[x,.018,.064-.06*Math.abs(x)],[.006,.009,.007]);}
   break;
  }
  case 'islandPeanutWorm':{
   const line: P[]=[[-.123,.033,-.045],[-.07,.054,-.066],[.015,.063,-.046],[.087,.051,.002],[.093,.041,.060],[.054,.038,.078]];
   curve(color,.043,line,24);
   curve('#c4a28b',.020,[[.09,.044,.047],[.068,.048,.074],[.025,.062,.094],[-.012,.068,.096]]);
   for(let i=0;i<8;i++){
    const t=i/7,x=-.106+t*.171,y=.039+.025*Math.sin(t*Math.PI),z=-.06+.103*t*t;
    for(const side of [-1,1])ball('#774f5a',[x,y,z+side*.033],[.004,.009,.004]);
   }
   for(let i=0;i<6;i++){const a=i*tau/6;ball('#dfb6a0',[-.028,.068+Math.sin(a)*.012,.095+Math.cos(a)*.013],[.005,.004,.004]);}
   break;
  }
  case 'islandSlipperLobster':{
   ball(color,[-.045,.067,0],[.107,.039,.061]);
   for(let j=0;j<5;j++)ball(j%2?'#865660':color,[.027+j*.024,.053,0],[.030,.026,.063-j*.009]);
   for(const side of [-1,1]){
    const paddle=ball('#bc8270',[-.11,.077,side*.061],[.061,.015,.038]);paddle.rotation.y=side*.23;
    ball('#4b3840',[-.101,.093,side*.040],[.01,.012,.01]);
    for(let j=0;j<5;j++)curve('#93545f',.005,[[-.089+j*.029,.055,side*.05],[-.060+j*.026,.026,side*.095],[-.046+j*.026,.014,side*.106]]);
    ball('#c5917c',[.140,.052,side*.019],[.033,.014,.031]).rotation.y=side*.54;
   }
   break;
  }
  case 'islandSeaFirefly':{
   ball('#5d8fa0',[0,.062,0],[.109,.057,.054]);
   for(const side of [-1,1]){
    const half=ball(color,[0,.071,side*.028],[.112,.057,.037]);half.rotation.y=side*.04;
    curve('#bfecbb',.006,[[-.091,.089,side*.030],[0,.129,side*.031],[.082,.092,side*.033]]);
    curve('#648592',.004,[[-.082,.076,side*.031],[-.135,.084,side*.051],[-.161,.049,side*.063]]);
    for(let i=0;i<3;i++){const j=.008-i*.029;curve('#68a1a2',.0035,[[j,.033,side*.039],[j-.01,.016,side*.074],[j-.023,.018,side*.081]]);}
   }
   ball('#264657',[-.083,.083,0],[.014,.014,.015]);
   break;
  }
  case 'islandWakame':{
   ball('#72674b',[0,.023,0],[.064,.023,.056]);
   for(const [n,side] of [[0,-1],[1,1],[2,-1]]){
    const x=side*(.078+n*.026),h=.218+n*.047;
    blade([[0,.04,0],[x*.54,h*.39,side*.038],[x*.86,h*.76,side*.058],[x,h,side*.069]],
     t=>.008+(.04+.012*Math.sin(t*7*Math.PI))*Math.sin(t*Math.PI),n%2?'#9c934b':color,'#565a31');
   }
   break;
  }
  case 'islandEelgrass':{
   ball('#927e5a',[0,.018,0],[.078,.025,.068]);
   for(let j=0;j<8;j++){
    const a=j*tau/8,c=Math.cos(a),s=Math.sin(a),h=.176+(j%4)*.045;
    blade([[.02*c,.025,.018*s],[.039*c,h*.53,.040*s],[.075*c,h*.87,.061*s],[.116*c,h,.086*s]],
     t=>.004+.0064*Math.sin(t*Math.PI),j%2?'#96ad67':color,'#56684a');
   }
   curve('#456944',.006,[[0,.03,.01],[-.014,.13,.035],[-.032,.241,.049]]);
   for(let j=0;j<5;j++)ball('#afa963',[-.026,.153+j*.016,.044],[.010,.015,.009]);
   break;
  }
  case 'islandNautilus':{
   ball(color,[-.033,.113,0],[.103,.106,.059]);ball('#ecceb0',[.021,.14,0],[.078,.083,.057]);
   // Visible shell stripe ridges and the central coil show from both sides.
   for(const sign of [-1,1]){
    const spiral:P[]=[];for(let i=0;i<=28;i++){
     const t=i/28,a=t*1.77*tau,r=.008+.074*t;
     spiral.push([-.025+r*Math.cos(a),.118+r*Math.sin(a),sign*(.054-.008*t)]);
    }
    curve('#be7a67',.006,spiral,34);
    for(let i=0;i<8;i++){
     const a=i*.59+.46,c=Math.cos(a),s=Math.sin(a);
     curve('#a8625d',.004,[[-.036+.072*c,.12+.072*s,sign*.046],[-.036+.089*c,.122+.090*s,sign*.038],[-.036+.103*c,.12+.105*s,sign*.02]]);
    }
   }
   ball('#76576a',[.075,.072,0],[.042,.044,.052]);
   for(let j=0;j<8;j++){
    const z=(j-3.5)*.013;
    curve(j%2?'#b88d82':'#e1b69f',.0045,[[.096,.079,z],[.139,.045+(j%3)*.012,z*.86],[.171-(j%3)*.014,.038,z*1.32]]);
   }
   ball('#523a4b',[.097,.098,.043],[.012,.011,.005]);
   break;
  }
  case 'islandBrittleStar':{
   ball(color,[0,.038,0],[.048,.030,.047]);ball('#cda598',[0,.060,0],[.027,.009,.025]);
   for(let j=0;j<5;j++){
    const a=j*tau/5;
    const knots:P[]=[];for(let i=0;i<8;i++){
     const t=i/7,r=.032+.118*t,b=a+.27*Math.sin(5*t+j);
     knots.push([r*Math.cos(b),.039-.025*t+.004*Math.sin(t*11),r*Math.sin(b)]);
    }
    curve(j%2?'#8e657c':color,.008,knots);
    for(let i=1;i<knots.length-1;i++){const [x,y,z]=knots[i];ball('#d0ad9c',[x,y+.006,z],[.004,.003,.004]);}
   }
   break;
  }
 }
 root.scale.setScalar(.67);
 return {root,wings,fronds,tail:undefined};
}
