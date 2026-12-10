import * as T from 'three';
import type {SeaWave9Id} from './seaCatalog';

type P=readonly [number,number,number];
const tau=Math.PI*2;
/** Original stylized specimens: common model for gallery, notebook and bag. */
export function buildSeaWave9Specimen(id:SeaWave9Id,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),wings:T.Group[]=[],fronds:T.Group[]=[];
 const mesh=(g:T.BufferGeometry,c:string,p:P,s:P=[1,1,1])=>{
  const item=new T.Mesh(g,paint(c));item.position.set(...p);item.scale.set(...s);root.add(item);return item;
 };
 let round:T.BufferGeometry|undefined;
 const ball=(c:string,p:P,s:P)=>mesh(round??=own(new T.SphereGeometry(1,10,7)),c,p,s);
 const curve=(c:string,r:number,points:readonly P[])=>mesh(own(new T.TubeGeometry(
  new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(5,points.length*2),r,5,false)),c,[0,0,0]);
 switch(id){
  case 'islandTurbanShell':{
   // A curved spiral ridge meets a raised circular mouth rim and spines.
   const spiral: P[]=[];
   for(let i=0;i<=35;i++){
    const v=i/35,a=v*tau*2.7,r=.023+.073*v;
    spiral.push([r*Math.cos(a),.16-.101*v,r*Math.sin(a)]);
   }
   mesh(own(new T.LatheGeometry([[.084,.018],[.105,.058],[.078,.103],[.045,.149],[.023,.182],[0,.197]].map(([r,y])=>new T.Vector2(r,y)),14)),color,[0,0,0],[1,1,.86]);
   curve('#53685c',.012,spiral);
   for(let i=0;i<10;i++){
    const a=i*tau/10;
    const spike=mesh(own(new T.ConeGeometry(.015,.061,6)),i%2?color:'#9e9b79',[Math.cos(a)*.094,.063,Math.sin(a)*.082]);
    spike.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(a),.36,Math.sin(a)).normalize());
   }
   const lip=mesh(own(new T.TorusGeometry(.045,.009,7,20)),'#e3c698',[.029,.052,.082],[1,1.12,1]);lip.rotation.x=-.47;
   ball('#3e4c47',[.029,.052,.079],[.040,.047,.010]);
   break;
  }
  case 'islandPaddleCrab':{
   ball(color,[0,.064,0],[.096,.054,.066]);ball('#e4ad88',[0,.05,.032],[.086,.027,.044]);
   for(const side of [-1,1]){
    ball('#352e34',[side*.036,.098,.053],[.012,.013,.010]);
    curve(color,.012,[[side*.056,.079,.041],[side*.11,.055,.076],[side*.132,.043,.091]]);
    ball('#d89670',[side*.134,.049,.094],[.029,.022,.025]).rotation.y=side*.24;
    for(const z of [.102,.119])curve('#a75947',.006,[[side*.141,.049,.090],[side*.153,.052,z],[side*.141,.046,z+.011]]);
    for(let i=0;i<4;i++){
     const z=.023-i*.032, x=.131+i*.005;
     curve('#a56052',i===3?.010:.007,[[side*.064,.062,z],[side*(x-.024),.036,z-.010],[side*x,.016,z-.036]]);
     if(i===3)ball('#d8aa73',[side*(x+.001),.02,z-.039],[.023,.007,.029]).rotation.y=-side*.36;
    }
   }
   break;
  }
  case 'islandSeaHare':{
   ball(color,[0,.065,0],[.12,.055,.057]);ball('#96776c',[.064,.075,.012],[.059,.048,.051]);
   for(const side of [-1,1]){
    // Broad folded flaps run along the back, unlike the dorid's tuft.
    const f=ball('#6a5055',[-.03,.108,side*.035],[.093,.027,.029]);f.rotation.x=side*.79;f.rotation.z=-.18;
    curve('#a5897e',.009,[[.089,.092,side*.024],[.105,.138,side*.034],[.097,.161,side*.045]]);
    ball('#4a373f',[.115,.081,side*.035],[.007,.006,.005]);
    for(let i=0;i<4;i++)ball('#b59582',[-.09+i*.034,.082,side*(.049+(i%2)*.004)],[.009,.005,.004]);
   }
   break;
  }
  case 'islandGiantIsopod':{
   ball('#655f5b',[0,.032,0],[.132,.027,.066]);
   for(let i=0;i<9;i++){
    const x=-.113+i*.028,width=.043+.036*Math.sin((i+.65)*Math.PI/10),ink=i%2?color:'#b6a99c';
    ball(ink,[x,.052,0],[.026,.036,width]);
    for(const side of [-1,1]){
     if(i<7)curve('#6d6564',.005,[[x,.024,side*.048],[x+.008,.017,side*width],[x+.019,.008,side*(width+.012)]]);
     if(i===8){
      ball('#332d38',[x+.015,.057,side*.042],[.012,.014,.010]);
      curve('#8d7c79',.004,[[x+.016,.058,side*.036],[x+.046,.035,side*.071],[x+.065,.024,side*.086]]);
     }
     if(i===0)ball('#82736e',[x-.016,.027,side*.024],[.031,.016,.025]).rotation.y=side*.42;
    }
   }
   break;
  }
  case 'islandFeatherStar':{
   ball('#716150',[0,.019,0],[.071,.029,.061]);ball('#8e5744',[0,.108,0],[.027,.030,.027]);
   // Five pairs of finely branched feather-like arms, not one flat fan.
   for(let arm=0;arm<10;arm++){
    const a=arm*tau/10, h=.198+.028*Math.sin(arm*1.3);
    const at=(t:number,side=0):P=>{const r=.012+t*.125,b=a+t*.51;return [r*Math.cos(b)-side*Math.sin(b),.102+t*h-.064*t*t,r*Math.sin(b)+side*Math.cos(b)]};
    curve(arm%2?color:'#a75542',.005,Array.from({length:6},(_,i)=>at(i/5)));
    for(let i=1;i<5;i++)for(const side of [-1,1]){
     const t=i*.168, d=side*.036*Math.sin(t*Math.PI);
     const mid=at(t+.08,d*.59),end=at(t+.13,d);
     curve('#dc966c',.0029,[at(t),[mid[0],mid[1]+.008,mid[2]],[end[0],end[1]+.017,end[2]]]);
    }
   }
   break;
  }
  case 'islandSeaPen':{
   // The smooth stalk meets a club-shaped colony with individual polyps.
   ball('#706257',[0,.026,0],[.074,.020,.052]);ball('#b27b73',[0,.060,0],[.030,.058,.029]);
   ball(color,[0,.147,0],[.060,.098,.054]);
   for(let i=0;i<34;i++){
    const u=.093+i*.019,a=i*2.39996,c=Math.cos(a),s=Math.sin(a);
    const r=Math.sqrt(1-(u-.5)**2*4),x=.060*r*c,y=.068+.165*u,z=.054*r*s;
    ball(i%4===0?'#f5cfaf':'#dda99b',[x,y,z],[.008,.008,.008]);
    if(i%3===0)for(let k=0;k<4;k++){
     const v=k*tau/4;ball('#f1c3a6',[x+.005*Math.cos(v),y+.007,z+.005*Math.sin(v)],[.003,.002,.003]);
    }
   }
   break;
  }
 }
 // Leave physical space between 25 cm gallery pedestals; previews frame the same scaled meshes.
 root.scale.setScalar(.69);
 return {root,wings,tail:undefined,fronds};
}
