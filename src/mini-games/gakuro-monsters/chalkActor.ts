import * as T from 'three'
import {assetUrl} from '../../utils/assetPaths'
import type {Motion} from './monsterModels'

// Each instance owns its rig, texture and playback state. No global caches:
// leaving a stage or switching the party must also release the bone texture.
export function chalkActor(id:'sledbug'|'fanfoot'|'twinfin'|'layerbee'|'pendhorn'|'tiltguard'|'caddis'|'weaver'|'rootlet'|'reedveil'|'gremlin'|'hornet'|'goldfish'|'stray'|'crow'|'chalk'|'golem'|'oak'|'schoolwyrm', loaded:()=>void, fail:()=>void) {
  const mature=id!=='sledbug'&&id!=='twinfin'&&id!=='pendhorn'&&id!=='chalk'&&id!=='caddis'&&id!=='rootlet'
  const parent=new T.Group(), source=new T.Group(), target=new T.Group()
  parent.add(source,target)
  if(id==='schoolwyrm')parent.userData.schoolHall=true
  if(id==='crow')parent.userData.schoolBird=true
  // Rounded bind-pose bounds with clearance for the turning wings and leaf crests.
  const size=id==='sledbug'?new T.Vector3(2.91,1.7,2.39):
    id==='fanfoot'?new T.Vector3(3.08,1.7,2.58):
    id==='twinfin'?new T.Vector3(2.53,1.03,.59):
    id==='layerbee'?new T.Vector3(2.75,2.14,.71):
    id==='pendhorn'?new T.Vector3(1.86,2.03,.65):
    id==='tiltguard'?new T.Vector3(2.43,1.39,1.46):
    id==='caddis'?new T.Vector3(1.23,1.14,2.66):
    id==='weaver'?new T.Vector3(1.81,2.41,2.27):
    id==='rootlet'?new T.Vector3(1,1.79,.78):
    id==='reedveil'?new T.Vector3(2.64,2.47,.93):
    id==='gremlin'?new T.Vector3(1.504,1.78,.923):id==='goldfish'?new T.Vector3(1.58,1.51,2.031):id==='hornet'?new T.Vector3(2.63,2.11,1.116):id==='crow'?new T.Vector3(2.94,1.855,1.85):id==='stray'?new T.Vector3(.857,1.79,2.14):id==='schoolwyrm'?new T.Vector3(1.63,2.57,4.65):id==='oak'?new T.Vector3(2.49,3.34,2.688):mature?new T.Vector3(1.85,1.66,.86):new T.Vector3(.98,1.39,.96)
  const spinWidth=Math.hypot(size.x,size.z)
  let disposed=false
  let mixer:T.AnimationMixer|undefined, scene:T.Group|undefined, active:T.AnimationAction|undefined
  const actions=new Map<string,T.AnimationAction>()
  function retire(){
    if(!scene)return
    mixer?.stopAllAction()
    mixer?.uncacheRoot(scene)
    actions.clear()
    const bones=new Set<T.Skeleton>()
    scene.traverse(mesh=>{
      if(mesh instanceof T.SkinnedMesh)bones.add(mesh.skeleton)
      if(mesh instanceof T.Mesh) {
        mesh.geometry.dispose()
        for(const mat of [mesh.material].flat()){
          if(mat.map){mat.map.dispose();mat.map.image?.close?.()}
          mat.dispose()
        }
      }
    })
    bones.forEach(b=>b.dispose())
    scene.removeFromParent()
    scene=undefined
    mixer=undefined
  }
  parent.userData.releaseChalk=()=>{
    disposed=true
    if(!scene)loaded()
    retire()
  }
  void import('three/addons/loaders/GLTFLoader.js').then(async({GLTFLoader})=>{
    if(disposed)return
    const result=await new GLTFLoader().loadAsync(assetUrl('models/gakuro-monsters/'+id+'.glb'))
    scene=result.scene
    if(disposed){retire();return}
    const cast=scene.getObjectByName('FX_Action'), hit=scene.getObjectByName('FX_Hit')
    if(!cast||!hit||!result.animations.some(a=>a.name==='idle'))throw Error('Invalid creature rig')
    cast.add(source)
    hit.add(target)
    // The character is small and intentionally animated outside its bind box.
    scene.traverse(obj=>{if(obj instanceof T.SkinnedMesh)obj.frustumCulled=false})
    parent.add(scene)
    mixer=new T.AnimationMixer(scene)
    for(const clip of result.animations)actions.set(clip.name,mixer.clipAction(clip))
    loaded()
  }).catch(()=>{retire();if(!disposed)fail()})

  function pose(t:number,motion:Motion,p:number) {
    if(!mixer)return
    const frame=parent.userData.studyFrame
    const key=frame!==undefined?'study':p>=1?'idle':motion
    const next=actions.get(key)??actions.get('idle')!
    if(active!==next){
      active?.stop()
      active=next.reset().play()
      active.paused=true
    }
    // Driven by the shared stage clock, including the reduced-motion t=0 case.
    const duration=active.getClip().duration
    active.time=key==='study'?duration*frame/4:key==='idle'?(t%duration):duration*p
    mixer.update(0)
  }
  return {parent,pose,size,spinWidth,awaken:(_visible:boolean)=>{},coilBody:true,
    mature,source,target,color:id==='sledbug'?'#ffc144':id==='fanfoot'?'#63daca':
      id==='twinfin'?'#ff8e93':id==='layerbee'?'#e472a3':
      id==='pendhorn'?'#92e9e3':id==='tiltguard'?'#ec975b':id==='caddis'?'#ffcd82':id==='weaver'?'#67efe2':
      id==='rootlet'?'#d9ed63':id==='reedveil'?'#57dcad':id==='gremlin'?'#66cc66':id==='hornet'?'#ffcc00':id==='goldfish'?'#ff7733':id==='stray'?'#cb8148':id==='crow'?'#e0b000':id==='schoolwyrm'?'#81d7ff':id==='oak'?'#ffbf29':mature?'#4dffc3':'#b4fff1'}
}
