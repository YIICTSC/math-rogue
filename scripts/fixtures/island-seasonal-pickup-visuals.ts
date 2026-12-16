import * as T from 'three';
import {islandViewExtent} from '../../src/mini-games/gakuro-island/islandScene3d';
import {createIslandSeasonalPickupView} from '../../src/mini-games/gakuro-island/islandSeasonalPickupVisual3d';
import {drawIslandSeasonalPickup2d,islandSeasonalPickupVisuals} from '../../src/mini-games/gakuro-island/islandSeasonalPickupVisual';
import type {IslandSeasonalPickup as P} from '../../src/mini-games/gakuro-island/islandSeasonalPickupVisual';

const params=new URLSearchParams(location.search),low=params.has('low'),two=params.has('2d'),night=params.has('night');
const host=document.getElementById('preview')!,detail=document.getElementById('detail')!;
const width=host.clientWidth,height=host.clientHeight,ground=.115;
const seeds=[[-2,-1,'snowflake'],[0,0,'star-fragment'],[2,1,'snowflake'],[-2,1,'star-fragment'],[0,-1,'star-fragment'],[2,-1,'snowflake'],[1,-2,'star-fragment']] as const;
const all=seeds.map(([x,z,kind])=>({x,z,kind}));
const place=()=>{
 const ctx=(host.appendChild(document.createElement('canvas'))).getContext('2d')!;
 ctx.canvas.width=width;ctx.canvas.height=height;
 const unit=52;
 return (items:readonly P[])=>{
  const old=islandSeasonalPickupVisuals(items);
  ctx.fillStyle=night?'#202f38':'#79a669';ctx.fillRect(0,0,width,height);
  for(const {x,z,kind} of old)drawIslandSeasonalPickup2d(ctx,width*.5+x*unit-unit*.5,height*.5+z*unit-unit*.5,unit,kind);
  return old.length;
 };
};
let update:(p:readonly P[])=>void,close:()=>void;
if(two){
 const show=place();
 update=items=>detail.textContent='2D '+show(items);
 close=()=>host.replaceChildren();
}else{
 const renderer=new T.WebGLRenderer({antialias:!low,alpha:false});
 renderer.setSize(width,height,false);host.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(night?'#23363d':'#9dcac8');
 const aspect=width/height,h=islandViewExtent(aspect,low);
 const camera=new T.OrthographicCamera(-h*aspect/2,h*aspect/2,h/2,-h/2,.1,90);
 camera.position.set(5.8,9.8,10.8);camera.lookAt(0,0,0);
 const light=new T.HemisphereLight('#fff3db','#9fc3a8',night?.9:2.09),sun=new T.DirectionalLight('#fff1ce',night?.8:1.68);
 sun.position.set(-7,17,9);scene.add(light,sun);
 const quad=new T.BoxGeometry(9,.13,8),mat=new T.MeshLambertMaterial({color:night?'#476d63':'#82b86e'});
 const floor=new T.Mesh(quad,mat);floor.position.y=ground-.065;scene.add(floor);
 const view=createIslandSeasonalPickupView(scene,{lowQuality:low,groundY:(x,z)=>Math.abs(x)<=4&&Math.abs(z)<=3?ground:undefined});
 update=view.update;
 let id=0;
 const frame=()=>{
  renderer.render(scene,camera);
  const group=scene.getObjectByName('island-seasonal-pickups');
  Object.assign(host.dataset,{parts:String(group?.children.length??0),models:String(group?.children.filter(p=>p.name.endsWith('-model')).length??0),calls:String(renderer.info.render.calls-1),triangles:String(renderer.info.render.triangles-12)});
  detail.textContent='WebGL • '+host.dataset.models+' model meshes • '+host.dataset.calls+' draws';
  id=requestAnimationFrame(frame);
 };
 frame();
 close=()=>{cancelAnimationFrame(id);view.dispose();renderer.render(scene,camera);host.dataset.afterClose=String(scene.getObjectByName('island-seasonal-pickups')===undefined);renderer.dispose();quad.dispose();mat.dispose();host.replaceChildren();};
}
for(const [label,fn] of [['2点',()=>update(all.slice(0,2))],['6点',()=>update(all)],['星を除去',()=>update(all.filter(p=>p.kind==='snowflake'))],['全除去',()=>update([])],['閉じる',close]] as const){
 const b=document.createElement('button');b.textContent=label;b.addEventListener('click',fn);document.getElementById('controls')!.append(b);
}
