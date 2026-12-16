import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { assetUrl } from '../../utils/assetPaths'
import { HERO_ID } from './MonsterHero'

/** A private rig for the net scene. No second canvas, clock or copy of the GLB.
 * Angle in radians from +X. Return the actual grip in the enclosing stage. */
export async function loadFieldSenior() {
  const { scene: root } = await new GLTFLoader().loadAsync(assetUrl(`models/gakuro-monsters/${HERO_ID}.glb`))
  function dispose() {
    root.removeFromParent()
    const skeletons=new Set<T.Skeleton>(), materials=new Set<T.Material>()
    root.traverse(node=>{
      if (node instanceof T.Mesh) {
        node.geometry.dispose()
        for (const m of [node.material].flat()) materials.add(m)
        if (node instanceof T.SkinnedMesh) skeletons.add(node.skeleton)
      }
    })
    materials.forEach(m=>m.dispose())
    skeletons.forEach(s=>s.dispose())
  }
  function joint(name:string) {
    const node=root.getObjectByName(name)
    if (!(node instanceof T.Bone)) { dispose(); throw Error('Missing field joint: '+name) }
    return node
  }
  const upper=joint('UpperR'), fore=joint('ForeR'), palm=joint('HandR'), grip=joint('NetGrip')
  const head=joint('Head'), tail=joint('Tail'), back=joint('Back'), ears=joint('Ears')
  const neutral=[upper,fore,palm,head,tail,back,ears].map(b=>({b,q:b.quaternion.clone()}))
  const scale=1.6/(1.69544-.007)
  root.scale.setScalar(scale)
  root.position.set(-.43,-1-.007*scale,-.255)
  root.rotation.y=1.17
  // A planted, right-foot-forward stance; the left arm still supports the rabbit.
  for (const sign of [-1,1]) {
    const side=sign>0?'L':'R'
    joint('Thigh'+side).rotateX(.16*sign)
    joint('Foot'+side).rotateX(-.16*sign)
  }
  const v=new T.Vector3(), origin=new T.Vector3(), dir=new T.Vector3()
  const parent=new T.Quaternion(), turn=new T.Quaternion(), stage=new T.Quaternion()
  function point(b:T.Bone,end:T.Bone,rad:number,z:number) {
    const start=b.getWorldPosition(origin)
    end.getWorldPosition(v).sub(start).normalize()
    dir.set(Math.cos(rad),Math.sin(rad),z).normalize().applyQuaternion(stage)
    turn.setFromUnitVectors(v,dir)
    b.parent!.getWorldQuaternion(parent)
    turn.multiply(parent).premultiply(parent.invert())
    b.quaternion.premultiply(turn)
  }
  function pose(angle:number,still:boolean) {
    const a=T.MathUtils.clamp(angle,-.95,1.40)
    for (const {b,q} of neutral) b.quaternion.copy(q)
    if (root.parent) root.parent.getWorldQuaternion(stage)
    else stage.identity()
    back.rotateX(.081-.055*a)
    head.rotateX(.135-.24*a)
    head.rotateY(.145)
    if (!still) { tail.rotateX(-.12*a); ears.rotateZ(.07*a) }
    point(upper,fore,-.89+.49*a,.43)
    point(fore,palm,.04+.68*a,.04)
    point(palm,grip,.04+.74*a,-.04)
    return root.parent ? root.parent.worldToLocal(grip.getWorldPosition(new T.Vector3())) : grip.getWorldPosition(new T.Vector3())
  }
  return {root,pose,dispose}
}
