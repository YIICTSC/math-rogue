import * as T from 'three'
import {legendBlueprint,type LegendVisualId} from './legendCreature'
import type {Motion} from './monsterModels'

export function sculptLegend(id:LegendVisualId,variant=false){
 const layout=legendBlueprint(id,variant),{parts,head,tone,floating}=layout
 const parent=new T.Group(),rig=new T.Group();parent.add(rig)
 const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.06})
 const pivots=new Map<string,T.Group>()
 for(const role of ['body','face','left','right','tail'] as const){
  const local=parts.filter(part=>part.role===role)
  if(!local.length)continue
  const pivot=new T.Group()
  if(role==='face')pivot.position.set(...head)
  if(role==='left'||role==='right')pivot.position.set(role==='left'?-.26:.26,1.14,0)
  if(role==='tail')pivot.position.set(0,1,-.42)
  const positions:number[]=[],normals:number[]=[],colors:number[]=[]
  for(const bit of local){
   const primitive=bit.shape==='cone'?new T.ConeGeometry(1,2,10):bit.shape==='facet'?new T.IcosahedronGeometry(1,0):new T.SphereGeometry(1,14,10)
   const geometry=primitive.index?primitive.toNonIndexed():primitive
   geometry.scale(...bit.r).rotateX(bit.rotation[0]).rotateY(bit.rotation[1]).rotateZ(bit.rotation[2])
   geometry.translate(bit.p[0]-pivot.position.x,bit.p[1]-pivot.position.y,bit.p[2]-pivot.position.z)
   const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),c=new T.Color(bit.c)
   for(let i=0;i<p.count;i++){
    positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i))
    const shade=.82+.18*Math.max(0,(n.getY(i)+1)/2)
    colors.push(c.r*shade,c.g*shade,c.b*shade)
   }
   if(geometry!==primitive)primitive.dispose();geometry.dispose()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,skin)
  mesh.name='legend-'+role
  pivot.add(mesh);rig.add(pivot);pivots.set(role,pivot)
 }
 const source=new T.Object3D(),target=new T.Object3D()
 source.position.set(head[0],head[1],head[2]+.28);target.position.set(...head);rig.add(source,target)
 const bounds=new T.Box3().setFromObject(rig,true),size=bounds.getSize(new T.Vector3()),originY=bounds.min.y
 const travel=layout.pose==='wing'?7.5:layout.pose==='swim'?3.2:layout.pose==='serpent'?4.5:2.6
 function pose(time:number,motion:Motion='idle',progress=0){
  const pulse=Math.sin(Math.PI*Math.max(0,Math.min(1,progress)))
  const attack=motion==='attack'||motion==='special'?pulse:0
  const damage=motion==='hit'?pulse:0
  const celebrate=motion==='win'||motion==='swap'||motion==='capture'?pulse:0
  const walk=motion==='walk'?1:0
  const phase=Math.sin(time*travel), opposing=Math.cos(time*travel)
  const wing=layout.pose==='wing',swim=layout.pose==='swim',snake=layout.pose==='serpent'
  rig.position.set(0,-originY+(floating?.24+.095*phase:walk*.030*Math.abs(phase))+.17*attack+.20*celebrate,.44*attack-.16*damage)
  rig.rotation.set(.026*phase-.36*attack+.11*damage,snake?.07*phase:0,.032*opposing+.19*damage)
  rig.scale.y=1-(motion==='guard'?.12*pulse:0)
  for(const side of ['left','right'] as const){
   const pivot=pivots.get(side),sign=side==='left'?-1:1
   if(!pivot)continue
   pivot.rotation.x=!floating?sign*(layout.pose==='step'?.155:.080)*walk*phase:(swim?.11:0)*opposing
   pivot.rotation.z=sign*((wing?.24:swim?.13:.03)*phase+.35*attack+.24*celebrate)
  }
  const tail=pivots.get('tail'),face=pivots.get('face')
  if(tail){tail.rotation.y=(snake?.30:swim?.19:.10)*opposing;tail.rotation.x=(swim?.15:.08)*phase}
  if(face)face.rotation.x=(layout.pose==='weight'?.06:.035)*phase+.18*attack
  skin.emissive.set(damage?0xff4326:tone);skin.emissiveIntensity=damage*.34+attack*.14+celebrate*.19
 }
 pose(0)
 return {parent,pose,size,spinWidth:Math.hypot(size.x,size.z),awaken:(_visible:boolean)=>{},mature:true,
  coilBody:layout.pose==='serpent',source,target,color:'#'+tone.toString(16).padStart(6,'0'),
  displayField(open:number,_light:number){for(const side of ['left','right'] as const){const p=pivots.get(side);if(p)p.rotation.y=(side==='left'?-1:1)*(1-open)*.40}}}
}
