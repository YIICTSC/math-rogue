import * as T from 'three';
import type {OriginalFishId} from './fishCatalog';

// Local original low-poly meshes, shared by the moving exhibit and item viewer.
// x is forward, y is vertical, z is the width. Meshes do not require downloads.
export function buildOriginalFish(id:OriginalFishId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),sphere=own(new T.SphereGeometry(1,10,6));
 const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const mesh=(geo:T.BufferGeometry,c:string,p:T.Vector3,s:T.Vector3,group:T.Object3D=root)=>{
  const m=new T.Mesh(geo,paint(c));m.position.copy(p);m.scale.copy(s);group.add(m);return m;
 };
 const shape=(c:string,x:number,y:number,z:number,a:number,b:number,d:number)=>mesh(sphere,c,v(x,y,z),v(a,b,d));
 const fin=(c:string,pts:readonly (readonly [number,number])[],g:T.Object3D=root,z=0)=>{
  const path=new T.Shape();
  pts.forEach(([x,y],k)=>k?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
  return mesh(own(new T.ExtrudeGeometry(path,{depth:.003,bevelThickness:.002,bevelSize:.002,bevelSegments:1,steps:1,curveSegments:3})),c,v(0,0,z),v(1,1,1),g);
 };
 const line=(c:string,points:T.Vector3[],r:number)=>mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(points),8,r,5,false)),c,v(0,0,0),v(1,1,1));
 const eye=(x:number,y:number,w:number)=>{for(const sign of [-1,1]){
  shape('#ead3a2',x,y,sign*w,.018,.018,.009);
  shape('#273840',x+.004,y,sign*(w+.006),.010,.011,.005);
 }};
 let tail:T.Group|undefined;
 const tailFin=(x:number,c:string,height:number,notch:number,extent:number)=>{
  tail=new T.Group();tail.position.x=x;root.add(tail);
  fin(c,[[.02,0],[-extent,height],[-notch,0],[-extent,-height],[-.008,-height*.28]],tail);
 };
 switch(id){
  case 'islandYamame':
   shape(color,0,0,0,.153,.069,.048);
   shape('#665f51',-.009,.040,0,.115,.034,.034);
   shape('#ded2ac',.024,-.031,0,.111,.039,.041);eye(.112,.021,.035);
   for(const z of [-1,1])for(let k=0;k<7;k++)shape('#596a71',-.098+.030*k,.007+(k%2)*.008,z*(.039+.009*Math.sin(k*Math.PI/6)),.009,.019,.004);
   fin('#646f66',[[.057,.043],[.011,.113],[-.045,.071],[-.07,.038]]);
   fin('#78867c',[[-.083,.036],[-.108,.073],[-.123,.030]]);
   tailFin(-.132,'#687873',.057,.036,.089);
   break;
  case 'islandPaleChub':
   shape(color,-.012,0,0,.166,.049,.043);
   shape('#e5aa78',.016,-.025,0,.115,.028,.036);eye(.111,.016,.033);
   for(const z of [-1,1])for(let k=0;k<4;k++){
    shape('#378980',-.083+.039*k,.007,z*.038,.009,.031,.009).rotation.z=-.26;
   }
   fin('#408b7e',[[.048,.027],[-.011,.085],[-.073,.033]]);
   fin('#cf7e62',[[.015,-.029],[-.015,-.095],[-.107,-.069],[-.132,-.025]]);
   tailFin(-.138,'#567f78',.054,.049,.104);
   break;
  case 'islandDarkSleeper':
   shape(color,-.035,.006,0,.146,.049,.065);
   shape('#847257',.087,.004,0,.087,.055,.076);
   shape('#c1a878',.082,-.028,0,.081,.029,.068);eye(.121,.031,.056);
   for(const z of [-1,1]){
    for(let k=0;k<4;k++)shape('#665645',.013-.038*k,-.005,z*(.059-.005*k),.020,.019,.007).rotation.z=.48;
    const p=fin('#a06753',[[.075,-.007],[-.008,.041],[-.045,.020],[-.034,-.029]],root,z*.043);
    p.rotation.x=z*.83;
   }
   fin('#6f6048',[[.068,.043],[.030,.112],[-.021,.087],[-.048,.041]]);
   fin('#88734d',[[-.064,.04],[-.081,.087],[-.131,.063],[-.147,.026]]);
   tailFin(-.149,'#87694e',.048,.065,.083);
   break;
  case 'islandPondSmelt':
   shape(color,-.011,0,0,.181,.033,.030);
   shape('#e1e5d6',-.002,-.015,0,.132,.021,.027);eye(.13,.009,.022);
   for(const z of [-1,1])shape('#7993a2',-.014,.005,z*.027,.123,.005,.004);
   fin('#c3d0cd',[[.040,.021],[.008,.073],[-.045,.027]]);
   fin('#98b6bb',[[-.086,.022],[-.115,.038],[-.130,.016]]);
   tailFin(-.159,'#a6bfc5',.036,.047,.080);
   break;
  case 'islandFilefish':
   shape(color,-.009,0,0,.128,.115,.031);
   shape('#c5ac85',.105,.008,0,.060,.035,.026).rotation.z=.17;
   shape('#b49b78',.017,-.042,0,.101,.075,.033);eye(.102,.029,.023);
   fin('#796e55',[[.073,.062],[.059,.161],[.043,.126],[.046,.070]]);
   fin('#9c8263',[[.016,.082],[-.047,.124],[-.103,.074],[-.124,.030]]);
   fin('#a9916f',[[.018,-.065],[-.046,-.120],[-.103,-.082],[-.132,-.025]]);
   for(const z of [-1,1])for(let k=0;k<4;k++)shape('#796a53',-.058+.038*k,-.02+(k%2)*.047,z*.032,.012,.021,.003);
   tailFin(-.105,'#8d8469',.058,.083,.096);
   break;
  case 'islandGurnard':
   shape(color,-.03,.015,0,.155,.050,.048);
   shape('#b96553',.088,.026,0,.082,.065,.067);eye(.118,.045,.052);
   shape('#efd4ad',.032,-.020,0,.112,.024,.037);
   for(const z of [-1,1]){
    const wing=new T.Group();wing.position.set(.069,.003,z*.038);wing.rotation.x=z*1.23;root.add(wing);
    fin('#367b79',[[0,0],[-.049,.148],[-.121,.131],[-.157,.083],[-.121,.020]],wing);
    fin('#58b8b0',[[0,0],[-.044,.128],[-.111,.112],[-.131,.078],[-.109,.063]],wing,.005);
    for(let k=0;k<3;k++)line('#df947a',[v(.052,-.004,z*.041),v(.028-.015*k,-.049,z*.074),v(.006-.019*k,-.069,z*(.075+.018*k))],.0035);
   }
   fin('#a9534e',[[.04,.046],[.028,.130],[-.014,.106],[-.051,.042]]);
   tailFin(-.138,'#9e5e52',.050,.038,.098);
   break;
  case 'islandBoxfish':{
   const geo=own(new T.BoxGeometry(.245,.136,.105,2,2,2)),a=geo.getAttribute('position');
   for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i),h=x<-.1?.63:x>.1?.86:1;
    a.setXYZ(i,x+(Math.abs(y)>.05&&Math.abs(z)>.04?(x<0?.012:-.010):0),y*h,z*h);
   }
   geo.computeVertexNormals();mesh(geo,color,v(0,0,0),v(1,1,1));
   shape('#b9874c',.129,.001,0,.027,.023,.028);eye(.096,.026,.050);
   for(const z of [-1,1])for(let k=0;k<8;k++){
    shape('#625647',-.073+(k%4)*.043,k<4?.026:-.025,z*.053,.008,.008,.003);
   }
   shape('#ba9150',-.124,0,0,.049,.021,.024);
   fin('#eac176',[[-.040,.056],[-.058,.106],[-.101,.086],[-.106,.055]]);
   tailFin(-.145,'#c59149',.048,.060,.079);
   break;
  }
  case 'islandCutlassfish':{
   const spine=new T.CatmullRomCurve3([v(-.257,-.023,.031),v(-.168,-.007,-.016),v(-.077,.006,-.031),v(.033,.014,.001),v(.131,.016,.010),v(.188,.015,.007)]);
   const g=own(new T.TubeGeometry(spine,20,.027,8,false)),pos=g.getAttribute('position');
   for(let i=0;i<=20;i++){
    const p=spine.getPointAt(i/20),k=.12+.88*i/20;
    for(let j=0;j<=8;j++){const n=i*9+j;pos.setXYZ(n,pos.getX(n),p.y+(pos.getY(n)-p.y)*k*1.7,p.z+(pos.getZ(n)-p.z)*k*.65);}
   }
   g.computeVertexNormals();mesh(g,color,v(0,0,0),v(1,1,1));
   shape('#a1bbc7',.159,.017,.008,.058,.034,.020);eye(.166,.035,.021);
   line('#758b9c',Array.from({length:12},(_,i)=>{const p=spine.getPointAt(.065+i*.068);p.y+=.012+i*.004;return p;}),.006);
   break;
  }
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
