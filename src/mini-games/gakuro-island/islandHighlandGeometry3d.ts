import * as T from 'three';
import {ISLAND_HIGHLAND_HEIGHT} from './islandHighlandTopology';
import {highlandVisualCells,highlandVisualEdges} from './islandHighlandVisual';
import {islandHash} from './islandSceneModels';
import {tileHeight} from './islandTerrain3d';
import type {IslandScenePoint,IslandSceneWorld} from './islandSceneTypes';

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
export function createIslandHighlandGeometry(world:IslandSceneWorld,points:readonly IslandScenePoint[],season:string,low:boolean){
 const cells=highlandVisualCells(world,points);
 if(!cells.size)return null;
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
   wallEdges++;
   const strip=(y1:number,y2:number,color:T.Color)=>{
    tri([a.x,y1,a.z],[b.x,y1,b.z],[b.x,y2,b.z],color);
    tri([a.x,y1,a.z],[b.x,y2,b.z],[a.x,y2,a.z],color);
   };
   strip(top,top-.075,grassLip);
   strip(top-.075,ground+.17,ochre);
   strip(ground+.17,ground-.001,darkOchre);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();geometry.computeBoundingSphere();
 geometry.userData.highlandTiles=cells.size;geometry.userData.highlandWallEdges=wallEdges;
 return geometry;
}
