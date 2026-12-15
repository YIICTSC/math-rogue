import type * as Three from 'three'

type Engine=typeof Three
export type OpenFieldLandscapeKind='campus'|'forest'

const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
const hill=(x:number,z:number,cx:number,cz:number,sx:number,sz:number)=>Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2))

// Original distant terrain: the height of the playable board is unchanged.
// Flat mesh beneath the store/campus/forest tiles prevents horizon gaps with a
// low camera; rolling ridges begin beyond the existing interaction boundary.
export function openFieldHeight(x:number,z:number,kind:OpenFieldLandscapeKind):number{
 const edge=Math.max(Math.abs(x)-7.8,Math.abs(z)-6.3)
 const blend=smooth(edge/5.2)
 const rise=kind==='forest'?1.12:1
 const ridges=
    3.9*hill(x,z,-13,-13,8,7)+3.1*hill(x,z,12,-15,8,7)+
    7.2*hill(x,z,-23,-28,15,11)+8.8*hill(x,z,14,-33,13,11)+
    4.6*hill(x,z,26,5,12,13)+3.5*hill(x,z,-26,13,14,13)+
    4.3*hill(x,z,10,25,13,9)+2.5*hill(x,z,-11,23,12,12)
 const folds=.27*Math.sin(x*.48+z*.21)+.31*Math.cos(z*.45-x*.14)
 return -.27+blend*(rise*ridges+folds-.13)
}

export function installOpenFieldLandscape(T:Engine,scene:Three.Scene,kind:OpenFieldLandscapeKind){
 const layer=new T.Group()
 layer.name='open-field-landscape'
 scene.add(layer)
 const palette=kind==='forest'?[0x39624a,0x55946e,0x72946f,0x75886e]:[0x65a571,0x86b97b,0xa3ad79,0x879278]
 const ground=new T.PlaneGeometry(112,112,64,64)
 ground.rotateX(-Math.PI/2)
 const xyz=ground.attributes.position,colours=new Float32Array(xyz.count*3)
 const low=new T.Color(palette[0]),sun=new T.Color(palette[1]),ridge=new T.Color(palette[2]),stone=new T.Color(palette[3]),c=new T.Color()
 for(let i=0;i<xyz.count;i++){
   const x=xyz.getX(i),z=xyz.getZ(i),y=openFieldHeight(x,z,kind)
   xyz.setY(i,y)
   const width=Math.max(Math.abs(x),Math.abs(z))
   c.copy(low).lerp(sun,clamp(.51+.23*Math.sin(x*.35)+.16*Math.sin(z*.47)))
   c.lerp(ridge,smooth((width-13)/34)*.75).lerp(stone,smooth((y-3.2)/4.2)*.67)
   colours.set([c.r,c.g,c.b],i*3)
 }
 ground.setAttribute('color',new T.BufferAttribute(colours,3))
 ground.computeVertexNormals()
 layer.add(new T.Mesh(ground,new T.MeshLambertMaterial({vertexColors:true})))

 // Batched broadleaf groves and rock outcrops outside the trail. No new
 // texture requests, per-tree draw calls, or extra animation loop.
 type Part={x:number;y:number;z:number;w:number;h:number;d:number;turn:number;hex:number}
 const crowns:Part[]=[],barks:Part[]=[],rocks:Part[]=[],grass:Part[]=[]
 const put=(items:Part[],x:number,y:number,z:number,w:number,h:number,d:number,turn:number,hex:number)=>items.push({x,y,z,w,h,d,turn,hex})
 let seed=kind==='forest'?76193:54129
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<145;i++){
   const a=random()*Math.PI*2, r=11+random()*34, x=Math.cos(a)*r,z=Math.sin(a)*r
   if(Math.abs(x)<9.9&&Math.abs(z)<8.9)continue
   if(Math.abs(z)<2&&Math.abs(x)<19)continue // clear view across the route edges
   const y=openFieldHeight(x,z,kind),scale=.55+random()*.9, turn=random()*Math.PI
   const tint=[0x356648,0x3e7754,0x51834f,0x5e8657][i%4]
   put(barks,x,y+.55*scale,z,.16*scale,1.1*scale,.15*scale,turn,0x67533e)
   put(crowns,x-.12*scale,y+1.23*scale,z,.92*scale,.7*scale,.79*scale,turn,tint)
   if(i%2===0)put(crowns,x+.52*scale,y+1.07*scale,z+.05,.63*scale,.55*scale,.73*scale,.8+turn,tint)
   if(i%5===0)put(rocks,x+.9,y+.17*scale,z-.2,.64*scale,.29*scale,.57*scale,turn,i%10?0x89877a:0x777d77)
 }
 // Short grass at genuine ground height, concentrated in groups and off the
 // crossing; ordinary 2D boards do not render these foreground silhouettes.
 const patches=kind==='forest'?[[-4,-2],[1.4,-2.9],[3.8,3.1],[-3.3,3.4]]:[[-5.25,-.6],[-2.8,-2.2],[.25,3.5],[4.8,-1.12]]
 for(const [cx,cz] of patches)for(let i=0;i<37;i++){
  const x=cx+(random()-.5)*2.1,z=cz+(random()-.5)*1.4,s=.56+random()*.8
  const gridY=z*Math.sqrt(.75)+4.5, y=(4.5-gridY)*.012+.007
  put(grass,x,y,z,s,s,s,random()*6.283,[0x537e49,0x71984f,0x779b58,0x538451][i%4])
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
 batch(rocks,new T.DodecahedronGeometry(1,0))
 const blades=new T.BufferGeometry()
 blades.setAttribute('position',new T.Float32BufferAttribute([
     -.047,0,0,.036,0,0,.084,.21,.025,
     -.016,0,-.027,.024,0,.012,-.067,.166,.091,
     .006,0,-.038,.047,0,.033,.06,.226,-.078
 ],3))
 blades.computeVertexNormals()
 batch(grass,blades,true)
}
