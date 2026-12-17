import type {SluiceFlow} from './fantasiaSluice';
import {WATER_DIVIDER} from './fantasiaWaterDivider';
import {RUIN_COURT_RELIEF} from './fantasiaRuinCourt';
import {RUIN_INSCRIPTION} from './fantasiaRuinInscription';
import {villageRequest} from './fantasiaVillageRequestData';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { FANTASIA_EXTENT,FANTASIA_ROADS,FANTASIA_RUIN,FANTASIA_TREES,FANTASIA_VILLAGE,roadDistance,terrainHeight } from './fantasiaEngine';

import {FANTASIA_TIME_CYCLE,type FantasiaSky} from './fantasiaTime';

const color=(value:string)=>new T.Color(value);
const green=color('#697858'),dark=color('#465944'),dry=color('#9e9068'),rock=color('#6a7278'),snow=color('#d9e3df');
const roadEdge=color('#948568'),roadCore=color('#ac9877');
const terracotta='#7b463c',charcoal='#292f33',wood='#674b3a',stone='#797a6e';
const rnd=(n:number)=>((Math.imul(n+31,0x45d9f3b)^(n*113))>>>0)/4294967296;

function colorGeometry(geometry:T.BufferGeometry,shade:T.Color) {
 geometry.deleteAttribute('uv');
 const clean=geometry.index?geometry.toNonIndexed():geometry;
 if(clean!==geometry)geometry.dispose();
 const rgb=new Float32Array(clean.attributes.position.count*3);
 for(let i=0;i<rgb.length;i+=3)shade.toArray(rgb,i);
 clean.setAttribute('color',new T.BufferAttribute(rgb,3));
 return clean;
}

type PropBatch={ parts:T.BufferGeometry[]; put:(g:T.BufferGeometry,c:string)=>void;
 box:(w:number,h:number,d:number,x:number,y:number,z:number,c:string,ry?:number,rx?:number,rz?:number)=>void;
 into:(parent:T.Object3D)=>void; };
function batch():PropBatch {
 const parts:T.BufferGeometry[]=[];
 const put=(g:T.BufferGeometry,c:string)=>{parts.push(colorGeometry(g,color(c)));};
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,c:string,ry=0,rx=0,rz=0)=>{
  const g=new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);put(g,c);
 };
 function into(parent:T.Object3D){
  if(!parts.length)return;
  const combined=mergeGeometries(parts);
  for(const p of parts)p.dispose();
  if(!combined)return;
  const mesh=new T.Mesh(combined,new T.MeshLambertMaterial({vertexColors:true}));
  mesh.name='fantasia-world-props';
  parent.add(mesh);
 }
 return {parts,put,box,into};
}

function terrain(){
 const inset=FANTASIA_EXTENT+12;
 const g=new T.PlaneGeometry(inset*2,inset*2,112,112).rotateX(-Math.PI/2);
 const p=g.attributes.position,c=new Float32Array(p.count*3),shade=new T.Color();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=terrainHeight(x,z);
  p.setY(i,y);
  const patch=.5+.23*Math.sin(x*.21+z*.21)+.14*Math.cos(x*.47-z*.35);
  shade.copy(green).lerp(dark,patch);
  if(y>11)shade.lerp(dry,Math.min(.57,(y-11)*.035));
  if(y>19)shade.lerp(rock,Math.min(.84,(y-19)*.067));
  if(y>29)shade.lerp(snow,Math.min(.96,(y-29)*.115));
  shade.multiplyScalar(.92+rnd(i)*.14).toArray(c,i*3);
 }
 g.computeVertexNormals();g.setAttribute('color',new T.BufferAttribute(c,3));
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));
 mesh.name='fantasia-terrain';return mesh;
}

function trails(){
 const points:number[]=[],colors:number[]=[];
 const widths=[-1,-.64,.64,1];
 const makeRow=(x:number,z:number,nx:number,nz:number,w:number,lift:number)=>{
  return widths.map((f,i)=>{
   const x1=x+nx*w*f,z1=z+nz*w*f;
   return {pos:[x1,terrainHeight(x1,z1)+lift,z1],rgb:(i===0||i===3?roadEdge:roadCore).toArray()};
  });
 };
 for(const [roadIndex,road] of FANTASIA_ROADS.entries()){
  let last:ReturnType<typeof makeRow>|undefined;
  for(let i=1;i<road.length;i++){
   const [x1,z1]=road[i-1],[x2,z2]=road[i],dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
   const steps=Math.ceil(len/.8);
   for(let k=0;k<=steps;k++){
    if(k===0&&i>1)continue;
    const t=k/steps,width=1.35+Math.cos((i+t)*1.6)*.14;
    const row=makeRow(x1+dx*t,z1+dz*t,-dz/len,dx/len,width,.11+roadIndex*.012);
    if(last)for(let j=1;j<row.length;j++){
     for(const v of [last[j-1],row[j-1],last[j],last[j],row[j-1],row[j]]){
      points.push(...v.pos);colors.push(...v.rgb);
     }
    }
    last=row;
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();
 return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}

function homes():T.Group {
 const result=new T.Group(), b=batch();
 for(let i=0;i<FANTASIA_VILLAGE.length;i++){
  const node=FANTASIA_VILLAGE[i],dir=node.rotation===0?1:-1,ground=terrainHeight(node.x,node.z);
  const w=node.large?6.1:4.8,d=node.large?5.3:3.9;
  const plaster=['#a49370','#ac9b7c','#898e87','#a99277','#948676'][i];
  const box=(bw:number,bh:number,bd:number,x:number,y:number,z:number,c:string)=>b.box(bw,bh,bd,node.x+x*dir,ground+y,node.z+z*dir,c);
  // Foundation starts below ground; it cannot float over the elevation grid.
  box(w+.23,1.03,d+.2,0,.18,0,stone);
  box(w,2.36,d,0,1.55,0,plaster);
  for(const x of [-w/2+.04,w/2-.04])for(const z of [-d/2+.02,d/2-.02])box(.18,2.45,.20,x,1.58,z,wood);
  box(w+.10,.16,d+.08,0,2.57,0,wood);
  const eave=2.69,ridge=node.large?4.5:3.98,gable=new T.Shape();
  gable.moveTo(-w*.57,eave);gable.lineTo(0,ridge);gable.lineTo(w*.57,eave);gable.closePath();
  b.put(new T.ExtrudeGeometry(gable,{depth:d+.36,bevelEnabled:false}).translate(node.x,ground,node.z-d/2-.18),i%2?charcoal:terracotta);
  for(const x of [-1,1])b.box(Math.hypot(w*.56,ridge-eave),.12,d+.58,node.x+x*w*.28,ground+(ridge+eave)*.5,node.z,i%2?'#485357':'#985844',0,0,-x*Math.atan2(ridge-eave,w*.57));
  box(.21,.19,d+.65,0,ridge-.01,0,'#5a4540');
  box(.52,1.12,.51,w*.24,ridge-.24,-d*.26,'#6a655e');
  box(.65,.15,.62,w*.24,ridge+.33,-d*.26,'#53514e');
  box(.94,1.51,.12,0,.91,d/2+.05,'#402e2b');
  box(.68,1.27,.06,0,.86,d/2+.11,'#725544');
  box(.11,.12,.07,.21,.88,d/2+.15,'#c9a06a');
  box(1.25,.18,.41,0,.24,d/2+.15,stone);
  for(const x of [-w*.31,w*.31]){
   for(const face of [-1,1]){
    box(.78,.74,.11,x,1.84,(d/2+.035)*face,'#584637');
    box(.58,.52,.12,x,1.85,(d/2+.045)*face,'#c3ab6d');
    box(.065,.52,.135,x,1.85,(d/2+.05)*face,'#795d44');
    box(.63,.06,.135,x,1.84,(d/2+.05)*face,'#795d44');
    box(.9,.1,.24,x,1.43,(d/2+.115)*face,wood);
   }
  }
 }
 for(const dir of [-1,1])for(let i=0;i<8;i++){
  const x=dir*(2.9+.17*i),z=13+i*1.06,base=terrainHeight(x,z);
  b.box(.13,.7,.14,x,base+.33,z,'#645242');
  if(i<7)b.box(.095,.10,1.08,x+dir*.086,base+.51,z+.53,'#896a4f',.16*dir);
 }
 for(const [x,z] of [[villageRequest.lantern.x,villageRequest.lantern.z],[3.4,1],[-2.9,-12],[23,-4],[34,-8]]){
  const y=terrainHeight(x,z);
  b.box(.15,2.14,.15,x,y+1.05,z,'#594533');
  b.box(.34,.43,.33,x,y+1.96,z,'#c5a25f');
  b.box(.45,.13,.46,x,y+2.22,z,'#403d34');
  b.box(.44,.15,.45,x,y+1.7,z,'#403d34');
 }
 b.into(result);return result;
}
function resident():T.Group{
 const group=new T.Group(),b=batch(),{x,z}=villageRequest.resident,y=terrainHeight(x,z);
 group.name='village-resident-mina';
 // Static cloth silhouette and hair, using the same inexpensive batched geometry as nearby houses.
 for(const side of [-1,1]){
  b.box(.19,.29,.31,x+side*.16,y+.145,z,'#403a37');
  b.box(.16,.47,.18,x+side*.36,y+.77,z,'#96613f',0,0,side*.14);
 }
 b.put(new T.CylinderGeometry(.29,.39,.73,6).translate(x,y+.6,z),'#477b70');
 b.box(.5,.12,.42,x,y+.93,z,'#e1b67c');
 b.put(new T.SphereGeometry(.26,8,5).translate(x,y+1.20,z),'#daa37b');
 b.put(new T.SphereGeometry(.276,8,5,0,Math.PI*2,0,Math.PI*.63).translate(x,y+1.24,z),'#684537');
 b.put(new T.OctahedronGeometry(.17,0).scale(1,1.38,1).translate(x,y+1.82,z),'#f0c278');
 for(const side of [-1,1]){
  b.box(.043,.041,.023,x+side*.096,y+1.215,z+.24,'#322428');
  b.put(new T.SphereGeometry(.08,6,5).scale(1,1.9,1).translate(x+.237*side,y+1.16,z+.09),'#684537');
 }
 b.put(new T.CylinderGeometry(.32,.395,.14,9).translate(x,y+.97,z),'#7c3942');
 b.put(new T.OctahedronGeometry(.061).translate(x,y+.98,z+.364),'#ffcf76');
 b.into(group);return group;
}
function shrine():T.Group{
 const result=new T.Group(),b=batch(),x=36,z=-12,g=terrainHeight(x,z);
 b.box(10,.38,8,x,g+.08,z,'#706f67');
 b.box(7,.17,4.5,x,g+.31,z,'#85877c',.06);
 for(let i=0;i<FANTASIA_RUIN.length;i++){
  const p=FANTASIA_RUIN[i],y=terrainHeight(p.x,p.z),h=i===4?5.25:i===2?2.7:3.4;
  b.box(1.45,.35,1.44,p.x,y+.13,p.z,'#60675e');
  b.put(new T.CylinderGeometry(.47,.57,h,7).translate(p.x,y+h*.5+.17,p.z),'#858579');
  b.box(1.17,.29,1.12,p.x,y+h+.18,p.z,'#9e9c88',.08*i);
  b.box(.93,.14,1.16,p.x,y+.44,p.z,'#757e65',.07*i);
 }
 b.box(8.15,.43,.8,36.5,g+3.90,-8,'#797c71');
 b.put(new T.OctahedronGeometry(.66,0).scale(.51,1.55,.55).translate(37,g+5.42,-20),'#68afab');
 // A low marker in the south court; outside the ruin platform and all colliders.
 // Recess-looking inlay above the existing courtyard slab; this adds no collider.
 const court=RUIN_COURT_RELIEF,top=g+.405;
 b.box(1.54,.026,.98,court.x,top,court.z,'#484f4c');
 b.put(new T.CylinderGeometry(.25,.25,.027,10).translate(court.x,top+.016,court.z),'#91bcb0');
 for(const side of [-1,1]){
  b.box(.61,.027,.065,court.x+.42*side,top+.018,court.z-.17,'#98c9b9',.47*side);
 }
 // Low exposed branching channels, purely cosmetic; they do not change terrain or collision.
 const fork=WATER_DIVIDER,base=terrainHeight(fork.x,fork.z);
 b.box(1.76,.10,1.16,fork.x,base+.035,fork.z,'#4c514d',.06);
 b.box(.18,.018,.51,fork.x,base+.093,fork.z+.25,'#a7c3ba');
 b.box(.16,.020,.69,fork.x-.31,base+.094,fork.z-.14,'#95bbb0',-.68);
 b.box(.11,.017,.48,fork.x+.32,base+.091,fork.z-.15,'#7d9f96',.87);
 const stone=RUIN_INSCRIPTION,y=terrainHeight(stone.x,stone.z);
 b.box(.92,.15,.64,stone.x,y+.04,stone.z,'#646a62');
 b.box(.71,.35,.21,stone.x,y+.17,stone.z,'#8e9583');
 for(let line=0;line<3;line++)
  b.box(.46-line*.055,.024,.018,stone.x,y+.14+line*.066,stone.z+.106,'#595f55');
 for(let i=0;i<13;i++){
  const px=x+(rnd(i+501)-.5)*13,pz=z+(rnd(i*8+41)-.5)*14;
  b.box(.6+rnd(i+11)*.72,.25+rnd(i+66)*.37,.67,px,terrainHeight(px,pz)+.13,pz,i%3?'#7b8275':'#5c6759',i*.5,.13*i);
 }
 b.into(result);return result;
}

// Two continuous, deterministic ridgelines outside the walkable terrain.
// Vertex shading keeps snow pockets on steep faces and valleys in blue haze.
function highlands(){
 const points:number[]=[],colors:number[]=[];
 for(let layer=0;layer<2;layer++){
  const count=224;
  const vertex=(i:number,row:number)=>{
   const a=(i%count)*Math.PI*2/count;
   const peak=Math.pow(.5+.5*Math.cos(9*a+layer*2+Math.sin(a*5)),2);
   const relief=peak*27+Math.sin(a*17)*5+Math.sin(a*39)*3+Math.sin(79*a)*1.6;
   const crest=19+layer*16+relief;
   const radius=FANTASIA_EXTENT+44+layer*24+row*4+Math.cos(7*a)*4+Math.sin(35*a)*2;
   const y=row===0?-12:row===3?crest:row===2?Math.max(crest*.45,Math.min(crest-.5,29+layer*9+Math.cos(31*a)*4)):crest*.32;
   points.push(radius*Math.sin(a),y,radius*Math.cos(a));
   const tint=color(layer?'#76859b':'#3c5360').lerp(snow,T.MathUtils.smoothstep(y,24+layer*10,38+layer*9));
   tint.multiplyScalar(.86+.13*Math.sin(27*a)+.07*Math.cos(73*a)).toArray(colors,colors.length);
  };
  for(let i=0;i<count;i++)for(let j=0;j<3;j++){
   vertex(i,j);vertex(i,j+1);vertex(i+1,j);
   vertex(i+1,j);vertex(i,j+1);vertex(i+1,j+1);
  }
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geom.computeVertexNormals();
 const mountains=new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 mountains.name='gakurodia-highlands';
 return mountains;
}

function foliage():T.Group {
 const root=new T.Group(),obj=new T.Object3D();
 const make=(g:T.BufferGeometry,n:number)=>{
  const m=new T.InstancedMesh(g,new T.MeshLambertMaterial(),n);
  root.add(m); return m;
 };
 const n=FANTASIA_TREES.length,trunk=make(new T.CylinderGeometry(.14,.31,4.5,6),n);
 const leaves=[0,1,2].map(()=>make(new T.ConeGeometry(2.2,3.15,7),n));
 const leafColors=[color('#324b3e'),color('#3f5e50'),color('#526b56')];
 FANTASIA_TREES.forEach((t,i)=>{
  const y=terrainHeight(t.x,t.z),s=t.size;
  obj.rotation.set(0,i*.7,0);obj.scale.set(s,s,s);
  obj.position.set(t.x,y+2.23*s,t.z);obj.updateMatrix();
  trunk.setMatrixAt(i,obj.matrix);trunk.setColorAt(i,color(i%2?'#635344':'#4c493f'));
  leaves.forEach((layer,n)=>{
   const w=1-n*.19;
   obj.position.set(t.x,y+(3.33+n*1.3)*s,t.z);
   obj.rotation.y=i*.7+n*.13;obj.scale.set(w*s,(1-n*.11)*s,w*s);obj.updateMatrix();
   layer.setMatrixAt(i,obj.matrix);
   layer.setColorAt(i,leafColors[t.palette].clone().multiplyScalar(1+n*.12));
  });
 });
 const rockCount=82,m=make(new T.DodecahedronGeometry(1,0),rockCount);
 for(let i=0,j=0;i<900&&j<rockCount;i++){
  const x=(rnd(i+99)*2-1)*84,z=(rnd(28*i+300)*2-1)*84;
  if(roadDistance(x,z)<2.4||Math.hypot(x,z)<19||Math.hypot(x-36,z+13)<15)continue;
  const s=.3+rnd(149*i+21)*.71;
  obj.position.set(x,terrainHeight(x,z)+.13,z);obj.rotation.set(.2*i,.8*i,-.12*i);obj.scale.set(s*1.42,s*.56,s);
  obj.updateMatrix();m.setMatrixAt(j,obj.matrix);m.setColorAt(j++,rock.clone().multiplyScalar(.82+rnd(i+10)*.32));
 }
 const meadowSize=1250;
 const tuftGeometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
   -.13,0,0, .02,.39,.05, .04,0,0, .01,0,0, .24,.29,.11, .14,0,0,
   0,0,-.14, -.02,.36,-.03, 0,0,.05, 0,0,.02, -.12,.25,.22, 0,0,.14,
  ],3));
 tuftGeometry.computeVertexNormals();
 const tufts=new T.InstancedMesh(tuftGeometry,new T.MeshLambertMaterial({side:T.DoubleSide}),meadowSize);
 root.add(tufts);
 let meadow=0;
 for(let i=0;i<3100&&meadow<meadowSize;i++){
  const x=(rnd(411+i)*2-1)*56,z=(rnd(39*i+173)*2-1)*58;
  if(roadDistance(x,z)<1.58||terrainHeight(x,z)>18||
   FANTASIA_VILLAGE.some(h=>Math.abs(h.x-x)<3.3&&Math.abs(h.z-z)<3)||
   Math.hypot((x-36)*.8,z+13)<6.6)continue;
  const scale=.62+rnd(107*i+11)*.93;
  obj.position.set(x,terrainHeight(x,z)-.075,z);obj.rotation.set(0,i*.58,0);obj.scale.setScalar(scale);obj.updateMatrix();
  tufts.setMatrixAt(meadow,obj.matrix);tufts.setColorAt(meadow++,color(i%4===0?'#a29a68':i%2?'#758b58':'#5b7753'));
 }
 tufts.count=meadow;
 return root;
}

const atmosphereStops=[
 // Minute, zenith, horizon/fog, ambient sky, bounce, sun, ambient and direct power, stars.
 [0,'#142849','#334d6c','#a7c4e6','#a5b0ca','#aac2ed',1.48,.47,1],
 [300,'#162c50','#3b5576','#aabedb','#a2b0c3','#b3caed',1.48,.46,.95],
 [365,'#414e78','#d79789','#e7c0bb','#a78b8d','#f6a985',1.51,.79,.26],
 [470,'#568aa8','#dacdad','#fff0d5','#8a9b82','#ffd9a0',1.72,1.65,0],
 [735,'#508cb2','#b9d0ce','#f5f1dc','#90a18c','#fff1ca',1.89,1.95,0],
 [1035,'#758eab','#d9c5a8','#f3e2c9','#91a08b','#f8d3a1',1.74,1.60,0],
 [1130,'#676787','#ed9f76','#f2cbb2','#ab9191','#f9a87a',1.53,1.06,.10],
 [1200,'#3f537e','#927f9b','#c2bfdd','#ab9fb5','#b8c6e9',1.42,.64,.66],
 [1280,'#162a4b','#395373','#a9bbdc','#a4b0c6','#a4bde9',1.49,.48,.98],
 [1440,'#142849','#334d6c','#a7c4e6','#a5b0ca','#aac2ed',1.48,.47,1],
].map(([time,...params])=>({time:Number(time), colors:params.slice(0,5).map(v=>color(String(v))),
 values:params.slice(5).map(Number)}));
const mistTint=color('#b3bcc5');

function atmosphere(){
 const material=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:color('#5b86a1')},edge:{value:color('#c6c4aa')},sunlight:{value:color('#f4d6a0')},
   sunDir:{value:new T.Vector3(-.53,.34,-.74)},stars:{value:0},clouds:{value:.27},drift:{value:0}},
  vertexShader:`
   varying vec3 vRay;
   void main(){
    vRay=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    gl_Position.z=gl_Position.w;
   }`,
  fragmentShader:`
   uniform vec3 top,edge,sunlight,sunDir;
   uniform float stars,clouds,drift;
   varying vec3 vRay;
   void main(){
    vec3 view=normalize(vRay);
    float height=smoothstep(-.04,.65,view.y);
    vec3 c=mix(edge,top,height);
    float ray=max(0.0,dot(view,sunDir));
    float glow=pow(ray,13.0);
    c=mix(c,sunlight,glow*.44*(1.0-stars));
    // Loop-free sky: a drifting cloud field with a softly lit rim.
    vec2 p=vec2(view.x+view.z*.33,view.y*1.68+view.z*.18);
    p.x+=drift;
    float h=sin(p.x*10.5+p.y*7.2)+sin(p.x*13.7-p.y*15.6)*.47
     +sin(p.x*24.1+p.y*13.4)*.25+sin(p.x*41.2-p.y*32.6)*.14;
    float cloud=smoothstep(1.24-clouds,1.55-clouds,h)*smoothstep(.09,.26,view.y);
    c=mix(c,mix(edge,vec3(.82,.83,.83),.56*(1.0-stars)),cloud*(.2+.58*clouds));
    if(stars>.015&&view.y>.08){
     vec2 uv=vec2(atan(view.z,view.x)*53.0,view.y*97.0);
     float seed=fract(sin(dot(floor(uv),vec2(128.9,238.1)))*43858.5);
     float veil=.37+.065*sin(view.x*6.0+view.z*4.0+drift)+.03*sin(view.z*17.0);
     float ribbon=exp(-abs(view.y-veil)*13.0)*(.64+.36*sin(uv.x*1.9+drift*3.0));
     c+=ribbon*stars*(1.0-cloud)*vec3(.026,.19,.145);
     float sparkle=(1.0-smoothstep(.013,.135,length(fract(uv)-.5)))*step(.963,seed);
     c+=sparkle*stars*(1.0-cloud*.8)*vec3(.48,.58,.79);
    }
    c+=smoothstep(.9994,.9998,dot(view,normalize(vec3(.38,.53,-.58))))*stars*vec3(.45,.53,.73)*(1.0-cloud*.67);
    gl_FragColor=vec4(c,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
 });
 const sky=new T.Mesh(new T.SphereGeometry(216,22,14),material);
 sky.frustumCulled=false;sky.renderOrder=-100;return sky;
}

// These materials light the existing grooves; none of these meshes participate in movement.
function sluiceWater(){
 const {x,z}=WATER_DIVIDER,y=terrainHeight(x,z)+.112;
 const material=new T.MeshBasicMaterial({color:'#68e6ff'});
 const surface=(width:number,length:number,dx:number,dz:number,rotation=0)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(width,.008,length),material);
  mesh.position.set(x+dx,y,z+dz);mesh.rotation.y=rotation;return mesh;
 };
 const streams=new T.Group(),shallow=surface(.095,.47,.32,-.15,.87);
 streams.add(surface(.145,.50,0,.25),surface(.135,.68,-.31,-.14,-.68),shallow);
 streams.visible=false;
 return {streams,setFlow(flow:SluiceFlow){streams.visible=flow!=='dry';shallow.visible=flow==='both';}};
}

export function createFantasiaWorld(scene:T.Scene){
 scene.background=color('#91adbb');
 const fog=new T.FogExp2('#a3bbc4',.0078);scene.fog=fog;
 const g=new T.Group();g.name='gakuro-fantasia-environment';
 const sky=atmosphere(), u=sky.material.uniforms;
 const water=sluiceWater();
 g.add(sky,highlands(),terrain(),trails(),homes(),resident(),shrine(),foliage(),water.streams);
 const ambient=new T.HemisphereLight('#fff0d5','#80938a',1.85);
 const sunlight=new T.DirectionalLight('#ffe1ac',2.0);
 scene.add(g,ambient,sunlight);
 let previousMinute=-1;
 return {setSluiceFlow:water.setFlow,update(state:FantasiaSky,reducedMotion:boolean){
  const rounded=Math.floor(state.minute);
  if(rounded===previousMinute)return;
  previousMinute=rounded;
  const minute=state.minuteOfDay,index=atmosphereStops.findIndex((p,i)=>i>0&&p.time>minute);
  const before=atmosphereStops[index-1],after=atmosphereStops[index];
  const t=(minute-before.time)/(after.time-before.time),smooth=t*t*(3-2*t);
  const blend=(target:T.Color,i:number)=>target.copy(before.colors[i]).lerp(after.colors[i],smooth);
  const n=(i:number)=>before.values[i]+(after.values[i]-before.values[i])*smooth;
  blend(u.top.value,0);blend(u.edge.value,1);blend(ambient.color,2);blend(ambient.groundColor,3);blend(sunlight.color,4);
  u.edge.value.lerp(mistTint,state.mist*.20);
  u.sunlight.value.copy(sunlight.color);
  u.stars.value=n(2);u.clouds.value=state.clouds;
  u.drift.value=reducedMotion?0:Math.sin(state.minute/FANTASIA_TIME_CYCLE*Math.PI*2)*.65;
  const angle=(minute/1440-.24)*Math.PI*2;
  u.sunDir.value.set(Math.cos(angle)*-.70,Math.sin(angle)*.63,-.61).normalize();
  sunlight.position.copy(u.sunDir.value).multiplyScalar(60);
  sunlight.position.y=Math.max(sunlight.position.y,12);
  ambient.intensity=n(0);sunlight.intensity=n(1)*(1-state.mist*.30);
  // Haze moves distant silhouettes into the sky without obscuring the path.
  fog.color.copy(u.edge.value);fog.density=.0063+state.mist*.0054;
 }};
}

export function createFantasiaAvatar(scene:T.Scene){
 const group=new T.Group(); group.name='gakuro-fantasia-player';
 const cloth=new T.MeshLambertMaterial({color:'#2d5660'});
 const skin=new T.MeshLambertMaterial({color:'#cda584'});
 const dark=new T.MeshLambertMaterial({color:'#34383c'});
 const cape=new T.MeshLambertMaterial({color:'#753c43',side:T.DoubleSide});
 const buckle=new T.MeshLambertMaterial({color:'#baa174'});
 const place=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,parent=group)=>{
  const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 };
 place(new T.CapsuleGeometry(.25,.37,3,9),cloth,0,1.07,0);
 place(new T.SphereGeometry(.235,10,7),skin,0,1.63,-.02);
 place(new T.SphereGeometry(.24,10,6,0,Math.PI*2,0,Math.PI*.52),dark,0,1.68,.016);
 place(new T.BoxGeometry(.47,.105,.36),dark,0,.88,0);
 place(new T.BoxGeometry(.15,.11,.045),buckle,0,.876,-.19);
 // Pivot at the mantle so the embroidered hem can swing freely with each stride.
 const fabric=new T.PlaneGeometry(.53,.85,16,6),pos=fabric.attributes.position;
 const pigments:number[]=[];
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i)/.265,v=.5-pos.getY(i)/.85;
  const fold=Math.cos(u*Math.PI*3)*(.014+.023*v);
  pos.setXYZ(i,u*(.25+.14*v),-.85*v+.055*Math.abs(u)*v,fold+.06*v);
  const star=Math.abs(Math.abs(u)*.62+Math.abs(v-.5)-.19)<.055;
  const pigment=color(Math.abs(u)>.94||v>.95||star?'#dca963':'#903049');
  pigment.multiplyScalar(.9+fold*4).toArray(pigments,pigments.length);
 }
 fabric.computeVertexNormals();
 fabric.setAttribute('color',new T.Float32BufferAttribute(pigments,3));
 cape.color.set('#ffffff');cape.vertexColors=true;
 const cloak=place(fabric,cape,0,1.36,.235);
 const details=batch();
 details.put(new T.CylinderGeometry(.30,.36,.145,12).scale(1,1,.85).translate(0,1.365,0),'#6e353d');
 details.put(new T.TorusGeometry(.27,.055,5,16).rotateX(Math.PI/2).translate(0,1.43,0),'#b39874');
 details.put(new T.SphereGeometry(.235,10,6).scale(.98,.86,.64).translate(0,1.62,.095),'#332c2c');
 for(const side of [-1,1]){
  details.put(new T.SphereGeometry(.158,9,5).scale(1,.72,1.08).translate(.305*side,1.295,0),'#566372');
  details.put(new T.CylinderGeometry(.156,.163,.035,10).translate(.305*side,1.269,0),'#cda573');
  details.box(.045,.038,.022,side*.09,1.635,-.237,'#332c2c');
  details.box(.058,.018,.02,side*.091,1.68,-.227,'#513e31');
 }
 details.put(new T.OctahedronGeometry(.08).scale(1,1.32,.5).translate(0,1.353,-.29),'#eba959');
 details.into(group);
 cloak.rotation.x=-.18;
 const limbs=[-1,1].flatMap(side=>{
  const arm=new T.Group(),leg=new T.Group();group.add(arm,leg);
  arm.position.set(side*.31,1.27,0);leg.position.set(side*.13,.82,0);
  place(new T.CapsuleGeometry(.09,.32,3,7),cloth,0,-.18,0,arm);
  place(new T.SphereGeometry(.085,7,5),skin,0,-.40,0,arm);
  place(new T.CapsuleGeometry(.103,.54,3,7),dark,0,-.35,0,leg);
  place(new T.BoxGeometry(.233,.18,.33),dark,0,-.73,-.055,leg);
  return [arm,leg];
 });
 scene.add(group);
 return {group,limbs,cloak};
}

export function createFantasiaFootprint(scene:T.Scene){
 const material=new T.ShaderMaterial({
  depthWrite:false,transparent:true,
  vertexShader:`
  varying vec2 footprint;
  void main(){footprint=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
  `,
  fragmentShader:`
  varying vec2 footprint;
  void main(){gl_FragColor=vec4(.033,.04,.035,.30*(1.0-smoothstep(.18,.51,length(footprint-.5))));}
  `,
 });
 const footprint=new T.Mesh(new T.PlaneGeometry(1.34,1.09),material);
 footprint.rotation.x=-Math.PI/2;scene.add(footprint);return footprint;
}

export function releaseFantasiaGpu(scene:T.Scene){
 const g=new Set<T.BufferGeometry>(),m=new Set<T.Material>();
 scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  g.add(o.geometry);
  if(Array.isArray(o.material))for(const material of o.material)m.add(material);
  else m.add(o.material);
  if(o instanceof T.InstancedMesh)o.dispose();
 });
 for(const t of g)t.dispose();for(const t of m)t.dispose();
 scene.clear();
}
