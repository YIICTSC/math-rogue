import * as T from 'three';
import type {Wave11FishId} from './fishCatalog';

type Point=readonly [number,number];
export function buildWave11Fish(id:Wave11FishId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),sphere=own(new T.SphereGeometry(1,12,8)),v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const mesh=(g:T.BufferGeometry,c:string,parent:T.Object3D=root)=>{const m=new T.Mesh(g,paint(c));parent.add(m);return m;};
 const body=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  const b=mesh(sphere,c);b.position.set(x,y,z);b.scale.set(w,h,d);return b;
 };
 const fin=(c:string,pts:readonly Point[],parent:T.Object3D=root)=>{
  const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  return mesh(own(new T.ExtrudeGeometry(s,{depth:.003,bevelEnabled:true,bevelThickness:.0015,bevelSize:.0015,bevelSegments:1,curveSegments:3,steps:1})),c,parent);
 };
 const tube=(c:string,pts:T.Vector3[],r:number)=>mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,r,6,false)),c);
 const eyes=(x:number,y:number,w:number,c='#dac08e')=>{
  for(const s of [-1,1]){
   body(c,x,y,s*w,.012,.013,.006);
   body('#2f3137',x+.004,y+.001,s*(w+.005),.0065,.007,.004);
  }
 };
 const plane=(p:T.Vector3,angle:number)=>{const g=new T.Group();g.position.copy(p);g.rotation.x=angle;root.add(g);return g;};
 let tail:T.Group|undefined;
 const makeTail=(x:number,c:string,pts:readonly Point[])=>{
  tail=new T.Group();tail.position.x=x;root.add(tail);fin(c,pts,tail);return tail;
 };
 const fork:readonly Point[]=[[.02,.01],[-.06,.047],[-.085,.045],[-.061,0],[-.089,-.046],[-.054,-.041],[.013,-.013]];
 switch(id){
  case 'islandRanchu':{
   body(color,-.013,-.007,0,.093,.067,.049);body('#eed0ad',.012,-.034,0,.094,.040,.043);
   body('#e6a479',.068,.009,0,.065,.056,.049);eyes(.109,.023,.042);
   for(const s of [-1,1])for(const [x,y,r] of [[.074,.051,.027],[.109,.044,.024],[.121,.024,.018],[.077,.032,.020]]){
    body('#eaaa83',x,y,s*.033,r,r*.76,r*.82);
   }
   const t=makeTail(-.095,'#e4a071',[[.019,.014],[-.050,.048],[-.083,.035],[-.069,.013],[-.096,-.026],[-.071,-.052],[-.034,-.034],[.018,-.012]]);
   const lobes=new T.Group();lobes.rotation.x=Math.PI*.45;t.add(lobes);
   fin('#e9b78c',[[.014,.009],[-.033,.057],[-.072,.061],[-.087,.024],[-.071,.007],[-.087,-.037],[-.062,-.059],[-.036,-.046],[.014,-.01]],lobes);
   break;
  }
  case 'islandPumpkinseed':
   body(color,.006,.003,0,.109,.071,.036);body('#b3a77b',.049,-.029,0,.082,.041,.033);
   body('#9ba277',.092,-.002,0,.040,.038,.031);eyes(.108,.020,.027);
   for(const s of [-1,1]){
    body('#5d6652',.043,.014,s*.036,.022,.020,.009);
    body('#c56956',.020,.011,s*.037,.010,.008,.007);
    for(let i=0;i<5;i++)for(let k=0;k<3;k++)body('#73a3a0',-.055+i*.026,-.028+k*.026,s*(.032+.003*k),.0075,.005,.0035).rotation.z=.21;
   }
   fin('#7b886a',[[.061,.047],[.040,.088],[.025,.075],[.005,.103],[-.008,.081],[-.026,.104],[-.038,.085],[-.060,.094],[-.094,.046]]);
   fin('#a28f6b',[[.028,-.051],[-.011,-.073],[-.069,-.062],[-.097,-.031]]);
   makeTail(-.105,'#82906e',[[.023,.014],[-.056,.049],[-.073,.029],[-.077,-.027],[-.056,-.050],[.015,-.012]]);
   break;
  case 'islandBetta':{
   body(color,.030,.005,0,.109,.041,.029);body('#ab829b',.089,-.005,0,.053,.033,.026);eyes(.109,.017,.021);
   fin('#ae7899',[[.049,.032],[.024,.082],[-.013,.109],[-.050,.092],[-.080,.047]]);
   fin('#98688d',[[.061,-.035],[.021,-.067],[-.063,-.088],[-.089,-.067],[-.086,-.016]]);
   const t=makeTail(-.072,'#9b6792',[[.020,.011],[-.069,.065],[-.128,.083],[-.152,.054],[-.160,.014],[-.153,-.039],[-.128,-.075],[-.079,-.055],[.018,-.009]]);
   for(const [end,c] of [[.057,'#c2889e'],[.015,'#c2889e'],[-.045,'#d59aa7']] as const){
    fin(c,[[.010,.003],[-.127,end+.010],[-.145,end],[-.092,end*.73]],t);
   }
   break;
  }
  case 'islandBristlenose':
   body(color,-.017,.005,0,.115,.030,.043);body('#9b8b70',.079,.011,0,.080,.033,.055);
   body('#b09b78',.117,-.012,0,.054,.015,.048);eyes(.093,.031,.042);
   for(const s of [-1,1]){
    const panel=plane(v(.028,.001,s*.031),s*1.30);
    fin('#8d7d63',[[.023,0],[-.048,.070],[-.104,.057],[-.086,.027],[-.036,.007]],panel);
    for(let j=0;j<5;j++){
     body('#c5b18e',-.022-j*.019,.015+.008*(j%2),s*(.039-.004*j),.006,.005,.004);
     tube('#7d705b',[v(.124+.004*j,.031,s*(.010+.006*j)),v(.139+.003*j,.044+.003*j,s*(.013+.007*j)),v(.143+.004*j,.051+.004*j,s*(.014+.008*j))],.0028);
    }
   }
   fin('#897a61',[[.033,.025],[-.012,.071],[-.060,.058],[-.097,.021]]);
   makeTail(-.113,'#8e806c',[[.021,0],[-.047,.039],[-.067,.025],[-.063,-.027],[-.049,-.043],[.019,-.010]]);
   break;
  case 'islandGhostKnife':
   body(color,-.032,.010,0,.139,.048,.027);body('#6b6574',.100,.002,0,.064,.036,.030);
   body('#a79a9b',.136,.017,0,.024,.013,.024);eyes(.133,.018,.022,'#aaa091');
   fin('#5d556a',[[.126,-.010],[.076,-.048],[.030,-.067],[-.035,-.074],[-.091,-.055],[-.147,-.026],[-.159,-.006],[-.099,.002]]);
   body('#6d6378',-.168,.001,0,.071,.015,.015);
   body('#d6cdbe',-.166,.002,0,.013,.017,.016);
   body('#eee5d1',-.203,.002,0,.011,.013,.013);
   break;
  case 'islandPearlGourami':
   body(color,-.001,.007,0,.115,.060,.036);body('#bfb09d',.055,-.014,0,.080,.044,.032);eyes(.104,.017,.027);
   body('#bd8c72',.078,-.029,0,.060,.026,.028);
   fin('#aa9588',[[.053,.044],[.013,.081],[-.037,.077],[-.089,.052],[-.108,.027]]);
   fin('#ac8d7d',[[.065,-.039],[.030,-.062],[-.033,-.071],[-.105,-.056],[-.121,-.022]]);
   for(const s of [-1,1]){
    tube('#635b61',[v(-.096,-.003,s*.014),v(-.055,.002,s*.031),v(.025,.005,s*.037),v(.092,.013,s*.026)],.0048);
    tube('#dfbca3',[v(.065,-.032,s*.015),v(.025,-.069,s*.043),v(-.044,-.099,s*.066),v(-.120,-.103,s*.075)],.0032);
    for(let i=0;i<6;i++)for(const y of [-.019,.023,.041])body('#e4d5bf',.070-i*.024,y+(i%2?.007:0),s*(.028+.004*(i%3)),.0035,.0037,.003);
   }
   makeTail(-.108,'#b5a293',fork);
   break;
  case 'islandReedfish':{
   const curve=new T.CatmullRomCurve3([v(-.226,.001,.063),v(-.153,.013,-.034),v(-.070,.012,-.046),v(.011,.015,.008),v(.103,.018,.026),v(.163,.015,0)]);
   const g=own(new T.TubeGeometry(curve,20,.024,8,false)),pts=g.getAttribute('position');
   for(let i=0;i<=20;i++){
    const q=curve.getPointAt(i/20),k=.28+.72*Math.sin(i/20*Math.PI/2);
    for(let j=0;j<=8;j++){const n=i*9+j;pts.setXYZ(n,q.x+(pts.getX(n)-q.x)*k,q.y+(pts.getY(n)-q.y)*k,q.z+(pts.getZ(n)-q.z)*k);}
   }
   g.computeVertexNormals();mesh(g,color);
   body('#95a177',.160,.015,0,.052,.026,.026);eyes(.175,.033,.018);
   for(const s of [-1,1])body('#a4a578',.116,-.001,s*.022,.032,.011,.019).rotation.y=s*.46;
   for(let i=0;i<7;i++){
    const q=curve.getPointAt(.14+i*.087),p=plane(v(q.x,q.y+.017,q.z),0);
    fin('#7d8764',[[.010,0],[.004,.027],[-.014,.013],[-.020,0]],p);
   }
   break;
  }
  case 'islandArapaima':
   body(color,-.048,.003,0,.153,.042,.038);body('#a6aa8c',.004,-.021,0,.130,.031,.034);
   body('#82948a',.107,.007,0,.071,.034,.032);body('#8a9987',.155,.013,0,.040,.019,.021).rotation.z=.19;eyes(.145,.025,.025);
   for(const s of [-1,1])for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    body(i<2?'#8f9a8c':i%2?'#a17671':'#b37c6a',.061-i*.033,.024-j*.019,s*(.031-.003*Math.max(i-3,0)),.018,.010,.004).rotation.z=.22;
   }
   fin('#988078',[[-.057,.034],[-.087,.071],[-.141,.058],[-.168,.023]]);
   fin('#987268',[[-.062,-.032],[-.099,-.064],[-.145,-.052],[-.165,-.018]]);
   makeTail(-.173,'#a1766c',[[.018,.015],[-.053,.060],[-.078,.034],[-.077,-.027],[-.055,-.051],[.016,-.012]]);
   break;
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
