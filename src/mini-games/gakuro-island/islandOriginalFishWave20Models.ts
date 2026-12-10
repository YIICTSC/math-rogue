import * as T from 'three';
import type {Wave20FishId} from './fishCatalog';

type XY=readonly [number,number];
export function buildWave20Fish(id:Wave20FishId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),sphere=own(new T.SphereGeometry(1,12,8)),v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const mesh=(g:T.BufferGeometry,c:string,parent:T.Object3D=root)=>{const m=new T.Mesh(g,paint(c));parent.add(m);return m;};
 const body=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  const b=mesh(sphere,c);b.position.set(x,y,z);b.scale.set(w,h,d);return b;
 };
 const fin=(c:string,pts:readonly XY[],parent:T.Object3D=root)=>{
  const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  return mesh(own(new T.ExtrudeGeometry(s,{depth:.003,bevelEnabled:true,bevelThickness:.0013,bevelSize:.0013,bevelSegments:1,curveSegments:3,steps:1})),c,parent);
 };
 const tube=(c:string,pts:T.Vector3[],r:number)=>mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,r,6,false)),c);
 const eyes=(x:number,y:number,w:number,c='#d9bf8b')=>{for(const s of [-1,1]){
  body(c,x,y,s*w,.013,.014,.007);body('#30353b',x+.004,y+.002,s*(w+.0055),.007,.007,.0034);
 }};
 const plane=(p:T.Vector3,angle:number)=>{const g=new T.Group();g.position.copy(p);g.rotation.x=angle;root.add(g);return g;};
 let tail:T.Group|undefined;
 const aft=(x:number,c:string,pts:readonly XY[])=>{const t=new T.Group();t.position.x=x;root.add(t);fin(c,pts,t);tail=t;return t;};
 const fork:readonly XY[]=[[.014,.009],[-.052,.038],[-.076,.040],[-.052,0],[-.076,-.040],[-.052,-.038],[.014,-.006]];
 switch(id){
  case 'islandTorrentCatfish': {
   body(color,-.021,.004,0,.116,.033,.035);body('#a57b63',.062,-.007,0,.074,.031,.048);
   body('#b2876f',.092,-.011,0,.061,.024,.043);eyes(.094,.012,.034,'#c9ad87');
   for(const s of [-1,1]){
    for(let i=0;i<4;i++)tube('#86654f',[v(.132-i*.006,-.011,s*(.012+i*.006)),v(.150-i*.009,-.016-i*.003,s*(.024+i*.007)),v(.161-i*.016,-.024-i*.005,s*(.036+i*.009))],.0022);
    fin('#886450',[[.021,0],[-.011,.046],[-.048,.041],[-.064,.016],[-.039,-.006]],plane(v(.025,-.009,s*.031),s*1.35));
    for(let i=0;i<5;i++)body('#916c58',.021-i*.025,.014+(i%2)*.008,s*(.030-.001*i),.007,.005,.003);
   }
   fin('#9c7562',[[.051,.021],[.017,.055],[-.010,.069],[-.048,.038]]);
   fin('#a18570',[[-.054,-.025],[-.081,-.049],[-.103,-.045],[-.120,-.023]]);
   aft(-.123,'#9f785c',[[.016,.011],[-.029,.031],[-.057,.034],[-.069,.017],[-.068,-.015],[-.053,-.030],[-.025,-.030],[.016,-.010]]);
   break;
  }
  case 'islandClingingGoby': {
   body(color,-.014,.006,0,.108,.028,.031);body('#a1a681',.065,.002,0,.064,.032,.037);
   body('#b3ad8b',.098,-.002,0,.042,.028,.035);eyes(.102,.020,.031,'#c5be8f');
   body('#bcb596',.046,-.025,0,.030,.007,.033);body('#827b64',.048,-.031,0,.019,.0025,.018);
   for(const s of [-1,1]){
    fin('#87936f',[[.006,.004],[-.008,.042],[-.037,.059],[-.067,.040],[-.074,.007],[-.043,-.011]],plane(v(.052,-.010,s*.022),s*1.48));
    for(let i=0;i<7;i++)body('#657158',.056-.023*i,.008-(i%2)*.015,s*(.032-.0018*i),.0045,.005,.0036);
   }
   fin('#75866b',[[.041,.030],[.024,.065],[-.005,.061],[-.042,.030]]);
   fin('#829070',[[-.049,.026],[-.068,.046],[-.092,.049],[-.109,.032],[-.122,.017]]);
   aft(-.111,'#8d9c7b',[[.019,.010],[-.042,.036],[-.058,.025],[-.063,-.018],[-.046,-.029],[.014,-.008]]);
   break;
  }
  case 'islandGoldenMahseer': {
   body(color,-.016,.009,0,.129,.050,.040);body('#bfad77',.032,-.016,0,.099,.035,.039);
   body('#c7b47f',.097,.008,0,.064,.038,.038);body('#b7a16b',.147,.000,0,.036,.018,.025);eyes(.125,.024,.031);
   const tile=own(new T.DodecahedronGeometry(1,0));
   for(const s of [-1,1])for(let i=0;i<12;i++){
    const x=.078-.017*(i%8),y=i<8?.014:-.014;
    const m=mesh(tile,i%2?'#c6b279':'#a89563');m.position.set(x,y,s*(.039-.002*Math.max(0,(i%8)-4)));m.scale.set(.012,.009,.004);
    m.rotateZ(.37);
   }
   for(const s of [-1,1])tube('#968565',[v(.162,-.006,s*.017),v(.170,-.012,s*.026),v(.167,-.021,s*.034)],.0024);
   fin('#a89563',[[.049,.039],[.026,.086],[-.002,.078],[-.054,.068],[-.088,.040],[-.109,.023]]);
   fin('#b98e60',[[.003,-.040],[-.024,-.068],[-.068,-.062],[-.108,-.031]]);
   aft(-.138,'#ae8759',[[.020,.012],[-.052,.053],[-.094,.064],[-.068,.023],[-.057,.001],[-.073,-.029],[-.092,-.058],[-.048,-.047],[.020,-.011]]);
   break;
  }
  case 'islandLumpsucker': {
   body(color,-.009,.002,0,.074,.060,.060);body('#bdab94',.038,-.013,0,.050,.048,.049);
   body('#ba9d80',.059,-.004,0,.039,.031,.032);eyes(.060,.021,.043,'#ccbba7');
   const suction=body('#aaa28d',.012,-.053,0,.037,.009,.032);
   suction.rotation.z=.05;body('#856f64',.014,-.060,0,.024,.004,.023);
   const bumps=own(new T.IcosahedronGeometry(.006,0));
   for(let i=0;i<10;i++){
    const x=-.052+.012*i,a=i*.74;
    const m=mesh(bumps,i%3?'#9b856a':'#b99e83');m.position.set(x,.044+Math.sin(a)*.011,Math.cos(a)*.043);
   }
   for(const s of [-1,1])fin('#ae937c',[[.005,0],[-.019,.005],[-.043,-.029],[-.020,-.046]],plane(v(.016,-.009,s*.042),s*1.22));
   fin('#9c846e',[[-.016,.045],[-.028,.076],[-.046,.068],[-.065,.042]]);
   aft(-.076,'#ac907d',[[.016,.007],[-.041,.027],[-.053,.019],[-.054,-.018],[-.039,-.025],[.017,-.006]]);
   break;
  }
  case 'islandDevilStinger': {
   body(color,-.034,-.007,0,.105,.035,.046);body('#a2836d',.047,-.004,0,.088,.044,.059);
   body('#967b66',.107,-.003,0,.048,.038,.059);eyes(.111,.027,.045,'#bac195');
   const chips=own(new T.DodecahedronGeometry(1,0));
   for(const s of [-1,1]){
    for(let i=0;i<7;i++){
     const m=mesh(chips,i%2?'#9c806e':'#786b60');m.position.set(.106-.020*i,.009+(i%3)*.011,s*(.046+(.003*(i%3))));m.scale.set(.010,.008,.008);m.rotation.z=.55*i;
    }
    fin('#8e7667',[[.016,0],[-.004,.043],[-.043,.064],[-.076,.061],[-.093,.044],[-.073,.015],[-.025,-.008]],plane(v(.060,-.020,s*.040),s*1.35));
   }
   fin('#806a5c',[[.089,.025],[.067,.069],[.053,.051],[.033,.084],[.022,.055],[.004,.079],[-.011,.049],[-.027,.071],[-.041,.041],[-.063,.058],[-.095,.021]]);
   aft(-.115,'#867a6a',[[.017,.009],[-.035,.037],[-.049,.025],[-.053,.007],[-.047,-.026],[-.036,-.035],[.013,-.008]]);
   break;
  }
  case 'islandRockpoolBlenny': {
   body(color,-.036,.004,0,.109,.028,.029);body('#bdad8d',.049,-.006,0,.069,.031,.038);
   body('#aeae90',.092,.009,0,.044,.034,.034);eyes(.106,.028,.026,'#d0bb8d');
   for(const s of [-1,1]){
    tube('#827e62',[v(.100,.033,s*.020),v(.096,.055,s*.022),v(.087,.065,s*.026)],.0025);
    tube('#827e62',[v(.096,.046,s*.021),v(.109,.056,s*.027),v(.114,.057,s*.029)],.0020);
    tube('#9e957c',[v(.047,-.014,s*.022),v(.057,-.031,s*.035),v(.043,-.045,s*.046)],.0026);
    for(let i=0;i<7;i++)body('#827f69',.052-i*.021,.013,s*(.031-.002*Math.max(0,i-4)),.006,.018-.0012*i,.003).rotation.z=.16;
   }
   fin('#929571',[[.049,.029],[.032,.064],[.018,.063],[.007,.055],[-.005,.060],[-.035,.048],[-.067,.044],[-.098,.035],[-.137,.023],[-.135,.015]]);
   fin('#a39977',[[-.015,-.027],[-.049,-.044],[-.096,-.039],[-.135,-.017]]);
   aft(-.135,'#9da07e',[[.017,.012],[-.040,.031],[-.057,.020],[-.061,-.015],[-.043,-.025],[.014,-.008]]);
   break;
  }
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
