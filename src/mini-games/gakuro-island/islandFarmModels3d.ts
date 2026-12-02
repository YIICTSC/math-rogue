import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {IslandFarmMarker} from './islandSceneTypes';

export function createFarmMarkerFactory(own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(m:T.Material)=>T.Material){
 const clay=own(new RoundedBoxGeometry(1,1,1,1,.11)),round=own(new T.SphereGeometry(1,10,7)),stripe=own(new T.CylinderGeometry(1,1,1,8));
 const mats=new Map<string,T.Material>();
 const material=(color:string)=>{let m=mats.get(color);if(!m){m=paint(new T.MeshLambertMaterial({color}));mats.set(color,m);}return m;};
 const make=(root:T.Group,geometry:T.BufferGeometry,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
  const m=new T.Mesh(geometry,material(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);root.add(m);return m;
 };
 const shapes=new Map<string,T.Group>();
 return (plot:IslandFarmMarker)=>{
  const key=plot.stage+':'+plot.crop+':'+plot.wet;
  if(!shapes.has(key)){
   const root=new T.Group();
   make(root,clay,plot.wet?'#795441':'#a16d4d',0,.057,0,.84,.112,.79);
   for(const dx of [-.225,0,.225])make(root,clay,plot.wet?'#9a7058':'#bb895f',dx,.12,0,.12,.057,.60);
   if(plot.stage==='planted')make(root,round,'#fff0c5',0,.158,0,.056,.038,.053);
   if(plot.stage==='sprout'||plot.stage==='ripe'){
    const ripe=plot.stage==='ripe',plantY=ripe?.34:.26;
    make(root,stripe,'#4d8255',0,plantY-.070,0,.027,plantY*.9,.027);
    for(const x of [-.09,.09])make(root,round,'#69a865',x,plantY+.025,.015,.12,.038,.06).rotation.z=x>0?.35:-.32;
    if(ripe){
     if(plot.crop==='tomisatoWatermelon'){
      make(root,round,'#477b52',.045,.215,-.015,.22,.129,.175);
      for(const i of [-.10,0,.10])make(root,round,'#83a96a',.045+i,.325,-.015,.035,.014,.12);
     }else if(plot.crop==='carrot'){
      make(root,round,'#e28f53',.03,.205,.07,.079,.126,.078);
     }else for(const x of [-.10,.10])make(root,round,'#d87b65',x,.232,.07,.067,.074,.069);
    }
   }
   shapes.set(key,root);
  }
  return shapes.get(key)!.clone(true);
 };
}
