import * as T from 'three';
import type {Wave8FishId} from './fishCatalog';

// Original tank meshes. +X is forward, as in the earlier original fish; the
// independent observation viewer already maps this direction to its cameras.
export function buildWave8Fish(id:Wave8FishId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),sphere=own(new T.SphereGeometry(1,10,7)),v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const mesh=(geo:T.BufferGeometry,c:string,p:T.Vector3,scale:T.Vector3,g:T.Object3D=root)=>{
  const m=new T.Mesh(geo,paint(c));m.position.copy(p);m.scale.copy(scale);g.add(m);return m;
 };
 const blob=(c:string,x:number,y:number,z:number,a:number,b:number,d:number)=>mesh(sphere,c,v(x,y,z),v(a,b,d));
 const extrusion=(c:string,pts:readonly (readonly [number,number])[],g:T.Object3D=root)=>{
  const p=new T.Shape();pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();
  return mesh(own(new T.ExtrudeGeometry(p,{depth:.003,bevelThickness:.0015,bevelSize:.0015,bevelSegments:1,steps:1,curveSegments:3})),c,v(0,0,0),v(1,1,1),g);
 };
 const tube=(c:string,pts:T.Vector3[],r:number)=>{
  return mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,r,5,false)),c,v(0,0,0),v(1,1,1));
 };
 const eyes=(x:number,y:number,w:number)=>{for(const s of [-1,1]){
  blob('#e4bf79',x,y,s*w,.015,.016,.008);
  blob('#28343a',x+.003,y+.002,s*(w+.006),.008,.009,.004);
 }};
 let tail:T.Group|undefined;
 const addTail=(x:number,c:string,fin:readonly (readonly [number,number])[])=>{
  tail=new T.Group();tail.position.x=x;root.add(tail);extrusion(c,fin,tail);
 };
 switch(id){
  case 'islandOyanirami':
   blob(color,-.004,.006,0,.125,.083,.041);
   blob('#bc9f7b',.043,-.026,0,.091,.048,.038);
   blob('#8b7055',.1,.003,0,.045,.047,.036);eyes(.106,.022,.03);
   for(const s of [-1,1]){
    blob('#cfa36c',.055,.004,s*.039,.027,.032,.009);
    blob('#4e4137',.055,.004,s*.046,.018,.022,.005);
    for(let n=0;n<4;n++)blob('#846a50',-.020-.023*n,.005,s*(.037-.003*n),.008,.045-n*.004,.005).rotation.z=.18;
   }
   extrusion('#766248',[[.053,.065],[.035,.114],[.017,.083],[.002,.126],[-.017,.082],[-.039,.114],[-.060,.078],[-.079,.090],[-.099,.052]]);
   addTail(-.113,'#8d7860',[[.020,0],[-.065,.051],[-.080,.028],[-.080,-.029],[-.061,-.055],[-.025,-.022]]);
   break;
  case 'islandSnakehead':
   blob(color,-.031,0,0,.155,.049,.052);
   blob('#72764e',.108,.001,0,.082,.042,.061);
   blob('#c0ac70',.122,-.026,0,.072,.024,.054);eyes(.133,.025,.050);
   for(const s of [-1,1])for(let n=0;n<5;n++)blob('#5f6346',.047-.032*n,.008+.006*(n%2),s*(.049-.004*n),.017,.025,.005).rotation.z=.39;
   extrusion('#69734d',[[.053,.034],[.021,.079],[-.077,.073],[-.138,.045],[-.159,.022]]);
   extrusion('#9c9862',[[.020,-.035],[-.036,-.065],[-.111,-.055],[-.151,-.023]]);
   addTail(-.156,'#737952',[[.024,0],[-.063,.057],[-.085,.034],[-.090,-.024],[-.054,-.055],[-.020,-.020]]);
   break;
  case 'islandFreshwaterGoby':
   blob(color,-.029,-.001,0,.121,.037,.044);
   blob('#a1896b',.089,.007,0,.060,.045,.051);
   blob('#c0ab85',.068,-.018,0,.071,.022,.043);eyes(.103,.045,.036);
   blob('#a38b71',.038,-.033,0,.045,.010,.040);
   extrusion('#9a805e',[[.045,.026],[.006,.089],[-.019,.077],[-.038,.027]]);
   extrusion('#7c6c58',[[-.046,.026],[-.063,.060],[-.104,.048],[-.126,.017]]);
   for(const s of [-1,1]){
    const g=new T.Group();g.position.set(.040,-.003,s*.028);g.rotation.x=s*1.23;root.add(g);
    extrusion('#aa8d6a',[[.015,0],[-.013,.064],[-.056,.069],[-.061,.036],[-.023,-.002]],g);
    for(let n=0;n<4;n++)blob('#78614d',-.012-.026*n,.018-.007*(n%2),s*(.041-.005*n),.011,.010,.003);
   }
   addTail(-.123,'#857561',[[.016,0],[-.067,.038],[-.075,.014],[-.070,-.029],[-.055,-.043],[-.019,-.018]]);
   break;
  case 'islandBrookLamprey':{
   const spine=new T.CatmullRomCurve3([v(-.218,-.016,.034),v(-.151,.004,-.014),v(-.073,.013,-.029),v(.008,.010,.020),v(.098,.006,.009),v(.183,.006,0)]);
   const g=own(new T.TubeGeometry(spine,16,.030,8,false)),p=g.getAttribute('position');
   for(let i=0;i<=16;i++){
    const q=spine.getPointAt(i/16),size=.20+.80*i/16;
    for(let j=0;j<=8;j++){const k=i*9+j;p.setXYZ(k,p.getX(k),q.y+(p.getY(k)-q.y)*size,q.z+(p.getZ(k)-q.z)*size);}
   }
   g.computeVertexNormals();mesh(g,color,v(0,0,0),v(1,1,1));
   blob('#59493c',.187,-.003,0,.015,.029,.027);
   const ring=mesh(own(new T.TorusGeometry(.025,.007,6,14)), '#bd946e',v(.197,-.003,0),v(1,1,1));ring.rotation.y=Math.PI/2;
   for(const s of [-1,1]){
    blob('#333e3c',.161,.028,s*.019,.007,.007,.005);
    for(let k=0;k<7;k++)blob('#5c5145',.128-.010*k,.007,s*(.025-.001*k),.0035,.004,.003);
   }
   extrusion('#98765d',[[-.046,.024],[-.082,.075],[-.119,.035],[-.144,.017]]);
   extrusion('#a78062',[[-.141,.016],[-.182,.053],[-.221,.019],[-.213,-.025],[-.169,-.011]]);
   break;
  }
  case 'islandButterflyfish':
   blob(color,-.004,.001,0,.107,.099,.034);
   blob('#f0cc73',.069,-.014,0,.049,.071,.032);
   blob('#cfaa63',.113,-.026,0,.035,.020,.021).rotation.z=-.21;
   for(const s of [-1,1]){
    blob('#5b514a',.078,.011,s*.027,.017,.063,.009).rotation.z=-.2;
    blob('#f4de9e',.090,.032,s*.035,.011,.011,.004);
    blob('#353737',.091,.033,s*.038,.006,.007,.003);
    for(const x of [-.062,-.033])tube('#987a55',[v(x+.036,-.049,s*.023),v(x+.006,.009,s*.034),v(x-.026,.067,s*.024)],.0035);
   }
   extrusion('#b48c4a',[[.048,.068],[.018,.119],[-.036,.131],[-.091,.081],[-.101,.039]]);
   extrusion('#cca552',[[.041,-.068],[-.014,-.113],[-.069,-.099],[-.103,-.039]]);
   addTail(-.101,'#b58f4e',[[.017,0],[-.061,.053],[-.052,.012],[-.069,-.044],[-.023,-.019]]);
   break;
  case 'islandLionfish':{
   blob(color,-.013,-.004,0,.115,.058,.045);
   blob('#c77961',.076,.008,0,.063,.050,.047);eyes(.095,.025,.042);
   for(const s of [-1,1]){
    for(let i=0;i<4;i++)blob('#f0c49e',.052-.033*i,.001,s*(.047-.005*Math.max(0,i-2)),.007,.043,.006).rotation.z=.33;
    const fan=new T.Group();fan.position.set(.038,-.002,s*.031);fan.rotation.x=s*1.12;root.add(fan);
    extrusion('#c28265',[[.008,0],[-.023,.117],[-.069,.158],[-.105,.140],[-.126,.093],[-.095,.039],[-.047,.006]],fan);
    extrusion('#edbd94',[[.002,.004],[-.032,.102],[-.071,.133],[-.110,.100],[-.092,.070],[-.046,.022]],fan);
    for(let i=0;i<3;i++)tube('#974b45',[v(.034,.005,s*.040),v(-.007-.024*i,.022,s*.095),v(-.029-.031*i,.036,s*(.158-.015*i))],.0032);
   }
   for(let i=0;i<6;i++){const x=.054-i*.024;extrusion('#b46c55',[[x+.009,.042],[x-.010,.144-i*.006],[x-.009,.080],[x-.020,.037]]);}
   addTail(-.098,'#b87963',[[.022,0],[-.062,.048],[-.089,.020],[-.089,-.022],[-.060,-.042],[-.016,-.014]]);
   break;
  }
  case 'islandFrogfish':
   blob(color,-.012,.010,0,.096,.092,.070);
   blob('#b59b60',.056,.023,0,.068,.072,.060);
   blob('#816b4f',.103,-.016,0,.036,.027,.046);eyes(.081,.052,.053);
   for(const s of [-1,1]){
    tube('#7f774e',[v(.031,-.024,s*.05),v(.054,-.057,s*.067),v(.086,-.074,s*.086)],.014);
    blob('#8e8456',.080,-.080,s*.083,.034,.013,.028);
    for(let n=0;n<4;n++)blob('#92905d',-.048+n*.035,-.008+(n%2)*.038,s*.061,.013,.016,.008);
   }
   tube('#7d684b',[v(.077,.078,0),v(.087,.123,0),v(.130,.115,0)],.005);
   blob('#dbb376',.140,.111,0,.013,.009,.010);
   extrusion('#a59461',[[-.016,.079],[-.050,.119],[-.091,.074],[-.095,.042]]);
   addTail(-.087,'#a69564',[[.018,0],[-.066,.040],[-.078,.017],[-.078,-.020],[-.057,-.044],[-.013,-.013]]);
   break;
  case 'islandSawfish':{
   const plan=new T.Group();plan.rotation.x=-Math.PI/2;root.add(plan);
   extrusion(color,[[.101,0],[.071,.043],[.029,.107],[-.026,.142],[-.087,.087],[-.151,.038],[-.151,-.038],[-.087,-.087],[-.026,-.142],[.029,-.107],[.071,-.043]],plan);
   blob('#a18f76',-.017,.004,0,.139,.027,.047);
   blob('#aa987d',.156,-.003,0,.109,.013,.023);
   for(const s of [-1,1])for(let i=0;i<7;i++){
    const x=.093+i*.022;
    tube('#cfc2a8',[v(x,.000,s*.019),v(x+.003,0,s*.031),v(x+.001,-.001,s*.041)],.0028);
   }
   for(const s of [-1,1]){blob('#b7a17e',.067,.021,s*.021,.014,.010,.009);blob('#414749',.069,.028,s*.022,.007,.005,.006);}
   extrusion('#877b66',[[-.073,.010],[-.091,.064],[-.134,.026],[-.154,.006]]);
   addTail(-.137,'#8c8069',[[.017,0],[-.105,.042],[-.088,.008],[-.113,-.029],[-.034,-.011]]);
   break;
  }
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
