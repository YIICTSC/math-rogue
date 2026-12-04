import * as T from 'three';
import {ISLAND_STAIR_TREADS,islandHighlandAccessRise} from './islandHighlandRamp';
import {ISLAND_HIGHLAND_HEIGHT} from './islandHighlandTopology';
import {highlandVisualCells,highlandVisualEdges,highlandVisualRamp} from './islandHighlandVisual';
import {islandHash} from './islandSceneModels';
import {tileHeight} from './islandTerrain3d';
import type {IslandHighlandRampVisual,IslandScenePoint,IslandSceneWorld} from './islandSceneTypes';

type Edge='north'|'east'|'south'|'west';
type Corner={x:number;z:number;previous:Edge;next:Edge;start:number};
const corners:readonly Corner[]=[
 {x:-.5,z:-.5,previous:'west',next:'north',start:Math.PI},
 {x:.5,z:-.5,previous:'north',next:'east',start:Math.PI*1.5},
 {x:.5,z:.5,previous:'east',next:'south',start:0},
 {x:-.5,z:.5,previous:'south',next:'west',start:Math.PI*.5},
];
interface EdgePoint{x:number;z:number;wall:boolean}

/** A single, textured-by-vertex-colour batch. Obscured/internal walls are never generated. */
export function createIslandHighlandGeometry(world:IslandSceneWorld,points:readonly IslandScenePoint[],season:string,low:boolean,requestedRamp?:IslandHighlandRampVisual){
 const cells=highlandVisualCells(world,points);
 if(!cells.size)return null;
 const ramp=highlandVisualRamp(world,cells,requestedRamp);
 const half=.29;
 const positions:number[]=[],colors:number[]=[];
 const topColor=new T.Color(/winter|冬/.test(season)?'#c9e1bc':/autumn|fall|秋/.test(season)?'#c4cb85':/spring|春/.test(season)?'#acd28d':'#a8c983');
 const grassLip=new T.Color('#759856'),ochre=new T.Color('#b99569'),darkOchre=new T.Color('#94765d');
 const ground=tileHeight('grass'),top=ground+ISLAND_HIGHLAND_HEIGHT;
 let wallEdges=0;
 const tri=(a:[number,number,number],b:[number,number,number],c:[number,number,number],color:T.Color)=>{
  positions.push(...a,...b,...c);
  for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
 };
 for(const cell of cells.values()){
  const edges=highlandVisualEdges(cells,cell.x,cell.z),outline:EdgePoint[]=[];
  const centerTop:[number,number,number]=[cell.x,top,cell.z];
  const turf=topColor.clone();const shift=(islandHash(cell.x+','+cell.z)-.47)*.055;turf.offsetHSL(shift/4,shift/4,shift);
  for(const c of corners){
   if(edges[c.previous]||edges[c.next]){
    outline.push({x:cell.x+c.x,z:cell.z+c.z,wall:!edges[c.next]});continue;
   }
   const radius=.17,segments=low?1:3;
   const cx=cell.x+Math.sign(c.x)*(.5-radius),cz=cell.z+Math.sign(c.z)*(.5-radius);
   for(let i=0;i<=segments;i++){
    const angle=c.start+i/segments*Math.PI*.5;
    outline.push({x:cx+Math.cos(angle)*radius,z:cz+Math.sin(angle)*radius,wall:true});
   }
  }
  for(let i=0;i<outline.length;i++){
   const a=outline[i],b=outline[(i+1)%outline.length];
   tri(centerTop,[b.x,top,b.z],[a.x,top,a.z],turf);
   if(!a.wall)continue;
   const wall=(a:EdgePoint,b:EdgePoint)=>{
    wallEdges++;
    const strip=(y1:number,y2:number,color:T.Color)=>{
     tri([a.x,y1,a.z],[b.x,y1,b.z],[b.x,y2,b.z],color);
     tri([a.x,y1,a.z],[b.x,y2,b.z],[a.x,y2,a.z],color);
    };
    strip(top,top-.075,grassLip);
    strip(top-.075,ground+.17,ochre);
    strip(ground+.17,ground-.001,darkOchre);
   };
   if(ramp&&cell.x===ramp.x+ramp.dx&&cell.z===ramp.z+ramp.dz&&
     [a,b].every(p=>Math.abs((p.x-cell.x)*ramp.dx+(p.z-cell.z)*ramp.dz+.5)<1e-7)){
    const cx=cell.x-ramp.dx*.5,cz=cell.z-ramp.dz*.5;
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    if(length>.58){
     const x=(b.x-a.x)/length*half,z=(b.z-a.z)/length*half;
     wall(a,{x:cx-x,z:cz-z,wall:true});wall({x:cx+x,z:cz+z,wall:true},b);continue;
    }
   }
   wall(a,b);
  }
 }
 if(ramp){
  type V=[number,number,number];
  const point=(side:number,t:number,y:number):V=>[ramp.x+side*ramp.dz+(t-.5)*ramp.dx,y,ramp.z-side*ramp.dx+(t-.5)*ramp.dz];
  const wedgeColor=new T.Color('#aa855b'),wood=new T.Color('#a48861');
  const rampTurf=topColor.clone().lerp(new T.Color('#d7ca8e'),.38);
  const base=ground-.001;
  const y=(t:number)=>ground+ISLAND_HIGHLAND_HEIGHT*t+.001*(1-t);
  const quad=(a:V,b:V,c:V,d:V,color:T.Color)=>{tri(a,b,c,color);tri(a,c,d,color);};
  if(ramp.style==='stairs'){
   const stone=new T.Color('#c8b8a8'),riser=new T.Color('#a28e83');
   for(let i=0;i<ISLAND_STAIR_TREADS;i++){
    const t0=i/ISLAND_STAIR_TREADS,t1=(i+1)/ISLAND_STAIR_TREADS;
    const y=ground+Math.max(.002,islandHighlandAccessRise((t0+t1)/2,'stairs'));
    const lower=i===0?base:ground+islandHighlandAccessRise(t0-.01,'stairs');
    quad(point(-half,t0,y),point(-half,t1,y),point(half,t1,y),point(half,t0,y),stone);
    quad(point(-half,t0,lower),point(-half,t0,y),point(half,t0,y),point(half,t0,lower),riser);
    quad(point(-half,t0,base),point(-half,t1,base),point(-half,t1,y),point(-half,t0,y),riser);
    quad(point(half,t1,base),point(half,t0,base),point(half,t0,y),point(half,t1,y),riser);
   }
  }else{
  // Narrow gently at the toe; the summit and aperture share the exact same endpoints.
  const cuts=[[0,.19],[.11,.263],[.24,half],[1,half]] as const;
  for(let i=1;i<cuts.length;i++){
   const [t0,w0]=cuts[i-1],[t1,w1]=cuts[i];
   quad(point(-w0,t0,y(t0)),point(-w1,t1,y(t1)),point(w1,t1,y(t1)),point(w0,t0,y(t0)),rampTurf);
   quad(point(-w0,t0,base),point(-w1,t1,base),point(-w1,t1,y(t1)),point(-w0,t0,y(t0)),wedgeColor);
   quad(point(w1,t1,base),point(w0,t0,base),point(w0,t0,y(t0)),point(w1,t1,y(t1)),wedgeColor);
  }
  for(const t of [.23,.45,.67]){
   const t1=t+.035;
   for(const s of [-1,1]){
    const a=s*.18,b=s*(t<.24?.253:.276),lo=Math.min(a,b),hi=Math.max(a,b);
    quad(point(lo,t,y(t)+.007),point(lo,t1,y(t1)+.007),point(hi,t1,y(t1)+.007),point(hi,t,y(t)+.007),wood);
   }
  }
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();geometry.computeBoundingSphere();
 geometry.userData.highlandRamp=Boolean(ramp);
 geometry.userData.highlandTiles=cells.size;geometry.userData.highlandWallEdges=wallEdges;
 return geometry;
}
