import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MOVES, type Fighter, type Move } from './engine';

/** Original stylized, fully jointed arena fighters. No copied meshes or external art. */
interface Design {
 skin:number; hair:number; gleam:number; iris:number; coat:number; trim:number; shirt:number; pants:number;
 height:number; shoulders:number; faceWidth:number; jaw:number; eyes:number; tilt:number; waist:number; legWidth:number; hairStyle:'spikes'|'sweep'|'bob'|'red'|'pony'|'long'; accessory:'pin'|'tie'|'glasses'|'bands'|'hood'|'headphones';
}
const DESIGNS:Design[]=[
 {skin:0xf5c7a7,hair:0x242833,gleam:0x343b4c,iris:0xb27836,coat:0x15243b,trim:0xdcb561,shirt:0xeaf1f6,pants:0x202d43,height:1.04,shoulders:1.08,faceWidth:.98,jaw:.88,eyes:.86,tilt:.17,waist:.90,legWidth:.99,hairStyle:'spikes',accessory:'pin'},
 {skin:0xf1c1a7,hair:0x212e53,gleam:0x364774,iris:0x4b8bc9,coat:0x20293e,trim:0x5e87c9,shirt:0xeef5ff,pants:0x28354d,height:1.02,shoulders:.98,faceWidth:.94,jaw:.81,eyes:.91,tilt:.12,waist:.85,legWidth:.91,hairStyle:'sweep',accessory:'tie'},
 {skin:0xf4cbb5,hair:0x25253c,gleam:0x38374b,iris:0x8c6ca5,coat:0xf0e8e4,trim:0x55bcd7,shirt:0x394767,pants:0x32384f,height:.94,shoulders:.84,faceWidth:.98,jaw:.76,eyes:1.13,tilt:.035,waist:.88,legWidth:.87,hairStyle:'bob',accessory:'glasses'},
 {skin:0xeec39d,hair:0x9d211c,gleam:0xb42b22,iris:0x97452f,coat:0x26232e,trim:0xeb443d,shirt:0xf3e5cf,pants:0x342c41,height:1.10,shoulders:1.22,faceWidth:1.04,jaw:1.02,eyes:.90,tilt:.20,waist:.98,legWidth:1.09,hairStyle:'red',accessory:'bands'},
 {skin:0xf5c4a0,hair:0x6b3928,gleam:0x925638,iris:0x718f55,coat:0x516647,trim:0xb9cd70,shirt:0xe6d2b3,pants:0x52433c,height:.96,shoulders:.87,faceWidth:1.01,jaw:.78,eyes:1.20,tilt:-.035,waist:.88,legWidth:.89,hairStyle:'pony',accessory:'hood'},
 {skin:0xf5c9ad,hair:0x262a3f,gleam:0x3c425f,iris:0x736ea7,coat:0x29344f,trim:0xd6a95f,shirt:0xf2ecdc,pants:0x303346,height:.98,shoulders:.86,faceWidth:.95,jaw:.79,eyes:1.12,tilt:.065,waist:.87,legWidth:.87,hairStyle:'long',accessory:'headphones'},
];
const gradient=new T.DataTexture(new Uint8Array([58,58,58,255,94,94,94,255,126,126,126,255,155,155,155,255,186,186,186,255,210,210,210,255,235,235,235,255,255,255,255,255]),8,1,T.RGBAFormat);
gradient.minFilter=gradient.magFilter=T.NearestFilter;gradient.needsUpdate=true;
const sphere=new T.SphereGeometry(1,28,20), boxGeo=new T.BoxGeometry(1,1,1), jointGeo=new T.SphereGeometry(1,18,12);
function material(c:number){return new T.MeshToonMaterial({color:c,gradientMap:gradient});}
function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,sx=1,sy=1,sz=1){
 const r=new T.Mesh(g,m);r.position.set(x,y,z);r.scale.set(sx,sy,sz);r.castShadow=true;r.receiveShadow=true;p.add(r);return r;
}
function group(p:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
function oval(p:T.Object3D,m:T.Material,x:number,y:number,z:number,rx:number,ry:number,rz:number){return mesh(p,Math.max(rx,ry,rz)>.10?sphere:jointGeo,m,x,y,z,rx,ry,rz);}
function bar(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){const o=mesh(p,boxGeo,m,x,y,z,w,h,d);o.rotation.z=angle;return o;}
function tube(p:T.Object3D,m:T.Material,length:number,rt:number,rb:number,x:number,y:number,z:number,ovalX=1,ovalZ=1){
 const g=new T.CylinderGeometry(rt,rb,length,20,3);return mesh(p,g,m,x,y,z,ovalX,1,ovalZ);
}
function strand(p:T.Object3D,m:T.Material,a:T.Vector3,b:T.Vector3,c:T.Vector3,wide:number,depth:number){
 const curve=new T.CatmullRomCurve3([a,a.clone().lerp(b,.58),b,c]);const centers=curve.getPoints(8);const radii=centers.map((_,i)=>i===0?.46:Math.pow(1-i/8,.83)*.97+.03);const vertices:number[]=[],idx:number[]=[];const sides=12;
 for(let i=0;i<centers.length;i++){
  const tangent=centers[Math.min(i+1,centers.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize();
  const cross=tangent.clone().cross(new T.Vector3(0,0,1));if(cross.lengthSq()<.001)cross.copy(tangent).cross(new T.Vector3(0,1,0));cross.normalize();
  const normal=tangent.clone().cross(cross).normalize();
  for(let j=0;j<sides;j++){
   const t=j/sides*Math.PI*2,v=centers[i].clone().addScaledVector(cross,Math.cos(t)*wide*radii[i]).addScaledVector(normal,Math.sin(t)*depth*radii[i]);
   vertices.push(v.x,v.y,v.z);
  }
 }
 for(let i=0;i<centers.length-1;i++)for(let j=0;j<sides;j++){const n=(j+1)%sides,x=i*sides+j,y=i*sides+n,u=x+sides,v=y+sides;idx.push(x,y,u,y,v,u);}
 const bottom=vertices.length/3;vertices.push(a.x,a.y,a.z,c.x,c.y,c.z);const top=bottom+1;
 for(let i=0;i<sides;i++){const j=(i+1)%sides,last=(centers.length-1)*sides;idx.push(bottom,j,i,top,last+i,last+j)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,m);
}
// Closed, smoothly tapered ring silhouettes: torso, face and fabric are shaped
// from actual cross-sections rather than stacks of disconnected primitives.
type Section=readonly [number,number,number,number?];
function sculpt(p:T.Object3D,m:T.Material,sections:Section[],x=0,y=0,z=0){
 const rings=sections.map(([h,w,d,c])=>new T.Vector3(w,h,d));
 const curve=new T.CatmullRomCurve3(rings,false,'centripetal');const centers=new T.CatmullRomCurve3(sections.map(([h,,,c])=>new T.Vector3(c??0,h,0)),false,'centripetal');
 const pos:number[]=[],idx:number[]=[],n=32,steps=(sections.length-1)*4;
 for(let i=0;i<=steps;i++){const r=curve.getPoint(i/steps),center=centers.getPoint(i/steps).x;for(let j=0;j<n;j++){const a=j/n*Math.PI*2;pos.push(Math.sin(a)*Math.max(.001,r.x),r.y,center+Math.cos(a)*Math.max(.001,r.z));}}
 for(let i=0;i<steps;i++)for(let j=0;j<n;j++){const k=i*n+j,l=i*n+(j+1)%n;idx.push(k,l,l+n,k,l+n,k+n);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,m,x,y,z);
}
function almond(p:T.Object3D,m:T.Material,w:number,h:number,z:number,tilt:number){
 const pos=[0,0,z+.009],idx:number[]=[];const n=32;
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=Math.cos(a)*w,y=Math.sin(a)*h*Math.pow(Math.max(.02,Math.sin(a)*Math.sin(a)),.20)+x*tilt;pos.push(x,y,z-.012*Math.abs(x/w));idx.push(0,i+1,(i+1)%n+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,m);
}
function line(p:T.Object3D,m:T.Material,pts:number[][],r=.01){const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a as [number,number,number])));return mesh(p,new T.TubeGeometry(curve,14,r,5,false),m);}
// Merge only static siblings with identical material. Articulated joint groups,
// blink/brow/face and hair motion stay separate; mobile draw calls stay bounded.
function batchStatic(root:T.Object3D,exclude:T.Object3D){
 const visit=(p:T.Object3D)=>{
  for(const c of [...p.children])if(c instanceof T.Group)visit(c);
  const buckets=new Map<T.Material,T.Mesh[]>();
  for(const child of p.children){if(!(child instanceof T.Mesh)||child===exclude||!child.visible||child.children.length||Array.isArray(child.material))continue;
   const bucket=buckets.get(child.material)??[];bucket.push(child);buckets.set(child.material,bucket);}
  for(const [mat,meshes] of buckets){if(meshes.length<2)continue;
   const gs=meshes.map(m=>{m.updateMatrix();const g=m.geometry.clone();for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal')g.deleteAttribute(key);return g.applyMatrix4(m.matrix);});
   const combined=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!combined)continue;
   const out=new T.Mesh(combined,mat);out.castShadow=true;out.receiveShadow=true;p.add(out);
   for(const m of meshes){p.remove(m);if(m.geometry!==sphere&&m.geometry!==jointGeo&&m.geometry!==boxGeo)m.geometry.dispose();}
  }
 };visit(root);
}
type Limb={pivot:T.Group;middle:T.Group;end:T.Group;};
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const sin=Math.sin;
export class FighterRig {
 static readonly revision='clash-sculpted-v3';
 readonly root=new T.Group(); readonly ready=true;
 readonly body:T.Group; readonly head:T.Group; readonly arms:[Limb,Limb]; readonly legs:[Limb,Limb];
 readonly eyes:T.Group; private time=0; private hairTail?:T.Group; private mats:T.Material[]=[]; private brows:T.Group[]=[];private mouth!:T.Group;private openMouth!:T.Mesh;
 readonly materials:{skin:T.Material,hair:T.Material,light:T.Material,coat:T.Material,trim:T.Material,shirt:T.Material,pants:T.Material};
 constructor(readonly index:number,private ally=false){
  const d=DESIGNS[index]??DESIGNS[0], S=d.shoulders;
  const M=this.materials={skin:material(d.skin),hair:material(d.hair),light:material(d.gleam),coat:material(d.coat),trim:material(d.trim),shirt:material(d.shirt),pants:material(d.pants)};
  const dark=material(0x171923),white=material(0xfdf4eb),iris=material(d.iris),lip=material(0xa56251),ink=material(0x31232d),skinShade=material(new T.Color(d.skin).multiplyScalar(.76).getHex()),seam=material(new T.Color(d.coat).multiplyScalar(.72).getHex()),clothHighlight=material(new T.Color(d.coat).lerp(new T.Color(0xffffff),.07).getHex());
  const blush=material(new T.Color(d.skin).lerp(new T.Color(0xe56666),.25).getHex());this.mats=[...Object.values(M),dark,white,iris,lip,ink,skinShade,seam,clothHighlight,blush];
  this.root.scale.setScalar(d.height);this.body=group(this.root,0,1.107,0);
  // Six tailored silhouettes, actual garment panels and a hem covering the hip joints.
  sculpt(this.body,M.pants,[[-.16,.13,.10],[-.10,.224*S,.148],[.07,.213*S,.13],[.14,.15,.11]]);
  const lab=d.accessory==='glasses';const torso:Section[]=[[-.165,(lab?.314:.18)*S,lab?.177:.13],[-.10,(lab?.300:.226)*S,lab?.178:.15],[.055,(lab?.260:.211)*S,.15],[.26,.192*d.waist,.133],[.43,.278*S,.176],[.56,.275*S,.165],[.64,.135,.102],[.68,.075,.077]];
  sculpt(this.body,M.coat,torso);
  // All inlaid fabric patches share the same curved surface, subdivided and
  // projected outside the body. Avoids z-fighting and dark holes on the chest.
  const crossSections=new T.CatmullRomCurve3(torso.map(([y,w,z])=>new T.Vector3(w,y,z)),false,'centripetal').getPoints(200);
  const frontZ=(x:number,y:number)=>{
   let a=crossSections[0],b=crossSections[crossSections.length-1];
   for(let i=1;i<crossSections.length;i++)if(crossSections[i].y>=y){a=crossSections[i-1];b=crossSections[i];break;}
   const t=clamp((y-a.y)/(b.y-a.y||1)),w=T.MathUtils.lerp(a.x,b.x,t),depth=T.MathUtils.lerp(a.z,b.z,t);
   return depth*Math.sqrt(Math.max(.03,1-(x/w)**2));
  };
  function cloth(m:T.Material,points:number[][],offset=.013){
   const pos:number[]=[],idx:number[]=[];const n=7;
   for(let k=1;k+1<points.length;k++){let a=points[0],b=points[k],c=points[k+1];
    if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)[b,c]=[c,b];
    const rows:number[][]=[];
    for(let i=0;i<=n;i++){const row:number[]=[];for(let j=0;j<=n-i;j++){
     const u=i/n,v=j/n,x=a[0]*(1-u-v)+b[0]*u+c[0]*v,y=a[1]*(1-u-v)+b[1]*u+c[1]*v;
     row.push(pos.length/3);pos.push(x,y,frontZ(x,y)+offset);
    }rows.push(row);}
    for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){idx.push(rows[i][j],rows[i+1][j],rows[i][j+1]);if(j<n-i-1)idx.push(rows[i+1][j],rows[i+1][j+1],rows[i][j+1]);}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();mesh(thisBody,g,m);
  }
  const thisBody=this.body;
  const seamPath=(m:T.Material,pts:number[][],r=.008,offset=.020)=>line(this.body,m,pts.map(([x,y])=>[x,y,frontZ(x,y)+offset]),r);
  // Real three-dimensional tailored collar and cut-away lapels.
  cloth(M.shirt,[[-.114,.61,.156],[.114,.61,.156],[.076,.34,.178],[0,.23,.151],[-.076,.34,.178]]);
  if(d.accessory==='bands'){
   cloth(M.shirt,[[-.127,.59,.167],[.127,.59,.167],[.077,.36,.182],[.077,.16,.156],[-.077,.16,.156],[-.077,.36,.182]]);
   for(const side of [-1,1]){
    seamPath(M.trim,[[side*.13,.55,.173],[side*.081,.36,.172],[side*.092,.09,.144]],.015);
    seamPath(M.shirt,[[side*.22,.56,.132],[side*.235,.425,.139],[side*.19,.34,.118]],.012);
    seamPath(M.trim,[[side*.19,.23,.12],[side*.17,.19,.144],[side*.13,.16,.155]],.012);
   }
   tube(this.body,M.trim,.035,.205,.21,0,-.1,0,S,.72);
   bar(this.body,white,0,.495,frontZ(0,.495)+.027,.095,.025,.006);
  }else if(d.accessory==='hood'){
   oval(this.body,M.coat,0,.60,-.09,.228,.13,.16);
   for(const side of [-1,1]){
    seamPath(M.trim,[[side*.11,.60,.17],[side*.081,.43,.19],[side*.09,.34,.175]],.009);
    tube(this.body,white,.031,.009,.009,side*.09,.33,.177);
    cloth(clothHighlight,[[side*.19,.16,.111],[side*.07,.17,.156],[side*.06,.08,.151],[side*.18,.06,.11]]);
    seamPath(seam,[[side*.19,.16,.116],[side*.07,.17,.162]],.009);
   }
   seamPath(seam,[[0,.56,.18],[0,.42,.18],[0,.28,.153],[0,.05,.157]],.008);
   oval(this.body,M.trim,-.145,.47,.145,.028,.032,.012);
  }else{
   for(const side of [-1,1]){
    const q=(a:number,b:number,c:number)=>[side*a,b,c];
    cloth(clothHighlight,[q(.07,.64,.132),q(.19,.57,.143),q(.134,.475,.178),q(.17,.43,.161),q(.043,.26,.149),q(.075,.50,.185)],.022);
    seamPath(M.trim,[q(.087,.618,.147),q(.165,.565,.157),q(.116,.49,.189),q(.045,.29,.164)],d.accessory==='glasses'?.007:.009);
    seamPath(seam,[q(.08,.20,.154),q(.205,.20,.119),q(.20,.168,.123)],.009);
    seamPath(clothHighlight,[q(.26*S,.47,.085),q(.19*S,.31,.10),q(.19*S,.022,.09)],.006);
   }
   if(d.accessory==='pin'||d.accessory==='tie'||d.accessory==='headphones'){
    cloth(M.trim,[[0,.573,.181],[.035,.535,.178],[.025,.35,.182],[0,.30,.18],[-.026,.35,.182],[-.035,.535,.178]],.029);
    oval(this.body,M.trim,0,.58,frontZ(0,.58)+.03,.035,.027,.013);
    if(d.accessory==='tie')for(let j=0;j<4;j++)bar(this.body,white,0,.405+j*.036,frontZ(0,.405+j*.036)+.035,.050,.009,.007,-.36);
    oval(this.body,M.trim,-.16,.457,.161,.027,.032,.011);
    oval(this.body,dark,-.16,.458,.169,.014,.016,.008);
   }else{
    // Lab coat with folded split tail panels; chemistry insignia and pen.
    cloth(M.trim,[[0,.58,.184],[.03,.54,.188],[.022,.36,.184],[0,.31,.174],[-.022,.36,.184],[-.03,.54,.188]],.029);
    bar(this.body,seam,-.16,.43,.164,.086,.012,.013);bar(this.body,M.trim,-.14,.452,.172,.013,.09,.012);bar(this.body,M.trim,-.195,.17,.139,.067,.009,.012);
   }
   for(const yy of [.10,.20,.30])oval(this.body,M.trim,.018,yy,.153,.011,.011,.009);
  }
  oval(this.body,M.skin,0,.678,0,.075,.105,.075);
  // Sculpted anime head: distinct jaw / cheeks, small nose, curved eyes and face
  // details follow the surface so profile and three-quarter views stay appealing.
  this.head=group(this.body,0,.89,0);this.head.scale.set(d.faceWidth,1,1);
  sculpt(this.head,M.skin,[[-.252,.021,.031,.022],[-.239,.070*d.jaw,.085,.012],[-.194,.145*d.jaw,.133,.014],[-.119,.184*d.faceWidth,.165,.004],[-.025,.219,.178,-.001],[.07,.217,.182,-.015],[.165,.193,.17,-.024],[.243,.131,.121,-.032],[.275,.008,.019,-.029]]);
  for(const side of [-1,1]){oval(this.head,M.skin,side*.203,-.055,-.021,.029,.055,.028);oval(this.head,skinShade,side*.217,-.058,.002,.016,.032,.012);oval(this.head,M.skin,side*.208,-.065,.014,.010,.027,.010);}
  this.eyes=group(this.head,0,.004,0);
  for(const side of [-1,1]){
   const ex=side*.086, eye=group(this.eyes,ex,.013,.158);eye.rotation.y=side*.36;
   const w=.065,h=.031*d.eyes,tilt=side*d.tilt;
   almond(eye,ink,w+.004,h+.004,.003,tilt);
   almond(eye,white,w,h,.010,tilt);
   const eyeball=group(eye,-side*.010,0,.026);
   oval(eyeball,iris,0,-.002,0,.026*d.eyes,.029*d.eyes,.006);
   oval(eyeball,dark,0,-.004,.007,.014*d.eyes,.022*d.eyes,.007);
   oval(eyeball,white,-.008,.011,.014,.008*d.eyes,.009*d.eyes,.004);
   oval(eyeball,white,.008,-.012,.012,.0035,.0045,.003);
   line(eye,ink,[[-w,-w*tilt,.012],[-w*.52,h*.96-w*.52*tilt,.021],[0,h+.004,.023],[w*.65,h*.62+w*.65*tilt,.020],[w,w*tilt,.010]],.007);
   if(d.eyes>1)line(eye,ink,[[side*w,.004+side*w*tilt,.01],[side*(w+.012),.011+side*w*tilt,.009]],.006);
   const brow=group(this.head,ex,.071,.157);brow.rotation.y=side*.33;brow.rotation.z=side*d.tilt;this.brows.push(brow);
   line(brow,M.hair,[[-.052,-.007,.003],[0,.006,.012],[.051,.002,.003]],d.eyes>1?.007:.010);
   if(d.eyes>1)oval(this.head,blush,side*.127,-.070,.133,.030,.012,.008);
  }
  // A small bridge and subtle nostril shadow, not a protruding ball.
  sculpt(this.head,M.skin,[[-.084,.019,.013,.181],[-.072,.030,.018,.182],[-.035,.021,.018,.185],[.025,.012,.008,.174]],0,0,0);
  line(this.head,skinShade,[[-.024,-.080,.182],[.0,-.087,.193],[.022,-.080,.182]],.0035);
  this.mouth=group(this.head,0,-.134,.153);
  line(this.mouth,lip,[[-.043,this.index===0||this.index===1?.010:.005,.002],[0,-.004,.015],[.043,this.index===3?.011:.005,.002]],.0055);
  line(this.mouth,skinShade,[[-.022,-.014,.012],[0,-.016,.016],[.022,-.014,.012]],.0038);
  this.openMouth=oval(this.mouth,ink,0,-.003,.014,.041,.018,.011);this.openMouth.visible=false;
  // Hair has a smooth cap and layered hand-designed tapered locks.
  oval(this.head,M.hair,0,.153,-.035,.236,.174,.195);
  oval(this.head,M.hair,0,.018,-.113,.221,.23,.126);
  const bangs=(a:number,b:number,c:number,w=.064,lit=false)=>strand(this.head,lit?M.light:M.hair,new T.Vector3(a,.242,.095),new T.Vector3(b,.15,.177),new T.Vector3(c,.045+(d.eyes>1?.008:0),.177),w,.052);
  if(d.hairStyle==='spikes'||d.hairStyle==='red'){
   const red=d.hairStyle==='red';
   for(let i=0;i<9;i++){
    const a=-.19+i*.0475, direction=i<4?-1:1;
    strand(this.head,i%5===0?M.light:M.hair,new T.Vector3(a,.225,-.060),new T.Vector3(a+direction*.035,.29,-.020),new T.Vector3(a+direction*(.070+((i*5)%4)*.014),.274+((i*7)%5)*.014,red?-.07:.014),.070,.082);
   }
   for(const [a,b,c] of [[-.18,-.15,-.17],[-.10,-.08,-.15],[-.04,.01,-.025],[.035,.066,.008],[.11,.14,.076],[.19,.20,.16]])bangs(a,b,c,.057,red&&a===-.04);
  }else if(d.hairStyle==='sweep'){
   for(let i=0;i<7;i++){const a=-.19+i*.06;strand(this.head,i===2?M.light:M.hair,new T.Vector3(a,.24,.054),new T.Vector3(a+.01,.16,.185),new T.Vector3(a-.102,.027+.017*i,.183),.075,.074);}
   for(const side of [-1,1]){strand(this.head,M.hair,new T.Vector3(side*.15,.18,-.055),new T.Vector3(side*.207,.075,-.018),new T.Vector3(side*.185,-.118,.052),.054,.085);strand(this.head,M.hair,new T.Vector3(side*.16,.135,-.095),new T.Vector3(side*.217,-.017,-.081),new T.Vector3(side*.184,-.13,-.072),.047,.055);}
  }else{
   for(const [a,b,c] of [[-.16,-.18,-.18],[-.09,-.08,-.13],[-.025,-.028,-.04],[.046,.06,.02],[.13,.15,.11],[.18,.20,.18]])bangs(a,b,c,.055,a===-.09);
   const long=d.hairStyle==='long';for(const side of [-1,1]){
    strand(this.head,M.hair,new T.Vector3(side*.165,.19,-.10),new T.Vector3(side*.226,-.05,-.055),new T.Vector3(side*.201,long?-.35:-.22,.028),.077,.12);
    strand(this.head,M.light,new T.Vector3(side*.18,.19,.062),new T.Vector3(side*.209,.015,.095),new T.Vector3(side*.19,long?-.33:-.21,.08),.043,.07);
   }
   if(d.hairStyle==='pony'||long){this.hairTail=group(this.head,0,-.03,-.16);
    for(let i=0;i<(long?7:5);i++){const x=(i-(long?3:2))*(long?.052:.038);strand(this.hairTail,M.hair,new T.Vector3(x*.55,.16,.0),new T.Vector3(x,-.06,-.045),new T.Vector3(x*(long?1.25:1.7),long?-.46+(i%2)*.035:-.41+(i%2)*.04,-.083),long?.064:.058,.073);
     if(i%2===0)strand(this.hairTail,M.light,new T.Vector3(x*.6,.11,.034),new T.Vector3(x,-.085,.013),new T.Vector3(x*1.1,-.22,.001),.019,.018);}
    if(d.hairStyle==='pony')oval(this.hairTail,M.trim,0,.13,.02,.08,.04,.06);
   }
  }
  // A second crest of ribbon-like specular locks makes the hair read as
  // intentional anime silhouettes rather than a smooth helmet.
  for(let i=0;i<5;i++){const a=-.17+i*.075,sign=d.hairStyle==='sweep'?-1:i<2?-1:1;
   strand(this.head,M.light,new T.Vector3(a,.252,-.042),new T.Vector3(a+sign*.023,.261,.045),new T.Vector3(a+sign*.045,.185,.127),.011,.013);
  }
  if(d.accessory==='glasses'){
   for(const side of [-1,1]){
    const rim=mesh(this.head,new T.TorusGeometry(.069,.0055,8,32),dark,side*.084,.02,.213,1.05,.75,1);
    line(this.head,dark,[[side*.145,.018,.218],[side*.193,.025,.18],[side*.217,.02,.04]],.006);
   }bar(this.head,dark,0,.012,.219,.045,.009,.009);
   line(this.head,M.trim,[[-.184,.165,.170],[-.158,.196,.19],[-.14,.15,.187]],.009);
  }
  if(d.accessory==='headphones'){
   for(const side of [-1,1]){oval(this.head,dark,side*.234,-.015,-.015,.049,.094,.083);oval(this.head,M.trim,side*.262,-.014,-.015,.023,.07,.059);}
   line(this.head,dark,[[-.235,.04,-.025],[-.19,.2,-.035],[0,.29,-.045],[.19,.2,-.035],[.235,.04,-.025]],.025);
  }
  // Limbs are connected articulated groups, not a rigid mesh. Model-to-world
  // orientation follows battle state, while local joints produce distinct attacks.
  const arm=(side:number):Limb=>{
   const pivot=group(this.body,side*.265*S,.535,0);
   const athletic=d.accessory==='bands';
   sculpt(pivot,M.coat,[[-.302,.070,.066],[-.25,.080,.078],[-.12,.101*S,.094],[-.025,.118*S,.107],[.075,.055,.056]]);
   line(pivot,clothHighlight,[[side*.07,-.01,.067],[side*.078,-.11,.057],[side*.067,-.22,.053]],.0045);
   if(athletic){
    line(pivot,M.trim,[[side*.095,.03,.036],[side*.102,-.125,.035],[side*.081,-.27,.026]],.014);
    line(pivot,M.shirt,[[side*.09,.04,.064],[side*.093,-.12,.06],[side*.066,-.27,.047]],.009);
   }
   const middle=group(pivot,0,-.292,0);
   sculpt(middle,M.coat,[[-.254,.061,.051],[-.19,.070,.060],[-.08,.078,.067],[0,.072,.065],[.045,.052,.051]]);
   line(middle,seam,[[side*.045,.018,.045],[side*.058,-.081,.044],[side*.050,-.22,.036]],.006);
   tube(middle,athletic?M.trim:M.shirt,.045,.071,.064,0,-.237,0,1,.87);
   if(d.accessory==='pin'||d.accessory==='tie')for(let k=0;k<3;k++)oval(middle,M.trim,side*.047,-.183-k*.018,.039,.009,.009,.007);
   const end=group(middle,0,-.269,0);
   // Sculpted knuckles and curled fingers give a convincing fighting fist.
   oval(end,M.skin,0,-.028,.007,.056,.051,.045);
   for(let j=0;j<4;j++){const xx=(j-1.5)*.025;oval(end,M.skin,xx,-.06,.025,.015,.038,.027);line(end,skinShade,[[xx-.009,-.072,.045],[xx,-.076,.050],[xx+.009,-.072,.045]],.002);}
   oval(end,M.skin,side*.049,-.021,.027,.024,.035,.026);
   if(athletic){tube(end,dark,.035,.056,.057,0,-.006,0,1,.94);line(end,M.trim,[[-.042,-.01,.042],[0,-.02,.051],[.042,-.01,.042]],.007);}
   return{pivot,middle,end};
  };
  this.arms=[arm(-1),arm(1)];
  const leg=(side:number):Limb=>{
   const pivot=group(this.body,side*.13,-.045,0),w=d.legWidth;
   sculpt(pivot,M.pants,[[-.456,.081*w,.067],[-.34,.091*w,.073],[-.22,.112*w,.083],[-.07,.12*w,.098],[.028,.070*w,.072]]);
   line(pivot,clothHighlight,[[side*.072,-.07,.071],[side*.074,-.235,.061],[side*.061,-.397,.053]],.005);
   if(d.accessory==='glasses'){
    // Independently moving coat panels closely follow each upper thigh and
    // cover the seam on jumps/kicks instead of crossing the leg silhouette.
    const pos:number[]=[],idx:number[]=[],rows=12,cols=20;
    // Open-front split long coat: dark trousers remain visible toward the
    // center; the outside and back drape from the waist, not like white shorts.
    for(let i=0;i<=rows;i++){const u=i/rows,y=.045-u*.35,rx=.128-.020*u,rz=.126-.018*u;for(let j=0;j<=cols;j++){
     const t=j/cols,a=side*(.27+t*3.42);pos.push(Math.sin(a)*rx,y,Math.cos(a)*rz+.006);
    }}
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const k=i*(cols+1)+j,n=k+cols+1; if(side>0)idx.push(k,n,k+1,k+1,n,n+1);else idx.push(k,k+1,n,k+1,n+1,n);}
    const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(pos,3));shell.setIndex(idx);shell.computeVertexNormals();mesh(pivot,shell,M.coat);
    line(pivot,seam,[[side*.038,-.27,.107],[side*.042,-.13,.116],[side*.045,.018,.120]],.0045);
   }
   const middle=group(pivot,0,-.44,0);
   sculpt(middle,M.pants,[[-.435,.067*w,.055],[-.35,.073*w,.055],[-.20,.081*w,.063],[-.065,.091*w,.071],[.028,.06*w,.056]]);
   line(middle,seam,[[side*.057,-.03,.056],[side*.059,-.18,.052],[side*.048,-.40,.041]],.006);
   const end=group(middle,0,-.43,0);
   // Shoes: layered heel, shaped toe, contrasting outsole and actual laces.
   sculpt(end,dark,[[-.12,.078,.102,.046],[-.107,.093,.137,.053],[-.067,.096,.158,.050],[-.015,.073,.107,.022],[.026,.063,.058,.001]]);
   sculpt(end,d.accessory==='bands'||d.accessory==='hood'?white:M.trim,[[-.126,.076,.109,.042],[-.115,.094,.155,.054],[-.10,.094,.151,.054]]);
   oval(end,clothHighlight,0,-.064,.135,.078,.029,.070);
   const lace=d.accessory==='bands'||d.accessory==='hood'?white:clothHighlight;
   for(let j=0;j<3;j++)line(end,lace,[[-.042,-.026-j*.012,.068+j*.025],[0,-.024-j*.012,.075+j*.025],[.042,-.026-j*.012,.068+j*.025]],.0045);
   return{pivot,middle,end};
  };
  this.legs=[leg(-1),leg(1)];
  // Feet touch y≈0; height 2.29 before roster-specific scaling.
  batchStatic(this.root,this.openMouth);this.root.userData.ready=true;this.root.userData.modelRevision=FighterRig.revision;
 }
 animate(f:Pick<Fighter,'pose'|'move'|'age'|'face'|'stun'|'y'|'vy'>,dt:number,freeze:boolean){
  if(!freeze)this.time+=dt;const t=this.time, wave=sin(t*8), bob=sin(t*3.8), attack=f.move&&f.move!=='dodge'?MOVES[f.move]:null, age=f.age;
  const left=this.arms[0],right=this.arms[1],ll=this.legs[0],rl=this.legs[1];
  this.body.rotation.set(0,0,0);this.head.rotation.set(.035,-f.face*.24,0);this.body.position.set(0,1.107+bob*.012,0);
  const reset=(l:Limb)=>{l.pivot.rotation.set(0,0,0);l.middle.rotation.set(0,0,0);l.end.rotation.set(0,0,0)};
  [...this.arms,...this.legs].forEach(reset);
  // Baseline guard-ready posture: staggered legs, bent elbows, athletic profile.
  left.pivot.rotation.set(-.72,.06,-.32);right.pivot.rotation.set(-.8,-.06,.28);left.middle.rotation.x=-1.06;right.middle.rotation.x=-1.10;left.end.rotation.z=.12;right.end.rotation.z=-.12;
  ll.pivot.rotation.set(-.24,.03,-.14);rl.pivot.rotation.set(.20,-.03,.14);ll.middle.rotation.x=.30;rl.middle.rotation.x=.25;this.body.position.y-=.025;
  // Distinct silhouettes at rest: compact boxer, angled speed stance,
  // poised reach user, athletic power stance, softer control and rhythm guard.
  const guardBias=[0,.11,-.12,.09,-.16,-.04][this.index]??0;
  this.body.rotation.y=guardBias;left.pivot.rotation.z=-.30-guardBias;right.pivot.rotation.z=.27+guardBias*.6;
  left.pivot.rotation.x-=guardBias*.7;right.pivot.rotation.x+=guardBias*.55;
  this.head.rotation.z=sin(t*1.6+this.index)*.018;
  if(f.pose==='walk'){
   this.body.position.y+=Math.abs(wave)*.035;this.body.rotation.x=.09;ll.pivot.rotation.x=wave*.52;rl.pivot.rotation.x=-wave*.52;ll.middle.rotation.x=Math.max(0,-wave)*.42;rl.middle.rotation.x=Math.max(0,wave)*.42;
   left.pivot.rotation.x=-.45-wave*.35;right.pivot.rotation.x=-.45+wave*.35;
  }
  if(f.pose==='jump'||f.y>.15){
   ll.pivot.rotation.x=-.65;rl.pivot.rotation.x=-.37;ll.middle.rotation.x=.9;rl.middle.rotation.x=.55;left.pivot.rotation.x=-.85;right.pivot.rotation.x=-.85;
  }
  if(f.pose==='guard'){
   this.body.rotation.x=-.12;this.body.position.y-=.08;this.head.rotation.x=.22;
   for(const a of this.arms){a.pivot.rotation.x=-1.3;a.middle.rotation.x=-1.35;}left.pivot.rotation.z=-.15;right.pivot.rotation.z=.15;
   ll.middle.rotation.x=.42;rl.middle.rotation.x=.42;
  }
  if(f.pose==='hurt'||f.stun>0){
   const recoil=clamp(f.stun/18);this.body.rotation.x=-.36*recoil;this.head.rotation.x=-.32*recoil;this.body.position.y-=.07*recoil;
   left.pivot.rotation.x=.6*recoil;right.pivot.rotation.x=.4*recoil;left.pivot.rotation.z=-.65;right.pivot.rotation.z=.65;ll.middle.rotation.x=.4;rl.middle.rotation.x=.4;
  }
  if(f.move==='dodge'){
   this.body.rotation.z=sin(Math.min(1,age/19)*Math.PI)*.5;this.body.position.y-=.13;ll.middle.rotation.x=.7;rl.middle.rotation.x=.72;left.pivot.rotation.x=-1;right.pivot.rotation.x=-1;
  }
  if(attack&&f.move){
   const wind=clamp(age/Math.max(1,attack.wind)), hit=age<attack.wind?0:age<attack.wind+attack.active?1:1-clamp((age-attack.wind-attack.active)/attack.recover), pull=age<attack.wind?sin(wind*Math.PI/2):0;
   const thrust=hit*1.0;
   this.body.rotation.y=-pull*.45+thrust*.37;this.body.rotation.x=.15*thrust;this.body.position.y-=.035+pull*.06;
   if(f.move==='light'){
    const lead=this.index===2||this.index===4?left:right,other=lead===left?right:left;
    lead.pivot.rotation.x=.48*pull-1.69*thrust-.15;lead.middle.rotation.x=-1.25*pull-.09*thrust;other.pivot.rotation.x=-1.06;this.body.rotation.y+=(lead===left?-1:1)*.22*thrust;
   }
   if(f.move==='heavy'){
    if(this.index===3||this.index===1){rl.pivot.rotation.x=-1.7*thrust-.2;rl.middle.rotation.x=.9*pull+.06;this.body.rotation.x=-.28*thrust;right.pivot.rotation.x=-1.1;left.pivot.rotation.x=-.6;this.body.rotation.y=-.38*pull+.27*thrust;}
    else{right.pivot.rotation.x=.82*pull-1.8*thrust-.13;right.middle.rotation.x=-1.45*pull-.1;left.pivot.rotation.x=-.9;this.body.rotation.y=-.63*pull+.48*thrust;rl.pivot.rotation.x=.38;}
   }
   if(f.move==='skill'||f.move==='assist'){
    for(const [i,a] of this.arms.entries()){a.pivot.rotation.x=-.5*pull-1.5*thrust;a.pivot.rotation.z=(i===0?-1:1)*(.71*pull+.2);a.middle.rotation.x=-1.4*pull-.2;}
    this.body.position.y+=.05*thrust;this.head.rotation.x=-.12*thrust;
   }
   if(f.move==='throw'){left.pivot.rotation.x=-1.2*thrust-.7*pull;right.pivot.rotation.x=-1.2*thrust-.7*pull;left.middle.rotation.x=-.4*thrust;right.middle.rotation.x=-.4*thrust;this.body.rotation.x=.22*thrust;}
  }
  if(f.pose==='down'){this.body.rotation.z=-f.face*1.24;this.body.position.y=.34;this.head.rotation.x=.13;left.pivot.rotation.z=-.65;right.pivot.rotation.z=.65;ll.pivot.rotation.x=.30;rl.pivot.rotation.x=-.32;}
  const exert=Boolean(f.move&&f.move!=='dodge')||f.pose==='hurt'||f.pose==='guard';
  const blink=Math.pow(Math.max(0,sin(t*1.2+this.index*.26)),78);
  this.eyes.scale.y=exert?.77:Math.max(.08,1-blink);
  this.brows.forEach((b,i)=>{b.rotation.z=(i===0?-1:1)*(exert?.25:(this.index===0||this.index===3?.16:.05));b.position.y=exert?.061:.071});
  this.mouth.scale.set(1,exert?1.12:1,1);this.openMouth.visible=Boolean(f.move&&f.move!=='dodge'&&attack&&age>=attack.wind-3&&age<attack.wind+attack.active+5)||f.pose==='hurt';
  if(this.hairTail){this.hairTail.rotation.x=sin(t*4.6)*.065+(f.pose==='walk'?.20:0)+(attack?.wind&&age<attack.wind?-.10:0);this.hairTail.rotation.z=sin(t*3.7)*.04+this.body.rotation.y*.23;}
  if(f.y<.035&&f.pose!=='down'&&f.pose!=='jump'){
   const foot=(l:Limb)=>l.end.localToWorld(new T.Vector3(0,-.123,.043)).y;
   const grounded=Math.min(foot(ll),foot(rl));const base=this.root.getWorldPosition(new T.Vector3()).y;
   this.body.position.y+=clamp((base-grounded)/this.root.scale.y,-.17,.17);
  }

 }
 dispose(){
  this.root.traverse(o=>{if(o instanceof T.Mesh&&o.geometry!==sphere&&o.geometry!==jointGeo&&o.geometry!==boxGeo)o.geometry.dispose()});
  this.mats.forEach(m=>m.dispose());
  this.root.clear();
 }
}
