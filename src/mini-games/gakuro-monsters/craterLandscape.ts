import type * as Three from 'three'
import type {FieldGrid} from './mikagamiLandscape'
import {craterSize,craterWalkable,craterBlocked,craterHeight,craterLinks,craterObservations} from './craterAnnex'

type Engine=typeof Three
type Piece=[number,number,number,number,number,number,number,number]
/** Graded ring: all navigation is from craterAnnex, never from scenery. */
export function installCraterLandscape(T:Engine,scene:Three.Scene,grid:FieldGrid){
 const world=new T.Group(),d=new T.Object3D(),c=new T.Color()
 world.name='guren-crater-annex';scene.add(world)
 const cols=craterSize.width*4,rows=craterSize.height*4,v:number[]=[],tint:number[]=[],indices:number[]=[]
 const boxes:Piece[]=[],rocks:Piece[]=[],mist:Piece[]=[]
 function part(x:number,y:number,h:number,w:number,v:number,l:number,color:number,a=0,b=boxes){
   b.push([grid.xOf(x),craterHeight(x,y)+h,grid.zOf(y),w,v,l,color,a])
 }
 // Each square uses four subsegments per side; a separate indexed mesh per
 // material isn't needed, so even 80 walkable tiles remain one draw.
 for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
  const cx=x*.25-.5,cy=y*.25-.5
  v.push(grid.xOf(cx),craterHeight(cx,cy),grid.zOf(cy))
  const open=craterWalkable({x:Math.round(cx),y:Math.round(cy)})
  const north=cy<4.8,hue=open?(north?0xc49b6c:0x40666a):(north?0x746158:0x494d58)
  c.setHex(hue).multiplyScalar(.92+.062*Math.sin(x*.77+y*.36)+.036*Math.sin(x*.75-y*.83))
  tint.push(c.r,c.g,c.b)
  if(x<cols&&y<rows){const a=y*(cols+1)+x;indices.push(a,a+cols+1,a+1,a+1,a+cols+1,a+cols+2)}
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));geo.computeVertexNormals()
 const terrain=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
 world.add(terrain)
 for(const [x,y] of craterBlocked){
   const outside=x===0||x===14||y===0||y===9
   const h=(outside?.54:.79)+((x*9+y*7)%4)*.082, hue=y<4?0x735553:0x505368
   part(x,y,h*.45,.86,h,.85,hue,x*.74+y,rocks)
   part(x+.11,y-.06,h*.61,.63,h*.85,.68,y<4?0x93705d:0x64827f,x*.47-y,rocks)
 }
 // Low distance markers (feet and silhouettes stay clear at 480 x 270).
 for(let x=2;x<=12;x++){
   if(x%2===0)for(const [y,color] of [[2,0xe3bc82],[7,0x89bfbe]]){
     part(x,y-.30,.043,.29,.067,.118,color,0,rocks)
     part(x+.26,y-.30,.034,.16,.044,.101,color,.14,rocks)
   }
 }
 for(const obs of craterObservations){
   const {x,y}=obs.cell, cool=obs.kind==='ravine'
   const edge=y-(cool?-.28:.35)
   part(x,edge,.151,.46,.30,.25,cool?0x527e84:0x98725d,0)
   part(x,edge,.312,.52,.054,.29,cool?0xa2cfcc:0xe2bc7f,0)
   // Cool droplets on a low weathered boulder; the rim uses a cane vane.
   if(cool){
      part(x+.48,y+.27,.187,.51,.39,.43,0x587182,.22,rocks)
      for(let i=0;i<5;i++)part(x+.31+i*.06,y+.22,.25+(i%3)*.068,.049,.078,.048,0xbce2dc,.51,rocks)
      for(let k=0;k<3;k++)part(x+.7+k*.16,y+.44,.23+k*.096,.38+k*.08,.13,.18+k*.03,0xe3ede7,k*.08,mist)
   }else{
      part(x+.33,y-.29,.275,.062,.55,.064,0x9b8160)
      part(x+.46,y-.29,.524,.283,.064,.081,0xf0cb82,.31)
      for(let i=0;i<4;i++)part(x-.40-i*.07,y-.39+(i%2)*.04,.10,.036,.19,.036,0xa8a167,i*.21,rocks)
   }
 }
 for(const link of craterLinks){
   const {x,y}=link.craterExit,cool=link.id==='ravine'
   part(x,y-.35,.22,.073,.46,.084,0x726c61)
   part(x,y-.35,.435,.60,.14,.085,cool?0x91c6c2:0xe8ba79)
 }
 function batch(data:Piece[],geometry:Three.BufferGeometry,transparent=false){
   const m=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(transparent?{opacity:.34,transparent:true,depthWrite:false}:{flatShading:true}),data.length)
   for(let i=0;i<data.length;i++){
     const [x,y,z,w,h,l,color,a]=data[i]
     d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(0,a,0);d.updateMatrix()
     m.setMatrixAt(i,d.matrix);m.setColorAt(i,c.setHex(color))
   }
   world.add(m);return m
 }
 batch(boxes,new T.BoxGeometry());batch(rocks,new T.DodecahedronGeometry(.63))
 batch(mist,new T.IcosahedronGeometry(.61),true)
 return {terrain,clearView:(_x:number,_y:number,_blend=0,_eye?:Three.Vector3)=>{}}
}
