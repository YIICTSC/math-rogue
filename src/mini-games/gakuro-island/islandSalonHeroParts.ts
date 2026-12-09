import * as T from 'three';
import partNames from '../../three/wardrobeParts.json';
import type {HairLook} from './islandSalonData';
import {salonHairColor,salonReplacesHair} from './islandSalonData';
import {createSalonMesh,type SalonHeadFrame} from './islandSalonMesh';

const names=partNames as Record<string,string>;
const hairParts=new Set(['long_hair','side_locks','top_bun','ponytail']);
export const isIslandSalonHairPart=(name:string)=>name.startsWith('hair')||hairParts.has(name);
const savedHairColors=new WeakMap<T.BufferGeometry,Float32Array>();
const nameAt=(part:T.BufferAttribute|T.InterleavedBufferAttribute,i:number)=>names[String(Math.round(part.getX(i)))]??'';

type SemanticHead={head:T.Bone;frame:SalonHeadFrame;originalColor?:string};
function findSemanticHead(model:T.Object3D):SemanticHead|undefined{
 let result:SemanticHead|undefined;
 model.updateWorldMatrix(true,true);model.updateMatrixWorld(true);
 model.traverse(object=>{
  if(result||!(object instanceof T.SkinnedMesh))return;
  const head=object.skeleton.bones.find(b=>b.name==='head'),geometry=object.geometry;
  const parts=geometry.getAttribute('_part'),colors=geometry.getAttribute('color');
  if(!head||!parts)return;
  const skin=new T.Box3(),wideSkin=new T.Box3(),v=new T.Vector3();
  let rr=0,gg=0,bb=0,count=0;
  for(let i=0;i<parts.count;i++){
   const role=nameAt(parts,i);
   if(role==='hair_cap'&&colors){rr+=colors.getX(i);gg+=colors.getY(i);bb+=colors.getZ(i);count++;}
   if(role!=='skin')continue;
   object.getVertexPosition(i,v);
   head.worldToLocal(object.localToWorld(v));
   if(v.y<-.15||v.y>.8||Math.abs(v.x)>.65)continue;
   skin.expandByPoint(v);
   if(Math.abs(v.x)>.16)wideSkin.expandByPoint(v);
  }
  const box=wideSkin.isEmpty()?skin:wideSkin;
  if(box.isEmpty()||!count)return;
  const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  if(size.x<.18||size.y<.16||size.z<.12)return;
  result={head,frame:{x:center.x,y:center.y,z:center.z,width:size.x,height:size.y,depth:size.z},originalColor:'#'+new T.Color(rr/count,gg/count,bb/count).getHexString()};
 });
 return result;
}
function changeHairParts(model:T.Object3D,hide:boolean,rawColor?:string){
 const dye=rawColor?new T.Color(rawColor):undefined;
 model.traverse(object=>{
  if(!(object instanceof T.Mesh))return;
  const g=object.geometry,part=g.getAttribute('_part'),color=g.getAttribute('color');
  if(!part)return;
  const current=g.index;if(hide&&current){
   const indices:number[]=[];
   for(let i=0;i<current.count;i+=3){
    const a=current.getX(i),b=current.getX(i+1),c=current.getX(i+2);
    if(!isIslandSalonHairPart(nameAt(part,a))&&!isIslandSalonHairPart(nameAt(part,b))&&!isIslandSalonHairPart(nameAt(part,c)))indices.push(a,b,c);
   }
   // This filters the garment renderer's freshly prepared index; it never reinstates a concealed garment.
   g.setIndex(indices);
  }
  if(!color)return;
  let source=savedHairColors.get(g);
  if(!source){if(!dye)return;source=new Float32Array(color.count*3);
   for(let i=0;i<color.count;i++) {source[i*3]=color.getX(i);source[i*3+1]=color.getY(i);source[i*3+2]=color.getZ(i);}
   savedHairColors.set(g,source);
  }
  for(let i=0;i<color.count;i++)if(isIslandSalonHairPart(nameAt(part,i))){
   const j=i*3,light=T.MathUtils.clamp(.62+.65*Math.max(source[j],source[j+1],source[j+2]),.62,1.17);
   if(dye)color.setXYZ(i,Math.min(1,dye.r*light),Math.min(1,dye.g*light),Math.min(1,dye.b*light));
   else color.setXYZ(i,source[j],source[j+1],source[j+2]);
  }
  color.needsUpdate=true;
 });
}
/** One Salon instance per protagonist. The garment refresh owns the base
 * semantic indices; hair filtering follows it and cosmetics follow the head bone. */
export function createIslandSalonHeroParts(){
 const salon=createSalonMesh();
 let current:T.Object3D|undefined,placement:SemanticHead|undefined;
 return {
  apply(model:T.Object3D,look?:HairLook){
   if(current!==model){current=model;salon.root.removeFromParent();placement=findSemanticHead(model);}
   if(!placement)return false;
   const replace=salonReplacesHair(look);
   changeHairParts(model,replace,replace?undefined:salonHairColor(look));
   if(salon.root.parent!==placement.head)placement.head.add(salon.root);
   salon.show(look,placement.frame,{replaceVerified:replace,originalColor:placement.originalColor});
   salon.root.scale.setScalar(1);
   model.userData.islandSalonApplied=true;
   model.userData.islandSalonOriginalHair=!replace;
   return true;
  },
  detach(){salon.root.removeFromParent();current=undefined;placement=undefined;},
  dispose(){salon.root.removeFromParent();salon.dispose();current=undefined;placement=undefined;},
 };
}
