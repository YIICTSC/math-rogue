import type * as Three from 'three'

type Engine=typeof Three
type Basin=readonly [x:number,z:number,rx:number,rz:number,light:number,dark:number]
const campus:readonly Basin[]=[
 [2.4,-11.4,7.25,4.3,0x64bdad,0x328aa0],
 [-3.5,11.5,5.9,4.1,0x71c7b1,0x3c8f9a],
]
const forest:readonly Basin[]=[
 [-.75,-12.5,7.7,5.35,0x65cbbb,0x377b94],
 [4.5,12.1,6.1,4.8,0x6bc5a5,0x367f86],
]
const smooth=(value:number)=>{
 const t=Math.max(0,Math.min(1,value))
 return t*t*(3-2*t)
}
export const WETLAND_LEVEL=-.38
const basins=(kind:string)=>kind==='campus'?campus:kind==='forest'?forest:[]
const radius=(angle:number)=>1+.055*Math.sin(5*angle)+.042*Math.cos(3*angle+.7)
function edge(basin:Basin,x:number,z:number){
 const [cx,cz,rx,rz]=basin
 const dx=(x-cx)/rx,dz=(z-cz)/rz
 return Math.hypot(dx,dz)/radius(Math.atan2(dz,dx))
}

/** Wetlands are beyond the original walking area; they never modify its height or rules. */
export function openFieldWetlandDepth(kind:string,x:number,z:number){
 return basins(kind).reduce((depth,b)=>{
  // A sloped, shallow shelf becomes a darker basin; never cut through the board.
  const outside=smooth((Math.abs(z)-6.35)/1.28)
  return Math.max(depth,outside*smooth((1.23-edge(b,x,z))/.34))
 },0)
}

/** Sample the dry part of each shore for clustered sedges, not in the water. */
export function wetlandSedges(kind:string):readonly (readonly [number,number])[]{
 const plants:[number,number][]=[]
 for(const b of basins(kind)){
  const [cx,cz,rx,rz]=b
  for(let i=0;i<26;i++){
   const angle=i/26*Math.PI*2+.03
   const f=1.12*radius(angle)
   const x=cx+Math.cos(angle)*rx*f,z=cz+Math.sin(angle)*rz*f
   if(Math.abs(z)>6.55)plants.push([x,z])
  }
 }
 return plants
}

export function installOpenFieldWetlands(T:Engine,layer:Three.Group,kind:string){
 const areas=basins(kind)
 if(!areas.length)return
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
 const tint=new T.Color(),light=new T.Color(),dark=new T.Color()
 const vertex=(x:number,y:number,z:number)=>{
  vertices.push(x,y,z);colors.push(tint.r,tint.g,tint.b)
 }
 const rings=[0,.35,.63,.83,1.02],sides=48
 for(const basin of areas){
  const [cx,cz,rx,rz,shallow,deep]=basin
  light.setHex(shallow);dark.setHex(deep)
  const start=vertices.length/3
  for(let r=0;r<rings.length;r++)for(let i=0;i<sides;i++){
   const a=i/sides*2*Math.PI,f=rings[r]*radius(a)
   tint.copy(dark).lerp(light,smooth(rings[r])*(.82+.17*Math.cos(a)))
   vertex(cx+Math.cos(a)*rx*f,WETLAND_LEVEL,cz+Math.sin(a)*rz*f)
   if(r===0)continue
   const j=start+(r-1)*sides+i,k=start+(r-1)*sides+(i+1)%sides
   indices.push(j,k,j+sides,k,k+sides,j+sides)
  }
  // Short opaque faceted highlights avoid alpha sorting and flicker.
  for(let i=0;i<41;i++){
   const a=i*2.3999632297,f=.82*Math.sqrt((i+.5)/41)
   const x=cx+Math.cos(a)*rx*f,z=cz+Math.sin(a)*rz*f
   const w=.16+(i%5)*.123,l=.017+(i%4)*.014,start=vertices.length/3
   tint.setHex(i%3===0?0xb2e5d9:i%3===1?0x8dcbca:0x67aab7)
   vertex(x-w,WETLAND_LEVEL+.004,z);vertex(x+w*.78,WETLAND_LEVEL+.004,z-l)
   vertex(x+w,WETLAND_LEVEL+.004,z+l*.235);vertex(x-w*.56,WETLAND_LEVEL+.004,z+l)
   indices.push(start,start+1,start+2,start,start+2,start+3)
  }
 }
 const water=new T.BufferGeometry()
 water.setIndex(indices)
 water.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 water.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const shore=new T.Mesh(water,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 shore.name='open-field-wetland-water'
 layer.add(shore)
}
