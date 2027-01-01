import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MOVES, type Fighter, type Move } from './engine';

/** Original stylized, fully jointed arena fighters. No copied meshes or external art. */
interface Design {
 skin:number; hair:number; gleam:number; iris:number; coat:number; trim:number; shirt:number; pants:number;
 height:number; shoulders:number; faceWidth:number; jaw:number; eyes:number; tilt:number; waist:number; legWidth:number; hairStyle:'spikes'|'sweep'|'bob'|'red'|'pony'|'long'; accessory:'pin'|'tie'|'glasses'|'bands'|'hood'|'headphones';
}
const DESIGNS:Design[]=[
 {skin:0xeab998,hair:0x20232c,gleam:0x343947,iris:0xb27836,coat:0x15243b,trim:0xdcb561,shirt:0xeaf1f6,pants:0x202d43,height:1.04,shoulders:1.08,faceWidth:.98,jaw:.88,eyes:.86,tilt:.17,waist:.90,legWidth:.99,hairStyle:'spikes',accessory:'pin'},
 {skin:0xe8bca3,hair:0x202c50,gleam:0x39486c,iris:0x4b8bc9,coat:0x20293e,trim:0x5e87c9,shirt:0xeef5ff,pants:0x28354d,height:1.02,shoulders:.98,faceWidth:.94,jaw:.81,eyes:.91,tilt:.12,waist:.85,legWidth:.91,hairStyle:'sweep',accessory:'tie'},
 {skin:0xeac3ae,hair:0x25253c,gleam:0x38374b,iris:0x8c6ca5,coat:0xf0e8e4,trim:0x55bcd7,shirt:0x394767,pants:0x32384f,height:.94,shoulders:.84,faceWidth:.98,jaw:.76,eyes:1.13,tilt:.035,waist:.88,legWidth:.87,hairStyle:'bob',accessory:'glasses'},
 {skin:0xe4b18c,hair:0x8b211e,gleam:0xa83d34,iris:0x97452f,coat:0x26232e,trim:0xeb443d,shirt:0xf3e5cf,pants:0x342c41,height:1.10,shoulders:1.22,faceWidth:1.04,jaw:1.02,eyes:.90,tilt:.20,waist:.98,legWidth:1.09,hairStyle:'red',accessory:'bands'},
 {skin:0xe9b894,hair:0x6b3928,gleam:0x925638,iris:0x718f55,coat:0x516647,trim:0xb9cd70,shirt:0xe6d2b3,pants:0x52433c,height:.96,shoulders:.87,faceWidth:1.01,jaw:.78,eyes:1.20,tilt:-.035,waist:.88,legWidth:.89,hairStyle:'pony',accessory:'hood'},
 {skin:0xeac2a7,hair:0x262a3f,gleam:0x3c425f,iris:0x736ea7,coat:0x29344f,trim:0xd6a95f,shirt:0xf2ecdc,pants:0x303346,height:.98,shoulders:.86,faceWidth:.95,jaw:.79,eyes:1.12,tilt:.065,waist:.87,legWidth:.87,hairStyle:'long',accessory:'headphones'},
];
// Original lightweight, repeatable material microstructure; no photo downloads or
// large external textures. Physical reflections come from the stage environment.
function microSurface(kind:'cloth'|'hair'|'skin'){
 const n=64,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const v=kind==='cloth'?128+18*Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)+9*Math.cos((x+y)*Math.PI/2):kind==='hair'?128+29*Math.sin(x*Math.PI/2+Math.sin(y*.12)*.55)+7*Math.sin(x*2.4+y*.04):128+10*Math.sin(x*2.31+y*1.73)*Math.sin(x*.83-y*2.17);
  const j=(y*n+x)*4;data[j]=data[j+1]=data[j+2]=Math.round(v);data[j+3]=255;
 }
 const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='cloth'?4:kind==='hair'?2:5,kind==='cloth'?4:1);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
const weave=microSurface('cloth'),hairGrain=microSurface('hair'),pore=microSurface('skin');
const sphere=new T.SphereGeometry(1,32,24), boxGeo=new T.BoxGeometry(1,1,1), jointGeo=new T.SphereGeometry(1,18,12);
type Surface='cloth'|'skin'|'hair'|'eye'|'metal'|'rubber'|'detail';
function material(c:number,kind:Surface='detail'){
 const common={color:c,metalness:0,roughness:.67,envMapIntensity:.55};
 if(kind==='cloth'){const m=new T.MeshPhysicalMaterial({...common,roughness:.87,envMapIntensity:.32,sheen:.13,sheenColor:new T.Color(c).lerp(new T.Color(0xdce1ef),.09),sheenRoughness:.83,bumpMap:weave,bumpScale:.0022});m.userData.woven=true;return m;}
 if(kind==='skin')return new T.MeshPhysicalMaterial({...common,roughness:.61,envMapIntensity:.42,specularIntensity:.22,sheen:.08,sheenColor:new T.Color(0xffb79f),sheenRoughness:.86,bumpMap:pore,bumpScale:.00055});
 if(kind==='hair')return new T.MeshPhysicalMaterial({...common,roughness:.47,envMapIntensity:.42,specularIntensity:.34,anisotropy:.47,anisotropyRotation:Math.PI/2,bumpMap:hairGrain,bumpScale:.00065,clearcoat:.035,clearcoatRoughness:.55});
 if(kind==='metal')return new T.MeshPhysicalMaterial({...common,roughness:.35,metalness:.52,envMapIntensity:.85,clearcoat:.12});
 if(kind==='eye')return new T.MeshPhysicalMaterial({...common,roughness:.26,specularIntensity:.38,envMapIntensity:.50,clearcoat:.14,clearcoatRoughness:.16});
 if(kind==='rubber')return new T.MeshStandardMaterial({...common,roughness:.73});
 return new T.MeshStandardMaterial(common);
}
function ensureUV(g:T.BufferGeometry){
 if(g.hasAttribute('uv'))return;
 const a=g.getAttribute('position'),uv:number[]=[];g.computeBoundingBox();const b=g.boundingBox!,h=Math.max(.001,b.max.y-b.min.y);
 for(let i=0;i<a.count;i++){const u=Math.atan2(a.getX(i),a.getZ(i))/(2*Math.PI)+.5;uv.push(u,(a.getY(i)-b.min.y)/h);}
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
}
const irisCache=new Map<number,T.DataTexture>();
function irisTexture(c:number){
 const found=irisCache.get(c);if(found)return found;const n=64,rgba=new Uint8Array(n*n*4),col=new T.Color(c);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const xx=(x+.5-n/2)/(n/2),yy=(y+.5-n/2)/(n/2),r=Math.hypot(xx,yy),a=Math.atan2(yy,xx);
  const grain=.85+.12*Math.sin(a*31+r*16)+.08*Math.cos(a*43-r*9),ring=r>.86?.52:Math.max(.45,1.05-Math.abs(r-.65)*.65);
  const color=col.clone().multiplyScalar(grain*ring).lerp(new T.Color(0xd6c2a1),Math.max(0,.12*(1-Math.abs(r-.55)*3)));
  const srgb=color.convertLinearToSRGB(),j=(y*n+x)*4;rgba[j]=Math.min(255,Math.round(srgb.r*255));rgba[j+1]=Math.min(255,Math.round(srgb.g*255));rgba[j+2]=Math.min(255,Math.round(srgb.b*255));rgba[j+3]=255;
 }
 const t=new T.DataTexture(rgba,n,n,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;irisCache.set(c,t);return t;
}
function irisDisc(p:T.Object3D,m:T.Material,x:number,y:number,z:number,rx:number,ry:number){
 const g=new T.CircleGeometry(1,40);return mesh(p,g,m,x,y,z,rx,ry,1);
}
function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,sx=1,sy=1,sz=1){
 ensureUV(g);const r=new T.Mesh(g,m);r.position.set(x,y,z);r.scale.set(sx,sy,sz);r.castShadow=true;r.receiveShadow=true;p.add(r);return r;
}
function group(p:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
function oval(p:T.Object3D,m:T.Material,x:number,y:number,z:number,rx:number,ry:number,rz:number){return mesh(p,Math.max(rx,ry,rz)>.10?sphere:jointGeo,m,x,y,z,rx,ry,rz);}
function bar(p:T.Object3D,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){const o=mesh(p,boxGeo,m,x,y,z,w,h,d);o.rotation.z=angle;return o;}
function tube(p:T.Object3D,m:T.Material,length:number,rt:number,rb:number,x:number,y:number,z:number,ovalX=1,ovalZ=1){
 const g=new T.CylinderGeometry(rt,rb,length,20,3);return mesh(p,g,m,x,y,z,ovalX,1,ovalZ);
}
function strand(p:T.Object3D,m:T.Material,a:T.Vector3,b:T.Vector3,c:T.Vector3,wide:number,depth:number){
 const curve=new T.CatmullRomCurve3([a,a.clone().lerp(b,.58),b,c]);const centers=curve.getPoints(10);const radii=centers.map((_,i)=>i===0?.27:Math.pow(1-i/10,.92)*.97+.03);const vertices:number[]=[],idx:number[]=[],uv:number[]=[];const sides=14;
 for(let i=0;i<centers.length;i++){
  const tangent=centers[Math.min(i+1,centers.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize();
  const cross=tangent.clone().cross(new T.Vector3(0,0,1));if(cross.lengthSq()<.001)cross.copy(tangent).cross(new T.Vector3(0,1,0));cross.normalize();
  const normal=tangent.clone().cross(cross).normalize();
  for(let j=0;j<sides;j++){
   const t=j/sides*Math.PI*2,v=centers[i].clone().addScaledVector(cross,Math.cos(t)*wide*radii[i]).addScaledVector(normal,Math.sin(t)*depth*radii[i]);
   vertices.push(v.x,v.y,v.z);uv.push(j/sides,i/(centers.length-1));
  }
 }
 for(let i=0;i<centers.length-1;i++)for(let j=0;j<sides;j++){const n=(j+1)%sides,x=i*sides+j,y=i*sides+n,u=x+sides,v=y+sides;idx.push(x,y,u,y,v,u);}
 const bottom=vertices.length/3;vertices.push(a.x,a.y,a.z,c.x,c.y,c.z);uv.push(.5,0,.5,1);const top=bottom+1;
 for(let i=0;i<sides;i++){const j=(i+1)%sides,last=(centers.length-1)*sides;idx.push(bottom,j,i,top,last+i,last+j)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,m);
}
// Closed, smoothly tapered ring silhouettes: torso, face and fabric are shaped
// from actual cross-sections rather than stacks of disconnected primitives.
type Section=readonly [number,number,number,number?];
function sculpt(p:T.Object3D,m:T.Material,sections:Section[],x=0,y=0,z=0,face=false){
 const rings=sections.map(([h,w,d,c])=>new T.Vector3(w,h,d));
 const curve=new T.CatmullRomCurve3(rings,false,'centripetal');const centers=new T.CatmullRomCurve3(sections.map(([h,,,c])=>new T.Vector3(c??0,h,0)),false,'centripetal');
 const pos:number[]=[],idx:number[]=[],uv:number[]=[],colors:number[]=[],n=face?52:32,steps=(sections.length-1)*(face?6:4);
 for(let i=0;i<=steps;i++){const r=curve.getPoint(i/steps),center=centers.getPoint(i/steps).x;for(let j=0;j<n;j++){
  const a=j/n*Math.PI*2,yy=r.y,front=Math.max(0,Math.cos(a));let xx=Math.sin(a)*Math.max(.001,r.x),zz=center+Math.cos(a)*Math.max(.001,r.z);
  if(m.userData.woven){
   // Subtle shaped fabric creases, concentrated along side/back and cuff
   // ends. Leave the center-front flat enough for tailored lapel overlays.
   const u=i/steps, edge=(Math.exp(-(((u-.13)*5)**2))+Math.exp(-(((u-.85)*6)**2)))*.55;
   const fold=(Math.sin(u*27+a*2.5)+.42*Math.sin(u*51-a*4.0))*.017*edge*(1-front**5);
   xx*=1+fold;zz=center+(zz-center)*(1+fold);
  }
  if(face){
   const nose=Math.exp(-((xx/.031)**2)-(((yy+.052)/.036)**2))*.033;
   const bridge=Math.exp(-((xx/.022)**2)-(((yy-.006)/.081)**2))*.016;
   const cheeks=Math.exp(-(((Math.abs(xx)-.131)/.043)**2)-(((yy+.056)/.065)**2))*.011;
   const eyeSocket=Math.exp(-(((Math.abs(xx)-.085)/.052)**2)-(((yy-.018)/.040)**2))*.009;
   zz+=(nose+bridge+cheeks-eyeSocket)*front**7;
   const blush=Math.exp(-(((Math.abs(xx)-.113)/.050)**2)-(((yy+.061)/.043)**2))*front**5;
   const shadow=Math.exp(-(((Math.abs(xx)-.084)/.045)**2)-(((yy-.046)/.040)**2))*front**6;
   colors.push(1-.075*shadow,1-.135*blush-.105*shadow,1-.155*blush-.090*shadow);
  }
  pos.push(xx,yy,zz);uv.push(j/n,i/steps);
 }}
 for(let i=0;i<steps;i++)for(let j=0;j<n;j++){const k=i*n+j,l=i*n+(j+1)%n;idx.push(k,l,l+n,k,l+n,k+n);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(face)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();return mesh(p,geo,m,x,y,z);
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
   const gs=meshes.map(m=>{m.updateMatrix();const g=m.geometry.clone();for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal'&&key!=='uv'&&key!=='color')g.deleteAttribute(key);return g.applyMatrix4(m.matrix);});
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
 static readonly revision='clash-anime-photo-v4';
 readonly root=new T.Group(); readonly ready=true;
 readonly body:T.Group; readonly head:T.Group; readonly arms:[Limb,Limb]; readonly legs:[Limb,Limb];
 readonly eyes:T.Group; private time=0; private hairTail?:T.Group; private mats:T.Material[]=[]; private brows:T.Group[]=[];private mouth!:T.Group;private openMouth!:T.Mesh;
 readonly materials:{skin:T.Material,hair:T.Material,light:T.Material,coat:T.Material,trim:T.Material,shirt:T.Material,pants:T.Material};
 constructor(readonly index:number,private ally=false){
  const d=DESIGNS[index]??DESIGNS[0], S=d.shoulders*(index===3?1.01:.96);
  const M=this.materials={skin:material(d.skin,'skin'),hair:material(d.hair,'hair'),light:material(d.gleam,'hair'),coat:material(d.coat,'cloth'),trim:material(d.trim,index===0||index===5?'metal':'cloth'),shirt:material(d.shirt,'cloth'),pants:material(d.pants,'cloth')};
  const dark=material(0x141821,'rubber'),white=material(0xf5eee8,'eye'),iris=material(0xffffff,'eye') as T.MeshPhysicalMaterial,lip=material(new T.Color(d.skin).lerp(new T.Color(0x994c46),.51).getHex(),'skin'),ink=material(0x2e2426),skinShade=material(new T.Color(d.skin).multiplyScalar(.76).getHex(),'skin'),seam=material(new T.Color(d.coat).multiplyScalar(.72).getHex(),'cloth'),clothHighlight=material(new T.Color(d.coat).lerp(new T.Color(0xffffff),.07).getHex(),'cloth');
  iris.map=irisTexture(d.iris);
  const faceMaterial=(M.skin as T.MeshPhysicalMaterial).clone();faceMaterial.vertexColors=true;
  this.mats=[...Object.values(M),dark,white,iris,lip,ink,skinShade,seam,clothHighlight,faceMaterial];
  this.root.scale.setScalar(d.height*.98);this.body=group(this.root,0,1.168,0);
  // Six tailored silhouettes, actual garment panels and a hem covering the hip joints.
  sculpt(this.body,M.pants,[[-.16,.12,.10],[-.10,.201*S,.138],[.07,.199*S,.13],[.14,.15,.11]]);
  const lab=d.accessory==='glasses';const torso:Section[]=[[-.152,(lab?.314:.217)*S,lab?.177:.143],[-.10,(lab?.300:.226)*S,lab?.178:.15],[.055,(lab?.260:.211)*S,.15],[.26,.192*d.waist,.133],[.43,.278*S,.176],[.56,.266*S,.165],[.66,.130,.104],[.705,.076,.079]];
  sculpt(this.body,M.coat,torso);
  // Fine garment edge geometry and a separate back vent make the uniform
  // read as a tailored jacket from its side and reversed battle angles.
  const hemY=-.142,hemW=(lab?.310:.218)*S,hemD=lab?.177:.143;
  line(this.body,seam,Array.from({length:13},(_,j)=>{const a=(j/12)*Math.PI*2;return [Math.sin(a)*hemW,hemY,Math.cos(a)*hemD]}),.004);
  line(this.body,clothHighlight,[[0,.585,-.154],[0,.42,-.176],[0,.24,-.139],[0,.02,-.153],[0,-.105,-.150]],.003);
  if(!lab){line(this.body,seam,[[0,-.14,-.149],[0,-.07,-.150],[0,.01,-.153]],.005);}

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
    sculpt(this.body,M.trim,[[.542,.019,.008,.165],[.559,.029,.016,.169],[.586,.030,.013,.165],[.603,.020,.006,.158]]);
    for(const side of [-1,1])cloth(M.shirt,[[side*.035,.615],[side*.110,.67],[side*.126,.609],[side*.052,.548]],.032);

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
  sculpt(this.body,M.skin,[[.621,.076,.071],[.70,.069,.066],[.77,.064,.062],[.814,.065,.062]],0,0,0);
  // Sculpted anime head: distinct jaw / cheeks, small nose, curved eyes and face
  // details follow the surface so profile and three-quarter views stay appealing.
  this.head=group(this.body,0,.923,0);this.head.scale.set(d.faceWidth*(d.eyes>1?.76:.73),d.eyes>1?.79:.77,.77);
  sculpt(this.head,faceMaterial,[[-.267,.014,.028,.030],[-.247,(d.eyes>1?.062:.077)*d.jaw,.087,.025],[-.202,(d.eyes>1?.136:.155)*d.jaw,.132,.018],[-.119,.181*d.faceWidth,.163,.007],[-.025,.213,.176,-.001],[.07,.211,.181,-.012],[.165,.187,.169,-.023],[.243,.127,.121,-.032],[.275,.008,.019,-.029]],0,0,0,true);
  for(const side of [-1,1]){oval(this.head,M.skin,side*.203,-.055,-.021,.029,.055,.028);oval(this.head,skinShade,side*.217,-.058,.002,.016,.032,.012);oval(this.head,M.skin,side*.208,-.065,.014,.010,.027,.010);}
  this.eyes=group(this.head,0,.004,0);
  for(const side of [-1,1]){
   const ex=side*.082, eye=group(this.eyes,ex,.013,.153);eye.rotation.y=side*.32;
   const w=.060,h=.028*d.eyes,tilt=side*d.tilt;
   almond(eye,ink,w+.003,h+.003,.002,tilt);
   almond(eye,white,w,h,.010,tilt);
   const eyeball=group(eye,-side*.006,0,.022);
   irisDisc(eyeball,iris,0,-.002,0,.023*d.eyes,.025*d.eyes);
   oval(eyeball,dark,0,-.003,.004,.012*d.eyes,.017*d.eyes,.003);
   oval(eyeball,white,-.006,.010,.009,.0055*d.eyes,.0065*d.eyes,.002);
   oval(eyeball,white,.008,-.012,.007,.0025,.0035,.002);
   line(eye,ink,[[-w,-w*tilt,.012],[-w*.52,h*.96-w*.52*tilt,.021],[0,h+.004,.023],[w*.65,h*.62+w*.65*tilt,.020],[w,w*tilt,.010]],.005);
   line(eye,skinShade,[[-w*.73,-h*.48,.014],[0,-h*.94,.020],[w*.73,-h*.48,.014]],.0023);
   if(d.eyes>1)line(eye,ink,[[side*w,.004+side*w*tilt,.01],[side*(w+.012),.011+side*w*tilt,.009]],.004);
   const brow=group(this.head,ex,.071,.157);brow.rotation.y=side*.33;brow.rotation.z=side*d.tilt;this.brows.push(brow);
   line(brow,M.hair,[[-.052,-.007,.003],[0,.006,.012],[.051,.002,.003]],d.eyes>1?.0055:.007);
  }
  // Nose bridge and cheekbones are part of the sculpt above, with only
  // discreet nostril marks; lip surfaces are small and naturally curved.
  for(const side of [-1,1])oval(this.head,skinShade,side*.016,-.081,.188,.009,.004,.004);
  this.mouth=group(this.head,0,-.137,.160);
  const mouthCorner=this.index===0?-.002:this.index===1?.001:this.index===3?.010:.007;line(this.mouth,lip,[[-.042,mouthCorner,.002],[0,-.003,.014],[.042,this.index===3?.014:mouthCorner,.002]],.0048);
  almond(this.mouth,lip,.034,.009,.006,0);line(this.mouth,skinShade,[[-.022,-.013,.010],[0,-.016,.013],[.022,-.013,.010]],.0027);
  this.openMouth=oval(this.mouth,ink,0,-.003,.014,.041,.018,.011);this.openMouth.visible=false;
  // Hair has a smooth cap and layered hand-designed tapered locks.
  oval(this.head,M.hair,0,.153,-.043,.228,.157,.187);
  oval(this.head,M.hair,0,.024,-.113,.212,.217,.122);
  const bangs=(a:number,b:number,c:number,w=.064,lit=false)=>strand(this.head,lit?M.light:M.hair,new T.Vector3(a,.242,.095),new T.Vector3(b,.15,.177),new T.Vector3(c,.045+(d.eyes>1?.008:0),.177),w,.042);
  if(d.hairStyle==='spikes'||d.hairStyle==='red'){
   const red=d.hairStyle==='red';
   for(let i=0;i<12;i++){
    const a=-.194+i*.035, direction=i<6?-1:1;
    strand(this.head,i%5===0?M.light:M.hair,new T.Vector3(a*.82,.191,-.071),new T.Vector3(a+direction*.035,.275,-.036),new T.Vector3(a+direction*(.070+((i*5)%4)*.013),.288+((i*7)%5)*.013,red?-.07:.015),.049,.063);
   }
   for(const [a,b,c] of [[-.18,-.15,-.17],[-.10,-.08,-.15],[-.04,.01,-.025],[.035,.066,.008],[.11,.14,.076],[.19,.20,.16]])bangs(a,b,c,.057,red&&a===-.04);
  }else if(d.hairStyle==='sweep'){
   for(let i=0;i<7;i++){const a=-.19+i*.06;strand(this.head,i===2?M.light:M.hair,new T.Vector3(a*.90,.215,.042),new T.Vector3(a+.01,.162,.174),new T.Vector3(a-.102,.027+.017*i,.183),.075,.074);}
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
  // Fine secondary hair layers add directional shine without painted grey bars.
  for(let i=0;i<9;i++){
   const x=-.174+i*.0435,f=d.hairStyle==='sweep'?-.073:i<4?-.020:.015;
   strand(this.head,i%3===0?M.light:M.hair,new T.Vector3(x*.92,.233,-.057),new T.Vector3(x+f*.35,.225,.096),new T.Vector3(x+f,.095+(i%3)*.014,.161),.015,.021);
  }
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=side*(.182+i*.012);
   strand(this.head,M.hair,new T.Vector3(x,.176,-.075),new T.Vector3(x,.086,-.029),new T.Vector3(x-side*.011,-.045-i*.025,.024),.022,.039);
  }
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const x=side*(.126+j*.023),long=d.hairStyle==='long'||d.hairStyle==='pony';
   strand(this.head,j===1?M.light:M.hair,new T.Vector3(x*.60,.222,-.132),new T.Vector3(x,.114,-.141),new T.Vector3(x+side*.018,long?-.14-j*.021:-.012-j*.025,-.074),.025,.032);
  }
  if(d.accessory==='glasses'){
   for(const side of [-1,1]){
    const rim=mesh(this.head,new T.TorusGeometry(.066,.0038,8,40),dark,side*.082,.02,.204,1.05,.75,1);
    line(this.head,dark,[[side*.145,.018,.207],[side*.193,.025,.18],[side*.217,.02,.04]],.006);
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
   const pivot=group(this.body,side*.239*S,.544,0);pivot.scale.set(index===3?1.00:.91,1.07,.91);
   const athletic=d.accessory==='bands';
   sculpt(pivot,M.coat,[[-.302,.070,.066],[-.25,.080,.078],[-.12,.101*S,.094],[-.025,.105*S,.096],[.075,.064,.061]]);
   line(pivot,clothHighlight,[[side*.07,-.01,.067],[side*.078,-.11,.057],[side*.067,-.22,.053]],.0045);
   if(athletic){
    line(pivot,M.trim,[[side*.095,.03,.036],[side*.102,-.125,.035],[side*.081,-.27,.026]],.014);
    line(pivot,M.shirt,[[side*.09,.04,.064],[side*.093,-.12,.06],[side*.066,-.27,.047]],.009);
   }
   const middle=group(pivot,0,-.292,0);
   for(let j=0;j<2;j++)line(pivot,seam,[[-.045,-.255-j*.018,.055],[0,-.245-j*.018,.070],[.045,-.255-j*.018,.055]],.0035);
   sculpt(middle,M.coat,[[-.254,.061,.051],[-.19,.070,.060],[-.08,.078,.067],[0,.072,.065],[.045,.052,.051]]);
   line(middle,seam,[[side*.045,.018,.045],[side*.058,-.081,.044],[side*.050,-.22,.036]],.006);
   line(middle,clothHighlight,[[-.036,-.185,.05],[0,-.174,.063],[.036,-.185,.05]],.0035);
   tube(middle,athletic?M.trim:M.shirt,.045,.071,.064,0,-.237,0,1,.87);
   if(d.accessory==='pin'||d.accessory==='tie')for(let k=0;k<3;k++)oval(middle,M.trim,side*.047,-.183-k*.018,.039,.009,.009,.007);
   const end=group(middle,0,-.269,0);end.scale.setScalar(.91);
   // Sculpted knuckles and curled fingers give a convincing fighting fist.
   oval(end,M.skin,0,-.028,.007,.056,.051,.045);
   for(let j=0;j<4;j++){const xx=(j-1.5)*.025;oval(end,M.skin,xx,-.06,.025,.015,.038,.027);line(end,skinShade,[[xx-.009,-.072,.045],[xx,-.076,.050],[xx+.009,-.072,.045]],.002);}
   oval(end,M.skin,side*.049,-.021,.027,.024,.035,.026);
   if(athletic){tube(end,dark,.035,.056,.057,0,-.006,0,1,.94);line(end,M.trim,[[-.042,-.01,.042],[0,-.02,.051],[.042,-.01,.042]],.007);}
   return{pivot,middle,end};
  };
  this.arms=[arm(-1),arm(1)];
  const leg=(side:number):Limb=>{
   const pivot=group(this.body,side*.129,-.045,0),w=d.legWidth;pivot.scale.set(.95,1.075,.95);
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
   const end=group(middle,0,-.43,0);end.scale.y=1/1.075;
   // Shoes: layered heel, shaped toe, contrasting outsole and actual laces.
   sculpt(end,dark,[[-.12,.078,.102,.046],[-.107,.093,.137,.053],[-.067,.096,.158,.050],[-.015,.073,.107,.022],[.026,.063,.058,.001]]);
   sculpt(end,d.accessory==='bands'||d.accessory==='hood'?white:M.trim,[[-.126,.076,.109,.042],[-.115,.094,.155,.054],[-.10,.094,.151,.054]]);
   oval(end,dark,0,-.066,.133,.078,.027,.069);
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
  this.body.rotation.set(0,0,0);this.head.rotation.set(.025,-f.face*.28,0);this.body.position.set(0,1.168+bob*.012,0);
  const reset=(l:Limb)=>{l.pivot.rotation.set(0,0,0);l.middle.rotation.set(0,0,0);l.end.rotation.set(0,0,0)};
  [...this.arms,...this.legs].forEach(reset);
  // Baseline guard-ready posture: staggered legs, bent elbows, athletic profile.
  left.pivot.rotation.set(-.85,.09,-.24);right.pivot.rotation.set(-.94,-.10,.22);left.middle.rotation.x=-1.19;right.middle.rotation.x=-1.12;left.end.rotation.set(.12,-.44,.08);right.end.rotation.set(.09,.35,-.08);
  ll.pivot.rotation.set(-.24,.03,-.14);rl.pivot.rotation.set(.20,-.03,.14);ll.middle.rotation.x=.30;rl.middle.rotation.x=.25;this.body.position.y-=.025;
  // Distinct silhouettes at rest: compact boxer, angled speed stance,
  // poised reach user, athletic power stance, softer control and rhythm guard.
  const guardBias=[0,.11,-.12,.09,-.16,-.04][this.index]??0;
  this.body.rotation.y=guardBias;left.pivot.rotation.z=-.25-guardBias;right.pivot.rotation.z=.21+guardBias*.6;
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
