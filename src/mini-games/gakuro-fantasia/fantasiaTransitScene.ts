import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FANTASIA_TRANSIT_FIXTURES} from './fantasiaTransitGeometry';

type TransitRegion=keyof typeof FANTASIA_TRANSIT_FIXTURES;

/** Copper sail, route plaque and lantern. Original geometry; one mesh per stop. */
export function createFantasiaTransitStop(region:TransitRegion,height:(x:number,z:number)=>number):T.Group{
 const stop=FANTASIA_TRANSIT_FIXTURES[region],parts:T.BufferGeometry[]=[];
 const wood='#624735',copper=region==='heartland'?'#a45b3c':'#39797a',glow='#ffcd77';
 const put=(raw:T.BufferGeometry,x:number,y:number,z:number,color:string,rz=0,rx=0)=>{
  const g=raw.index?raw.toNonIndexed():raw;
  if(g!==raw)raw.dispose();
  g.rotateZ(rz).rotateX(rx).translate(x,y,z);g.deleteAttribute('uv');
  const rgb=new Float32Array(g.getAttribute('position').count*3), tint=new T.Color(color);
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
 };
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,c:string,rz=0,rx=0)=>put(new T.BoxGeometry(w,h,d),x,y,z,c,rz,rx);
 for(const x of [-1.06,1.06]){
  box(.3,1.25,.3,x,-.39,0,'#616066');
  box(.17,2.25,.17,x,1.04,0,wood);
  box(.24,.12,.23,x,1.75,0,'#b68b52');
 }
 box(2.44,.16,.24,0,2.02,0,wood);
 box(2.68,.11,.85,0,2.19,.31,copper,0,-.25);
 box(2.68,.11,.85,0,2.19,-.31,copper,0,.25);
 box(2.74,.115,.15,0,2.3,0,'#d3a262');
 box(1.62,.82,.16,-.12,1.35,.04,wood);
 box(1.45,.67,.04,-.12,1.35,.14,'#28464f');
 box(.94,.04,.025,-.12,1.35,.17,glow,-.17);
 for(const x of [-.59,-.12,.35]){
  put(new T.CircleGeometry(.067,10),x,1.35-(x+.12)*.17,.19,glow);
 }
 box(.15,.17,.15,.86,1.43,.22,wood);
 box(.22,.29,.21,.86,1.22,.3,glow);
 box(.27,.07,.25,.86,1.04,.3,wood);
 const station=new T.Group();
 station.name='fantasia-transit-stop-'+region;
 const merged=mergeGeometries(parts);
 for(const part of parts)part.dispose();
 if(merged)station.add(new T.Mesh(merged,new T.MeshLambertMaterial({vertexColors:true})));
 station.rotation.y=stop.facing*Math.PI/2;
 station.position.set(stop.x,height(stop.x,stop.z),stop.z);
 return station;
}
