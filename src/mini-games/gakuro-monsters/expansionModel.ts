/** Original expansion sculpture rig; at most five merged draw calls per active actor. */
import * as T from 'three'
import {expansionPuppet,expansionHex,type Traits,type Part} from './expansionPuppet'
import type {Motion} from './monsterModels'
import {lateExpansionSculpt} from './lateExpansionSculpt'

const makeGeometry=(shape:Part['shape'])=>{
 if(shape==='cone')return new T.ConeGeometry(1,2,9)
 if(shape==='box')return new T.BoxGeometry(2,2,2,1,1,1)
 if(shape==='facet')return new T.IcosahedronGeometry(1,0)
 if(shape==='ring')return new T.TorusGeometry(.74,.26,7,13)
 return new T.SphereGeometry(1,12,8)
}

export function sculptExpansion(traits:Traits,variant=false){
 const {parts,head,floating}=lateExpansionSculpt(traits,variant)??expansionPuppet(traits,variant)
 const parent=new T.Group(), rig=new T.Group()
 parent.add(rig)
 const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,emissive:0})
 const pivots=new Map<Part['role'],T.Group>(), height=parts.reduce((top,bit)=>Math.max(top,bit.p[1]+Math.max(...bit.r)),.4)
 const roles=['body','face','left','right','tail'] as const
 for(const role of roles){
  const local=parts.filter(bit=>bit.role===role)
  if(!local.length)continue
  const pivot=new T.Group()
  if(role==='face')pivot.position.fromArray(head)
  if(role==='left'||role==='right')pivot.position.set(role==='left'?-.18:.18,height*.48,0)
  if(role==='tail')pivot.position.set(0,height*.36,-.23)
  const positions:number[]=[], normals:number[]=[], colors:number[]=[]
  for(const part of local){
   const primitive=makeGeometry(part.shape)
   const geo=primitive.index?primitive.toNonIndexed():primitive
   geo.scale(...part.r)
   geo.rotateX(part.rotation[0]);geo.rotateY(part.rotation[1]);geo.rotateZ(part.rotation[2])
   geo.translate(part.p[0]-pivot.position.x,part.p[1]-pivot.position.y,part.p[2]-pivot.position.z)
   const p=geo.getAttribute('position'), n=geo.getAttribute('normal')
   const color=new T.Color(part.c)
   for(let i=0;i<p.count;i++){
    positions.push(p.getX(i),p.getY(i),p.getZ(i))
    normals.push(n.getX(i),n.getY(i),n.getZ(i))
    const band=.875+.125*Math.max(0,Math.min(1,p.getY(i)/height+.4))
    colors.push(color.r*band,color.g*band,color.b*band)
   }
   if(geo!==primitive)primitive.dispose()
   geo.dispose()
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeBoundingSphere()
  const mesh=new T.Mesh(geometry,skin)
  pivot.add(mesh);rig.add(pivot);pivots.set(role,pivot)
 }
 const source=new T.Object3D();source.position.fromArray(head);source.position.y-=.041;source.position.z+=.25
 const target=new T.Object3D();target.position.fromArray(head);rig.add(source,target)
 const bounds=new T.Box3().setFromObject(parent,true),size=bounds.getSize(new T.Vector3())
 const color=expansionHex(traits.palette[variant?2:0])
 const posed=(time:number,motion:Motion='idle',progress=0)=>{
  const beat=Math.sin(Math.min(1,Math.max(0,progress))*Math.PI)
  const strike=motion==='attack'||motion==='special'?beat:0,hurt=motion==='hit'?beat:0
  const energy=motion==='win'||motion==='capture'||motion==='evolve'||motion==='swap'?beat:0
  const lively=motion==='walk'?1:.18
  rig.position.set(0,(floating?.075:.019)*(1+Math.sin(time*4))+.23*strike+.25*energy,.34*strike-.13*hurt)
  rig.rotation.set(.025*Math.sin(time*3)-.26*strike+.13*hurt,0,.035*Math.sin(time*6)*lively+.12*hurt)
  rig.scale.set(1+.062*beat,1+.027*Math.sin(time*3)-.10*(motion==='guard'?beat:0),1+.050*strike)
  for(const role of ['left','right'] as const){
   const pivot=pivots.get(role)
   if(pivot)pivot.rotation.z=(role==='left'?-1:1)*(.10*Math.sin(time*(floating?8.2:4.0))+.46*strike+.29*energy)
  }
  const tail=pivots.get('tail');if(tail)tail.rotation.y=.18*Math.sin(time*4)+.28*beat
  const face=pivots.get('face');if(face)face.rotation.x=.034*Math.sin(time*3)+.12*(motion==='guard'?beat:0)
  skin.emissive.set(hurt>0?0xff422a:traits.palette[2]);skin.emissiveIntensity=.37*hurt+.11*strike+.17*energy
 }
 return {parent,pose:posed,size,spinWidth:Math.hypot(size.x,size.z),awaken:(_visible:boolean)=>{},mature:traits.stage>1,
  coilBody:traits.body==='fish'||traits.body==='reptile'||traits.body==='shell',source,target,color,
  displayField(open:number,_light:number){for(const role of ['left','right'] as const){const pivot=pivots.get(role);if(pivot)pivot.rotation.y=(role==='left'?-1:1)*(1-open)*.65}}}
}
