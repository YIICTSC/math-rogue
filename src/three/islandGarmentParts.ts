import * as T from 'three';
import partNames from './wardrobeParts.json';
import type {IslandGarmentLook} from '../mini-games/gakuro-island/islandGarmentLook';
import {pathInlayCanvas} from '../mini-games/gakuro-island/islandPathInlayCanvas';

const meta=partNames as Readonly<Record<string,string>>;
const sport=/^(?:tennis|basketball|dodgeball|golf)_/;
const retained=/^(?:skin|eyes|face|hands|thumb|paw|hair(?:_.+)?|ponytail|long_hair|side_locks|top_bun|glasses)$/;
type Garment={coat:string;lining:string;lapel:string;bottom:string;long:number;spread:number;style:number};
const wardrobe:Record<IslandGarmentLook,Garment>={
 festivalHappi:{coat:'#285b98',lining:'#184174',lapel:'#f9ebd1',bottom:'#25364b',long:.35,spread:1.2,style:0},
 nordicKnit:{coat:'#bd7944',lining:'#f0dbc0',lapel:'#ffedcf',bottom:'#524336',long:.01,spread:.94,style:1},
 antiqueVest:{coat:'#465d50',lining:'#cec1a1',lapel:'#e3c77e',bottom:'#343d38',long:.02,spread:.99,style:2},
 deckBib:{coat:'#466c91',lining:'#eadcba',lapel:'#efa85b',bottom:'#3e5d80',long:.05,spread:.98,style:3},
 schoolTie:{coat:'#e7e8ed',lining:'#dee1e6',lapel:'#293e6d',bottom:'#333c58',long:.015,spread:1.02,style:4},
 mageMantle:{coat:'#685195',lining:'#3d2e68',lapel:'#f4d183',bottom:'#352746',long:.20,spread:1.14,style:5},
 cityRaincoat:{coat:'#e0a62e',lining:'#b77c24',lapel:'#f3db97',bottom:'#444042',long:.43,spread:1.13,style:6},
 keeperPeacoat:{coat:'#263d5c',lining:'#172d46',lapel:'#eed196',bottom:'#293746',long:.26,spread:1.10,style:7},
 greenhouseSmock:{coat:'#387a65',lining:'#285d4e',lapel:'#f3dda6',bottom:'#464a36',long:.02,spread:1,style:8},
 tramUniform:{coat:'#723f51',lining:'#3c354b',lapel:'#f5d99b',bottom:'#443a4a',long:.07,spread:1.03,style:9},
 rangerAnorak:{coat:'#a36039',lining:'#68462f',lapel:'#f4deaf',bottom:'#584c3e',long:.14,spread:1.13,style:10},
 planetariumTunic:{coat:'#41396f',lining:'#7a689b',lapel:'#b9dded',bottom:'#2d2946',long:.10,spread:1.04,style:11},

};
const source=new WeakMap<T.BufferGeometry,number[]>();
const garments=new WeakMap<T.SkinnedMesh,{look:IslandGarmentLook,mesh:T.SkinnedMesh,pattern?:string,mark?:T.SkinnedMesh}>();

function dispose(mesh:T.SkinnedMesh){
 const previous=garments.get(mesh);if(!previous)return;
 previous.mesh.removeFromParent();previous.mesh.geometry.dispose();
 if(previous.mark){const m=previous.mark.material as T.MeshBasicMaterial;m.map?.dispose();m.dispose();previous.mark.geometry.dispose();}(previous.mesh.material as T.Material).dispose();garments.delete(mesh);
}
function makeGarment(mesh:T.SkinnedMesh,look:IslandGarmentLook,names:string[],indices:number[],pattern?:string){
 const g=mesh.geometry,pos=g.getAttribute('position'),skin=g.getAttribute('skinIndex'),weights=g.getAttribute('skinWeight');
 if(!skin||!weights)return;
 const box=(name:string,joint?:number)=>{
  const b=new T.Box3();
  for(let i=0;i<names.length;i++)if(names[i]===name&&(joint===undefined||skin.getX(i)===joint))
   b.expandByPoint(new T.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)));
  return b;
 };
 const torso=box('shirt'),waist=box('waist');
 const jointFor=(name:string)=>{const i=names.indexOf(name);return i<0?-1:skin.getX(i);};
 if(torso.isEmpty()||waist.isEmpty()||jointFor('shirt')<0||jointFor('waist')<0)return;
 const upper=jointFor('shirt'),pelvis=jointFor('waist'),theme=wardrobe[look];
 const points:number[]=[],normals:number[]=[],colors:number[]=[],joints:number[]=[],influence:number[]=[];
 const colour=new T.Color();
 const add=(b:T.BufferGeometry,c:string,joint:number)=>{
  const geom=b.index?b.toNonIndexed():b,p=geom.getAttribute('position'),n=geom.getAttribute('normal');
  colour.set(c);
  for(let i=0;i<p.count;i++){points.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(colour.r,colour.g,colour.b);joints.push(joint,0,0,0);influence.push(1,0,0,0);}
  if(geom!==b)geom.dispose();b.dispose();
 };
 const block=(w:number,h:number,d:number,x:number,y:number,z:number,c:string,joint=upper,roll=0)=>{
  if(Math.min(w,h,d)<=0)return;
  add(new T.BoxGeometry(w,h,d).rotateZ(roll).translate(x,y,z),c,joint);
 };
 const center=torso.getCenter(new T.Vector3()), dim=torso.getSize(new T.Vector3()),W=dim.x,H=dim.y,D=dim.z,front=torso.max.z;
 if(!Number.isFinite(W+H+D)||Math.min(W,H,D)<.005)return;
 // Cut from authored volumes in the actual hero bind-pose coordinate space.
 // These are complete torso/sleeve meshes, not a decal at the waist.
 const x=center.x,z=center.z,y=center.y, skirt=H*theme.long;
 block(W*1.02,H*1.015,D*1.025,x,y,z,theme.coat);
 if(skirt>H*.025){const hemW=W*theme.spread, Y=torso.min.y-skirt/2+H*.05;
  block(hemW,skirt+H*.09,D*1.07,x,Y,z,theme.coat,pelvis);
  block(hemW*1.01,H*.062,D*1.092,x,Y-skirt/2,z,theme.lining,pelvis);
 }
 // Cut sleeves on each original arm joint. Skinned joints preserve wrist position even during walking.
 const sleeveJoints=new Set(names.flatMap((n,i)=>n==='sleeves'?[skin.getX(i)]:[]));
 for(const j of sleeveJoints){
  const b=box('sleeves',j),size=b.getSize(new T.Vector3()),at=b.getCenter(new T.Vector3());
  if(b.isEmpty())continue;
  const bone=mesh.skeleton.bones[j]?.name.toLowerCase()??'', lower=bone.includes('forearm');
  const broad=[0,6,7,10].includes(theme.style), light=[1,2,3,8].includes(theme.style);
  const c=light?theme.lining:theme.coat;
  block(size.x*(broad?1.15:1.02),size.y*1.027,size.z*(broad?1.29:1.015),at.x,at.y,at.z,c,j);
  if(lower&&broad)block(size.x*1.16,size.y*.22,size.z*1.32,at.x,b.min.y+size.y*.14,at.z,theme.lapel,j);
 }
 const stripe=(dx:number,dy:number,w:number,h:number,c:string,roll=0,depth=D*.04)=>
  block(W*w,H*h,depth,x+W*dx,y+H*dy,front+D*.027+depth/2,c,upper,roll);
 switch(theme.style){
  case 0:
   // Festival indigo, crossed ivory collar and vermilion obi.
   stripe(-.16,.13,.105,.73,theme.lapel,.32);stripe(.16,.13,.105,.73,theme.lapel,-.32);
   stripe(0,-.32,.97,.125,'#a53b45');
   stripe(-.31,-.45,.19,.05,'#deeff6');stripe(.31,-.45,.19,.05,'#deeff6');
   block(W*.40,H*.13,D*.045,x,y+H*.23,torso.min.z-D*.035,theme.lapel);
   break;
  case 1:
   stripe(0,.37,.47,.14,theme.lining);stripe(0,-.32,.93,.055,theme.lapel);
   for(const j of [-1,0,1]){stripe(j*.22,-.02,.06,.19,theme.lapel,.78);stripe(j*.22,-.02,.06,.19,theme.lapel,-.78);}
   break;
  case 2:
   stripe(-.155,.25,.087,.48,theme.lining,.38);stripe(.155,.25,.087,.48,theme.lining,-.38);
   for(const j of [-.2,0,.2])stripe(.045,j,.060,.060,theme.lapel);
   stripe(-.245,-.18,.24,.05,theme.lapel,.18);stripe(-.22,-.263,.086,.10,theme.lapel);
   break;
  case 3:
   stripe(0,-.15,.68,.60,theme.coat,0,D*.12);
   for(const j of [-.23,.23]){stripe(j,.19,.105,.58,theme.lining,0,D*.15);stripe(j,.03,.13,.09,theme.lapel,0,D*.23);}
   stripe(0,-.24,.30,.13,'#81a8c7',0,D*.23);
   break;
  case 4:
   stripe(-.18,.29,.21,.38,theme.lapel,.54);stripe(.18,.29,.21,.38,theme.lapel,-.54);
   stripe(-.055,.08,.075,.25,'#b12b48',-.37);stripe(.055,.08,.075,.25,'#b12b48',.37);
   block(W*.85,H*.27,D*.05,x,y+H*.30,torso.min.z-D*.033,theme.lapel);
   break;
  case 5:
   block(W*1.03,H*.96,D*.18,x,y-H*.045,torso.min.z-D*.086,theme.lining);
   stripe(-.257,.16,.24,.63,theme.lining,.22);stripe(.257,.16,.24,.63,theme.lining,-.22);
   stripe(0,.317,.19,.17,theme.lapel,Math.PI/4,D*.13);stripe(0,.317,.095,.09,'#71b3cf',Math.PI/4,D*.18);
   break;
  case 6:
   stripe(0,.04,.065,.87,theme.lining);
   stripe(-.22,-.15,.25,.09,theme.lapel,.22);stripe(.22,-.15,.25,.09,theme.lapel,-.22);
   for(const side of [-1,1])stripe(side*.202,.34,.21,.22,theme.lining,side*.27);
   break;
  case 7:
   // A broad double-breasted sea coat, with two rows of real metal buttons.
   for(const side of [-1,1]){
    stripe(side*.17,.24,.21,.49,theme.lining,side*.34,D*.075);
    for(const dy of [-.30,-.12,.06])stripe(side*.118,dy,.055,.069,theme.lapel,Math.PI/4);
    stripe(side*.33,-.21,.19,.05,theme.lapel,side*.15);
   }
   break;
  case 8:
   // Swallow-tail smock: two separate pelvis-bound panels, in contrast to a single hem.
   for(const side of [-1,1])block(W*.35,H*.31,D*1.04,x+side*W*.31,torso.min.y-H*.115,z,theme.coat,pelvis,side*.10);
   stripe(.19,.04,.35,.32,theme.lining,0,D*.10);
   stripe(.19,.19,.36,.063,theme.lapel,0,D*.14);
   stripe(.23,.15,.06,.30,'#ba7659',-.23);
   stripe(.27,.26,.09,.078,'#a3bb70',-.52);
   break;
  case 9:
   // Structured standing collar, asymmetric ticket pocket and rank tabs.
   stripe(0,.384,.75,.15,theme.lining,0,D*.11);
   for(const side of [-1,1])stripe(side*.31,.293,.16,.055,theme.lapel);
   stripe(-.22,.007,.37,.13,theme.lapel);
   stripe(.22,-.241,.26,.23,theme.lining,0,D*.08);
   for(const t of [-.035,.035])stripe(.22,-.241+t,.15,.024,theme.lapel,-.27,D*.13);
   break;
  case 10:
   // Folded hood stays low on the back, outside the head and hair anchors.
   block(W*.62,H*.37,D*.23,x,y+H*.22,torso.min.z-D*.115,theme.lining);
   stripe(0,.359,.53,.13,theme.lining,0,D*.06);
   for(const side of [-1,1])stripe(side*.11,.23,.038,.27,theme.lapel,side*.13);
   stripe(0,-.241,.76,.26,theme.lining,0,D*.14);
   stripe(-.16,-.211,.28,.18,theme.lapel,.16,D*.20);
   stripe(-.17,-.22,.17,.035,'#799162',-.42,D*.26);
   break;
  case 11:
   // Three faceted star studs and a diagonal sash on a high-low tunic.
   block(W*.38,H*.28,D*1.055,x-W*.27,torso.min.y-H*.11,z,theme.coat,pelvis,.13);
   stripe(0,.028,.87,.21,theme.lining,.46,D*.06);
   stripe(-.29,.27,.10,.10,theme.lapel,Math.PI/4);
   stripe(.02,.105,.066,.073,'#f8ca77',Math.PI/4,D*.13);
   stripe(.31,-.055,.10,.115,theme.lapel,Math.PI/4,D*.14);
   stripe(-.13,-.37,.62,.045,theme.lapel,.23);
 }
 // Independently skinned trousers and shoes already authored to this particular body.
 const n=g.getAttribute('normal');
 for(let a=0;a<indices.length;a+=3){
  const name=names[indices[a]];
  if(!['golf_trousers','golf_shoe','golf_sole'].includes(name))continue;
  colour.set(name==='golf_trousers'?theme.bottom:'#293035');
  for(const i of indices.slice(a,a+3)){
   points.push(pos.getX(i),pos.getY(i),pos.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(colour.r,colour.g,colour.b);
   joints.push(skin.getX(i),skin.getY(i),skin.getZ(i),skin.getW(i));
   influence.push(weights.getX(i),weights.getY(i),weights.getZ(i),weights.getW(i));
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(influence,4));
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
 const clothes=new T.SkinnedMesh(geometry,material);
 clothes.name='IslandOutfit:'+look;clothes.userData.islandGarment=true;clothes.frustumCulled=false;clothes.castShadow=true;clothes.receiveShadow=true;
 clothes.bind(mesh.skeleton,mesh.bindMatrix);mesh.add(clothes);
 let mark:T.SkinnedMesh|undefined;
 const ink=pattern&&typeof document!=='undefined'?pathInlayCanvas(pattern):null;
 if(ink){
  const tex=new T.CanvasTexture(ink);tex.magFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;
  const clothPatch=new T.PlaneGeometry(W*.17,H*.19).translate(x-W*.28,y+H*.128,front+D*.086);
  const count=clothPatch.getAttribute('position').count;
  clothPatch.setAttribute('skinIndex',new T.Uint16BufferAttribute(Array.from({length:count},()=>[upper,0,0,0]).flat(),4));
  clothPatch.setAttribute('skinWeight',new T.Float32BufferAttribute(Array.from({length:count},()=>[1,0,0,0]).flat(),4));
  mark=new T.SkinnedMesh(clothPatch,new T.MeshBasicMaterial({map:tex,alphaTest:.2,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  mark.name='IslandGarmentMyDesign';mark.userData.islandGarmentMark=true;mark.frustumCulled=false;
  mark.bind(mesh.skeleton,mesh.bindMatrix);clothes.add(mark);
 }
 garments.set(mesh,{look,mesh:clothes,pattern,mark});return clothes;
}

/** Restores authored regular parts or cuts the uniform completely before adding rig-bound clothing. */
export function applyIslandGarment(model:T.Object3D,look?:IslandGarmentLook,pattern?:string){
 const targets:T.SkinnedMesh[]=[];
 model.traverse(o=>{if(o instanceof T.SkinnedMesh&&o.geometry.getAttribute('_part'))targets.push(o);});
 for(const mesh of targets){
  const g=mesh.geometry,p=g.getAttribute('_part');
  let indices=source.get(g);
  if(!indices){indices=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i);source.set(g,indices);}
  const names=Array.from({length:p.count},(_,i)=>meta[String(Math.round(p.getX(i)))]??'');
  const previous=garments.get(mesh);if(previous&&(previous.look!==look||previous.pattern!==pattern))dispose(mesh);
  const tailored=Boolean(look&&(garments.get(mesh)||makeGarment(mesh,look,names,indices,pattern)));
  const keep=tailored?(name:string)=>retained.test(name):(name:string)=>!sport.test(name);
  const visible:number[]=[];
  for(let i=0;i<indices.length;i+=3)if(keep(names[indices[i]]))visible.push(indices[i],indices[i+1],indices[i+2]);
  g.setIndex(visible);
 }
}
export function disposeIslandGarment(model:T.Object3D){
 const targets:T.SkinnedMesh[]=[];model.traverse(o=>{if(o instanceof T.SkinnedMesh&&garments.has(o))targets.push(o);});
 for(const m of targets)dispose(m);
}
