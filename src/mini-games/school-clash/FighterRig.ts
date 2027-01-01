import * as T from 'three';
import { MOVES, type Fighter, type Move } from './engine';

/** Original stylized, fully jointed arena fighters. No copied meshes or external art. */
interface Design {
 skin:number; hair:number; gleam:number; iris:number; coat:number; trim:number; shirt:number; pants:number;
 height:number; shoulders:number; hairStyle:'spikes'|'sweep'|'bob'|'red'|'pony'|'long'; accessory:'pin'|'tie'|'glasses'|'bands'|'hood'|'headphones';
}
const DESIGNS:Design[]=[
 {skin:0xf5c7a7,hair:0x242833,gleam:0x536277,iris:0xb27836,coat:0x15243b,trim:0xdcb561,shirt:0xeaf1f6,pants:0x202d43,height:1.04,shoulders:1.08,hairStyle:'spikes',accessory:'pin'},
 {skin:0xf1c1a7,hair:0x212e53,gleam:0x566caa,iris:0x4b8bc9,coat:0x394c78,trim:0x91b8e7,shirt:0xeef5ff,pants:0x28354d,height:1.02,shoulders:.91,hairStyle:'sweep',accessory:'tie'},
 {skin:0xf4cbb5,hair:0x30283f,gleam:0x847698,iris:0x8c6ca5,coat:0xf0e8e4,trim:0x55bcd7,shirt:0x394767,pants:0x32384f,height:.94,shoulders:.85,hairStyle:'bob',accessory:'glasses'},
 {skin:0xeec39d,hair:0x8e2e26,gleam:0xec6547,iris:0x97452f,coat:0x3a2635,trim:0xf15b4e,shirt:0xf3e5cf,pants:0x342c41,height:1.10,shoulders:1.26,hairStyle:'red',accessory:'bands'},
 {skin:0xf5c4a0,hair:0x82492e,gleam:0xd49259,iris:0x718f55,coat:0x516647,trim:0xb9cd70,shirt:0xe6d2b3,pants:0x52433c,height:.96,shoulders:.9,hairStyle:'pony',accessory:'hood'},
 {skin:0xf5c9ad,hair:0x262a3f,gleam:0x626e97,iris:0x736ea7,coat:0x29344f,trim:0xd6a95f,shirt:0xf2ecdc,pants:0x303346,height:.98,shoulders:.86,hairStyle:'long',accessory:'headphones'},
];
const gradient=new T.DataTexture(new Uint8Array([75,75,75,255,140,140,140,255,220,220,220,255,255,255,255,255]),4,1,T.RGBAFormat);
gradient.minFilter=gradient.magFilter=T.NearestFilter;gradient.needsUpdate=true;
const sphere=new T.SphereGeometry(1,18,14), boxGeo=new T.BoxGeometry(1,1,1), jointGeo=new T.SphereGeometry(1,12,10);
function material(c:number){return new T.MeshToonMaterial({color:c,gradientMap:gradient});}
function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,sx=1,sy=1,sz=1){
 const r=new T.Mesh(g,m);r.position.set(x,y,z);r.scale.set(sx,sy,sz);r.castShadow=true;r.receiveShadow=true;p.add(r);return r;
}
function group(p:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
function oval(p:T.Object3D,m:T.Material,x:number,y:number,z:number,rx:number,ry:number,rz:number){return mesh(p,sphere,m,x,y,z,rx,ry,rz);}
function bar(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){const o=mesh(p,boxGeo,m,x,y,z,w,h,d);o.rotation.z=angle;return o;}
function tube(p:T.Object3D,m:T.Material,length:number,rt:number,rb:number,x:number,y:number,z:number,ovalX=1,ovalZ=1){
 const g=new T.CylinderGeometry(rt,rb,length,12,2);return mesh(p,g,m,x,y,z,ovalX,1,ovalZ);
}
function strand(p:T.Object3D,m:T.Material,a:T.Vector3,b:T.Vector3,c:T.Vector3,wide:number,depth:number){
 const centers=[a,a.clone().lerp(b,.75),b,c];const radii=[1,.88,.48,.04];const vertices:number[]=[],idx:number[]=[];const sides=8;
 for(let i=0;i<centers.length;i++){
  const tangent=centers[Math.min(i+1,centers.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize();
  const cross=tangent.clone().cross(new T.Vector3(0,0,1));if(cross.lengthSq()<.001)cross.copy(tangent).cross(new T.Vector3(0,1,0));cross.normalize();
  const normal=tangent.clone().cross(cross).normalize();
  for(let j=0;j<sides;j++){
   const t=j/sides*Math.PI*2,v=centers[i].clone().addScaledVector(cross,Math.cos(t)*wide*radii[i]).addScaledVector(normal,Math.sin(t)*depth*radii[i]);
   vertices.push(v.x,v.y,v.z);
  }
 }
 for(let i=0;i<centers.length-1;i++)for(let j=0;j<sides;j++){const n=(j+1)%sides,x=i*sides+j,y=i*sides+n,u=x+sides,v=y+sides;idx.push(x,u,y,y,u,v);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,m);
}
function line(p:T.Object3D,m:T.Material,pts:number[][],r=.01){const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a as [number,number,number])));return mesh(p,new T.TubeGeometry(curve,14,r,5,false),m);}
type Limb={pivot:T.Group;middle:T.Group;end:T.Group;};
const ZERO=()=>new T.Vector3();
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const sin=Math.sin;
export class FighterRig {
 readonly root=new T.Group(); readonly ready=true;
 readonly body:T.Group; readonly head:T.Group; readonly arms:[Limb,Limb]; readonly legs:[Limb,Limb];
 readonly eyes:T.Group; private time=0; private hairTail?:T.Group; private mats:T.Material[]=[];
 readonly materials:{skin:T.Material,hair:T.Material,light:T.Material,coat:T.Material,trim:T.Material,shirt:T.Material,pants:T.Material};
 constructor(readonly index:number,private ally=false){
  const d=DESIGNS[index]??DESIGNS[0], S=d.shoulders;
  const M=this.materials={skin:material(d.skin),hair:material(d.hair),light:material(d.gleam),coat:material(d.coat),trim:material(d.trim),shirt:material(d.shirt),pants:material(d.pants)};
  const dark=material(0x18202f),white=material(0xeff7ff),iris=material(d.iris),mouth=material(0x9c605d);this.mats=[...Object.values(M),dark,white,iris,mouth];
  this.root.scale.setScalar(d.height);this.body=group(this.root,0,1.107,0);
  // Torso: shoulder line, tapered waist, collar, tailored front panels.
  oval(this.body,M.pants,0,-.04,0,.24*S,.14,.15);
  const core=new T.LatheGeometry([new T.Vector2(.17,-.02),new T.Vector2(.22,.08),new T.Vector2(.22,.27),new T.Vector2(.29,.45),new T.Vector2(.26,.58),new T.Vector2(.15,.64)],20);
  mesh(this.body,core,M.coat,0,.04,0,S,1,.65);
  oval(this.body,M.shirt,0,.44,.165,.13,.25,.037);
  bar(this.body,M.trim,0,.25,.177,.025,.43,.013);
  // Lapels and two trim bands lie on the surface; the torso is visibly clothed.
  bar(this.body,M.coat,-.093,.46,.187,.13,.29,.035,-.37);
  bar(this.body,M.coat,.093,.46,.187,.13,.29,.035,.37);
  bar(this.body,M.trim,-.12,.47,.207,.026,.24,.015,-.4);
  bar(this.body,M.trim,.12,.47,.207,.026,.24,.015,.4);
  oval(this.body,M.skin,0,.67,0,.081,.11,.079);
  if(d.accessory==='pin'||d.accessory==='tie'||d.accessory==='headphones'){
   bar(this.body,M.trim,0,.42,.207,.063,.27,.023,.02);oval(this.body,dark,0,.58,.208,.049,.045,.026);
   oval(this.body,M.trim,-.16,.53,.172,.031,.028,.017);
  }
  if(d.accessory==='glasses'){
   bar(this.body,M.trim,0,.42,.203,.06,.2,.022);
   for(const x of [-.15,.15])bar(this.body,dark,x,.18,.155,.12,.017,.022);
  }
  if(d.accessory==='bands'){
   for(const x of [-.18,.18]){bar(this.body,M.trim,x,.26,.167,.022,.34,.024);bar(this.body,M.trim,x,.47,.168,.08,.035,.024);}
   bar(this.body,M.trim,0,.09,.163,.40,.044,.028);
  }
  if(d.accessory==='hood'){
   const hood=oval(this.body,M.coat,0,.60,-.07,.23,.12,.15);hood.rotation.x=.16;
   for(const x of [-.062,.062])line(this.body,M.trim,[[x,.58,.19],[x,.43,.21],[x,.34,.20]],.012);
   oval(this.body,M.trim,-.15,.48,.17,.047,.03,.023);
  }
  // Head: sculpted lower jaw and rounded cranium (front faces +Z).
  this.head=group(this.body,0,.89,0);
  const profile=[new T.Vector2(.018,-.27),new T.Vector2(.105,-.25),new T.Vector2(.165,-.20),new T.Vector2(.203,-.12),new T.Vector2(.218,.01),new T.Vector2(.205,.14),new T.Vector2(.168,.23),new T.Vector2(.055,.28)];
  mesh(this.head,new T.LatheGeometry(profile,28),M.skin,0,0,0,1,1,.85);
  for(const x of [-.216,.216])oval(this.head,M.skin,x,-.06,0,.045,.076,.035);
  this.eyes=group(this.head,0,0,.173);
  for(const side of [-1,1]){
   const ex=side*.084;
   const rim=oval(this.eyes,dark,ex,.006,.002,.063,.041,.019);rim.rotation.z=side*.08;
   const sclera=oval(this.eyes,white,ex,.005,.012,.057,.032,.015);sclera.rotation.z=side*.08;
   oval(this.eyes,iris,ex,-.001,.024,.027,.032,.012);
   oval(this.eyes,dark,ex,-.001,.034,.015,.024,.009);
   oval(this.eyes,white,ex-.009,.011,.042,.009,.01,.007);
   line(this.eyes,dark,[[ex-.055,.066,.002],[ex,.077,.008],[ex+.052,.061,.002]],.009);
  }
  oval(this.head,M.skin,0,-.05,.187,.033,.036,.053);
  line(this.head,mouth,[[-.055,-.121,.172],[0,-.127,.195],[.055,-.121,.172]],.008);
  // Hair has a smooth cap and layered hand-designed tapered locks.
  oval(this.head,M.hair,0,.133,-.028,.241,.187,.196);
  oval(this.head,M.hair,0,.02,-.11,.229,.228,.136);
  const bangs=(a:number,b:number,c:number,w=.064,lit=false)=>strand(this.head,lit?M.light:M.hair,new T.Vector3(a,.243,.127),new T.Vector3(b,.14,.206),new T.Vector3(c,.015,.198),w,.065);
  if(d.hairStyle==='spikes'||d.hairStyle==='red'){
   const red=d.hairStyle==='red';
   for(let i=0;i<8;i++){
    const a=-.18+i*.05, direction=i<4?-1:1;
    strand(this.head,i%5===0?M.light:M.hair,new T.Vector3(a,.21,-.015),new T.Vector3(a+direction*.035,.31,.007),new T.Vector3(a+direction*.095,.332+(i%3)*.032,red?-.03:.04),.077,.098);
   }
   for(const [a,b,c] of [[-.18,-.15,-.17],[-.10,-.08,-.15],[-.04,.01,-.025],[.035,.066,.008],[.11,.14,.076],[.19,.20,.16]])bangs(a,b,c,.057,red&&a===-.04);
  }else if(d.hairStyle==='sweep'){
   for(let i=0;i<7;i++){const a=-.19+i*.06;strand(this.head,i===2?M.light:M.hair,new T.Vector3(a,.24,.054),new T.Vector3(a+.01,.16,.185),new T.Vector3(a-.11,.005+.02*i,.192),.075,.074);}
   for(const side of [-1,1])oval(this.head,M.hair,side*.191,-.075,-.015,.071,.14,.13);
  }else{
   for(const [a,b,c] of [[-.16,-.18,-.18],[-.09,-.08,-.13],[-.025,-.028,-.04],[.046,.06,.02],[.13,.15,.11],[.18,.20,.18]])bangs(a,b,c,.055,a===-.09);
   const long=d.hairStyle==='long';for(const side of [-1,1]){
    oval(this.head,M.hair,side*.195,-.065,-.04,.082,long?.25:.19,.15);
    strand(this.head,M.light,new T.Vector3(side*.18,.19,.062),new T.Vector3(side*.209,.015,.095),new T.Vector3(side*.19,long?-.33:-.21,.08),.043,.07);
   }
   if(d.hairStyle==='pony'||long){this.hairTail=group(this.head,0,-.03,-.16);
    oval(this.hairTail,M.hair,0,-.11,-.03,long?.21:.125,long?.35:.31,.10);
    oval(this.hairTail,M.light,0,-.07,-.04,long?.15:.075,long?.23:.2,.08);
    if(d.hairStyle==='pony')oval(this.hairTail,M.trim,0,.13,.02,.08,.04,.06);
   }
  }
  if(d.accessory==='glasses'){
   for(const side of [-1,1]){
    const rim=mesh(this.head,new T.TorusGeometry(.066,.0065,8,24),dark,side*.084,.004,.218,1.05,.72,1);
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
   const pivot=group(this.body,side*.268*S,.535,.0);
   oval(pivot,M.coat,0,-.055,0,.12*S,.13,.12);
   tube(pivot,M.coat,.285,.103*S,.075*S,0,-.145,0,1,.88);
   const middle=group(pivot,0,-.292,0);oval(middle,M.coat,0,0,0,.075,.083,.075);
   tube(middle,M.coat,.252,.078,.063,0,-.126,0,1,.84);
   tube(middle,d.accessory==='bands'?M.trim:M.shirt,.047,.068,.068,0,-.236,0,1,.91);
   const end=group(middle,0,-.269,0);
   oval(end,M.skin,0,-.035,.016,.071,.079,.063);oval(end,M.skin,side*.051,-.017,.043,.026,.047,.026);
   return{pivot,middle,end};
  };
  this.arms=[arm(-1),arm(1)];
  const leg=(side:number):Limb=>{
   const pivot=group(this.body,side*.135,-.035,0);
   oval(pivot,M.pants,0,0,0,.12,.105,.12);tube(pivot,M.pants,.445,.123,.086,0,-.22,0,1,.82);
   const middle=group(pivot,0,-.44,0);oval(middle,M.pants,0,0,0,.089,.09,.081);
   tube(middle,M.pants,.43,.086,.066,0,-.21,0,1,.79);
   const end=group(middle,0,-.43,0);
   oval(end,dark,0,-.067,.052,.095,.074,.151);
   bar(end,M.trim,0,-.096,.07,.175,.022,.235);
   return{pivot,middle,end};
  };
  this.legs=[leg(-1),leg(1)];
  // Feet touch y≈0; height 2.29 before roster-specific scaling.
  this.root.userData.ready=true;
 }
 animate(f:Pick<Fighter,'pose'|'move'|'age'|'face'|'stun'|'y'|'vy'>,dt:number,freeze:boolean){
  if(!freeze)this.time+=dt;const t=this.time, wave=sin(t*8), bob=sin(t*3.8), attack=f.move&&f.move!=='dodge'?MOVES[f.move]:null, age=f.age;
  const left=this.arms[0],right=this.arms[1],ll=this.legs[0],rl=this.legs[1];
  this.body.rotation.set(0,0,0);this.head.rotation.set(.035,0,0);this.body.position.set(0,1.107+bob*.012,0);
  const reset=(l:Limb)=>{l.pivot.rotation.set(0,0,0);l.middle.rotation.set(0,0,0);l.end.rotation.set(0,0,0)};
  [...this.arms,...this.legs].forEach(reset);
  // Baseline guard-ready posture: staggered legs, bent elbows, athletic profile.
  left.pivot.rotation.set(-.72,0,-.22);right.pivot.rotation.set(-.8,0,.19);left.middle.rotation.x=-1.02;right.middle.rotation.x=-1.07;
  ll.pivot.rotation.set(-.16,0,-.085);rl.pivot.rotation.set(.15,0,.085);ll.middle.rotation.x=.17;rl.middle.rotation.x=.17;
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
   if(f.move==='light'){right.pivot.rotation.x=.45*pull-1.56*thrust-.15;right.middle.rotation.x=-1.25*pull-.13*thrust;left.pivot.rotation.x=-.8;}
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
  if(this.hairTail)this.hairTail.rotation.x=sin(t*5)*.055+(f.pose==='walk'?.18:0);
  this.eyes.scale.y=sin(t*1.2)>0.996?.18:1;
 }
 dispose(){
  this.root.traverse(o=>{if(o instanceof T.Mesh&&o.geometry!==sphere&&o.geometry!==jointGeo&&o.geometry!==boxGeo)o.geometry.dispose()});
  this.mats.forEach(m=>m.dispose());
  this.root.clear();
 }
}
