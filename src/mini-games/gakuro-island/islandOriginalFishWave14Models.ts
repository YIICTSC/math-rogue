import * as T from 'three';
import type {Wave14FishId} from './fishCatalog';

type XY=readonly [number,number];
export function buildWave14Fish(id:Wave14FishId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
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
  case 'islandGlassCatfish': {
   // A low-opacity envelope is layered over the spine and ribs. If a renderer
   // overrides transparency the silhouette still reads independently of color.
   const clear=paint('#c4d2d2');clear.transparent=true;clear.opacity=.34;clear.depthWrite=false;
   const envelope=body(color,-.028,-.003,0,.120,.041,.025);envelope.material=clear;
   const keel=fin('#9faeae',[[.056,-.003],[.022,-.051],[-.063,-.046],[-.124,-.026],[-.142,-.004]]);
   keel.material=clear;
   tube('#9b9e8d',[v(.068,.007,0),v(.020,.005,0),v(-.062,.002,0),v(-.122,-.007,0)],.0048);
   for(let i=0;i<8;i++)for(const s of [-1,1]){
    const x=.045-i*.021;
    tube('#a1aaa1',[v(x,.007,0),v(x-.01,-.004,s*.012),v(x-.014,-.022,s*(.017-.001*i))],.0016);
   }
   body('#aaa99b',.090,.004,0,.051,.032,.028);eyes(.106,.014,.023);
   for(const s of [-1,1])for(let i=0;i<2;i++)tube('#929d9b',[v(.127,.001-i*.007,s*.017),v(.150,.006-i*.010,s*.027),v(.175,.009-i*.012,s*(.045+i*.012))],.0019);
   const tailFin=aft(-.132,'#bac6bd',fork);tailFin.children.forEach(c=>{if(c instanceof T.Mesh)c.material=clear;});
   break;
  }
  case 'islandRainbowShiner': {
   body(color,-.011,.005,0,.116,.034,.031);body('#b8a79e',.035,-.012,0,.079,.025,.027);
   body('#b49da2',.097,.001,0,.045,.026,.029);eyes(.114,.014,.025,'#ccbc98');
   for(const s of [-1,1]){
    tube('#895f79',[v(.115,.003,s*.019),v(.066,.008,s*.027),v(-.031,.009,s*.032),v(-.113,.007,s*.015)],.0045);
    tube('#ccb9ac',[v(.092,-.009,s*.023),v(.035,-.012,s*.030),v(-.067,-.012,s*.024)],.0032);
    fin('#916a80',[[.010,.002],[-.018,.005],[-.034,-.020],[-.051,-.038],[-.016,-.025]],plane(v(.044,.004,s*.023),s*.71));
   }
   fin('#88879b',[[.019,.031],[-.010,.068],[-.029,.071],[-.079,.035],[-.086,.021]]);
   aft(-.118,'#a98298',[[.019,.009],[-.049,.045],[-.086,.045],[-.052,.009],[-.069,-.031],[-.078,-.048],[-.041,-.037],[.015,-.008]]);
   break;
  }
  case 'islandKuhliLoach': {
   const path=[v(-.151,-.015,.004),v(-.090,-.005,-.014),v(-.023,-.002,-.004),v(.040,.003,.019),v(.108,.007,.008),v(.144,.003,0)];
   tube(color,path,.018);body('#caa16e',.118,.005,.005,.044,.022,.022);eyes(.135,.019,.020,'#d9b67e');
   const curve=new T.CatmullRomCurve3(path);
   for(let i=0;i<9;i++){
    const t=.09+i*.091,j=curve.getPointAt(t),center=body('#705b48',j.x,j.y,j.z,.007,.019,.019);
    center.quaternion.setFromUnitVectors(v(1,0,0),curve.getTangentAt(t).normalize());
   }
   for(const s of [-1,1])tube('#80634a',[v(.147,-.004,s*.013),v(.167,-.009,s*.016),v(.170,-.016,s*.024)],.0017);
   fin('#b08760',[[-.028,.014],[-.046,.037],[-.075,.030],[-.092,.015]]);
   aft(-.149,'#b28d6d',[[.014,.008],[-.037,.018],[-.054,.009],[-.053,-.013],[-.031,-.018],[.014,-.008]]);
   break;
  }
  case 'islandParadiseFish': {
   body(color,-.014,.005,0,.107,.047,.028);body('#a1a18c',.066,.006,0,.053,.032,.030);
   eyes(.086,.021,.026,'#ceb585');
   for(const s of [-1,1]){
    for(let i=0;i<6;i++)body(i%2?'#9f6c69':'#74a0a0',.040-i*.021,.002,s*(.028-.002*Math.max(0,i-3)),.008,.035-.002*i,.0044).rotation.z=.22;
    tube('#ae756b',[v(.048,-.021,s*.017),v(.033,-.045,s*.022),v(-.017,-.061,s*.028),v(-.042,-.072,s*.032)],.0025);
   }
   fin('#6d9397',[[.038,.034],[.017,.080],[-.040,.086],[-.090,.076],[-.115,.050],[-.101,.028]]);
   fin('#988594',[[.027,-.030],[-.012,-.071],[-.072,-.066],[-.109,-.042],[-.106,-.023]]);
   aft(-.101,'#8c7188',[[.017,.014],[-.055,.052],[-.121,.079],[-.082,.040],[-.057,.004],[-.073,-.035],[-.115,-.080],[-.046,-.049],[.019,-.014]]);
   break;
  }
  case 'islandArcherfish': {
   body(color,-.015,.007,0,.120,.062,.035);body('#c1c2a0',.069,-.007,0,.063,.048,.034);
   body('#adaf9c',.117,.018,0,.040,.022,.026).rotation.z=.24;
   body('#77887d',.144,.026,0,.020,.007,.017);eyes(.107,.026,.028);
   for(const s of [-1,1])for(let i=0;i<4;i++){
    const x=.043-i*.041;
    fin('#566053',[[x+.008,.063-i*.010],[x-.007,.065-i*.010],[x-.014,.008+i*.001],[x+.004,.019+i*.002]],plane(v(0,0,s*(.031-.002*i)),s*.17));
   }
   fin('#949e8a',[[-.039,.048],[-.059,.079],[-.075,.089],[-.090,.073],[-.123,.028]]);
   fin('#a5a88f',[[-.042,-.048],[-.064,-.066],[-.114,-.036],[-.135,-.020]]);
   aft(-.115,'#8f9c83',fork);break;
  }
  case 'islandGreenPuffer': {
   body(color,-.016,.006,0,.098,.057,.058);body('#d1c89c',.002,-.022,0,.079,.038,.049);
   body('#a7a972',.069,.002,0,.050,.041,.043);body('#86856b',.112,-.007,0,.015,.007,.019);eyes(.084,.019,.042,'#dad2a4');
   for(const s of [-1,1])for(const [x,y,z,r] of [[-.070,.001,.045,.008],[-.040,.021,.054,.009],[-.049,.046,.036,.007],[-.011,.055,.027,.007],[-.004,.010,.057,.007],[.025,.040,.047,.006],[.045,.001,.049,.006],[.061,.027,.039,.007]])
    body('#59664e',x,y,s*z,r,r*.93,.0037);
   for(const s of [-1,1])fin('#acac79',[[.011,.001],[-.008,.006],[-.043,-.021],[-.040,-.033],[-.015,-.020]],plane(v(.040,.006,s*.036),s*.85));
   fin('#919e69',[[-.040,.044],[-.058,.076],[-.071,.078],[-.091,.039]]);
   aft(-.104,'#a8af88',[[.020,.009],[-.044,.038],[-.058,.027],[-.059,-.020],[-.043,-.031],[.019,-.009]]);
   break;
  }
  case 'islandPearlspot': {
   body(color,-.007,.001,0,.106,.072,.040);body('#a1a397',.051,-.014,0,.072,.056,.035);
   body('#939e8d',.099,.009,0,.044,.036,.032);eyes(.108,.027,.025);
   for(const s of [-1,1]){
    for(let i=0;i<5;i++)body('#667b70',.048-i*.025,.004,s*(.037-.0014*i),.009,.051-.003*i,.0037).rotation.z=.18;
    for(let i=0;i<14;i++)body('#c0c1a7',.067-.019*(i%8),.023-.021*Math.floor(i/8)+.009*(i%2),s*(.040-.002*Math.abs((i%8)-3)),.0038,.0038,.003);
   }
   fin('#7d9480',[[.060,.042],[.032,.081],[-.006,.095],[-.031,.094],[-.056,.085],[-.089,.068],[-.115,.031]]);
   fin('#8a9b87',[[.017,-.063],[-.022,-.087],[-.065,-.077],[-.103,-.045]]);
   aft(-.111,'#839a8c',[[.018,.012],[-.054,.050],[-.067,.036],[-.064,-.029],[-.047,-.044],[.017,-.010]]);
   break;
  }
  case 'islandSilverScat': {
   body(color,-.006,.006,0,.098,.076,.029);body('#b5bba9',.065,-.001,0,.054,.067,.029);eyes(.095,.029,.025);
   fin('#a9b4a2',[[.121,.035],[.075,.067],[.025,.083],[-.055,.076],[-.089,.033],[-.106,-.051],[-.053,-.078],[.050,-.075],[.089,-.048]]);
   fin('#879884',[[.068,.058],[.045,.093],[.035,.075],[.022,.098],[.015,.075],[.001,.098],[-.010,.079],[-.025,.094],[-.039,.075],[-.051,.086],[-.074,.056]]);
   fin('#a5ac90',[[.032,-.062],[-.028,-.092],[-.058,-.092],[-.085,-.062],[-.092,-.046]]);
   for(const s of [-1,1])for(let i=0;i<11;i++)body('#737e70',.057-.016*(i%7),.033-.04*Math.floor(i/7)-.011*(i%2),s*(.030-.002*Math.abs((i%7)-3)),.0057,.0062,.0033);
   aft(-.105,'#87988c',[[.018,.013],[-.059,.047],[-.074,.035],[-.074,-.035],[-.061,-.049],[.017,-.011]]);
   break;
  }
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
