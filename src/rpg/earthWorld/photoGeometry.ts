// Rendering-only geographic outlines. Keep the existing authoritative 1m
// collision, digging and save model; no external mesh or image is copied.
import type {EarthChunk} from './atlasChunk';
import {EARTH_CHUNK, EARTH_MAX_Y, EARTH_MIN_Y} from './atlas';
import * as THREE from 'three';

export type PhotoPoint = [number,number];
export type PhotoBuilding = {
  rings: PhotoPoint[][]; // local metres; may cross the chunk boundary
  cells: number[];      // underlying authoritative building columns
  base: number; total: number; pitch: number;
  shape: 'flat'|'gabled'|'hipped'|'pyramidal'|'skillion';
  style: number;
};
const roofShapes=new Set(['flat','gabled','hipped','pyramidal','skillion']);
const maxPoints=768;
// Bound optional wire data before allocating/rendering it. Ignore bad geometry
// only; the authoritative chunk still loads normally.
export function checkedPhotoBuildings(raw:unknown,chunk:EarthChunk):PhotoBuilding[]|undefined{
 if(!Array.isArray(raw)||raw.length>32)return;
 let points=0;const used=new Set<number>(),result:PhotoBuilding[]=[];
 for(const b of raw as PhotoBuilding[]){
  if(!b||!Array.isArray(b.rings)||b.rings.length===0||b.rings.length>12||
   !Array.isArray(b.cells)||!b.cells.length||b.cells.length>EARTH_CHUNK**2||
   !Number.isInteger(b.base)||b.base<EARTH_MIN_Y||b.base>EARTH_MAX_Y||
   !Number.isFinite(b.total)||b.total<2||b.base+b.total>EARTH_MAX_Y||
   !Number.isFinite(b.pitch)||b.pitch<0||b.pitch>Math.min(12,b.total-2)||
   !roofShapes.has(b.shape)||!Number.isInteger(b.style)||b.style<1||b.style>7)return;
  for(const ring of b.rings){
   if(!Array.isArray(ring)||ring.length<3||ring.length>192||(points+=ring.length)>maxPoints)return;
   if(!ring.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=512)))return;
  }
  for(const cell of b.cells){
   if(!Number.isInteger(cell)||cell<0||cell>=EARTH_CHUNK**2||used.has(cell)||
      chunk.building[cell]!==b.style||chunk.base[cell]!==b.base||
      Math.abs(chunk.roof[cell]-photoRoof(b,cell%EARTH_CHUNK+.5,Math.floor(cell/EARTH_CHUNK)+.5))>.501)return;
   used.add(cell);
  }
  result.push({rings:b.rings,cells:b.cells,base:b.base,total:b.total,pitch:b.pitch,shape:b.shape,style:b.style});
 }
 return result.length&&JSON.stringify(result).length<=7000?result:undefined;
}
function bounds(b:PhotoBuilding){
 const rings=b.rings[0];
 return [Math.min(...rings.map(p=>p[0])),Math.min(...rings.map(p=>p[1])),
 Math.max(...rings.map(p=>p[0])),Math.max(...rings.map(p=>p[1]))] as const;
}
export function photoRoof(b:PhotoBuilding,x:number,z:number){
 const [l,f,r,k]=bounds(b),wide=r-l>k-f;
 const clamp=(n:number)=>Math.max(0,Math.min(1,n));
 const u=clamp((x-l)/Math.max(.001,r-l)),v=clamp((z-f)/Math.max(.001,k-f));
 const cross=wide?v:u,along=wide?u:v,ridge=1-Math.abs(2*cross-1);
 const factor=b.shape==='flat'?1:b.shape==='skillion'?cross:b.shape==='pyramidal'?Math.min(ridge,1-Math.abs(2*along-1)):
  b.shape==='hipped'?Math.min(ridge,Math.min(1,4*Math.min(along,1-along))):ridge;
 return b.base+b.total-b.pitch+b.pitch*factor;
}
// Sutherland-Hodgman clipping: triangulate with courtyards first, then
// clip the original triangles to the chunk. No synthetic walls at seams.
function clip(poly:PhotoPoint[],axis:0|1,value:number,keepAbove:boolean):PhotoPoint[]{
 const out:PhotoPoint[]=[];
 const inside=(p:PhotoPoint)=>keepAbove?p[axis]>=value-1e-8:p[axis]<=value+1e-8;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],av=inside(a),bv=inside(b);
  if(av)out.push(a);
  if(av!==bv){const t=(value-a[axis])/(b[axis]-a[axis]);const p:PhotoPoint=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];p[axis]=value;out.push(p);}
 }
 return out;
}
const clipChunk=(p:PhotoPoint[])=>clip(clip(clip(clip(p,0,0,true),0,EARTH_CHUNK,false),1,0,true),1,EARTH_CHUNK,false);
export function photoRoofTriangles(b:PhotoBuilding):PhotoPoint[][]{
 const [l,f,r,k]=bounds(b);
 const rings=b.rings.map(ring=>ring.map(([x,z])=>new THREE.Vector2(x,z)));
 const flat=b.rings.flat();
 const triangles=THREE.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
 const out:PhotoPoint[][]=[];
 for(const tri of triangles){
  let polygons=[clipChunk(tri.map(i=>flat[i]))].filter(p=>p.length>=3);
  // Split at the gable ridge and hip breakpoints BEFORE elevating the roof.
  if(b.pitch>0)for(const [axis,at] of [[0,(l+r)/2],[1,(f+k)/2],...(b.shape==='hipped'?[[0,l+(r-l)/4],[0,r-(r-l)/4],[1,f+(k-f)/4],[1,k-(k-f)/4]]:[])] as [0|1,number][]){
    polygons=polygons.flatMap(p=>[clip(p,axis,at,true),clip(p,axis,at,false)]).filter(p=>p.length>=3);
  }
  for(const p of polygons)for(let i=1;i<p.length-1;i++){
    const a=p[0],v=p[i],w=p[i+1];
    if(Math.abs((v[0]-a[0])*(w[1]-a[1])-(v[1]-a[1])*(w[0]-a[0]))>1e-7)out.push([a,v,w]);
  }
 }
 return out;
}
// Split genuine footprint edges along chunk limits and grid-cell planes.
// This preserves a doorway in its existing collision cell and avoids double
// walls or artificial end caps where the map crosses a chunk boundary.
export function photoWallEdges(b:PhotoBuilding):[PhotoPoint,PhotoPoint,number][]{
 const out:[PhotoPoint,PhotoPoint,number][]=[];
 for(const ring of b.rings)for(let i=0;i<ring.length;i++){
  const a=ring[i],c=ring[(i+1)%ring.length],dx=c[0]-a[0],dz=c[1]-a[1],ts=[0,1];
  if(Math.hypot(dx,dz)<1e-7)continue;
  for(let n=0;n<=EARTH_CHUNK;n++)for(const [start,delta] of [[a[0],dx],[a[1],dz]]){
   const t=(n-start)/delta;if(Number.isFinite(t)&&t>0&&t<1)ts.push(t);
  }
  ts.sort((a,b)=>a-b);
  for(let n=1;n<ts.length;n++){
   if(ts[n]-ts[n-1]<1e-8)continue;
   const p:PhotoPoint=[a[0]+dx*ts[n-1],a[1]+dz*ts[n-1]],q:PhotoPoint=[a[0]+dx*ts[n],a[1]+dz*ts[n]];
   const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
   if(x<-.00001||z<-.00001||x>EARTH_CHUNK+.00001||z>EARTH_CHUNK+.00001)continue;
   let best=-1,dist=Infinity;
   for(const cell of b.cells){const d=Math.hypot(cell%EARTH_CHUNK+.5-x,Math.floor(cell/EARTH_CHUNK)+.5-z);if(d<dist){best=cell;dist=d;}}
   if(best>=0&&dist<=1.6)out.push([p,q,best]);
  }
 }
 return out;
}
