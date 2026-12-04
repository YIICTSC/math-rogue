import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Original open-frame trail buggy, front −Z, one-cell footprint, no textures. */
export function createRoadBuggyGeometry():T.BufferGeometry|undefined{
 const parts:T.BufferGeometry[]=[];
 const dark='#202c31',rubber='#202623',tube='#208f83',lime='#f2b64b',silver='#cfd9d2';
 const paint=(shape:T.BufferGeometry,hex:string)=>{
  shape.deleteAttribute('uv');
  const g=shape.index?shape.toNonIndexed():shape;if(g!==shape)shape.dispose();
  const rgb=new Float32Array(g.attributes.position.count*3),color=new T.Color(hex);
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
 };
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>paint(new T.BoxGeometry(w,h,d).translate(x,y,z),color);
 const bar=(from:number[],to:number[],r:number,color:string)=>{
  const a=new T.Vector3().fromArray(from),b=new T.Vector3().fromArray(to),delta=b.clone().sub(a);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
  paint(new T.CylinderGeometry(r,r,delta.length(),7).applyQuaternion(q).translate(...a.lerp(b,.5).toArray()),color);
 };
 box(0,.18,.02,.53,.115,.76,dark);
 box(0,.31,-.29,.52,.11,.29,lime); // short hood leaves the cockpit open
 box(0,.30,.36,.48,.105,.19,lime);
 box(0,.24,-.45,.64,.07,.075,tube);box(0,.24,.45,.60,.07,.075,tube);
 for(const x of [-.37,.37])for(const z of [-.31,.31]){
  paint(new T.CylinderGeometry(.177,.177,.225,12).rotateZ(Math.PI/2).translate(x,.177,z),rubber);
  paint(new T.CylinderGeometry(.102,.102,.232,10).rotateZ(Math.PI/2).translate(x,.177,z),silver);
  paint(new T.CylinderGeometry(.046,.046,.237,8).rotateZ(Math.PI/2).translate(x,.177,z),tube);
 }
 for(const sign of [-1,1]){
  const x=.26*sign;
  bar([x,.29,-.28],[x,.66,-.08],.027,tube);
  bar([x,.29,.33],[x,.68,.19],.028,tube);
  bar([x,.66,-.08],[x,.68,.19],.027,tube);
  bar([x,.29,-.34],[x,.29,.36],.024,tube);
  bar([x,.35,.31],[x,.68,.19],.022,lime);
  box(x*.52,.325,.08,.17,.085,.23,dark);
  box(x*.52,.402,.18,.17,.17,.061,dark);
  box(x*.8,.32,-.438,.105,.065,.033,'#fff4d1');
  box(x*.8,.31,.463,.097,.045,.024,'#f04736');
 }
 bar([-.26,.66,-.08],[.26,.66,-.08],.027,tube);
 bar([-.26,.68,.19],[.26,.68,.19],.027,tube);
 const merged=mergeGeometries(parts,false);for(const part of parts)part.dispose();
 if(!merged)return undefined;
 merged.computeBoundingBox();
 return merged;
}
