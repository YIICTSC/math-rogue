import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {REED_FORD_BANKS,REED_FORD_HALF_WIDTH,REED_FORD_WATER_Y} from './fantasiaReedFord';

/** Marsh ford landmarks. Low pale rock stacks and teal lanterns identify
 * the two ramps; the ripples and slate pebbles cue the submerged shelf. */
export function addFantasiaFord(scene:T.Scene,height:(x:number,z:number)=>number){
 const halfWidth=REED_FORD_HALF_WIDTH,[a,b]=REED_FORD_BANKS,length=Math.hypot(b.x-a.x,b.z-a.z);
 if(length<1)return;
 const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length, yaw=Math.atan2(dx,dz);
 const parts:T.BufferGeometry[]=[], lights:T.BufferGeometry[]=[];
 const lng=(t:number,offset=0)=>({x:a.x+dx*t-dz*offset,z:a.z+dz*t+dx*offset});
 function add(list:T.BufferGeometry[],geo:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,color:string,rotation=0){
  const g=geo.index?geo.toNonIndexed():geo;
  if(g!==geo)geo.dispose();
  for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal')g.deleteAttribute(key);
  g.scale(w,h,d).rotateY(rotation).translate(x,y,z);
  const rgb=new T.Color(color), values=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<values.length;i+=3)rgb.toArray(values,i);
  g.setAttribute('color',new T.BufferAttribute(values,3));
  list.push(g);
 }
 for(const end of [0,length])for(const side of [-1,1]){
  const p=lng(end,side*(halfWidth+.32)),y=height(p.x,p.z);
  const stone=(level:number,w:number,h:number,d:number,color:string,angle:number)=>
   add(parts,new T.DodecahedronGeometry(.5),p.x,y+level,p.z,w,h,d,color,angle);
  stone(.16,.9,.52,.9,'#485658',.3*side);
  stone(.41,.67,.41,.64,'#778879',1.1*side);
  stone(.66,.47,.25,.52,'#c08052',.8*side);
  add(lights,new T.OctahedronGeometry(.5),p.x,y+.9,p.z,.25,.36,.25,'#93ffe3',yaw);
 }
 for(let i=1;i<Math.floor(length/.72);i++){
  const t=i*.72;
  for(const side of [-1,1]){
   const p=lng(t,side*(halfWidth*.62+.17*Math.sin(i*1.7))),y=height(p.x,p.z);
   if(y>-.003)continue;
   add(parts,new T.DodecahedronGeometry(.5),p.x,y+.045,p.z,.42+.13*Math.sin(i),.17,.3,'#557d6e',i*1.2);
   if(i%3===1)add(lights,new T.BoxGeometry(),p.x,.026,p.z,.22+.1*Math.cos(i),.007,.045,'#78b7ad',yaw+.1*side);
  }
 }
 const group=new T.Group();group.name='fantasia-marsh-ford';
 // Position this shallow-water color mesh above the global animated plane
 // (its max Y is .009). Dry banks naturally occlude it where they rise.
 const surface=new T.PlaneGeometry(halfWidth*2,length,8,Math.ceil(length/.45)).rotateX(-Math.PI/2);
 const pos=surface.attributes.position,rgb=new Float32Array(pos.count*3);
 const deep=new T.Color('#258d93'),shallow=new T.Color('#63bca4'),tint=new T.Color();
 for(let i=0;i<pos.count;i++){
  const off=pos.getX(i),t=pos.getZ(i)+length/2,p=lng(t,off);
  pos.setXYZ(i,p.x,REED_FORD_WATER_Y+.016,p.z);
  const feather=1-T.MathUtils.smoothstep(Math.abs(off)/halfWidth,.42,1);
  tint.copy(deep).lerp(shallow,feather*(.87+.13*Math.sin(t*1.2+off*.9))).toArray(rgb,i*3);
 }
 surface.setAttribute('color',new T.BufferAttribute(rgb,3));surface.computeVertexNormals();
 group.add(new T.Mesh(surface,new T.MeshPhongMaterial({vertexColors:true,color:'#ffffff',specular:'#86e2dc',shininess:34,side:T.DoubleSide})));

 for(const [list,basic] of [[parts,false],[lights,true]] as const){
  const combined=list.length?mergeGeometries(list):null;
  list.forEach(g=>g.dispose());
  if(combined)group.add(new T.Mesh(combined,basic?new T.MeshBasicMaterial({vertexColors:true}):
   new T.MeshStandardMaterial({vertexColors:true,flatShading:true})));
 }
 scene.add(group);
}
