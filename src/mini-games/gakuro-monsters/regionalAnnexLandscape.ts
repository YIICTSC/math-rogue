import type * as Three from 'three'
import type {AnnexPosition,RegionalAnnex} from './regionalAnnex'

type Grid={xOf:(x:number)=>number;zOf:(y:number)=>number;hill:(y:number)=>number}
type Prop={position:AnnexPosition;w:number;h:number;d:number;e:number;color:number;yaw?:number}
export function installRegionalSigns(T:typeof Three,scene:Three.Scene,g:Grid,points:readonly AnnexPosition[]){
 if(!points.length)return
 const stem=new T.BoxGeometry(.095,.74,.10),board=new T.BoxGeometry(.50,.28,.10)
 const wood=new T.MeshLambertMaterial({color:0x664939})
 const painted=new T.MeshLambertMaterial({color:0xf9ce70})
 points.forEach(({x,y},i)=>{
  const side=i%2===0?-.32:.33,px=g.xOf(x)+side,pz=g.zOf(y)+.14,base=g.hill(y)
  const stake=new T.Mesh(stem,wood),sign=new T.Mesh(board,painted)
  stake.position.set(px,base+.37,pz);sign.position.set(px,base+.67,pz)
  sign.rotation.y=i%2===0?.15:-.15;scene.add(stake,sign)
 })
}
export function installRegionalAnnexLandscape(T:typeof Three,scene:Three.Scene,g:Grid,map:RegionalAnnex){
 const p=map.palette, floor:Prop[]=[], rocks:Prop[]=[], trees:Prop[]=[], details:Prop[]=[]
 const pitch=g.zOf(1)-g.zOf(0), color=new T.Color(), dummy=new T.Object3D()
 const nature=map.region==='school'||map.region==='forest'||map.region==='water'||map.region==='snow'
 for(let y=0;y<10;y++)for(let x=0;x<15;x++){
  const tile=map.mask[y][x],position={x,y},jitter=(x*73+y*41+17*map.index)%19
  const colorCode=tile==='~'?p.water:tile==='#'?p.edge:(y===map.arrival.y||y===7||x===12)?p.path:p.grass
  floor.push({position,w:1.006,h:tile==='~'?.015:.075,d:pitch*1.003,e:tile==='~'?-.02:-.041,color:colorCode})
  if(tile==='#'){
   const boundary=x===0||x===14||y===0||y===9
   let h=boundary?.18+jitter*.018:.23+jitter*.025
   if(nature&&jitter%3===0){trees.push({position,w:.31+jitter*.012,h:.34+jitter*.022,d:.34,e:.47,color:p.edge,yaw:jitter*.8});h=.17}
   rocks.push({position,w:.52+jitter*.018,h,d:.62+jitter*.016,e:h*.42,color:p.stone,yaw:jitter*.41})
  }else if(tile==='~'&&jitter%2===0){
   details.push({position:{x:x-.11,y:y+.14},w:.30,h:.008,d:.026,e:.015,color:0xddebdc})
  }else if(tile==='.'&&jitter<3){
   details.push({position:{x:x+.29,y:y-.27},w:.075,h:.045+jitter*.025,d:.095,e:.04,color:p.accent,yaw:.2*jitter})
  }
 }
 const f=map.feature
 // Small trail cairns frame an open tile, never a false solid wall.
 for(const dx of [-.35,.35])details.push({position:{x:f.x+dx,y:f.y+.32},w:.10,h:.23,d:.13,e:.11,color:p.accent})
 function batch(source:Prop[],geo:Three.BufferGeometry){
  if(!source.length){geo.dispose();return}
  const mat=new T.MeshLambertMaterial({flatShading:true})
  const instances=new T.InstancedMesh(geo,mat,source.length)
  source.forEach(({position,w,h,d,e,color:hex,yaw},i)=>{
   dummy.position.set(g.xOf(position.x),g.hill(position.y)+e,g.zOf(position.y))
   dummy.scale.set(w,h,d);dummy.rotation.set(0,yaw??0,0);dummy.updateMatrix()
   instances.setMatrixAt(i,dummy.matrix);instances.setColorAt(i,color.setHex(hex))
  })
  scene.add(instances)
 }
 batch(floor,new T.BoxGeometry());batch(rocks,new T.DodecahedronGeometry(.95))
 batch(trees,new T.ConeGeometry(1,2,6));batch(details,new T.BoxGeometry())
 return (_x:number,_y:number,_blend:number,_eye?:import("three").Vector3):void=>{}
}
