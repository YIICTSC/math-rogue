import type * as Three from 'three'
import {assetUrl} from '../../utils/assetPaths'
import type {FieldNpcActor} from './fieldNpcCast'

type Engine=typeof Three
const uniforms={
 school:[0x246362,0x8fddd1],forest:[0x426846,0xa9d49a],water:[0x286895,0x88d3e5],
 mine:[0x865941,0xe4a46f],city:[0x61528f,0xceadfa],volcano:[0x964546,0xffb071],
 snow:[0x5d7b9e,0xcbe9ff],stars:[0x454c89,0xacaaf3],dragon:[0x644987,0xe4abed],
} as const

function release(root:Three.Object3D){
 const materials=new Set<Three.Material>(),geos=new Set<Three.BufferGeometry>(),textures=new Set<Three.Texture>()
 root.traverse(object=>{
  const mesh=object as Three.Mesh
  if(!mesh.isMesh)return
  geos.add(mesh.geometry);[mesh.material].flat().forEach(m=>materials.add(m))
 })
 materials.forEach(m=>{
  for(const value of Object.values(m))if(value&&typeof value==='object'&&'isTexture' in value&&value.isTexture)textures.add(value as Three.Texture)
  m.dispose()
 })
 geos.forEach(g=>g.dispose());textures.forEach(t=>t.dispose())
}

// Named students use their actual published GLB. Unnamed uniforms have a
// lightweight procedural double, also used momentarily if an asset is loading.
function uniform(T:Engine,a:FieldNpcActor){
 const figure=new T.Group(),[base,accent]=uniforms[a.region]
 const captain=a.role==='captain',rival=a.role==='rival'
 const dye=captain?base:new T.Color(base).lerp(new T.Color(0xffeadb),.19)
 const jacket=new T.MeshStandardMaterial({color:dye,roughness:.87}),dark=new T.MeshStandardMaterial({color:0x243047,roughness:.88})
 const trim=new T.MeshStandardMaterial({color:accent,roughness:.62}),cream=new T.MeshStandardMaterial({color:0xf4e6d7,roughness:.83})
 const skin=new T.MeshStandardMaterial({color:captain?0xe8b292:0xedbea0,roughness:.81})
 const hair=new T.MeshStandardMaterial({color:rival?0x42323d:0x333245,roughness:.92})
 const oval=(mat:Three.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  const part=new T.Mesh(new T.SphereGeometry(1,8,6),mat);part.scale.set(w,h,d);part.position.set(x,y,z);figure.add(part);return part
 }
 const round=(mat:Three.Material,x:number,y:number,z:number,r:number,length:number)=>{
  const part=new T.Mesh(new T.CapsuleGeometry(r,length,4,8),mat);part.position.set(x,y,z);figure.add(part);return part
 }
 round(jacket,0,.61,0,.151,.24).scale.set(1,1,.77)
 oval(dark,0,.38,0,.143,.085,.111)
 oval(skin,0,1.005,0,.145,.161,.133)
 oval(hair,-.005,1.1,-.022,.153,.105,.145)
 oval(hair,-.079,1.056,.084,.07,.047,.061).rotation.z=.35
 oval(skin,0,.839,.0,.055,.066,.053)
 oval(cream,0,.752,.105,.062,.082,.025)
 oval(trim,.007,.714,.125,.025,.062,.024)
 for(const side of [-1,1]){
  round(dark,side*.083,.221,0,.055,.23)
  oval(dark,side*.085,.046,.045,.067,.041,.107)
  round(jacket,side*.175,.615,.008,.05,.21).rotation.z=-side*.11
  oval(skin,side*.197,.458,.021,.048,.058,.041)
  oval(dark,side*.046,1.013,.125,.014,.021,.008)
 }
 oval(skin,0,.987,.135,.024,.019,.025)
 oval(trim,.091,.718,.103,.031,.029,.016)
 if(captain)oval(trim,-.035,1.12,.078,.108,.021,.053)
 return figure
}

export function installFieldNpcVisuals(T:Engine,scene:Three.Scene,position:(x:number,y:number)=>[number,number,number]){
 const actors=new Map<string,{root:Three.Group;body:Three.Object3D;asset:string|undefined}>()
 let disposed=false
 function remove(id:string){
  const entry=actors.get(id)
  if(!entry)return
  actors.delete(id);entry.root.removeFromParent();release(entry.root)
 }
 function add(actor:FieldNpcActor,wake:()=>void){
  const root=new T.Group(),body=uniform(T,actor)
  root.name='field-person:'+actor.id
  root.add(body);scene.add(root)
  const entry={root,body,asset:undefined as string|undefined}
  actors.set(actor.id,entry)
  if(actor.model)void import('three/addons/loaders/GLTFLoader.js').then(async({GLTFLoader})=>{
   if(disposed||actors.get(actor.id)!==entry)return
   const {scene:model}=await new GLTFLoader().loadAsync(assetUrl('models/gakuro-monsters/'+actor.model+'.glb'))
   if(disposed||actors.get(actor.id)!==entry){release(model);return}
   model.updateMatrixWorld(true)
   const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
   if(!Number.isFinite(size.y)||size.y<.01){release(model);return}
   const k=(actor.role==='captain'?1.40:1.27)/size.y
   model.scale.multiplyScalar(k)
   model.position.add(new T.Vector3(-center.x*k,-box.min.y*k,-center.z*k))
   entry.body.removeFromParent();release(entry.body)
   root.add(model);entry.body=model;entry.asset=actor.model
   wake()
  }).catch(()=>{/* The uniform remains usable without a network asset. */})
  return entry
 }
 return {
  sync(cast:readonly FieldNpcActor[],x:number,y:number,wake:()=>void,battle:boolean){
   if(disposed)return
   const valid=new Set(cast.map(a=>a.id))
   for(const id of actors.keys())if(!valid.has(id as FieldNpcActor['id']))remove(id)
   for(const actor of cast){
    const e=actors.get(actor.id)??add(actor,wake)
    const px=actor.x+(actor.offsetX??0),py=actor.y+(actor.offsetY??0)
    e.root.position.set(...position(px,py))
    const distance=Math.hypot(x-px,y-py)
    e.root.rotation.y=distance>.02&&distance<=3.2?Math.atan2(x-px,y-py):actor.role==='rival'?.31:0
    e.root.visible=!battle
   }
  },
  state(){return [...actors].map(([id,e])=>id+':'+(e.asset??'uniform')).join(',')},
  dispose(){disposed=true;for(const id of actors.keys())remove(id)},
 }
}
