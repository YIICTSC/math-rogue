import * as T from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Static photo poses on the studio's own instance of the senior. The GLB's
 * palm grips the net, so swap the curled silhouette for a splayed waving
 * hand. It shares the wrist pivot; one reusable mesh, no external textures. */
function openHand() {
  const parts:T.BufferGeometry[] = []
  function shape(x:number,y:number,z:number,w:number,h:number,d:number,angle=0) {
    parts.push(new T.SphereGeometry(1,9,6).scale(w,h,d).rotateZ(angle).translate(x,y,z))
  }
  shape(0,.043,0,.045,.057,.026)
  shape(0,.008,0,.028,.036,.025)
  shape(.045,.057,.008,.016,.042,.015,-.78)
  shape(.03,.108,.001,.012,.044,.013,-.18)
  shape(.008,.115,0,.012,.048,.013,-.04)
  shape(-.015,.111,.001,.011,.045,.012,.09)
  shape(-.038,.097,.004,.010,.034,.011,.26)
  const surface=mergeGeometries(parts)
  parts.forEach(part=>part.dispose())
  const hand=new T.Mesh(surface,new T.MeshStandardMaterial({color:0xffd8bf,roughness:.83}))
  hand.name='SeniorWave'
  return hand
}

function bindSenior(root:T.Group) {
  function bone(name:string) {
    const b=root.getObjectByName(name)
    if (!(b instanceof T.Bone)) throw Error('Missing biology club joint: '+name)
    return b
  }
  const wrist=bone('HandR'), elbow=bone('ForeR'), shoulder=bone('UpperR')
  const head=bone('Head'), tail=bone('Tail'), ears=bone('Ears')
  const neutral=[wrist,elbow,shoulder,head,tail,ears].map(b=>({b,q:b.quaternion.clone()}))
  const expression=root.getObjectByName('SeniorExpression') as T.SkinnedMesh
  const smile=expression?.morphTargetDictionary?.Smile
  // Straighten the pose in model space, regardless of camera orbit or parent.
  const here=(b:T.Bone)=>root.worldToLocal(b.getWorldPosition(new T.Vector3()))
  function point(b:T.Bone,end:T.Bone,x:number,y:number,z:number) {
    const from=here(end).sub(here(b)).normalize()
    const turn=new T.Quaternion().setFromUnitVectors(from,new T.Vector3(x,y,z).normalize())
    const parent=b.parent!.getWorldQuaternion(new T.Quaternion())
    parent.premultiply(root.getWorldQuaternion(new T.Quaternion()).invert())
    b.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent))
  }
  let palm:T.Mesh|undefined
  return (pose:'stand'|'wave'|'study')=>{
    for (const {b,q} of neutral) b.quaternion.copy(q)
    if (palm) palm.visible=false
    wrist.scale.setScalar(1)
    const wave=pose==='wave', study=pose==='study'
    if (smile!==undefined && expression.morphTargetInfluences) expression.morphTargetInfluences[smile]=wave?1:study ? .22 : .61
    if (wave) {
      point(shoulder,elbow,-.17,-.08,.12)
      point(elbow,wrist,-.023,.208,.097)
      if (!palm) { palm=openHand(); root.add(palm) }
      palm.visible=true
      palm.position.copy(here(wrist))
      palm.rotation.set(.08,.13,.22)
      wrist.scale.setScalar(.08)
      head.rotateZ(.10)
      tail.rotateX(-.17)
      ears.rotateZ(-.09)
    } else {
      // Support the rabbit with both arms, or reach over and check its ear.
      if (study) {
        point(shoulder,elbow,-.065,-.164,.145)
        point(elbow,wrist,.169,.125,.096)
        point(wrist,bone('FingersR'),.043,.012,-.009)
        head.rotateX(.32)
        head.rotateY(.24)
        tail.rotateX(-.32)
        ears.rotateZ(-.18)
      } else {
        point(shoulder,elbow,-.051,-.202,.088)
        point(elbow,wrist,.174,-.038,.153)
        point(wrist,bone('FingersR'),.057,-.014,.021)
        head.rotateZ(-.038)
      }
    }
    // Quantized rest asset: sole y=.007, crown y=1.69544 metres.
    const scale=2/(1.69544-.007)
    root.scale.setScalar(scale)
    root.position.set(0,-.007*scale,0)
    root.updateMatrixWorld(true)
    return root
  }
}

const rigs=new WeakMap<T.Group,ReturnType<typeof bindSenior>>()
export function poseHero(gltf:GLTF,pose:'stand'|'wave'|'study'):T.Group {
  const root=gltf.scene
  let apply=rigs.get(root)
  if (!apply) { apply=bindSenior(root); rigs.set(root,apply) }
  return apply(pose)
}
