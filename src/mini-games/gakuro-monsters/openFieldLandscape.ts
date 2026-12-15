import type * as Three from 'three'
import {installOpenFieldWetlands,openFieldWetlandDepth,wetlandSedges,WETLAND_LEVEL} from './openFieldWetlands'

type Engine=typeof Three
export type OpenFieldLandscapeKind='campus'|'forest'|'water'|'mine'|'city'|'volcano'|'snow'|'stars'|'dragon'

const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
const hill=(x:number,z:number,cx:number,cz:number,sx:number,sz:number)=>Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2))

const channelX=(z:number,side:number)=>side*2+side*.74*Math.sin(Math.max(0,Math.abs(z)-5.7)*.25)+.48*Math.sin(z*.14)*smooth((Math.abs(z)-5.7)/5)
// Original distant terrain: the height of the playable board is unchanged.
// Flat mesh beneath the store/campus/forest tiles prevents horizon gaps with a
// low camera; rolling ridges begin beyond the existing interaction boundary.
export function openFieldHeight(x:number,z:number,kind:OpenFieldLandscapeKind):number{
 const edge=Math.max(Math.abs(x)-7.8,Math.abs(z)-6.3)
 const blend=smooth(edge/5.2)
 const rise=kind==='forest'?1.12:kind==='water'?.72:kind==='mine'?1.29:kind==='city'?1.12:kind==='volcano'?1.39:kind==='snow'?1.51:kind==='stars'?1.28:1
 const ridges=
    3.9*hill(x,z,-13,-13,8,7)+3.1*hill(x,z,12,-15,8,7)+
    7.2*hill(x,z,-23,-28,15,11)+8.8*hill(x,z,14,-33,13,11)+
    4.6*hill(x,z,26,5,12,13)+3.5*hill(x,z,-26,13,14,13)+
    4.3*hill(x,z,10,25,13,9)+2.5*hill(x,z,-11,23,12,12)
 const folds=.27*Math.sin(x*.48+z*.21)+.31*Math.cos(z*.45-x*.14)
 if(kind==='dragon'){
  const basin=smooth((edge+.15)/2.8),outer=smooth((edge-3)/9.5)
  // Far shelves start below the island rim: a visible break, never a
  // continuation of the route stand-in or a navigable floor.
  const mesas=1.19*ridges+2.12*hill(x,z,-16,-10,5,5)+2.73*hill(x,z,15,-17,5.1,5.8)
  return -.34-2.25*basin+outer*(mesas+.26*Math.sin(x*.42+z*.25))
 }
 const y=-.27+blend*(rise*ridges+folds-.13)
 const hollow=openFieldWetlandDepth(kind,x,z)
 if(hollow>0)return y+(WETLAND_LEVEL-.32-y)*hollow
 if(kind!=='water'||Math.abs(z)<5.75)return y
 const d=Math.min(Math.abs(x-channelX(z,-1)),Math.abs(x-channelX(z,1)))
 return -.27+smooth((d-.7)/4)*(y+.27)
}

export function installOpenFieldLandscape(T:Engine,scene:Three.Scene,kind:OpenFieldLandscapeKind){
 const layer=new T.Group()
 layer.name='open-field-landscape'
 scene.add(layer)
 const palette=kind==='forest'?[0x39624a,0x55946e,0x72946f,0x75886e]:kind==='water'?[0x5e9f84,0x74ac8d,0x6b9d96,0x648994]:kind==='dragon'?[0x749597,0x8aa7a2,0xa4b4aa,0xb5c1bd]:kind==='stars'?[0x485476,0x5c6083,0x666b90,0x8385a8]:kind==='snow'?[0xafc7d9,0xc6dbe7,0xb9d0df,0x9bafc8]:kind==='volcano'?[0x744d4e,0x9c6656,0xa17565,0x938380]:kind==='city'?[0x607e88,0x758c92,0x879e9e,0x8290a1]:kind==='mine'?[0x7b7561,0xb1a080,0x9d9484,0x87878c]:[0x65a571,0x86b97b,0xa3ad79,0x879278]
 const ground=new T.PlaneGeometry(112,112,64,64)
 ground.rotateX(-Math.PI/2)
 const xyz=ground.attributes.position,colours=new Float32Array(xyz.count*3)
 const low=new T.Color(palette[0]),sun=new T.Color(palette[1]),ridge=new T.Color(palette[2]),stone=new T.Color(palette[3]),c=new T.Color(),bank=new T.Color(kind==='forest'?0x89966b:0xbbbb88)
 for(let i=0;i<xyz.count;i++){
   const x=xyz.getX(i),z=xyz.getZ(i),y=openFieldHeight(x,z,kind)
   xyz.setY(i,y)
   const width=Math.max(Math.abs(x),Math.abs(z))
   c.copy(low).lerp(sun,clamp(.51+.23*Math.sin(x*.35)+.16*Math.sin(z*.47)))
   c.lerp(ridge,smooth((width-13)/34)*.75).lerp(stone,smooth((y-3.2)/4.2)*.67)
   const shore=openFieldWetlandDepth(kind,x,z)
   if(shore>0)c.lerp(bank,4*shore*(1-shore))
   colours.set([c.r,c.g,c.b],i*3)
 }
 ground.setAttribute('color',new T.BufferAttribute(colours,3))
 ground.computeVertexNormals()
 layer.add(new T.Mesh(ground,new T.MeshLambertMaterial({vertexColors:true})))
 if(kind==='water'){
  // The two streams extend beyond the existing board only as scenery.
  const vertices:number[]=[],rgb:number[]=[],indices:number[]=[]
  for(const channel of [-1,1])for(const direction of [-1,1]){
   const offset=vertices.length/3
   for(let k=0;k<=48;k++){
    const z=direction*(5.76+k*.70),x=channelX(z,channel),width=.49+smooth(k/8)*(.20+.11*Math.sin(k*.26))
    for(const side of [-1,1]){
     vertices.push(x+side*width,-.120-.0005*k,z)
     c.setHex(channel<0?0x3b9d97:0x3c7b9c).multiplyScalar(1+.04*Math.cos(k*.6+side));rgb.push(c.r,c.g,c.b)
    }
    if(k<48){const j=offset+k*2;indices.push(j,j+1,j+2,j+1,j+3,j+2)}
   }
  }
  const water=new T.BufferGeometry();water.setIndex(indices)
  water.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  water.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  layer.add(new T.Mesh(water,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 }

 // Batched broadleaf groves and rock outcrops outside the trail. No new
 // texture requests, per-tree draw calls, or extra animation loop.
 type Part={x:number;y:number;z:number;w:number;h:number;d:number;turn:number;hex:number}
 const firs:Part[]=[],crowns:Part[]=[],barks:Part[]=[],rocks:Part[]=[],grass:Part[]=[]
 const put=(items:Part[],x:number,y:number,z:number,w:number,h:number,d:number,turn:number,hex:number)=>items.push({x,y,z,w,h,d,turn,hex})
 let seed=kind==='forest'?76193:54129
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<(kind==='mine'||kind==='volcano'?62:kind==='city'?38:kind==='snow'?49:kind==='stars'?73:kind==='dragon'?52:145);i++){
   const a=random()*Math.PI*2, r=11+random()*34, x=Math.cos(a)*r,z=Math.sin(a)*r
   if(Math.abs(x)<9.9&&Math.abs(z)<8.9)continue
   if(Math.abs(z)<2&&Math.abs(x)<19)continue // clear view across the route edges
   if(openFieldWetlandDepth(kind,x,z)>.27)continue
   if(kind==='water'&&Math.min(Math.abs(x-channelX(z,-1)),Math.abs(x-channelX(z,1)))<1.4)continue
   const y=openFieldHeight(x,z,kind),scale=.55+random()*.9, turn=random()*Math.PI
   const tint=(kind==='stars'?[0x42476b,0x555784,0x555880,0x6e6a94]:[0x356648,0x3e7754,0x51834f,0x5e8657])[i%4]
   if(kind==='city'&&z<-7&&x>-4&&x<9)continue // preserve the science beacon skyline
   if(kind==='dragon'){
    if(z<-7&&Math.abs(x)<5)continue
    put(rocks,x,y+.60*scale,z,1.67*scale,1.25*scale,1.58*scale,turn,i%3?0x8a9c99:0xa0aaa7)
    continue
   }
   if(kind==='stars'&&z<-7&&x>-6.2&&x<2.5)continue
   if(kind==='snow'){
    if(z<-7&&Math.abs(x)<2.8)continue
    // The procedural terrain mesh is coarse outside the board. Embed the
    // stem below nearby relief so low-angle views never show a floating fir.
    put(firs,x,y+.31*scale-.19,z,.13*scale,1.42*scale+.48,.12*scale,turn,0x536073)
    put(firs,x,y+1.02*scale,z,1.22*scale,1.58*scale,1.20*scale,turn,0x41677e)
    put(firs,x+.06,y+1.53*scale,z,.94*scale,1.37*scale,.91*scale,turn,0xb5cadb)
    continue
   }
   if(kind==='volcano'){put(rocks,x,y+.53*scale,z,1.33*scale,.94*scale,1.20*scale,turn,i%3?0x674b51:0x936659);continue}
   if(kind==='mine'){put(rocks,x,y+.47*scale,z,1.7*scale,.92*scale,1.18*scale,turn,i%3?0x8c8170:0x6d6c66);continue}
   put(barks,x,y+.55*scale,z,.16*scale,1.1*scale,.15*scale,turn,0x67533e)
   put(crowns,x-.12*scale,y+1.23*scale,z,.92*scale,.7*scale,.79*scale,turn,tint)
   if(i%2===0)put(crowns,x+.52*scale,y+1.07*scale,z+.05,.63*scale,.55*scale,.73*scale,.8+turn,tint)
   if(i%5===0)put(rocks,x+.9,y+.17*scale,z-.2,.64*scale,.29*scale,.57*scale,turn,i%10?0x89877a:0x777d77)
 }
 // Short grass at genuine ground height, concentrated in groups and off the
 // crossing; ordinary 2D boards do not render these foreground silhouettes.
 const patches=kind==='snow'||kind==='stars'||kind==='dragon'?[]:kind==='volcano'?[[-5.25,2.2],[-.2,3.45],[4.8,-2.6]]:kind==='city'?[[-5.25,2.2],[-.2,3.45],[4.8,-2.6]]:kind==='forest'?[[-4,-2],[1.4,-2.9],[3.8,3.1],[-3.3,3.4]]:kind==='water'?[[-5.3,2.6],[-4.7,-2.1],[.1,3.8],[4.9,1.9]]:kind==='mine'?[[-5.2,-.6],[-.6,3.5],[2.4,-1.9],[4.6,2.8]]:[[-5.25,-.6],[-2.8,-2.2],[.25,3.5],[4.8,-1.12]]
 for(const [cx,cz] of patches)for(let i=0;i<37;i++){
  const x=cx+(random()-.5)*2.1,z=cz+(random()-.5)*1.4,s=.56+random()*.8
  const gridY=z*Math.sqrt(.75)+4.5, y=(4.5-gridY)*.012+.007
  put(grass,x,y,z,s,s,s,random()*6.283,(kind==='mine'?[0x8d8154,0x9c8a59,0xa1955f,0x7c754c]:[0x537e49,0x71984f,0x779b58,0x538451])[i%4])
 }
 // Reuse the grass batch for upright sedges at the shore. The playable board is untouched.
 for(const [cx,cz] of wetlandSedges(kind))for(let i=0;i<2;i++){
  const x=cx+i*.19,z=cz+(i-.5)*.14
  const y=openFieldHeight(x,z,kind)
  if(Math.abs(z)<=6.3||y<WETLAND_LEVEL+.02)continue
  put(grass,x,y-.05,z,.69,1.82+i*.43,.75,i*2.4,i===0?0x4c7953:0x779953)
 }
 function batch(parts:readonly Part[],geo:Three.BufferGeometry,double=false){
  if(!parts.length){geo.dispose();return}
  const material=new T.MeshLambertMaterial({flatShading:true,side:double?T.DoubleSide:T.FrontSide})
  const m=new T.InstancedMesh(geo,material,parts.length),temp=new T.Object3D()
  parts.forEach(({x,y,z,w,h,d,turn,hex},i)=>{
   temp.position.set(x,y,z);temp.rotation.y=turn;temp.scale.set(w,h,d);temp.updateMatrix()
   m.setMatrixAt(i,temp.matrix);m.setColorAt(i,c.setHex(hex))
  })
  m.instanceMatrix.needsUpdate=true
  if(m.instanceColor)m.instanceColor.needsUpdate=true
  m.computeBoundingSphere()
  layer.add(m)
 }
 batch(barks,new T.CylinderGeometry(.58,1,1,6))
 batch(crowns,new T.IcosahedronGeometry(1,1))
 batch(firs,new T.ConeGeometry(1,1,7))
 batch(rocks,new T.DodecahedronGeometry(1,0))
 const blades=new T.BufferGeometry()
 blades.setAttribute('position',new T.Float32BufferAttribute([
     -.047,0,0,.036,0,0,.084,.21,.025,
     -.016,0,-.027,.024,0,.012,-.067,.166,.091,
     .006,0,-.038,.047,0,.033,.06,.226,-.078
 ],3))
 blades.computeVertexNormals()
 batch(grass,blades,true)
 installOpenFieldWetlands(T,layer,kind)
}
