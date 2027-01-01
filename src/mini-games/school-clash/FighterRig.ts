import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MOVES, type Fighter, type Move } from './engine';
import {unzlibSync} from 'fflate';
import {EYE_WIDTH,EYE_HEIGHT,ORIGINAL_EYE_RGBA_ZLIB} from './eyeArt.generated';

/** Original stylized, fully jointed arena fighters. No copied meshes or external art. */
interface Design {
 skin:number; hair:number; gleam:number; iris:number; coat:number; trim:number; shirt:number; pants:number;
 height:number; shoulders:number; faceWidth:number; jaw:number; eyes:number; tilt:number; waist:number; legWidth:number; hairStyle:'spikes'|'sweep'|'bob'|'red'|'pony'|'long'; accessory:'pin'|'tie'|'glasses'|'bands'|'hood'|'headphones';
}
const DESIGNS:Design[]=[
 {skin:0xf2c29e,hair:0x211f27,gleam:0x473d42,iris:0xc88b36,coat:0x23253c,trim:0xe0bd68,shirt:0xf0edf0,pants:0x23242c,height:1.04,shoulders:1.08,faceWidth:.94,jaw:.72,eyes:1.05,tilt:.23,waist:.90,legWidth:.99,hairStyle:'spikes',accessory:'pin'},
 {skin:0xf0c7ad,hair:0x212441,gleam:0x47476d,iris:0x4e89d2,coat:0x252936,trim:0xc9a45c,shirt:0xf1f0eb,pants:0x28344f,height:1.02,shoulders:.98,faceWidth:.90,jaw:.70,eyes:1.07,tilt:.16,waist:.85,legWidth:.91,hairStyle:'sweep',accessory:'tie'},
 {skin:0xf2cbb5,hair:0x272337,gleam:0x51405d,iris:0xbb75db,coat:0xeee9e5,trim:0xbba77a,shirt:0xf3eee9,pants:0x253049,height:.94,shoulders:.84,faceWidth:.92,jaw:.69,eyes:1.23,tilt:.07,waist:.88,legWidth:.87,hairStyle:'bob',accessory:'glasses'},
 {skin:0xf0b992,hair:0x902b22,gleam:0xc64836,iris:0xc58b35,coat:0x26242a,trim:0xd7383b,shirt:0xe2e3e1,pants:0x24262b,height:1.10,shoulders:1.22,faceWidth:.98,jaw:.83,eyes:1.02,tilt:.24,waist:.98,legWidth:1.09,hairStyle:'red',accessory:'bands'},
 {skin:0xf4c4a8,hair:0x6e3b2c,gleam:0xb37650,iris:0x8fb74b,coat:0x53683a,trim:0xa7975b,shirt:0xf2eee5,pants:0x273048,height:.96,shoulders:.87,faceWidth:.96,jaw:.71,eyes:1.28,tilt:-.025,waist:.88,legWidth:.89,hairStyle:'pony',accessory:'hood'},
 {skin:0xf3c8ad,hair:0x22232c,gleam:0x443d50,iris:0xc38b37,coat:0x263047,trim:0xc7b47b,shirt:0xf0edf3,pants:0x25304a,height:.98,shoulders:.86,faceWidth:.92,jaw:.69,eyes:1.25,tilt:.055,waist:.87,legWidth:.87,hairStyle:'long',accessory:'headphones'},
];
// Discrete lighting bands match the source illustration: deep blue/purple
// shadow, warm midtone and restrained highlight. All surfaces cast real shadows.
const ramp=new T.DataTexture(new Uint8Array([42,83,166,230,255]),5,1,T.RedFormat);
ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.generateMipmaps=false;ramp.needsUpdate=true;
const sphere=new T.SphereGeometry(1,32,24), boxGeo=new T.BoxGeometry(1,1,1), jointGeo=new T.SphereGeometry(1,18,12);
type Surface='cloth'|'skin'|'hair'|'eye'|'metal'|'rubber'|'detail';
function material(c:number,kind:Surface='detail'){
 const m=new T.MeshToonMaterial({color:c,gradientMap:ramp});m.userData.surface=kind;
 if(kind==='cloth')m.userData.woven=true;
 return m;
}
function plaidTexture(){
 const n=64,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4,wide=x%32<3||y%32<3,thin=x%16===8||y%16===8,shade=(x%64<32)=== (y%64<32);
   const c=wide?[77,87,115]:thin?[49,59,88]:shade?[39,46,68]:[31,37,58];data[k]=c[0];data[k+1]=c[1];data[k+2]=c[2];data[k+3]=255;}
 const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,2);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
const tartan=plaidTexture();
function ensureUV(g:T.BufferGeometry){
 if(g.hasAttribute('uv'))return;
 const a=g.getAttribute('position'),uv:number[]=[];g.computeBoundingBox();const b=g.boundingBox!,h=Math.max(.001,b.max.y-b.min.y);
 for(let i=0;i<a.count;i++){const u=Math.atan2(a.getX(i),a.getZ(i))/(2*Math.PI)+.5;uv.push(u,(a.getY(i)-b.min.y)/h);}
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
}
const eyeCache=new Map<number,T.DataTexture>();
function eyeTexture(index:number,side:number){
 const key=index*2+side,found=eyeCache.get(key);if(found)return found;
 const encoded=(ORIGINAL_EYE_RGBA_ZLIB[index]??ORIGINAL_EYE_RGBA_ZLIB[0])[side as 0|1];
 const raw=unzlibSync(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
 const t=new T.DataTexture(raw,EYE_WIDTH,EYE_HEIGHT,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;eyeCache.set(key,t);return t;
}
// Exact source eye painting projected on a curved mesh conforming to each
// orbital socket. It rotates with the head, and blinks with the eyelid group.
function curvedEye(p:T.Object3D,m:T.Material,w:number,h:number){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[],rows=10,cols=16;
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const u=j/cols,v=i/rows,x=u*2-1,y=v*2-1;
  pos.push(x*w,y*h,.018+.016*(1-x*x)-.004*y*y);uv.push(u,v);
 }
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const k=i*(cols+1)+j,n=k+cols+1;idx.push(k,k+1,n,k+1,n+1,n);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(p,g,m);
}
function mesh(p:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0,sx=1,sy=1,sz=1){
 ensureUV(g);const r=new T.Mesh(g,m);r.position.set(x,y,z);r.scale.set(sx,sy,sz);g.computeBoundingBox();const dims=g.boundingBox!.getSize(new T.Vector3()).multiply(new T.Vector3(sx,sy,sz));const substantial=Math.min(dims.x,dims.y,dims.z)>.047&&Math.max(dims.x,dims.y,dims.z)>.12;r.castShadow=substantial;r.receiveShadow=substantial;
p.add(r);return r;
}
function group(p:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
function oval(p:T.Object3D,m:T.Material,x:number,y:number,z:number,rx:number,ry:number,rz:number){const o=mesh(p,Math.max(rx,ry,rz)>.10?sphere:jointGeo,m,x,y,z,rx,ry,rz);o.userData.outlineEligible=Math.min(rx,ry,rz)>.045&&Math.max(rx,ry,rz)>.115;return o;}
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
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const o=mesh(p,geo,m);o.userData.outlineEligible=wide>.036;return o;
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
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(face)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();const o=mesh(p,geo,m,x,y,z);o.userData.outlineEligible=true;return o;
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
  const buckets=new Map<string,{mat:T.Material,meshes:T.Mesh[]}>();
  for(const child of p.children){if(!(child instanceof T.Mesh)||child===exclude||!child.visible||child.children.length||Array.isArray(child.material))continue;
   const key=child.material.uuid+':'+Boolean(child.userData.outlineEligible),bucket=buckets.get(key)??{mat:child.material,meshes:[]};bucket.meshes.push(child);buckets.set(key,bucket);}
  for(const {mat,meshes} of buckets.values()){if(meshes.length<2)continue;
   const gs=meshes.map(m=>{m.updateMatrix();const g=m.geometry.clone();for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal'&&key!=='uv'&&key!=='color')g.deleteAttribute(key);return g.applyMatrix4(m.matrix);});
   const combined=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!combined)continue;
   const out=new T.Mesh(combined,mat);out.castShadow=meshes.some(m=>m.castShadow);out.receiveShadow=meshes.some(m=>m.receiveShadow);out.userData.outlineEligible=Boolean(meshes[0].userData.outlineEligible);p.add(out);
   for(const m of meshes){p.remove(m);if(m.geometry!==sphere&&m.geometry!==jointGeo&&m.geometry!==boxGeo)m.geometry.dispose();}
  }
 };visit(root);
}
// Inverted hull outlines on major solid pieces only; merge within each joint
// to preserve articulation and avoid the hundreds of extra mobile draw calls
// of per-button or per-eyelash outline meshes.
function addSilhouette(root:T.Object3D,outline:T.Material){
 const visit=(p:T.Object3D)=>{
  for(const c of [...p.children])if(c instanceof T.Group)visit(c);
  const hulls:T.BufferGeometry[]=[];
  for(const c of [...p.children]){
   if(!(c instanceof T.Mesh)||Array.isArray(c.material)||!c.visible||!c.userData.outlineEligible||!c.geometry.getAttribute('normal'))continue;
   const kind=c.material.userData.surface;
   if(!['skin','hair','cloth','rubber'].includes(kind))continue;
   c.updateMatrix();const g=c.geometry.clone();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
   g.applyMatrix4(c.matrix);g.computeBoundingBox();const size=g.boundingBox!.getSize(new T.Vector3());
   if(Math.max(size.x,size.y,size.z)<.15||Math.min(size.x,size.y,size.z)<.055){g.dispose();continue;}
   const pos=g.getAttribute('position'),n=g.getAttribute('normal'),amount=kind==='skin'?.0021:kind==='hair'?.0028:.0037;
   for(let i=0;i<pos.count;i++)pos.setXYZ(i,pos.getX(i)+amount*n.getX(i),pos.getY(i)+amount*n.getY(i),pos.getZ(i)+amount*n.getZ(i));
   pos.needsUpdate=true;hulls.push(g);
  }
  if(hulls.length){const combined=mergeGeometries(hulls,false);hulls.forEach(g=>g.dispose());if(combined){const o=new T.Mesh(combined,outline);o.castShadow=false;o.receiveShadow=false;o.userData.silhouette=true;p.add(o);}}
 };visit(root);
}
type Limb={pivot:T.Group;middle:T.Group;end:T.Group;};
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const sin=Math.sin;
export class FighterRig {
 static readonly revision='clash-original-art-toon-v5';
 readonly root=new T.Group(); readonly ready=true;
 readonly body:T.Group; readonly head:T.Group; readonly arms:[Limb,Limb]; readonly legs:[Limb,Limb];
 readonly eyes:T.Group; private time=0; private hairTail?:T.Group; private mats:T.Material[]=[]; private brows:T.Group[]=[];private mouth!:T.Group;private openMouth!:T.Mesh;private skirtPanels:T.Group[]=[];private coatTails:T.Group[]=[];private shoulderBag?:T.Group;
 readonly materials:{skin:T.Material,hair:T.Material,light:T.Material,coat:T.Material,trim:T.Material,shirt:T.Material,pants:T.Material};
 constructor(readonly index:number,private ally=false){
  const d=DESIGNS[index]??DESIGNS[0], S=d.shoulders*(index===3?1.01:.96), uniformSkirt=index===2||index===4||index===5;
  const M=this.materials={skin:material(d.skin,'skin'),hair:material(d.hair,'hair'),light:material(d.gleam,'hair'),coat:material(d.coat,'cloth'),trim:material(d.trim,index===0||index===5?'metal':'cloth'),shirt:material(d.shirt,'cloth'),pants:material(d.pants,'cloth')};
  const dark=material(0x141821,'rubber'),white=material(0xf5eee8,'eye'),lip=material(new T.Color(d.skin).lerp(new T.Color(0x994c46),.51).getHex(),'skin'),ink=material(0x2e2426),skinShade=material(new T.Color(d.skin).multiplyScalar(.76).getHex(),'skin'),seam=material(new T.Color(d.coat).multiplyScalar(.72).getHex(),'cloth'),clothHighlight=material(new T.Color(d.coat).lerp(new T.Color(0xffffff),.07).getHex(),'cloth');
  const faceMaterial=M.skin.clone() as T.MeshToonMaterial;faceMaterial.vertexColors=true;
  const blueTie=material(0x294c93,'cloth'),whiteShirt=material(0xf2eee6,'cloth'),greyVest=material(0x908278,'cloth'),navyVest=material(0x252d47,'cloth'),gold=material(0xd8b86a,'metal'),silver=material(0xbfc6d3,'metal'),headphoneRed=material(0x923e43,'cloth'),sock=material(0x252c40,'cloth'),leather=material(0x533b2e,'rubber'),bagTan=material(0xc2a176,'cloth'),bagBrown=material(0x785334,'cloth'),navyLining=material(0x274d8c,'cloth'),shorts=material(0x242b3b,'cloth');
  const skirtMat=material(0xffffff,'cloth');skirtMat.map=tartan;skirtMat.side=T.DoubleSide;
  if(index===1){(M.pants as T.MeshToonMaterial).map=tartan;(M.pants as T.MeshToonMaterial).color.setHex(0xffffff);}
  this.mats=[...Object.values(M),dark,white,lip,ink,skinShade,seam,clothHighlight,faceMaterial,blueTie,whiteShirt,greyVest,navyVest,gold,silver,headphoneRed,sock,leather,bagTan,bagBrown,navyLining,shorts,skirtMat];
  this.root.scale.setScalar(d.height*.98);this.body=group(this.root,0,1.168,0);
  // Six tailored silhouettes, actual garment panels and a hem covering the hip joints.
  sculpt(this.body,uniformSkirt?shorts:M.pants,[[-.16,.12,.10],[-.10,.201*S,.138],[.07,.199*S,.13],[.14,.15,.11]]);
  const lab=d.accessory==='glasses';const torso:Section[]=[[-.152,(lab?.275:.217)*S,lab?.165:.143],[-.10,(lab?.272:.226)*S,lab?.169:.15],[.055,(lab?.247:.211)*S,.15],[.26,.192*d.waist,.133],[.43,.278*S,.176],[.56,.266*S,.165],[.66,.130,.104],[.705,.076,.079]];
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
  // Garments follow the real main-game character illustrations. The blue
  // school tie/bow, vests, embroidered crest, sport stripes, specific pockets,
  // accessories and shoes are part of the actual 3D model, not HUD labels.
  function tie(y=.56){
   cloth(blueTie,[[0,y],[.032,y-.040],[.026,y-.205],[0,y-.244],[-.026,y-.205],[-.032,y-.040]],.033);
   for(let k=0;k<4;k++){const h=y-.068-k*.038;seamPath(whiteShirt,[[-.023,h-.013],[.023,h+.009]],.004,.039);}
   oval(thisBody,blueTie,0,y+.006,frontZ(0,y+.006)+.035,.033,.023,.013);
  }
  function bow(y=.55){
   for(const side of [-1,1]){
    cloth(blueTie,[[0,y],[side*.105,y+.036],[side*.090,y-.027],[0,y-.011]],.035);
    cloth(blueTie,[[0,y-.006],[side*.060,y-.11],[side*.022,y-.093]],.033);
    seamPath(navyVest,[[side*.021,y],[side*.077,y+.012]],.003,.039);
   }
   oval(thisBody,blueTie,0,y,frontZ(0,y)+.04,.024,.021,.015);
  }
  function crest(x:number,y:number,scale=1){
   cloth(gold,[[x-.026*scale,y+.025*scale],[x+.026*scale,y+.025*scale],[x+.022*scale,y-.010*scale],[x,y-.032*scale],[x-.022*scale,y-.010*scale]],.032);
   cloth(navyVest,[[x-.019*scale,y+.018*scale],[x+.019*scale,y+.018*scale],[x+.015*scale,y-.009*scale],[x,y-.023*scale],[x-.015*scale,y-.009*scale]],.035);
   seamPath(gold,[[x-.009*scale,y-.009*scale],[x,y+.011*scale],[x+.009*scale,y-.009*scale]],.0035,.041);
  }
  function collar(y=.62){
   for(const side of [-1,1])cloth(whiteShirt,[[side*.026,y+.019],[side*.092,y+.035],[side*.109,y-.027],[side*.042,y-.073]],.032);
  }
  const shirtPanel=[[-.12,.63],[.12,.63],[.085,.34],[.072,.08],[0,.055],[-.072,.08],[-.085,.34]];
  if(d.accessory==='bands'){
   cloth(M.shirt,[[-.13,.65],[.13,.65],[.083,.43],[.08,.08],[-.08,.08],[-.083,.43]],.014);
   for(const side of [-1,1]){
    seamPath(M.trim,[[side*.145,.60],[side*.095,.42],[side*.088,.13]],.014,.028);
    seamPath(whiteShirt,[[side*.23,.558],[side*.23,.43],[side*.17,.37]],.012,.018);
    seamPath(M.trim,[[side*.175,.22],[side*.145,.18],[side*.12,.15]],.010,.021);
   }
   seamPath(silver,[[-.083,.66],[-.063,.61],[0,.584],[.063,.61],[.083,.66]],.0045,.021);
   crest(-.155,.46,.75);
   cloth(dark,[[-.14,.075],[.14,.075],[.14,.040],[-.14,.040]],.032);bar(thisBody,gold,0,.057,frontZ(0,.057)+.040,.055,.031,.015);
  }else{
   cloth(whiteShirt,shirtPanel);
   if(index===1||lab||index===5)cloth(index===1?greyVest:navyVest,[[-.114,.48],[0,.38],[.114,.48],[.095,.20],[.085,lab?-.135:.02],[-.085,lab?-.135:.02],[-.095,.20]],.023);
   if(index===4)cloth(navyVest,[[-.105,.52],[0,.41],[.105,.52],[.072,.14],[-.072,.14]],.023);
   if(index===4){
    oval(thisBody,M.coat,0,.60,-.09,.21,.14,.17);
    for(const side of [-1,1]){
     seamPath(whiteShirt,[[side*.105,.594],[side*.080,.495],[side*.090,.345]],.006,.024);
     tube(thisBody,bagBrown,.030,.009,.009,side*.09,.33,.177);
     cloth(clothHighlight,[[side*.185,.16],[side*.075,.18],[side*.065,.09],[side*.175,.07]],.025);
     seamPath(seam,[[side*.18,.16],[side*.076,.18]],.007,.030);
    }
    crest(-.145,.44,.75);collar();bow(.54);
    // Actual tan shoulder bag from the original sprite; flap, straps and paw.
    const bag=group(thisBody,.235,-.05,-.015);this.shoulderBag=bag;
    const shell=new T.BoxGeometry(.235,.20,.105);mesh(bag,shell,bagTan,0,-.065,0);
    mesh(bag,new T.BoxGeometry(.245,.067,.022),bagBrown,0,.010,.066);
    oval(bag,bagTan,0,-.014,.066,.106,.043,.016);
    bar(bag,bagBrown,0,-.024,.077,.045,.067,.012);oval(bag,gold,0,-.023,.085,.018,.016,.010);
    oval(bag,bagBrown,0,-.092,.061,.036,.028,.008);
    for(const x of [-.035,-.012,.012,.035])oval(bag,bagBrown,x,-.059-(Math.abs(x)>.02?.008:0),.062,.012,.014,.008);
    seamPath(bagBrown,[[-.205,.545],[-.105,.43],[.04,.30],[.155,.16],[.208,.04]],.012,.033);
   }else{
    for(const side of [-1,1]){
     const q=(a:number,b:number)=>[side*a,b];
     cloth(clothHighlight,[q(.072,.65),q(.19,.574),q(.133,.489),q(.178,.442),q(.047,.25),q(.074,.50)],.026);
     seamPath(index===0?gold:seam,[q(.076,.63),q(.165,.57),q(.114,.485),q(.045,.28)],index===0?.0065:.004,.034);
     seamPath(seam,[q(.090,.20),q(.205,.20),q(.20,.168)],.006,.029);
     seamPath(clothHighlight,[q(.255*S,.47),q(.190*S,.31),q(.190*S,.027)],.004,.022);
    }
    collar();if(index===5)bow(.55);else tie(.555);
    if(index===0||index===1||index===5)crest(-.163,.445,index===0?1.06:.82);
    if(lab){
     // Three colored pens in the chest pocket and long open white coat.
     cloth(clothHighlight,[[-.205,.43],[-.111,.43],[-.111,.35],[-.205,.35]],.034);
     bar(thisBody,blueTie,-.163,.436,frontZ(-.163,.436)+.046,.014,.076,.012);
     bar(thisBody,headphoneRed,-.140,.432,frontZ(-.14,.432)+.046,.011,.071,.010);
     bar(thisBody,dark,-.186,.430,frontZ(-.186,.430)+.043,.011,.071,.010);
    }
    if(index===1)for(const h of [.34,.27,.20,.13])oval(thisBody,bagBrown,0,h,frontZ(0,h)+.033,.012,.012,.007);
    else for(const h of [.10,.20,.30])oval(thisBody,index===0?gold:dark,.021,h,frontZ(.021,h)+.034,.011,.011,.006);
    if(index===0){
     // Black belt and actual gold pocket chain from the reference.
     cloth(dark,[[-.095,.065],[.095,.065],[.095,.029],[-.095,.029]],.028);
     bar(thisBody,gold,0,.047,frontZ(0,.047)+.036,.046,.033,.011);
     const chain=group(thisBody,.145,.000,.125);
     for(let k=0;k<9;k++){const a=k/8*Math.PI;const link=mesh(chain,new T.TorusGeometry(.011,.0028,6,12),silver,.060*Math.cos(a),-.10*Math.sin(a),.005*Math.sin(a));link.rotation.y=k%2?.7:0;}
    }
    if(index===5){
     // Broadcast microphone clipped at the hip, leaving both fighting fists free.
     const mic=group(thisBody,.190,.016,.07);mic.rotation.z=-.22;
     tube(mic,dark,.105,.021,.019,0,-.045,0);oval(mic,silver,0,.021,0,.030,.037,.029);
     line(thisBody,dark,[[.226,.049,.09],[.25,-.07,.07],[.22,-.16,-.035]],.004);
    }
   }
  }
  if(index===0){
   // Open-flowing navy-lined blazer rear tails inspired by the full-body art.
   const outside=M.coat.clone() as T.MeshToonMaterial;outside.side=T.DoubleSide;
   const lining=navyLining.clone() as T.MeshToonMaterial;lining.side=T.DoubleSide;this.mats.push(outside,lining);
   for(const side of [-1,1]){
    const flap=group(thisBody,side*.100,-.12,-.104);this.coatTails.push(flap);
    const pos:number[]=[],ind:number[]=[],uv:number[]=[];
    for(let i=0;i<=10;i++)for(let j=0;j<=8;j++){const u=i/10,v=j/8-.5;pos.push(v*(.19+.055*u)+side*.05*u,-.30*u,-.018-.064*u+.025*Math.sin(v*Math.PI));uv.push(j/8,u);}
    for(let i=0;i<10;i++)for(let j=0;j<8;j++){const k=i*9+j;ind.push(k,k+9,k+1,k+1,k+9,k+10);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();mesh(flap,g,outside);mesh(flap,g.clone(),lining,0,0,.007);
   }
  }
  if(uniformSkirt){
   // Segmented, modest school pleats with actual dark athletic shorts beneath.
   // Panels flex with guard/jump poses while remaining attached to the waist.
   for(let k=0;k<4;k++){
    const panel=group(thisBody,0,-.094,0);this.skirtPanels.push(panel);
    const vertices:number[]=[],uv:number[]=[],idx:number[]=[],rows=8,cols=18;
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
     const u=i/rows,t=j/cols,a=(k-.515+t*1.03)*Math.PI/2,ripple=.011*Math.cos(t*Math.PI*12)*u;
     const rx=.252+.055*u+ripple,rz=.180+.069*u+ripple;
     vertices.push(Math.sin(a)*rx,-.304*u,Math.cos(a)*rz);uv.push((k+t)/4,u);
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const m=i*(cols+1)+j,n=m+cols+1;idx.push(m,n,m+1,m+1,n,n+1);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const pleat=mesh(panel,g,skirtMat);pleat.userData.outlineEligible=true;
   }
  }
  sculpt(this.body,M.skin,[[.621,.076,.071],[.70,.069,.066],[.77,.064,.062],[.814,.065,.062]],0,0,0);
  // Sculpted anime head: distinct jaw / cheeks, small nose, curved eyes and face
  // details follow the surface so profile and three-quarter views stay appealing.
  this.head=group(this.body,0,.923,0);this.head.scale.set(d.faceWidth*(uniformSkirt?.82:.79),uniformSkirt?.81:.79,.80);
  sculpt(this.head,faceMaterial,[[-.267,.014,.028,.030],[-.247,(uniformSkirt?.078:.085)*d.jaw,.087,.025],[-.202,(uniformSkirt?.146:.157)*d.jaw,.132,.018],[-.119,.181*d.faceWidth,.163,.007],[-.025,.213,.176,-.001],[.07,.211,.181,-.012],[.165,.187,.169,-.023],[.243,.127,.121,-.032],[.275,.008,.019,-.029]],0,0,0,true);
  for(const side of [-1,1]){oval(this.head,M.skin,side*.203,-.055,-.021,.029,.055,.028);oval(this.head,skinShade,side*.217,-.058,.002,.016,.032,.012);oval(this.head,M.skin,side*.208,-.065,.014,.010,.027,.010);}
  this.eyes=group(this.head,0,.004,0);
  for(const side of [-1,1]){
   const ex=side*.082, eye=group(this.eyes,ex,.013,.153);eye.rotation.y=side*.32;
   // Original 2D eye artwork becomes the actual UV texture of a shaped eye
   // surface, including the distinct eyelashes, pupil and painted reflections.
   const art=new T.MeshBasicMaterial({color:0xffffff,map:eyeTexture(index,side===-1?0:1),transparent:true,alphaTest:.035,depthWrite:true,toneMapped:false});
   this.mats.push(art);const lid=curvedEye(eye,art,uniformSkirt?.077:.075,uniformSkirt?.049:.043);
   lid.rotation.z=side*d.tilt*.42;lid.castShadow=false;lid.receiveShadow=false;
   const brow=group(this.head,ex,.071,.157);brow.rotation.y=side*.33;brow.rotation.z=side*d.tilt;this.brows.push(brow);
   line(brow,M.hair,[[-.052,-.007,.003],[0,.006,.012],[.051,.002,.003]],uniformSkirt?.006:.009);
  }
  // Nose bridge and cheekbones are part of the sculpt above, with only
  // discreet nostril marks; lip surfaces are small and naturally curved.
  for(const side of [-1,1])oval(this.head,skinShade,side*.016,-.081,.188,.009,.004,.004);
  this.mouth=group(this.head,0,-.137,.160);
  const mouthCorner=this.index===0?-.002:this.index===1?.001:this.index===3?.010:.007;line(this.mouth,lip,[[-.042,mouthCorner,.002],[0,-.003,.014],[.042,this.index===3?.014:mouthCorner,.002]],.0048);
  almond(this.mouth,lip,.034,.009,.006,0);line(this.mouth,skinShade,[[-.022,-.013,.010],[0,-.016,.013],[.022,-.013,.010]],.0027);
  this.openMouth=oval(this.mouth,ink,0,-.003,.014,.041,.018,.011);this.openMouth.visible=false;
  // Individually authored locks trace the original portrait silhouettes.
  // No two fighters share the same fringe, shape, loose tips or accessories.
  oval(this.head,M.hair,0,.150,-.043,.231,.172,.194);
  oval(this.head,M.hair,0,.032,-.112,.212,.220,.125);
  const lock=(a:number[],b:number[],c:number[],w=.047,depth=.038,lit=false,p:T.Object3D=this.head)=>strand(p,lit?M.light:M.hair,new T.Vector3(...a as [number,number,number]),new T.Vector3(...b as [number,number,number]),new T.Vector3(...c as [number,number,number]),w,depth);
  if(index===0||index===3){
   const red=index===3;
   // Warrior: shaggy black silhouette with sweeping left fringe; ace:
   // fiery longer locks splayed naturally from the crown in all directions.
   const bangs=red?[
     [-.185,-.16,-.18,.02],[-.140,-.123,-.102,.01],[-.094,-.064,-.022,-.027],[-.045,-.012,.022,.012],[.015,.046,.090,.035],[.072,.11,.155,.039],[.142,.172,.205,.055]
   ]:[
     [-.185,-.202,-.226,-.005],[-.148,-.161,-.187,-.045],[-.102,-.117,-.156,-.018],[-.054,-.068,-.093,-.015],[-.004,-.009,-.038,-.044],[.052,.045,.007,.010],[.107,.120,.111,.055],[.156,.184,.215,.075]
   ];
   for(const [x,m,t,y] of bangs)lock([x*.90,.236,.055],[m,.14,.174],[t,y,.168],.055,.040,Math.abs(x)<.055);
   for(let i=0;i<12;i++){
    const side=i<6?-1:1,x=(i-5.5)*.038,tipX=x+side*(red?.083:.07)+((i%3)-1)*.018;
    lock([x*.70,.185,-.081],[x+side*.029,.274,-.022],[tipX,.292+(i%4)*.018,-.035-(i%3)*.035],.042,.058,i%4===1);
   }
   for(const side of [-1,1])for(let i=0;i<5;i++){
    const y=.16-i*.047;lock([side*.157,y+.08,-.112],[side*.219,y+.022,-.060],[side*(.280+.011*(i%2)),y-.036,.020-(i%3)*.045],.037,.047,i%3===0);
   }
  }else if(index===1){
   // Indigo asymmetric, downward side fringe crossing the left brow.
   for(let i=0;i<9;i++){
    const x=-.19+i*.047;lock([x*.8,.23,.035],[x-.022,.158,.171],[x-.072,.042+Math.abs(x)*.16,.168],.046,.047,i===4||i===6);
   }
   lock([-.045,.23,.055],[-.094,.119,.181],[-.125,-.023,.167],.055,.04,true);
   for(const side of [-1,1])for(let i=0;i<4;i++)lock([side*.14,.19-i*.037,-.087],[side*.202,.05-i*.022,-.049],[side*.19,-.103-i*.008,.029-i*.028],.038,.06,i===1);
  }else{
   // The three original female faces retain the particular fringe partings.
   const front=index===2?
    [[-.17,-.18,-.19,.00],[-.13,-.14,-.11,-.014],[-.08,-.081,-.059,.020],[-.02,-.015,.006,.045],[.045,.062,.073,.014],[.107,.132,.15,.00],[.16,.187,.205,.03]]:
    index===4?
    [[-.17,-.19,-.21,-.02],[-.12,-.145,-.16,-.023],[-.065,-.097,-.12,.00],[-.013,-.044,-.063,.029],[.048,.028,.01,.047],[.11,.128,.16,.02],[.16,.18,.202,-.047]]:
    [[-.17,-.18,-.196,-.058],[-.122,-.126,-.139,-.012],[-.073,-.07,-.080,.007],[-.024,-.005,-.028,.02],[.026,.042,.035,.029],[.086,.094,.092,.02],[.140,.153,.187,-.011]];
   for(const [x,m,t,y] of front)lock([x*.83,.237,.067],[m,.151,.178],[t,y,.171],.052,.043,Math.abs(x)<.07);
   if(index===2){
    for(const side of [-1,1])for(let i=0;i<6;i++){
     const x=side*(.153+.009*i);lock([x*.87,.19,-.085],[side*(.215+.006*i),-.015,-.068],[side*(.213+.010*i),-.285+.010*i,.021-i*.025],.044,.058,i===1);
    }
   }
   if(index===4){
    // High side ponytail with the dark blue ribbon from the source art.
    for(const side of [-1,1])for(let i=0;i<4;i++)lock([side*.167,.187,-.062],[side*.219,-.01,-.021],[side*.196,-.226+.02*i,.008-i*.027],.046,.055,i===1);
    this.hairTail=group(this.head,.153,.124,-.153);
    for(let i=0;i<9;i++){const x=(i-4)*.022;lock([x,0,.024],[x+.046,-.153,-.08],[x+.10,-.44+.021*(i%3),-.047],.041,.067,i%3===1,this.hairTail);}
    oval(this.hairTail,blueTie,0,.013,.024,.057,.036,.048);
    for(const side of [-1,1]){const b=oval(this.hairTail,blueTie,side*.059,.013,.025,.059,.029,.013);b.rotation.z=side*.43;}
   }
   if(index===5){
    for(const side of [-1,1])for(let i=0;i<4;i++){
     lock([side*.155,.174,-.048],[side*(.208+.009*i),-.098,-.023],[side*(.218+.017*i),-.405-.018*i,.035-i*.030],.050,.062,i===1);
    }
    this.hairTail=group(this.head,0,-.018,-.166);
    for(let i=0;i<12;i++){const x=(i-5.5)*.034;lock([x*.72,.15,0],[x,-.18,-.06],[x*1.32,-.59+(i%3)*.035,-.08],.049,.065,i%4===1,this.hairTail);}
   }
  }
  // Fine layered highlights follow each lock, not generic stripes.
  for(let i=0;i<5;i++){const x=-.14+i*.07;lock([x,.236,-.061],[x+.013,.257,.020],[x+(index===1?-.033:.039),.161,.138],.015,.017,true);}
  if(index===2){
   for(const side of [-1,1]){
    mesh(this.head,new T.TorusGeometry(.069,.0042,8,32),dark,side*.082,.018,.206,1.07,.80,1);
    line(this.head,dark,[[side*.145,.018,.207],[side*.193,.025,.18],[side*.217,.02,.04]],.005);
   }
   bar(this.head,dark,0,.014,.219,.046,.008,.008);
   // The distinctive gold triangular clip sits on the right fringe.
   line(this.head,gold,[[.143,.168,.174],[.188,.222,.126],[.198,.155,.140],[.143,.168,.174]],.006);
  }
  if(index===5){
   for(const side of [-1,1]){
    oval(this.head,dark,side*.230,-.012,-.013,.049,.092,.079);
    oval(this.head,silver,side*.255,-.013,-.013,.027,.074,.066);
    oval(this.head,headphoneRed,side*.278,-.013,-.013,.015,.048,.044);
    oval(this.head,silver,side*.288,-.013,-.013,.010,.026,.024);
   }
   line(this.head,dark,[[-.235,.028,-.022],[-.192,.21,-.038],[0,.29,-.042],[.192,.21,-.038],[.235,.028,-.022]],.026);
   line(this.head,silver,[[-.230,.051,-.010],[-.188,.224,-.027],[0,.305,-.033],[.188,.224,-.027],[.230,.051,-.010]],.012);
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
   sculpt(middle,athletic?M.skin:M.coat,[[-.254,.061,.051],[-.19,.070,.060],[-.08,.078,.067],[0,.072,.065],[.045,.052,.051]]);
   if(athletic){tube(pivot,whiteShirt,.041,.079,.077,0,-.259,0,1,.92);tube(pivot,M.coat,.034,.078,.079,0,-.286,0,1,.92);}
   else{line(middle,seam,[[side*.045,.018,.045],[side*.058,-.081,.044],[side*.050,-.22,.036]],.006);
    line(middle,clothHighlight,[[-.036,-.185,.05],[0,-.174,.063],[.036,-.185,.05]],.0035);
    tube(middle,whiteShirt,.045,.071,.064,0,-.237,0,1,.87);}
   if(index===4&&side===-1)oval(pivot,bagBrown,side*.074,-.092,.050,.020,.025,.006);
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
   const upper:Section[]=[[-.456,.081*w,.067],[-.34,.091*w,.073],[-.22,.108*w,.083],[-.07,.116*w,.098],[.028,.070*w,.072]];
   sculpt(pivot,uniformSkirt?M.skin:M.pants,upper);
   if(uniformSkirt){
    // Opaque navy sports shorts are under the pleated skirt; proper dark
    // knee socks and original visible lower-thigh proportions.
    sculpt(pivot,shorts,[[-.248,.097*w,.078],[-.205,.111*w,.089],[-.07,.119*w,.103],[.026,.079*w,.082]]);
    tube(pivot,sock,.042,.087*w,.083*w,0,-.416,0,1,.80);
   }else if(index===3){
    line(pivot,M.trim,[[side*.100,-.07,.033],[side*.107,-.235,.023],[side*.083,-.397,.022]],.012);
    line(pivot,headphoneRed,[[side*.098,-.07,.051],[side*.105,-.235,.041],[side*.081,-.397,.039]],.007);
   }else line(pivot,clothHighlight,[[side*.071,-.07,.071],[side*.072,-.235,.061],[side*.061,-.397,.053]],.004);
   if(index===2){
    // Long split white lab-coat tails remain articulated with the legs, over
    // the outer/back skirt, open front as in the original portrait.
    const pos:number[]=[],idx:number[]=[],rows=12,cols=18;
    for(let i=0;i<=rows;i++){const u=i/rows,y=.055-u*.46,rx=.142-.018*u,rz=.151-.020*u;for(let j=0;j<=cols;j++){
     const t=j/cols,a=side*(.41+t*3.19);pos.push(Math.sin(a)*rx,y,Math.cos(a)*rz-.011);
    }}
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const k=i*(cols+1)+j,n=k+cols+1;if(side>0)idx.push(k,n,k+1,k+1,n,n+1);else idx.push(k,k+1,n,k+1,n+1,n);}
    const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(pos,3));shell.setIndex(idx);shell.computeVertexNormals();mesh(pivot,shell,M.coat);
   }
   const middle=group(pivot,0,-.44,0);
   sculpt(middle,uniformSkirt?sock:M.pants,[[-.435,.067*w,.055],[-.35,.073*w,.055],[-.20,.081*w,.063],[-.065,.091*w,.071],[.028,.06*w,.056]]);
   if(index===3){line(middle,M.trim,[[side*.080,-.03,.025],[side*.077,-.18,.022],[side*.066,-.40,.021]],.010);line(middle,headphoneRed,[[side*.078,-.03,.046],[side*.073,-.18,.040],[side*.063,-.40,.035]],.006);}
   else line(middle,seam,[[side*.057,-.03,.056],[side*.059,-.18,.052],[side*.048,-.40,.041]],.005);
   const end=group(middle,0,-.43,0);end.scale.y=1/1.075;
   const shoe=uniformSkirt&&index!==5?leather:dark;
   if(index===3){
    // Red/white basketball high-tops; white laces, red toe and contrast sole.
    sculpt(end,whiteShirt,[[-.12,.083,.119,.040],[-.093,.099,.155,.049],[-.055,.093,.158,.049],[.036,.071,.076,.003],[.072,.061,.056,-.004]]);
    sculpt(end,M.trim,[[-.103,.082,.113,.055],[-.078,.091,.141,.065],[-.045,.083,.143,.068]]);
    tube(end,dark,.049,.071,.074,0,.039,0,1,.84);
    sculpt(end,whiteShirt,[[-.133,.081,.115,.044],[-.122,.104,.159,.052],[-.109,.103,.157,.052]]);
    for(let i=0;i<4;i++)line(end,whiteShirt,[[-.042,-.006-i*.013,.060+i*.026],[0,-.002-i*.013,.073+i*.026],[.042,-.006-i*.013,.060+i*.026]],.006);
   }else{
    sculpt(end,shoe,[[-.12,.078,.102,.046],[-.107,.093,.137,.053],[-.067,.096,.158,.050],[-.015,.073,.107,.022],[.026,.063,.058,.001]]);
    sculpt(end,dark,[[-.126,.076,.109,.042],[-.115,.094,.155,.054],[-.10,.094,.151,.054]]);
    oval(end,shoe,0,-.066,.133,.078,.027,.069);
    if(uniformSkirt){bar(end,leather,0,-.035,.078,.127,.022,.039);bar(end,gold,0,-.033,.099,.055,.010,.011);}
    else for(let i=0;i<3;i++)line(end,clothHighlight,[[-.041,-.026-i*.012,.068+i*.025],[0,-.024-i*.012,.075+i*.025],[.041,-.026-i*.012,.068+i*.025]],.004);
   }
   return{pivot,middle,end};
  };
  this.legs=[leg(-1),leg(1)];
  // Feet touch y≈0; height 2.29 before roster-specific scaling.
  batchStatic(this.root,this.openMouth);const outline=new T.MeshBasicMaterial({color:0x171824,side:T.BackSide});this.mats.push(outline);addSilhouette(this.root,outline);this.root.userData.ready=true;this.root.userData.modelRevision=FighterRig.revision;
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
  const flutter=f.pose==='walk'?wave*.055:0,air=f.y>.10?.075:0,spin=Math.abs(this.body.rotation.y)*.06;
  this.skirtPanels.forEach((panel,k)=>{panel.rotation.set((k===0?1:k===2?-1:0)*(air+Math.abs(flutter))+(k%2?flutter:0),this.body.rotation.y*.06,(k===1?1:k===3?-1:0)*(air+spin));});
  this.coatTails.forEach((tail,i)=>{tail.rotation.x=-.08-Math.abs(flutter)-air;tail.rotation.z=(i===0?-1:1)*(.04+spin+.15*Math.abs(flutter));});
  if(this.shoulderBag){this.shoulderBag.rotation.z=flutter*.6-spin*.5;this.shoulderBag.rotation.x=-air*.7;}
  if(f.pose==='down'){
   this.root.updateMatrixWorld(true);const bottom=new T.Box3().setFromObject(this.root).min.y,base=this.root.getWorldPosition(new T.Vector3()).y;
   this.body.position.y+=clamp((base-bottom)/this.root.scale.y,0,.64);
  }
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
