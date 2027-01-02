import {photoRoof,photoRoofTriangles,photoWallEdges,type PhotoBuilding} from './photoGeometry';
import {PhotoFace,type PhotoSurface} from './photoSurface';
import {earthPaintCss} from './buildingPaint';
import * as THREE from 'three';
import type { World } from '../engine';
import { blockAt, solid, VOXEL_COLORS } from '../voxel';
import { EARTH_CHUNK, earthChunkAt, earthChunkKey } from './atlas';
import { EarthCover, EarthWalls, earthColumnColor, earthGroundColor, earthDecoration, naturalEarthBlock, type EarthChunk } from './atlasChunk';
import { activeEarthChunks, earthColumn, earthEditedBlocks } from './atlasRuntime';
import { hasKhufuMasonry,isKhufuMasonry } from './atlasHeritage';
import { MISSING_HEIGHT } from './rasterAtlas';
import {earthCrossing,earthGuardrail,earthFacadeTint,earthCrossingPost} from './atlasScenery';

type Corner = readonly [number, number, number];
type Side = 'west'|'east'|'north'|'south';
const sides = [
  {side:'west', dx:-1, dz:0}, {side:'east', dx:1, dz:0},
  {side:'north', dx:0, dz:-1}, {side:'south', dx:0, dz:1},
] as const;
const soil = '#85806a';

class Surface {
  private info?:number[];
  private kind=0;
  private base=0;
  constructor(photo=false,private slopes?:Map<number,number>){if(photo)this.info=[];}
  finishAs(kind:number,base=0){this.kind=kind;this.base=base;}
  private positions: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private smoothIndices:number[]=[];
  private pigment = new THREE.Color();
  private shades = new Map<string, [number, number, number]>();
  get faces() { return this.indices.length / 6; }
  private face(color: string, corners: [Corner, Corner, Corner, Corner]) {
    const start = this.positions.length / 3;
    let rgb = this.shades.get(color);
    if (!rgb) {
      const paint = this.pigment.set(color);
      rgb = [paint.r, paint.g, paint.b];
      this.shades.set(color, rgb);
    }
    for (const corner of corners) {
      const [x,y,z]=corner;
      const slope=this.kind===PhotoFace.ground||this.kind===PhotoFace.road||this.kind===PhotoFace.marking
        ? this.slopes?.get(z*(EARTH_CHUNK+1)+x):undefined;
      if(slope!==undefined)this.smoothIndices.push(this.positions.length/3);
      this.positions.push(x,slope??y,z);
      this.info?.push(this.kind,corner[1]-this.base);
      this.colors.push(...rgb);
    }
    this.kind=0;this.base=0;
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  top(x: number, y: number, z: number, step: number, color: string, underside = false, depth = step) {
    const q: [Corner, Corner, Corner, Corner] = [[x,y,z],[x,y,z+depth],[x+step,y,z+depth],[x+step,y,z]];
    this.face(color, underside ? [q[3],q[2],q[1],q[0]] : q);
  }
  side(side: Side, x: number, bottom: number, top: number, z: number, step: number, color: string, length = step) {
    if (top <= bottom) return;
    switch (side) {
      case 'west': this.face(color, [[x,bottom,z],[x,bottom,z+length],[x,top,z+length],[x,top,z]]); break;
      case 'east': this.face(color, [[x+step,bottom,z+length],[x+step,bottom,z],[x+step,top,z],[x+step,top,z+length]]); break;
      case 'north': this.face(color, [[x+length,bottom,z],[x,bottom,z],[x,top,z],[x+length,top,z]]); break;
      case 'south': this.face(color, [[x,bottom,z+step],[x+length,bottom,z+step],[x+length,top,z+step],[x,top,z+step]]); break;
    }
  }
  triangle(color:string,a:Corner,b:Corner,c:Corner){this.face(color,[a,b,c,c]);}
  polygonWall(color:string,a:Corner,b:Corner,c:Corner,d:Corner){this.face(color,[a,b,c,d]);}
  // Organic tree geometry shares the ordinary geographic surface buffer.
  tree(x:number,y:number,z:number,height:number,variety:number){
    const levels=variety===1?[.28,.48,.68,.88,1]:[.37,.53,.72,.9,1];
    const radii=variety===1?[.09,.24,.2,.12,.012]:[.09,.29,.31,.23,.012];
    const rings=levels.map((h,i)=>Array.from({length:9},(_,j)=>{
      const a=j*Math.PI*2/9, r=height*radii[i]*(1+.08*Math.sin(j*4+i*3));
      return [x+Math.cos(a)*r,y+h*height,z+Math.sin(a)*r] as Corner;
    }));
    const trunkRadius=Math.max(.12,height*.035);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,b=(j+1)*Math.PI/4;
      this.face(j%2?'#594631':'#735640',[[x+Math.cos(a)*trunkRadius,y,z+Math.sin(a)*trunkRadius],[x+Math.cos(b)*trunkRadius,y,z+Math.sin(b)*trunkRadius],[x+Math.cos(b)*trunkRadius*.7,y+height*.66,z+Math.sin(b)*trunkRadius*.7],[x+Math.cos(a)*trunkRadius*.7,y+height*.66,z+Math.sin(a)*trunkRadius*.7]]);
    }
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<9;j++){
      const k=(j+1)%9;
      this.face(['#3f5934','#547440','#637f49','#789456'][(j+i)%4],[rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]]);
    }
  }
  // Small rectangular trim; all six faces share the same material.
  cuboid(x:number,y:number,z:number,width:number,height:number,depth:number,color:string){
    this.top(x,y+height,z,width,color,false,depth);this.top(x,y,z,width,color,true,depth);
    this.face(color,[[x,y,z],[x,y,z+depth],[x,y+height,z+depth],[x,y+height,z]]);
    this.face(color,[[x+width,y,z+depth],[x+width,y,z],[x+width,y+height,z],[x+width,y+height,z+depth]]);
    this.face(color,[[x+width,y,z],[x,y,z],[x,y+height,z],[x+width,y+height,z]]);
    this.face(color,[[x,y,z+depth],[x+width,y,z+depth],[x+width,y+height,z+depth],[x,y+height,z+depth]]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    if(this.info)g.setAttribute('photoInfo',new THREE.Float32BufferAttribute(this.info,2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    // Join the shading normals as well as positions. Without a shared
    // differential the metre triangles still exhibit a blocky quilt.
    if(this.slopes&&this.smoothIndices.length){
      const normals=g.getAttribute('normal'),positions=g.getAttribute('position'),n=new THREE.Vector3();
      for(const i of this.smoothIndices){
        if(normals.getY(i)<=.1)continue;
        const x=positions.getX(i),z=positions.getZ(i),id=z*(EARTH_CHUNK+1)+x,y=this.slopes.get(id);
        if(y===undefined)continue;
        const l=x>0?this.slopes.get(id-1):undefined,r=x<EARTH_CHUNK?this.slopes.get(id+1):undefined;
        const f=z>0?this.slopes.get(id-(EARTH_CHUNK+1)):undefined,b=z<EARTH_CHUNK?this.slopes.get(id+EARTH_CHUNK+1):undefined;
        n.set(((l??y)-(r??y))/(l!==undefined&&r!==undefined?2:1),1,((f??y)-(b??y))/(f!==undefined&&b!==undefined?2:1)).normalize();
        normals.setXYZ(i,n.x,n.y,n.z);
      }
    }
    g.computeBoundingSphere();
    return g;
  }
}

function floorSurface(w: World, x: number, z: number, y: number) {
  const edits = w.voxels?.edits;
  while (edits?.[`${x},${y - 1},${z}`] === null) y--;
  return y;
}

/** Read every actual building column at reduced LOD. Sampling only the
 * coarse terrain grid can omit an entire house between sample points. The
 * far shell retains the mapped outline but skips windows, interiors and props. */
function coarseBuildingShells(w:World,chunk:EarthChunk,dry:Surface,skip:ReadonlySet<number>=new Set()){
 if(!chunk.building.some(Boolean))return;
 const left=chunk.cx*EARTH_CHUNK,front=chunk.cz*EARTH_CHUNK,edits=w.voxels?.edits??{};
 type Roof={height:number;tint:string};
 type Wall={bottom:number;top:number;tint:string;style:number;base:number};
 const roofs:Array<Roof|undefined>=new Array(chunk.building.length);
 const walls:Array<Array<Wall|undefined>>=sides.map(()=>new Array(chunk.building.length));
 for(let i=0;i<chunk.building.length;i++){
  if(skip.has(i)||!chunk.building[i]||chunk.heights[i]===MISSING_HEIGHT)continue;
  const dx=i%EARTH_CHUNK,dz=Math.floor(i/EARTH_CHUNK),x=left+dx,z=front+dz;
  const base=chunk.base[i],roof=chunk.roof[i];
  if(roof<=base)continue;
  const roofBlock=naturalEarthBlock(chunk,i,x,roof-1,z,w.earthProject),edit=edits[`${x},${roof-1},${z}`];
  if(!roofBlock||edit===null)continue;
  roofs[i]={height:roof,tint:earthPaintCss(chunk.paint?.[i*2+1])??VOXEL_COLORS[roofBlock]};
  const sample=Math.min(roof-1,base+1);
  const block=naturalEarthBlock(chunk,i,x,sample,z,w.earthProject)??roofBlock;
  if(!block)continue;
  const tint=earthPaintCss(chunk.paint?.[i*2])??VOXEL_COLORS[block];
  for(const [index,{dx:ox,dz:oz}] of sides.entries()){
   const nx=x+ox,nz=z+oz,other=earthColumn(w,nx,nz);
   const adjacent=other?.chunk.roof[other.index];
   const neighborRoof=other?.chunk.building[other.index]&&other.chunk.base[other.index]<=base&&adjacent!==undefined&&edits[`${nx},${adjacent-1},${nz}`]!==null?adjacent:base;
   const bottom=Math.max(base,chunk.heights[i],neighborRoof);
   if(bottom<roof)walls[index][i]={bottom,top:roof,tint,style:chunk.building[i],base};
  }
 }
 // Merge coplanar equal-colored rectangles only; no geometry is extended
 // beyond a surveyed building cell and no holes are filled.
 for(let z=0;z<EARTH_CHUNK;z++)for(let x=0;x<EARTH_CHUNK;x++){
  const first=roofs[z*EARTH_CHUNK+x];if(!first)continue;
  const match=(cx:number,cz:number)=>{
   const next=roofs[cz*EARTH_CHUNK+cx];return next?.height===first.height&&next.tint===first.tint;
  };
  let width=1,depth=1;
  while(x+width<EARTH_CHUNK&&match(x+width,z))width++;
  rows: while(z+depth<EARTH_CHUNK){
   for(let offset=0;offset<width;offset++)if(!match(x+offset,z+depth))break rows;
   depth++;
  }
  for(let row=0;row<depth;row++)roofs.fill(undefined,(z+row)*EARTH_CHUNK+x,(z+row)*EARTH_CHUNK+x+width);
  dry.finishAs(PhotoFace.roof);
  dry.top(x,first.height,z,width,first.tint,false,depth);
 }
 for(const [index,{side,dx}] of sides.entries())for(let axis=0;axis<EARTH_CHUNK;axis++){
  const run=walls[index];
  const cell=(offset:number)=>dx?offset*EARTH_CHUNK+axis:axis*EARTH_CHUNK+offset;
  for(let offset=0;offset<EARTH_CHUNK;){
   const wall=run[cell(offset)];
   if(!wall){offset++;continue;}
   let count=1;
   while(offset+count<EARTH_CHUNK){
    const next=run[cell(offset+count)];
    if(!next||(w.earthProject?.appearance&&(next.style!==wall.style||next.base!==wall.base))||next.bottom!==wall.bottom||next.top!==wall.top||next.tint!==wall.tint)break;
    count++;
   }
   dry.finishAs(PhotoFace.wall+wall.style,wall.base);
   dry.side(side,dx?axis:offset,wall.bottom,wall.top,dx?offset:axis,1,wall.tint,count);
   offset+=count;
  }
 }

}
// Join single-metre elevation steps at a common half-height. Keep cliffs,
// edited cells, bridge decks, rail, buildings and LOD seams at their exact
// elevations. The same corner table collapses both ends of the old riser.
function smoothGround(w:World,x:number,z:number){
 const column=earthColumn(w,x,z);if(!column)return;
 const {chunk:c,index:i}=column,y=c.heights[i],grade=c.deck[i];
 if(y===MISSING_HEIGHT||c.water[i]!==MISSING_HEIGHT||c.building[i]||c.track[i]||
   (grade!==MISSING_HEIGHT&&grade!==y)||(c.roadBelow?.[i]??MISSING_HEIGHT)!==MISSING_HEIGHT||
   Object.hasOwn(w.voxels?.edits??{},`${x},${y-1},${z}`)||Object.hasOwn(w.voxels?.edits??{},`${x},${y},${z}`))return;
 return y;
}
function photoCorner(w:World,x:number,z:number){
 const heights=[[0,0],[-1,0],[0,-1],[-1,-1]].map(([dx,dz])=>smoothGround(w,x+dx,z+dz));
 if(heights.some(y=>y===undefined))return;
 const ys=heights as number[];
 if(Math.max(...ys)-Math.min(...ys)<=2)return ys.reduce((a,b)=>a+b,0)/4;
}
function photoSlopes(w:World,chunk:EarthChunk){
 const corners=new Map<number,number>(),left=chunk.cx*EARTH_CHUNK,front=chunk.cz*EARTH_CHUNK;
 for(let z=0;z<=EARTH_CHUNK;z++)for(let x=0;x<=EARTH_CHUNK;x++){
  const y=photoCorner(w,left+x,front+z);if(y!==undefined)corners.set(z*(EARTH_CHUNK+1)+x,y);
 }
 return corners;
}
/** Visual feet/camera height uses the same triangles as the rendered terrain.
 * The actual engine floor, jumps, bridges and collision remain untouched. */
export function photoGroundHeight(w:World,x:number,z:number,y:number){
 if(w.earthProject?.appearance!=='photoreal')return y;
 const ix=Math.floor(x),iz=Math.floor(z),ground=smoothGround(w,ix,iz);
 if(ground===undefined||Math.abs(y-ground)>.01)return y;
 const u=x-ix,v=z-iz;
 const nw=photoCorner(w,ix,iz)??ground,sw=photoCorner(w,ix,iz+1)??ground;
 const se=photoCorner(w,ix+1,iz+1)??ground,ne=photoCorner(w,ix+1,iz)??ground;
 return v>=u?nw+u*(se-sw)+v*(sw-nw):nw+u*(ne-nw)+v*(se-ne);
}
function exactBuildings(w:World,chunk:EarthChunk,dry:Surface):Set<number>{
 const replaced=new Set<number>();
 // Any nearby modification takes precedence over the documentary outline.
 // The normal collision-aware voxel renderer is retained for modified chunks.
 if(!chunk.photoBuildings?.length)return replaced;
 for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++)if(earthEditedBlocks(w,chunk.cx+x,chunk.cz+z).length)return replaced;
 for(const b of chunk.photoBuildings){
  const triangles=photoRoofTriangles(b),walls=photoWallEdges(b);
  if(!triangles.length)continue;
  const i=b.cells[0],base=b.base;
  const wall=earthPaintCss(chunk.paint?.[i*2])??'#b9b8ad',roof=earthPaintCss(chunk.paint?.[i*2+1])??'#7a7871';
  for(const tri of triangles){
   const v=tri.map(([x,z])=>[x,photoRoof(b,x,z),z] as Corner);
   dry.finishAs(PhotoFace.roof); dry.triangle(roof,v[0],v[1],v[2]);
  }
  for(const [a,c,cell] of walls){
   const y=Math.max(base,chunk.heights[cell])+((chunk.walls[cell]&EarthWalls.entry)?(w.earthProject?.scale==='real'?2:3):0);
   const ay=photoRoof(b,a[0],a[1]),cy=photoRoof(b,c[0],c[1]);
   if(Math.min(ay,cy)<=y)continue;
   dry.finishAs(PhotoFace.wall+b.style,base);
   dry.polygonWall(wall,[a[0],y,a[1]],[c[0],y,c[1]],[c[0],cy,c[1]],[a[0],ay,a[1]]);
  }
  for(const i of b.cells)replaced.add(i);
 }
 return replaced;
}
function smoothTree(w:World,x:number,z:number,dx:number,dz:number){
 const tx=x-dx,tz=z-dz,center=earthColumn(w,tx,tz);
 if(!center)return false;
 const tree=earthDecoration(center.chunk,center.index,tx,tz,w.earthProject);
 if(tree?.kind!=='tree'||tree.dx||tree.dz)return false;
 for(let ox=-2;ox<=2;ox++)for(let oz=-2;oz<=2;oz++){
  const a=earthChunkAt(tx+ox,tz+oz);
  if(earthEditedBlocks(w,a.cx,a.cz).some(e=>e.x===tx+ox&&e.z===tz+oz))return false;
 }
 return true;
}

export function surfaceMesh(w: World, chunk: EarthChunk, step: number) {
  const photo=w.earthProject?.appearance==='photoreal';
  const lod=step;
  if(photo)step=1; // a shared metre grid creates a continuous surface across LOD seams
  const dry = new Surface(photo,photo?photoSlopes(w,chunk):undefined), wet = new Surface();
  const replaced=photo?exactBuildings(w,chunk,dry):new Set<number>();
  const left = chunk.cx * EARTH_CHUNK, front = chunk.cz * EARTH_CHUNK;
  const edits = w.voxels?.edits ?? {};
  for (let dz = 0; dz < EARTH_CHUNK; dz += step) for (let dx = 0; dx < EARTH_CHUNK; dx += step) {
    const i = dz * EARTH_CHUNK + dx;
    if (chunk.heights[i] === MISSING_HEIGHT) continue;
    const x = left + dx, z = front + dz;
    const height = floorSurface(w, x, z, chunk.heights[i]);
    const grade = chunk.deck[i], lake = chunk.water[i];
    const tint = earthColumnColor(chunk, i, 'land',w.earthProject);
    const slab = grade !== MISSING_HEIGHT && grade !== height;
    const lower=chunk.roadBelow?.[i]??MISSING_HEIGHT;
    const clearLower=lower!==MISSING_HEIGHT;
    if(photo&&smoothGround(w,x,z)!==undefined){
      dry.finishAs(chunk.cover[i]===EarthCover.marking?PhotoFace.marking:chunk.cover[i]===EarthCover.road?PhotoFace.road:PhotoFace.ground);
    }
    dry.top(dx, height, dz, step, clearLower&&lower===height?'#4a5961':slab || lake !== MISSING_HEIGHT ? soil : tint);
    if(clearLower&&lower>height){
      dry.top(dx,lower,dz,step,'#4a5961');
      for(const {side} of sides)dry.side(side,dx,lower-.65,lower,dz,step,'#737a7e');
    }
    if (lake !== MISSING_HEIGHT) wet.top(dx, lake - .05, dz, step, earthGroundColor(chunk,i,w.earthProject)??'#3989aa');
    for (const {side, dx:ox, dz:oz} of sides) {
      const otherX = x + ox * step, otherZ = z + oz * step;
      const other = earthColumn(w, otherX, otherZ);
      const near = other ? floorSurface(w, otherX, otherZ, other.chunk.heights[other.index]) : height - 1;
      if (near < height) {
        if(photo&&height-near<=2&&smoothGround(w,x,z)!==undefined&&smoothGround(w,otherX,otherZ)!==undefined){
          dry.finishAs(PhotoFace.ground);
        }
        dry.side(side, dx, near, height, dz, step, soil);
      }
    }
    if (slab && grade > height) {
      dry.top(dx, grade, dz, step, tint);
      for (const {side} of sides) dry.side(side, dx, grade - .65, grade, dz, step, '#737a7e');
      if (!clearLower&&!((x % 13 + 13) % 13) && !((z % 13 + 13) % 13)) {
        for (const {side} of sides) dry.side(side, dx, height, grade - .55, dz, step, '#9a9890');
      }
    }
    if (w.earthProject?.designVersion===1&&step===1&&chunk.cover[i]===EarthCover.pavement&&!chunk.building[i]&&lake===MISSING_HEIGHT&&grade===MISSING_HEIGHT&&!Object.hasOwn(edits,`${x},${height-1},${z}`)&&!Object.hasOwn(edits,`${x},${height},${z}`)) {
      const mod=(a:number,b:number)=>((a%b)+b)%b;
      if(mod(x,3)===0&&mod(z,7)<5)dry.top(dx+.42,height+.012,dz,.16,'#e9e5d0',false,1);
    }
    const detailed=lod===1&&w.earthProject?.designVersion===1&&w.earthProject.quality!=='light';
    const current={chunk,index:i};
    if(detailed&&grade!==MISSING_HEIGHT&&!Object.hasOwn(edits,`${x},${grade-1},${z}`)&&!Object.hasOwn(edits,`${x},${grade},${z}`)){
      for(const {side,dx:ox,dz:oz} of sides){
        if(!earthGuardrail(current,earthColumn(w,x+ox,z+oz)))continue;
        const vertical=ox!==0,px=dx+(side==='east'?.9:0),pz=dz+(side==='south'?.9:0);
        dry.cuboid(px,grade+.65,pz,vertical?.1:1,.18,vertical?1:.1,'#b9c0c4');
        const along=vertical?z:x;
        if(((along%3)+3)%3===0)dry.cuboid(px,grade,pz,.1,.65,.1,'#7f8a8c');
      }
    }
    if(detailed&&height===chunk.heights[i]&&earthCrossingPost(current,x,z,(a,b)=>earthColumn(w,a,b))&&
      ![height-1,height,height+1,height+2,height+3].some(y=>Object.hasOwn(edits,`${x},${y},${z}`))){
      // Static inferred yellow/black crossing sign. No collision or operating barrier.
      for(let n=0;n<6;n++)dry.cuboid(dx+.40,height+n*.38,dz+.40,.20,.38,.20,n%2?'#2c3030':'#e3bc3d');
      dry.cuboid(dx+.12,height+2.05,dz+.38,.76,.38,.24,'#d9b936');
      dry.cuboid(dx+.37,height+1.86,dz+.37,.26,.76,.26,'#2c3030');
      dry.cuboid(dx+.38,height+2.10,dz+.12,.24,.38,.76,'#d9b936');
    }
    if (chunk.track[i] && grade >= height && edits[`${x},${grade},${z}`] !== null) {
      const crossing=detailed&&earthCrossing(current,x,z,(a,b)=>earthColumn(w,a,b));
      dry.top(dx, grade + .075, dz, step, crossing?'#656969':'#a39987');
      const alongX = chunk.track[i] === 2;
      if(step===1&&w.earthProject?.designVersion===1&&!crossing){
        // Orient sleepers perpendicular to the track; painted geometry is not a second rail block.
        for(const offset of [.1,.6]){
          if(alongX)dry.top(dx+offset,grade+.10,dz,.17,'#6b5040',false,1);
          else dry.top(dx,grade+.10,dz+offset,1,'#6b5040',false,.17);
        }
      }
      for (const offset of [.18, .71]) {
        // Each rail head is a thin rectangle; the neighbouring cell has the same gauge.
        if (alongX) dry.top(dx, grade + .135, dz + offset, step, '#e3e2d9', false, .11);
        else dry.top(dx + offset, grade + .135, dz, .11, '#e3e2d9', false, step);
      }
    }
    const roof = chunk.roof[i], base = chunk.base[i];
    if(isKhufuMasonry(chunk,i)&&roof>base){
      // The same solid stepped column drives both this envelope and blockAt.
      // Don't generate the ordinary hollow office floors or windows.
      let top=roof;
      while(top>height&&edits[`${x},${top-1},${z}`]===null)top--;
      const color=VOXEL_COLORS.sandstone;
      if(top>height)dry.top(dx,top,dz,step,color);
      for(const {side,dx:ox,dz:oz} of sides){
        const nx=x+ox*step,nz=z+oz*step,neighbor=earthColumn(w,nx,nz);
        if(!neighbor)continue; // wait for the neighboring chunk rather than invent a cliff
        const {chunk:other,index:j}=neighbor;
        let adjacent=isKhufuMasonry(other,j)?other.roof[j]:floorSurface(w,nx,nz,other.heights[j]);
        while(isKhufuMasonry(other,j)&&adjacent>other.base[j]&&edits[`${nx},${adjacent-1},${nz}`]===null)adjacent--;
        const low=Math.max(height,adjacent);
        if(low>=top)continue;
        if(step!==1){dry.side(side,dx,low,top,dz,step,color);continue;}
        // Skipping holes or an adjacent edited solid keeps the near mesh in
        // agreement with voxel collision. Untouched risers emit one quad.
        let start=low;
        for(let y=low;y<=top;y++){
          if(y<top&&edits[`${x},${y},${z}`]!==null&&!solid(blockAt(w,nx,y,nz)))continue;
          if(y>start)dry.side(side,dx,start,y,dz,1,color);
          start=y+1;
        }
      }
    }else if (lod===1 && chunk.building[i] && roof > base) {
      if(replaced.has(i)){
        if(!(chunk.walls[i]&EarthWalls.edge))for(let y=Math.max(base,height);y<roof-1;y+=w.earthProject?.scale==='real'?3:4){dry.top(dx,y+1,dz,1,'#b0a799');dry.top(dx,y,dz,1,'#a1978b',true);}
      }else{
      const roofBlock = naturalEarthBlock(chunk, i, x, roof - 1, z,w.earthProject);
      if (roofBlock && edits[`${x},${roof - 1},${z}`] !== null) {
        const roofTint=earthPaintCss(chunk.paint?.[i*2+1])??VOXEL_COLORS[roofBlock];
        dry.finishAs(PhotoFace.roof);
        dry.top(dx, roof, dz, step, roofTint);
        if(step===1&&w.earthProject?.designVersion===1&&!(chunk.walls[i]&EarthWalls.edge))for(const {side,dx:ox,dz:oz} of sides){
          if(!solid(blockAt(w,x+ox,roof-1,z+oz)))dry.side(side,dx,roof-1,roof,dz,1,roofTint);
        }
      }
      if (chunk.walls[i] & EarthWalls.edge) {
        for (const {side, dx:ox, dz:oz} of sides) {
          const other = earthColumn(w, x + ox * step, z + oz * step);
          const sameWall = other?.chunk.base[other.index] === base && !other.chunk.walls[other.index];
          const adjacent = other?.chunk.building[other.index] ? other.chunk.roof[other.index] : height;
          const stride = step === 1 ? 1 : 4;
          for (let y = Math.max(base, height); y < roof; y += stride) {
            const block = naturalEarthBlock(chunk, i, x, y, z,w.earthProject);
            if (!block || edits[`${x},${y},${z}`] === null) continue;
            const storey=y-base;
            const paint=storey%(w.earthProject?.scale==='real'?3:4)!==0&&block!=='glass'?earthPaintCss(chunk.paint?.[i*2]):undefined;
            const tint=y===roof-1?earthPaintCss(chunk.paint?.[i*2+1]):paint;
            const facade=tint??(detailed?earthFacadeTint(chunk.building[i],storey,block,VOXEL_COLORS[block]):VOXEL_COLORS[block]);
            if (sameWall || adjacent <= y || !other || !solid(blockAt(w, x + ox * step, y, z + oz * step))) {
              dry.finishAs(PhotoFace.wall+chunk.building[i],base);
              dry.side(side, dx, y, Math.min(roof, y + stride), dz, step, facade);
              // Small projecting sills on visible exterior walls only.
              if(photo&&detailed&&!sameWall&&other&&!other.chunk.building[other.index]&&
                 (y===roof-1||storey>0&&storey%(w.earthProject?.scale==='real'?3:4)===0)){
                const cap=y===roof-1;
                dry.cuboid(dx+(ox>0?1:ox<0?-.12:0),cap?roof-.14:y,dz+(oz>0?1:oz<0?-.12:0),
                  ox?.12:1,cap?.14:.09,oz?.12:1,cap?'#7b8385':'#a2a5a5');
              }
            }
          }
        }
      } else if (step === 1) {
        for (let y = Math.max(base, height); y < roof - 1; y += w.earthProject?.scale==='real'?3:4) if (edits[`${x},${y},${z}`] !== null) {
          dry.top(dx, y + 1, dz, step, '#b0a799');
          dry.top(dx, y, dz, step, '#a1978b', true);
        }
      }
    }
      }
    const decoration=earthDecoration(chunk,i,x,z,w.earthProject);
    const legacyForest=(!w.earthProject?.designVersion||w.earthProject.quality==='light')&&chunk.cover[i]===EarthCover.forest&&!chunk.building[i];
    if(step===1&&(decoration||legacyForest)){
      const ground=chunk.heights[i],cap=decoration?.height??5;
      if(photo&&decoration?.kind==='tree'&&smoothTree(w,x,z,decoration.dx,decoration.dz)){
        if(!decoration.dx&&!decoration.dz)dry.tree(dx+.5,ground,dz+.5,cap,decoration.variety);
        continue;
      }
      if(lod!==1)continue;
      for(let y=ground;y<ground+cap;y++){
        const block=naturalEarthBlock(chunk,i,x,y,z,w.earthProject);
        if(!block||Object.hasOwn(edits,`${x},${y},${z}`))continue;
        if(photo&&decoration?.kind==='lamp'){
          if(y===ground+cap-1){
            dry.cuboid(dx+.43,y,dz+.43,.14,.72,.14,'#4e585b');
            dry.cuboid(dx+.30,y+.62,dz+.30,.40,.22,.40,'#f7e3af');
            dry.cuboid(dx+.24,y+.84,dz+.24,.52,.07,.52,'#3f4b51');
          }else{
            if(y===ground)dry.cuboid(dx+.34,y,dz+.34,.32,.34,.32,'#4d5457');
            dry.cuboid(dx+.43,y,dz+.43,.14,1,.14,'#485358');
          }
          continue;
        }
        const color=VOXEL_COLORS[block];
        for(const {side,dx:ox,dz:oz} of sides)if(!solid(blockAt(w,x+ox,y,z+oz)))dry.side(side,dx,y,y+1,dz,1,color);
        if(!solid(blockAt(w,x,y+1,z)))dry.top(dx,y+1,dz,1,color);
      }
    }
  }
  if (lod === 1) for (const cell of earthEditedBlocks(w, chunk.cx, chunk.cz)) {
    if (cell.block !== null) continue;
    const dx = cell.x - left, dz = cell.z - front;
    const ground = chunk.heights[dz * EARTH_CHUNK + dx];
    if (cell.y >= ground - 1 || ground === MISSING_HEIGHT) continue;
    for (const {side, dx:ox, dz:oz} of sides) {
      if (solid(blockAt(w,cell.x+ox,cell.y,cell.z+oz))) dry.side(side, dx, cell.y,cell.y+1,dz,1,'#747471');
    }
    if (solid(blockAt(w,cell.x,cell.y-1,cell.z))) dry.top(dx,cell.y,dz,1,'#898881');
    if (solid(blockAt(w,cell.x,cell.y+1,cell.z))) dry.top(dx,cell.y+1,dz,1,'#747471',true);
  }
  if(lod>1)coarseBuildingShells(w,chunk,dry,replaced);
  return {dry, wet, exactBuildings:replaced.size};
}

type Entry = {group: THREE.Group; chunk: EarthChunk; neighbours: Array<EarthChunk|undefined>; edits: number; step: number; faces: number; exactBuildings:number};

export class EarthChunkMeshes {
  private objects = new Map<string, Entry>();
  private group = new THREE.Group();
  private ground = new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide});
  private water = new THREE.MeshPhongMaterial({vertexColors: true, transparent: true, opacity: .82, shininess: 44, depthWrite: false});
  private identity?: string;
  private lastKey?: string;
  private complete = false;
  private covered = new Set<string>();
  /** The coarse terrain may be hidden only by meshes that have actually been built. */
  get coverage():ReadonlySet<string> {return this.covered;}
  constructor(scene: THREE.Object3D, private low: boolean,private photo?:PhotoSurface) {
    photo?.apply(this.ground);
    this.group.name = 'Geographic chunks';
    scene.add(this.group);
  }
  get stats() {
    return {meshes: this.objects.size, faces: [...this.objects.values()].reduce((n, entry) => n + entry.faces, 0),exactBuildings:[...this.objects.values()].reduce((n,entry)=>n+entry.exactBuildings,0)};
  }
  private remove(key: string) {
    const old = this.objects.get(key);
    old?.group.traverse(obj => { if (obj instanceof THREE.Mesh) obj.geometry.dispose(); });
    old?.group.removeFromParent();
    this.objects.delete(key);
  }
  update(w: World, x: number, z: number) {
    const store = activeEarthChunks(w);
    if (!store) return;
    if (store.project.id !== this.identity) {
      for (const key of this.objects.keys()) this.remove(key);
      this.identity = store.project.id;
      this.lastKey = undefined;
    }
    const center = earthChunkAt(x, z), edits = w.voxels?.revision ?? 0;
    const key = [store.revision, center.cx, center.cz, edits].join(':');
    if (key === this.lastKey && this.complete) return;
    this.lastKey = key;
    const candidates = [...store.values()].map(chunk => ({chunk, distance: Math.hypot(chunk.cx - center.cx, chunk.cz - center.cz)}))
      .filter(({distance}) => distance <= (this.low ? 5.5 : 8)).sort((a,b) => a.distance - b.distance);
    const visible = new Set(candidates.map(({chunk}) => earthChunkKey(chunk.cx,chunk.cz)));
    for (const existing of this.objects.keys()) if (!visible.has(existing)) this.remove(existing);
    let built = 0;
    this.complete = true;
    for (const {chunk,distance} of candidates) {
      const name = earthChunkKey(chunk.cx,chunk.cz);
      // Mixing sample grids across this continuous masonry shell exposes
      // stepped seams. This one bounded building uses one grid at all LODs.
      const step = hasKhufuMasonry(chunk)?1:distance <= (this.low ? 2 : 3.3) ? 1 : distance <= 5.2 ? 2 : 4;
      const neighbours = [...sides,{dx:-1,dz:-1},{dx:1,dz:-1},{dx:-1,dz:1},{dx:1,dz:1}].map(({dx,dz}) => store.get(chunk.cx+dx,chunk.cz+dz));
      const previous = this.objects.get(name);
      if (previous && previous.chunk === chunk && previous.step === step && previous.edits === edits &&
        previous.neighbours.every((item,i) => item === neighbours[i])) continue;
      if (built >= (this.low ? 2 : 3)) { this.complete = false; break; }
      this.remove(name);
      const {dry,wet,exactBuildings} = surfaceMesh(w,chunk,step);
      const group = new THREE.Group();
      group.position.set(chunk.cx*EARTH_CHUNK,0,chunk.cz*EARTH_CHUNK);
      if (dry.faces) {
        const mesh=new THREE.Mesh(dry.geometry(),this.ground);
        mesh.castShadow=mesh.receiveShadow=!!this.photo&&step===1;
        group.add(mesh);
      }
      if (wet.faces) group.add(new THREE.Mesh(wet.geometry(),this.water));
      this.group.add(group);
      this.objects.set(name,{group,chunk,neighbours,edits,step,faces:dry.faces+wet.faces,exactBuildings});
      built++;
    }
    const next=new Set([...this.objects].filter(([,entry])=>entry.faces>0&&!entry.chunk.heights.includes(MISSING_HEIGHT)).map(([name])=>name));
    if(next.size!==this.covered.size||[...next].some(name=>!this.covered.has(name)))this.covered=next;
  }
  dispose() {
    for (const key of this.objects.keys()) this.remove(key);
    this.group.removeFromParent();
    this.covered=new Set();
    this.ground.dispose();
    this.water.dispose();
  }
}
