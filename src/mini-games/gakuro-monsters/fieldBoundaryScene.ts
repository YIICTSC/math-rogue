import type * as Three from 'three'
import type {FieldBoundary} from './openFieldRoutes'

type Engine=typeof Three
type Coordinates={xOf:(x:number)=>number;zOf:(y:number)=>number;hill:(y:number)=>number}

export function installFieldBoundary(T:Engine,scene:Three.Scene,xyz:Coordinates,gate:FieldBoundary){
 const frame=new T.Group()
 frame.name=gate.locked?'chapter-boundary-locked':'chapter-boundary-open'
 const {x,y}=gate.route.exit
 // The barrier occupies the contact plane between the approach tile and exit.
 frame.position.set(xyz.xOf(x-.46),xyz.hill(y),xyz.zOf(y))
 const dark=new T.MeshLambertMaterial({color:0x4b5046}),wood=new T.MeshLambertMaterial({color:0x987553})
 const signal=new T.MeshLambertMaterial({color:gate.locked?0xf2a156:0x9bf0b6})
 const stone=new T.MeshLambertMaterial({color:0xb0a995})
 const box=(sx:number,sy:number,sz:number,dx:number,dy:number,dz:number,m:Three.Material)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(sx,sy,sz),m)
  mesh.position.set(dx,dy,dz);frame.add(mesh)
  return mesh
 }
 for(const z of [-.59,.59]){
  box(.3,.16,.31,0,.08,z,stone)
  box(.14,.9,.17,0,.55,z,dark)
  box(.21,.09,.24,0,1.02,z,wood)
  box(.10,.10,.12,0,1.11,z,signal)
 }
 if(gate.locked){
  box(.10,.12,1.24,0,.48,0,wood)
  box(.10,.13,1.24,0,.77,0,wood)
  for(const z of [-.38,0,.38]) box(.12,.50,.09,0,.60,z,dark)
  box(.16,.20,.24,0,.75,0,signal)
 }
 scene.add(frame)
}
