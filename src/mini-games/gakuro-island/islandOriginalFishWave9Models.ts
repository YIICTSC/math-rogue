import * as T from 'three';
import type {Wave9FishId} from './fishCatalog';

// Small original meshes. Local +X points toward the head. Palette and volume
// are fixed to the silhouette, not interchangeable reskins.
export function buildWave9Fish(id:Wave9FishId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(), sphere=own(new T.SphereGeometry(1,12,8));
 const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 const mesh=(g:T.BufferGeometry,c:string,parent:T.Object3D=root)=>{
  const m=new T.Mesh(g,paint(c));parent.add(m);return m;
 };
 const blob=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  const b=mesh(sphere,c);b.position.set(x,y,z);b.scale.set(w,h,d);return b;
 };
 type Point=readonly [number,number];
 const fin=(c:string,points:readonly Point[],parent=root)=>{
  const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  return mesh(own(new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:true,bevelThickness:.0015,bevelSize:.0015,bevelSegments:1,curveSegments:3,steps:1})),c,parent);
 };
 const tube=(c:string,pts:T.Vector3[],r:number)=>mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,r,6,false)),c);
 const eyes=(x:number,y:number,w:number)=>{
  for(const s of [-1,1]){
   blob('#e2ca92',x,y,s*w,.013,.014,.006);
   blob('#273136',x+.003,y+.002,s*(w+.005),.007,.008,.0035);
  }
 };
 let tail:T.Group|undefined;
 const makeTail=(x:number,c:string,points:readonly Point[])=>{
  tail=new T.Group();tail.position.x=x;root.add(tail);fin(c,points,tail);
 };
 const fork:readonly Point[]=[[.018,.012],[-.061,.054],[-.096,.059],[-.061,0],[-.092,-.047],[-.059,-.043],[.015,-.009]];
 const taper:readonly Point[]=[[.02,.014],[-.065,.039],[-.086,.020],[-.081,-.029],[-.061,-.043],[.02,-.013]];
 switch(id){
  case 'islandRainbowTrout':
   blob(color,-.014,.008,0,.146,.051,.045);
   blob('#cdd2bd',.025,-.021,0,.129,.031,.037);
   blob('#94a89a',.111,-.001,0,.056,.034,.035);eyes(.128,.011,.028);
   for(const s of [-1,1]){
    blob('#bc837f',-.017,-.003,s*.038,.111,.009,.007);
    for(let i=0;i<10;i++){
     const u=i/9,x=.073-u*.183,j=i%3,y=.017+.008*j,z=s*(.039-.019*Math.abs(x));
     blob('#385052',x,y,z,.0045,.0037,.003);
    }
   }
   fin('#6c837b',[[.034,.040],[.007,.091],[-.036,.081],[-.064,.036]]);
   fin('#71877f',[[-.082,.033],[-.110,.059],[-.130,.020]]);
   makeTail(-.14,'#79918b',fork);break;
  case 'islandArowana':
   blob(color,-.038,.006,0,.165,.049,.038);
   blob('#d2a36c',-.029,-.022,0,.153,.032,.031);
   blob('#b17d52',.124,.018,0,.049,.036,.032);eyes(.143,.032,.029);
   blob('#c58b51',.161,.001,0,.037,.015,.024).rotation.z=.38;
   for(const s of [-1,1]){
    tube('#986643',[v(.169,.016,s*.012),v(.185,.026,s*.015),v(.202,.032,s*.017)],.004);
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
     const x=.073-.034*i,y=-.021+.021*j;
     blob('#c99263',x,y,s*(.035-.034*Math.abs(x)-.003*Math.abs(j-1)),.017,.012,.0035).rotation.z=.22;
    }
   }
   fin('#986642',[[-.042,.039],[-.078,.072],[-.128,.066],[-.175,.025]]);
   fin('#97734e',[[-.025,-.036],[-.067,-.068],[-.154,-.061],[-.180,-.020]]);
   makeTail(-.178,'#c18c59',taper);break;
  case 'islandAngelfish':
   blob(color,.018,.005,0,.093,.087,.027);
   blob('#c4bfa7',.073,-.013,0,.05,.052,.023);eyes(.099,.013,.021);
   for(const s of [-1,1])for(const [x,y,h] of [[.054,.002,.065],[.008,.008,.078],[-.043,-.001,.058]]){
    blob('#585d61',x,y,s*.022,.009,h,.007).rotation.z=.20;
   }
   fin('#747f80',[[.066,.045],[-.013,.148],[-.038,.112],[-.104,.025]]);
   fin('#687581',[[.039,-.058],[-.023,-.140],[-.045,-.112],[-.104,-.021]]);
   for(const s of [-1,1])tube('#c0b89b',[v(.054,-.043,s*.015),v(.039,-.09,s*.018),v(.008,-.137,s*.025)],.0028);
   makeTail(-.082,'#7e9091',fork);break;
  case 'islandPuffer':
   blob(color,.014,.012,0,.087,.065,.053);
   blob('#dacf91',.035,-.026,0,.068,.035,.048);
   blob('#bca25e',.087,.005,0,.033,.026,.034);eyes(.084,.032,.038);
   for(const s of [-1,1]){
    blob('#7e8453',.031,-.001,s*.049,.018,.011,.010).rotation.x=.21;
    for(const [x,y,z,r] of [[-.032,.035,.039,.014],[.018,.051,.030,.016],[.051,.023,.046,.010],[-.052,.009,.035,.011],[-.018,-.004,.051,.009]]){
     blob('#656b49',x,y,s*z,r,r*.7,.006);
    }
   }
   fin('#ad9551',[[-.006,.050],[-.030,.078],[-.055,.072],[-.064,.038]]);
   makeTail(-.066,'#9e8d58',[[.018,.006],[-.052,.038],[-.070,.019],[-.066,-.019],[-.045,-.033],[.018,-.006]]);
   break;
  case 'islandHammerhead':{
   blob(color,-.043,0,0,.154,.031,.031);
   blob('#c2c7b6',.007,-.019,0,.115,.015,.030);
   const head=blob('#82979a',.109,.012,0,.046,.026,.072);
   head.rotation.z=.08;
   // Separate orbit wedges with a scalloped leading edge and wide-set eyes.
   for(const s of [-1,1]){
    blob('#748c91',.107,.012,s*.058,.045,.022,.041).rotation.y=-s*.14;
    blob('#c2bd91',.124,.019,s*.086,.012,.009,.011);
    blob('#26323a',.129,.018,s*.093,.006,.007,.005);
    const p=new T.Group();p.position.set(.049,-.008,s*.019);p.rotation.x=s*1.38;root.add(p);
    fin('#6b8589',[[.026,0],[-.064,.096],[-.102,.074],[-.053,.016],[-.014,0]],p);
   }
   fin('#627e87',[[.044,.023],[-.026,.112],[-.036,.075],[-.089,.027]]);
   makeTail(-.163,'#6c868e',[[.025,.008],[-.052,.083],[-.095,.119],[-.079,.070],[-.047,-.007],[-.070,-.056],[-.037,-.044],[.021,-.009]]);
   break;
  }
  case 'islandMoray':{
   const spine=new T.CatmullRomCurve3([v(-.23,-.017,.056),v(-.166,.003,.016),v(-.088,.014,-.039),v(.013,.020,.019),v(.090,.025,.033),v(.156,.015,0)]);
   const tubeGeo=own(new T.TubeGeometry(spine,18,.041,8,false)),positions=tubeGeo.getAttribute('position');
   for(let i=0;i<=18;i++){
    const q=spine.getPointAt(i/18),k=.18+.82*Math.sin(i/18*Math.PI*.5);
    for(let j=0;j<=8;j++){const n=i*9+j;positions.setXYZ(n,q.x+(positions.getX(n)-q.x)*k,q.y+(positions.getY(n)-q.y)*k,q.z+(positions.getZ(n)-q.z)*k);}
   }
   tubeGeo.computeVertexNormals();mesh(tubeGeo,color);
   blob('#9b8064',.159,.027,0,.066,.037,.041);
   blob('#d0b789',.168,-.011,0,.053,.016,.032);eyes(.167,.043,.034);
   for(const s of [-1,1]){
    tube('#584e45',[v(.132,.004,s*.029),v(.174,.009,s*.032),v(.210,.010,s*.020)],.0035);
    for(let i=0;i<9;i++){
     const q=spine.getPointAt(.30+.07*i);
     blob('#695d49',q.x,q.y+.019*(i%3-1),q.z+s*(.017+.021*i/8),.010,.006,.0058);
    }
   }
   const ridge=[.04,.19,.34,.49,.64,.76,.87].map(t=>spine.getPointAt(t).add(v(0,.011+.033*t,0)));
   tube('#b19872',ridge,.007);
   break;
  }
  case 'islandSnipefish':
   blob(color,-.002,.015,0,.088,.060,.031);
   blob('#d6926a',.060,-.004,0,.064,.033,.025);eyes(.065,.022,.026);
   tube('#b87b61',[v(.099,-.008,0),v(.149,-.020,0),v(.195,-.031,0)],.009);
   tube('#664f4b',[v(-.028,.053,0),v(-.053,.100,0),v(-.102,.130,0)],.0045);
   fin('#a4745d',[[.022,.053],[-.053,.100],[-.085,.076],[-.090,.025]]);
   fin('#a87860',[[.015,-.032],[-.022,-.074],[-.072,-.038]]);
   for(const s of [-1,1])blob('#d6a786',-.021,-.004,s*.029,.053,.009,.004).rotation.z=-.10;
   makeTail(-.079,'#a97862',fork);break;
  case 'islandGoatfish':
   blob(color,-.035,.011,0,.136,.048,.037);
   blob('#e2b69f',.008,-.014,0,.135,.030,.034);
   blob('#ba786e',.108,.003,0,.050,.033,.031);eyes(.122,.020,.029);
   blob('#d58c7e',.146,-.016,0,.031,.019,.021).rotation.z=-.23;
   for(const s of [-1,1]){
    tube('#e5be92',[v(.142,-.022,s*.010),v(.166,-.041,s*.021),v(.173,-.068,s*.031)],.0038);
    blob('#e7ccb0',-.087,.028,s*.027,.023,.018,.009).rotation.z=-.11;
    blob('#975c5b',-.112,.019,s*.024,.015,.016,.005);
   }
   fin('#af7268',[[.064,.034],[.029,.086],[-.004,.064],[-.025,.036]]);
   fin('#b27b72',[[-.036,.040],[-.073,.070],[-.109,.040],[-.128,.028]]);
   makeTail(-.147,'#b27266',fork);break;
 }
 return {root,wings:[] as T.Group[],tail,fronds:[] as T.Group[]};
}
