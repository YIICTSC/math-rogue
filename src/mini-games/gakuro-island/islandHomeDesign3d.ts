import * as T from 'three';
import {pathInlayCanvas} from './islandPathInlayCanvas';
import type {HomeDesigns,HomeDesignTarget} from './islandHomeDesignData';

type Room={width:number;depth:number;level:number};
export function createHomeDesignPainter(room:Room){
 const surfaces=new T.Group();
 surfaces.name='My Design surfaces';
 const quad=new T.PlaneGeometry(1,1);
 const paints=new Map<HomeDesignTarget,{texture:T.CanvasTexture;material:T.MeshBasicMaterial}>();
 const clear=()=>{
  surfaces.clear();
  for(const {texture,material} of paints.values()){texture.dispose();material.dispose();}
  paints.clear();
 };
 const add=(root:T.Object3D,target:HomeDesignTarget,x:number,y:number,z:number,w:number,h:number,rx=0,ry=0)=>{
  const paint=paints.get(target);if(!paint)return;
  const mesh=new T.Mesh(quad,paint.material);
  mesh.name='My Design '+target;mesh.position.set(x,y,z);mesh.scale.set(w,h,1);mesh.rotation.set(rx,ry,0);
  root.add(mesh);
 };
 return {
  surfaces,
  update(designs:HomeDesigns|undefined){
   clear();
   for(const target of ['wall','floor','fabric'] as const){
    const pixels=designs?.[target],canvas=pixels?pathInlayCanvas(pixels):null;
    if(!canvas)continue;
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.NearestFilter;
    const material=new T.MeshBasicMaterial({map:texture,toneMapped:false,transparent:true,alphaTest:.15,depthWrite:false});
    paints.set(target,{texture,material});
   }
   for(let z=0;z<room.depth;z++)for(let x=0;x<room.width;x++)add(surfaces,'floor',x,.007,z,.9,.9,-Math.PI/2);
   for(let x=0;x<room.width;x++)if(Math.abs(x-(room.width-1)/2)>1.24)add(surfaces,'wall',x,.85,-.46,.77,.77);
   for(let z=0;z<room.depth;z++)if(room.level!==1||Math.abs(z-(room.depth-1)/2)>1.03)add(surfaces,'wall',-.46,.85,z,.77,.77,0,Math.PI/2);
  },
  accent(root:T.Object3D,item:'bench'|'bed'){
   if(item==='bench')add(root,'fabric',0,.398,.035,1.57,.39,-Math.PI/2);
   else add(root,'fabric',0,.525,.72,.74,1.02,-Math.PI/2);
  },
  dispose(){clear();quad.dispose();}
 };
}
