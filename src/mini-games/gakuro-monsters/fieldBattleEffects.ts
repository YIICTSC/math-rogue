import type * as Three from 'three'
import {marksArt,type BattleMark,type MarkKind} from './battleMarkData'

export type FieldMoveCue={
 element?:string
 kind:'burst'|'heal'|'absorb'|'guard'|'normal'
 side:'ally'|'foe'
 damaging:boolean
 marks?:readonly BattleMark[]
}

export const fieldMoveSeconds=.67

const elements:Record<string,number>={
 火:0xff6329,炎:0xff6329,水:0x37c9ff,草:0x80e74d,雷:0xffcf38,
 氷:0x8af0ff,虫:0xbaea64,岩:0xf7ad70,光:0xffea91,菌:0xf38aca,魔:0xb68bff,
}

export function installFieldBattleEffects(T:typeof Three,scene:Three.Scene){
 const group=new T.Group()
 group.visible=false
 scene.add(group)
 const material=()=>new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthTest:false,depthWrite:false})
 const orbGeometry=new T.IcosahedronGeometry(1,0)
 const loopGeometry=new T.TorusGeometry(1,.065,5,28)
 const particleGeometry=new T.OctahedronGeometry(1,0)
 const trace=new T.Mesh(new T.CapsuleGeometry(1,2,3,8),material())
 const orb=new T.Mesh(orbGeometry,material())
 const ring=new T.Mesh(loopGeometry,material())
 const halo=new T.Mesh(loopGeometry,material())
 const stars=Array.from({length:8},()=>new T.Mesh(particleGeometry,material()))
 const markPlanes=Array.from({length:3},()=>{
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material())
  mesh.visible=false
  return mesh
 })
 const currentMarks:(MarkKind|undefined)[]=[]
 function stamp(mesh:typeof markPlanes[number],kind:MarkKind,slot:number){
  if(currentMarks[slot]===kind)return
  const canvas=document.createElement('canvas');canvas.width=canvas.height=112
  const ctx=canvas.getContext('2d')
  if(!ctx||typeof Path2D!=='function')return
  ctx.translate(6,6);ctx.lineCap='round';ctx.lineJoin='round'
  const {color,light,paths}=marksArt[kind]
  const strokes=paths.map(path=>new Path2D(path))
  ctx.strokeStyle='#14203cbb';ctx.lineWidth=11
  for(const p of strokes)ctx.stroke(p)
  strokes.forEach((p,i)=>{ctx.strokeStyle=i?light:color;ctx.lineWidth=i?5:7;ctx.stroke(p)})
  mesh.material.map?.dispose()
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
  mesh.material.map=texture;mesh.material.needsUpdate=true
  currentMarks[slot]=kind
 }
 const meshes=[trace,orb,ring,halo,...stars,...markPlanes]
 meshes.forEach((mesh,i)=>{mesh.renderOrder=60+i;group.add(mesh)})
 const origin=new T.Vector3(),target=new T.Vector3(),direction=new T.Vector3()
 const point=new T.Vector3(),axis=new T.Vector3(0,1,0),white=new T.Color(0xffffff)
 const color=new T.Color()
 const fade=(mesh:Three.Mesh<Three.BufferGeometry,Three.MeshBasicMaterial>,alpha:number,tint:number,size:number)=>{
   mesh.visible=alpha>.005
   mesh.material.opacity=alpha
   mesh.material.color.setHex(tint)
   mesh.scale.setScalar(size)
 }
 const ease=(t:number)=>1-(1-t)*(1-t)
 function pose(cue:FieldMoveCue|undefined,ally:Three.Vector3|undefined,foe:Three.Vector3|undefined,camera:Three.Camera,age:number,reduced:boolean){
   group.visible=!!cue&&!!ally&&!!foe&&age<fieldMoveSeconds
   if(!group.visible||!cue||!ally||!foe)return
   const actor=cue.side==='ally'?ally:foe,opponent=cue.side==='ally'?foe:ally
   origin.copy(actor);origin.y+=.52
   target.copy(cue.damaging?opponent:actor);target.y+=.52
   const tint=cue.kind==='heal'||cue.kind==='absorb'?0x71ff9f:elements[cue.element??'']??(cue.damaging?0xffa550:0x75dfff)
   const bright=color.setHex(tint).lerp(white,.62).getHex()
   const burst=cue.kind==='burst',travel=cue.damaging&&!reduced
   const shoot=Math.min(1,age/.235),hit=age>=.18||!travel
   point.copy(origin).lerp(target,ease(shoot));point.y+=Math.sin(Math.PI*shoot)*.24
   direction.copy(target).sub(origin);direction.y+=.06;direction.normalize()
   trace.position.copy(point).addScaledVector(direction,-.13)
   trace.quaternion.setFromUnitVectors(axis,direction)
   fade(trace,travel&&shoot<1?.65:0,tint,.08)
   trace.scale.y=.22
   orb.position.copy(point)
   fade(orb,travel&&shoot<1?.96:0,bright,burst?.16:.105)
   const amount=reduced?.33:Math.max(0,Math.min(1,(age-(travel?.18:0))/(travel?.49:fieldMoveSeconds)))
   const hasMarks=!!cue.marks?.length
   const alpha=hit?(reduced?.8:Math.pow(1-amount,.9))*(hasMarks?.45:1):0
   ring.position.copy(target)
   ring.quaternion.copy(camera.quaternion)
   fade(ring,alpha*.92,tint,(burst?.45:.32)+amount*.49)
   if(!cue.damaging&&cue.kind==='guard'){ring.scale.x*=.72;ring.scale.y*=1.2}
   halo.position.copy(target);halo.position.y+=.012
   halo.quaternion.copy(camera.quaternion)
   fade(halo,alpha*.56,bright,(burst?.34:.24)+amount*.48)
   for(let i=0;i<stars.length;i++){
     const angle=i*Math.PI*.25+(reduced?0:amount*.24),radius=(burst?.44:.34)+ease(amount)*.44
     const sign=i%2?1:-1
     stars[i].position.copy(target)
     stars[i].position.x+=Math.cos(angle)*radius
     stars[i].position.y+=Math.sin(angle)*radius+(cue.kind==='heal'&&!reduced?amount*.32:0)
     stars[i].position.z+=sign*.12
     stars[i].rotation.set(0,angle,reduced?0:amount*2)
     fade(stars[i],alpha*.9,i%2?tint:bright,(burst?.076:.052)*(1-amount*.62))
   }
   for(let i=0;i<markPlanes.length;i++){
    const mesh=markPlanes[i], mark=cue.marks?.[i]
    if(!mark){mesh.visible=false;continue}
    stamp(mesh,mark.kind,i)
    if(!mesh.material.map){mesh.visible=false;continue}
    // Hold the cue on the affected creature through cut-ins and landscape lens shifts.
    const isTarget=mark.anchor==='target'
    const earlier=cue.marks!.slice(0,i).filter(m=>(m.anchor==='target')===isTarget).length
    const buoyant=['restore','cleanse','burn','poison','bloom','drain','spirit'].includes(mark.kind)
    const p=reduced?.35:Math.max(0,Math.min(1,(age-(isTarget&&travel?.13:.03))/.54))
    const visible=reduced?.83:Math.min(1,p*7)*(1-Math.max(0,(p-.68)/.32))
    const right=isTarget?cue.side==='ally':cue.side!=='ally'
    mesh.position.copy(isTarget?opponent:actor)
    mesh.position.x+=(right?1:-1)*earlier*.18
    mesh.position.y+=.70+earlier*.24+(buoyant&&!reduced?p*.13:0)
    mesh.position.z+=.19
    mesh.quaternion.copy(camera.quaternion)
    fade(mesh,visible,0xffffff,reduced?.55:(.45+.20*Math.sin(Math.PI*p))*(earlier?.82:1))
   }
 }
 return pose
}
