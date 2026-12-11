import * as T from 'three';
import type {Wave7FishId} from './fishCatalog';

// Original low-poly exhibition sculpts. +X is forward in the moving tank;
// the existing specimen viewer maps that axis to its observation camera.
export function buildWave7Fish(id:Wave7FishId,base:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),sphere=own(new T.SphereGeometry(1,10,7)),v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const mesh=(g:T.BufferGeometry,c:string,p:T.Vector3,size:T.Vector3,parent:T.Object3D=root)=>{
  const m=new T.Mesh(g,paint(c));m.position.copy(p);m.scale.copy(size);parent.add(m);return m;
 };
 const bulk=(c:string,x:number,y:number,z:number,a:number,b:number,d:number)=>mesh(sphere,c,v(x,y,z),v(a,b,d));
 const plate=(c:string,shape:readonly (readonly [number,number])[],parent:T.Object3D=root)=>{
  const p=new T.Shape();shape.forEach(([x,y],n)=>n?p.lineTo(x,y):p.moveTo(x,y));p.closePath();
  return mesh(own(new T.ExtrudeGeometry(p,{depth:.004,bevelThickness:.0018,bevelSize:.0018,bevelSegments:1,steps:1,curveSegments:3})),c,v(0,0,0),v(1,1,1),parent);
 };
 const tube=(c:string,pts:T.Vector3[],r:number)=>mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,r,5,false)),c,v(0,0,0),v(1,1,1));
 const eyes=(x:number,y:number,width:number)=>{for(const side of [-1,1]){
  bulk('#e6b76d',x,y,side*width,.013,.014,.006);
  bulk('#273a42',x+.002,y+.001,side*(width+.005),.008,.009,.004);
 }};
 let tail:T.Group|undefined;
 const tailFin=(x:number,color:string,fin:readonly (readonly [number,number])[])=>{
  tail=new T.Group();tail.position.x=x;root.add(tail);plate(color,fin,tail);
 };
 switch(id){
  case 'islandBarbel':
   bulk(base,-.011,.002,0,.154,.044,.048);
   bulk('#786f55',.095,-.006,0,.081,.035,.039).rotation.z=-.18;
   bulk('#d5bd8b',.006,-.026,0,.123,.026,.045);eyes(.126,.004,.032);
   for(const side of [-1,1]){
    tube('#655640',[v(.14,-.018,side*.025),v(.13,-.035,side*.051),v(.109,-.040,side*.065)],.0028);
    for(let n=0;n<5;n++)bulk('#858266',-.075+n*.028,.006,side*(.041+.004*(n%2)),.014,.010,.006);
   }
   plate('#6c7059',[[.040,.033],[.008,.088],[-.048,.061],[-.086,.027]]);
   tailFin(-.132,'#757961',[[.021,.002],[-.036,.019],[-.073,.066],[-.050,0],[-.083,-.054],[-.018,-.019]]);
   break;
  case 'islandBitterling':
   bulk(base,-.008,.004,0,.115,.081,.030);
   bulk('#e3a5a2',.016,-.036,0,.089,.046,.030);eyes(.081,.024,.025);
   for(const side of [-1,1])bulk('#507997',-.034,.009,side*.027,.061,.009,.006).rotation.z=-.12;
   plate('#6c9b9f',[[.050,.066],[-.016,.103],[-.078,.076],[-.095,.039]]);
   plate('#ac6c80',[[.044,-.062],[-.020,-.106],[-.095,-.041]]);
   tailFin(-.098,'#7ea8a6',[[.025,0],[-.069,.048],[-.057,.003],[-.068,-.052],[-.019,-.021]]);
   break;
  case 'islandStickleback':
   bulk(base,-.007,0,0,.124,.038,.037);
   bulk('#d39c69',.066,-.017,0,.046,.024,.031);eyes(.086,.013,.029);
   for(let n=0;n<3;n++){
    const x=.041-.043*n;
    plate('#4d695e',[[x+.013,.031],[x+.008,.079-n*.009],[x-.009,.039],[x-.022,.028]]);
   }
   plate('#839d84',[[-.059,.026],[-.095,.072],[-.121,.018]]);
   for(const side of [-1,1])tube('#5f7060',[v(.031,-.015,side*.029),v(-.001,-.039,side*.047),v(-.029,-.060,side*.053)],.0034);
   tailFin(-.109,'#778971',[[.023,0],[-.061,.029],[-.084,.020],[-.088,-.015],[-.063,-.033],[-.023,-.018]]);
   break;
  case 'islandRiverSculpin':
   bulk(base,-.042,-.004,0,.136,.043,.047);
   bulk('#877a61',.087,-.002,0,.086,.048,.078);
   bulk('#c0a681',.111,-.032,0,.063,.025,.071);eyes(.108,.027,.062);
   for(const side of [-1,1]){
    const g=new T.Group();g.position.set(.041,-.007,side*.045);g.rotation.x=side*1.22;root.add(g);
    plate('#927d63',[[.039,0],[.012,.077],[-.037,.104],[-.088,.088],[-.094,.038],[-.014,0]],g);
    for(let k=0;k<3;k++)tube('#635846',[v(.034,-.006,side*.043),v(-.006-.016*k,.011,side*.104),v(-.015-.022*k,.016,side*(.136-.010*k))],.0025);
   }
   plate('#756955',[[.010,.016],[-.014,.077],[-.055,.083],[-.085,.058],[-.117,.021]]);
   tailFin(-.135,'#857761',[[.023,0],[-.063,.042],[-.087,.031],[-.091,-.022],[-.067,-.042],[-.026,-.021]]);
   break;
  case 'islandStripedBeakfish':{
   bulk(base,-.012,0,0,.131,.112,.044);
   bulk('#d3c9ac',.087,-.011,0,.052,.067,.037);eyes(.089,.040,.034);
   bulk('#575953',.138,-.020,0,.021,.017,.023);
   // Draw bands on an elliptical body, not on a floating flat decal plane.
   for(const side of [-1,1])for(let n=0;n<5;n++){
    const x=-.091+n*.041;
    const pts=Array.from({length:5},(_,i)=>{
     const y=(i-2)*.029,fx=x+(i-2)*.004,z=.044*Math.sqrt(Math.max(.05,1-((fx+.012)/.132)**2-(y/.113)**2));
     return v(fx,y,side*(z+.001));
    });
    tube('#4c5253',pts,.004);
   }
   plate('#7c8486',[[.068,.067],[.022,.141],[-.057,.129],[-.109,.063]]);
   plate('#858687',[[.032,-.074],[-.021,-.125],[-.086,-.104],[-.112,-.057]]);
   tailFin(-.119,'#666e76',[[.019,0],[-.072,.065],[-.050,.006],[-.075,-.054],[-.019,-.020]]);
   break;
  }
  case 'islandBarracuda':
   bulk(base,-.028,.002,0,.172,.041,.035);
   bulk('#a0a7a0',.126,.002,0,.077,.032,.029).rotation.z=.08;
   bulk('#d0cbb4',.119,-.020,0,.083,.017,.027).rotation.z=.01;
   bulk('#737f78',.182,-.007,0,.036,.010,.017);eyes(.135,.018,.026);
   for(const s of [-1,1])for(let n=0;n<5;n++)bulk('#657776',-.080+.030*n,.019,s*.029,.008,.015,.004).rotation.z=-.42;
   plate('#798b83',[[.027,.031],[.006,.078],[-.032,.047],[-.049,.021]]);
   plate('#81938b',[[-.076,.029],[-.103,.071],[-.142,.039],[-.153,.016]]);
   tailFin(-.161,'#6e8889',[[.021,0],[-.091,.065],[-.048,.002],[-.092,-.064],[-.015,-.025]]);
   break;
  case 'islandStingray':{
   const wings=new T.Group();wings.rotation.x=-Math.PI/2;root.add(wings);
   plate(base,[[.150,0],[.112,.060],[.025,.146],[-.054,.219],[-.095,.149],[-.145,.069],[-.112,0],[-.145,-.069],[-.095,-.149],[-.054,-.219],[.025,-.146],[.112,-.060]],wings);
   bulk('#9b8877',.023,.011,0,.137,.032,.063);
   bulk('#d4bd97',.019,-.012,0,.112,.017,.046);
   for(const side of [-1,1])for(const [x,z] of [[.029,.081],[-.037,.120],[-.083,.067]])bulk('#cec1a5',x,.008,side*z,.010,.004,.008);
   for(const s of [-1,1]){bulk('#d0a781',.068,.033,s*.026,.016,.010,.012);bulk('#42454c',.075,.040,s*.027,.008,.006,.008);}
   tube('#685d55',[v(-.090,-.002,0),v(-.166,-.003,.001),v(-.246,-.013,.026),v(-.310,-.015,.065)],.006);
   break;
  }
  case 'islandSunfish':
   bulk(base,-.012,.002,0,.137,.119,.047);
   bulk('#bac2bd',.053,-.012,0,.091,.095,.047);
   bulk('#d2d9ce',.130,-.012,0,.031,.043,.035);eyes(.098,.018,.041);
   plate('#7d9295',[[.030,.090],[-.036,.209],[-.072,.179],[-.101,.077]]);
   plate('#7a9095',[[.028,-.092],[-.058,-.196],[-.088,-.151],[-.121,-.051]]);
   tailFin(-.116,'#8b9c9d',[[.020,.013],[-.039,.088],[-.058,.060],[-.064,.005],[-.060,-.042],[-.036,-.073],[.019,-.019]]);
   break;
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
