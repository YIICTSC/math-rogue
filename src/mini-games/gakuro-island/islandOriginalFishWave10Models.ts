import * as T from 'three';
import type {Wave10FishId} from './fishCatalog';

type Point=readonly [number,number];
export function buildWave10Fish(id:Wave10FishId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),sphere=own(new T.SphereGeometry(1,12,8));
 const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const mesh=(g:T.BufferGeometry,c:string,parent:T.Object3D=root)=>{
  const m=new T.Mesh(g,paint(c));parent.add(m);return m;
 };
 const body=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  const b=mesh(sphere,c);b.position.set(x,y,z);b.scale.set(w,h,d);return b;
 };
 const fin=(c:string,pts:readonly Point[],parent:T.Object3D=root)=>{
  const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  return mesh(own(new T.ExtrudeGeometry(s,{depth:.003,bevelEnabled:true,bevelThickness:.0015,bevelSize:.0015,bevelSegments:1,curveSegments:3,steps:1})),c,parent);
 };
 const tube=(c:string,pts:T.Vector3[],r:number)=>mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,r,6,false)),c);
 const eyes=(x:number,y:number,w:number,c='#d4bc83')=>{
  for(const s of [-1,1]){
   body(c,x,y,s*w,.013,.014,.006);
   body('#283136',x+.004,y+.001,s*(w+.005),.0065,.0075,.004);
  }
 };
 const lateral=(offset:T.Vector3,angle:number)=>{
  const g=new T.Group();g.position.copy(offset);g.rotation.x=angle;root.add(g);return g;
 };
 let tail:T.Group|undefined;
 const makeTail=(x:number,c:string,pts:readonly Point[])=>{
  tail=new T.Group();tail.position.x=x;root.add(tail);fin(c,pts,tail);return tail;
 };
 const fork:readonly Point[]=[[.021,.012],[-.055,.050],[-.087,.046],[-.056,0],[-.089,-.050],[-.051,-.046],[.018,-.011]];
 switch(id){
  case 'islandDiscus':
   body(color,.004,0,0,.108,.093,.032);body('#88b9aa',.053,-.004,0,.064,.075,.028);
   body('#77aaa5',.103,-.015,0,.027,.030,.023);eyes(.095,.028,.021,'#bd7864');
   fin('#589994',[[.063,.057],[.019,.113],[-.023,.110],[-.068,.084],[-.104,.027]]);
   fin('#609e93',[[.062,-.049],[.019,-.106],[-.024,-.111],[-.077,-.075],[-.103,-.026]]);
   for(const side of [-1,1]){
    for(const x of [-.061,-.028,.010,.045]){
     tube('#82c7af',[v(x+.012,-.067,side*.023),v(x-.011,-.026,side*.030),v(x+.009,.022,side*.034),v(x-.009,.069,side*.024)],.003);
    }
    for(const [x,h] of [[.060,.058],[-.027,.088],[-.061,.067]])body('#4e868b',x,-.001,side*.025,.008,h,.007).rotation.z=-.18;
   }
   makeTail(-.100,'#63aaa8',[[.016,.014],[-.065,.040],[-.074,.021],[-.073,-.026],[-.059,-.042],[.014,-.012]]);
   break;
  case 'islandAfricanButterfly':
   body(color,-.012,.008,0,.122,.033,.043);body('#998767',.079,.012,0,.060,.037,.053);
   body('#c7ad7d',.104,.032,0,.044,.013,.048).rotation.z=.18;eyes(.106,.037,.043);
   for(const s of [-1,1]){
    const wing=lateral(v(.031,.013,s*.026),s*1.37);
    fin('#a88d64',[[.040,0],[.008,.074],[-.058,.151],[-.126,.132],[-.100,.088],[-.079,.018]],wing);
    for(let i=0;i<4;i++){
     tube('#756b53',[v(.034,.018,s*.035),v(-.019-i*.012,.037,s*(.063+i*.013)),v(-.071-i*.012,.041,s*(.125+i*.007))],.0025);
    }
    tube('#af9771',[v(.026,-.024,s*.030),v(-.021,-.040,s*.049),v(-.101,-.056,s*.073)],.0025);
   }
   fin('#85745b',[[-.032,.028],[-.071,.067],[-.117,.043],[-.133,.021]]);
   makeTail(-.126,'#8b7d61',[[.021,.013],[-.070,.044],[-.091,.015],[-.089,-.023],[-.067,-.048],[.016,-.012]]);
   break;
  case 'islandPaddlefish':
   body(color,-.053,.002,0,.124,.041,.040);
   body('#b0b6ac',-.007,-.024,0,.104,.020,.035);
   body('#80969b',.051,-.004,0,.053,.035,.042);eyes(.070,.015,.035);
   const plan=lateral(v(0,-.007,0),Math.PI/2);
   fin('#7b9297',[[.071,0],[.095,-.019],[.154,-.039],[.207,-.037],[.227,-.021],[.234,0],[.229,.021],[.207,.037],[.155,.039],[.095,.019]],plan);
   body('#9da9a5',.149,-.004,0,.082,.009,.020);
   for(const s of [-1,1])fin('#7a9296',[[.019,0],[-.046,.083],[-.096,.049],[-.075,.013],[-.013,0]],lateral(v(.005,-.011,s*.021),s*1.52));
   fin('#819596',[[-.074,.031],[-.105,.067],[-.139,.044],[-.153,.016]]);
   makeTail(-.155,'#788f94',[[.020,.008],[-.060,.070],[-.088,.082],[-.063,.039],[-.046,-.001],[-.073,-.043],[-.042,-.042],[.015,-.010]]);
   break;
  case 'islandElephantnose':
   body(color,-.027,.004,0,.135,.043,.034);
   body('#8d8895',.081,.005,0,.057,.043,.032);eyes(.096,.026,.030);
   tube('#7b7785',[v(.105,-.014,0),v(.132,-.033,0),v(.148,-.068,0),v(.173,-.077,.006)],.011);
   body('#a098a1',.164,-.070,.005,.020,.013,.014);
   fin('#6d697a',[[-.032,.034],[-.065,.068],[-.112,.053],[-.137,.017]]);
   fin('#686476',[[-.035,-.036],[-.060,-.062],[-.110,-.051],[-.135,-.018]]);
   for(const s of [-1,1]){
    body('#c2bdac',-.090,-.001,s*.028,.010,.034,.004).rotation.z=.31;
    body('#aaa6a3',-.114,-.001,s*.021,.008,.029,.004).rotation.z=.31;
   }
   makeTail(-.136,'#7e7888',fork);
   break;
  case 'islandClownfish':{
   body(color,-.008,0,0,.096,.064,.040);body('#eeaa62',.065,.007,0,.059,.047,.039);eyes(.094,.021,.032,'#edc28b');
   for(const [x,y,h,z,a] of [[.056,.001,.051,.033,-.17],[-.009,-.001,.066,.035,.16],[-.068,-.003,.040,.029,-.22]]){
    for(const s of [-1,1]){
     body('#4c4b4e',x,y,s*z,.015,h,.010).rotation.z=a;
     body('#fff2d8',x-.001,y,s*(z+.005),.009,h*.91,.007).rotation.z=a;
    }
   }
   fin('#686060',[[.038,.050],[.021,.087],[-.016,.093],[-.056,.079],[-.079,.040]]);
   fin('#db7950',[[.034,.054],[.018,.082],[-.017,.086],[-.055,.075],[-.074,.045]]);
   makeTail(-.091,'#e68d58',[[.023,.013],[-.062,.047],[-.078,.031],[-.077,-.031],[-.057,-.044],[.018,-.011]]);
   break;
  }
  case 'islandMudskipper':
   body(color,-.023,.010,0,.130,.036,.039);
   body('#ab9370',.091,.018,0,.052,.041,.049);
   body('#c5ae81',.126,-.008,0,.039,.019,.043);
   for(const s of [-1,1]){
    body('#947a58',.095,.055,s*.029,.027,.026,.025);
    body('#dbc283',.104,.065,s*.045,.012,.014,.008);
    body('#34373a',.108,.069,s*.050,.007,.007,.005);
    tube('#827452',[v(.036,.000,s*.031),v(.068,-.024,s*.068),v(.106,-.042,s*.085)],.011);
    body('#ad956e',.107,-.046,s*.084,.033,.013,.027).rotation.y=s*.28;
    for(let i=0;i<5;i++)body('#6d7f77',-.017-i*.020,.014+.012*(i%2),s*(.037-i*.004),.006,.006,.004);
   }
   fin('#ad9870',[[.020,.039],[-.003,.080],[-.028,.065],[-.050,.042]]);
   fin('#8e8465',[[-.051,.040],[-.073,.064],[-.113,.046],[-.134,.020]]);
   makeTail(-.129,'#a1916b',[[.018,.008],[-.058,.038],[-.078,.029],[-.076,-.016],[-.055,-.037],[.015,-.011]]);
   break;
  case 'islandSandLance':
   body(color,-.017,.002,0,.160,.028,.027);
   body('#c7cabc',.008,-.015,0,.140,.015,.025);body('#95aa9a',.137,.000,0,.051,.021,.023);eyes(.151,.010,.019);
   body('#827e6e',.178,-.007,0,.025,.010,.015).rotation.z=.10;
   fin('#819891',[[.093,.023],[.072,.045],[.011,.049],[-.078,.043],[-.136,.037],[-.155,.013]]);
   fin('#a7b4a2',[[-.006,-.021],[-.064,-.039],[-.123,-.031],[-.143,-.014]]);
   for(const s of [-1,1])tube('#718d87',[v(-.136,.010,s*.015),v(-.074,.009,s*.026),v(.043,.010,s*.027),v(.118,.008,s*.022)],.0027);
   makeTail(-.151,'#859b92',fork);
   break;
  case 'islandBlueTang':
   body(color,-.009,.006,0,.107,.077,.027);
   body('#6595d3',.050,-.009,0,.074,.059,.025);eyes(.089,.032,.023,'#789ab9');
   body('#b9b987',.116,-.016,0,.026,.016,.017).rotation.z=-.20;
   fin('#4d6ba6',[[.079,.039],[.044,.088],[-.008,.106],[-.062,.092],[-.104,.041]]);
   fin('#597bb2',[[.058,-.055],[.012,-.088],[-.041,-.083],[-.094,-.042]]);
   for(const s of [-1,1]){
    tube('#39577f',[v(.052,.023,s*.025),v(-.015,.064,s*.025),v(-.064,.059,s*.022),v(-.089,.005,s*.022),v(-.053,-.041,s*.027),v(-.019,-.039,s*.030),v(.031,-.004,s*.030)],.009);
    body('#eef1c4',-.100,-.010,s*.019,.018,.005,.005).rotation.z=.39;
   }
   makeTail(-.105,'#dfb955',[[.027,.010],[-.064,.054],[-.089,.047],[-.076,.008],[-.091,-.046],[-.068,-.050],[.020,-.010]]);
   break;
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
