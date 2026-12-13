import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { assetUrl } from '../../utils/assetPaths'
import { HERO_ID } from './MonsterHero'

const ease=(n:number)=>{const x=T.MathUtils.clamp(n,0,1);return x*x*(3-2*x)}
const scale=1.6/(1.69544-.007)
const pitch=new T.Vector3(1,0,0)

/** The caller supplies distance, not elapsed time. +Z faces forward;
 * a full cycle covers two tiles. All transforms below root stay local. */
export async function loadForestSenior(){
  const {scene}=await new GLTFLoader().loadAsync(assetUrl(`models/gakuro-monsters/${HERO_ID}.glb`))
  const root=new T.Group()
  root.add(scene)
  scene.scale.setScalar(scale)
  scene.position.y=-.007*scale
  function dispose(){
    root.removeFromParent()
    const skeletons=new Set<T.Skeleton>(),materials=new Set<T.Material>()
    scene.traverse(o=>{
      if(o instanceof T.Mesh){
        o.geometry.dispose()
        for(const m of [o.material].flat())materials.add(m)
        if(o instanceof T.SkinnedMesh)skeletons.add(o.skeleton)
      }
    })
    materials.forEach(m=>m.dispose())
    skeletons.forEach(s=>s.dispose())
    root.clear()
  }
  function joint(name:string){
    const b=scene.getObjectByName(name)
    if(!(b instanceof T.Bone)){dispose();throw Error('Missing forest joint: '+name)}
    return b
  }
  const hips=joint('Pelvis'),back=joint('Back'),head=joint('Head'),hair=joint('Tail')
  const arm=joint('UpperR'),ears=joint('Ears'),bag=joint('Bag')
  const neutral=[back,head,hair,arm,ears,bag].map(b=>({b,q:b.quaternion.clone()}))
  const turn=new T.Quaternion(),inv=new T.Quaternion()
  const legs=['L','R'].map(side=>{
    const thigh=joint('Thigh'+side),shin=joint('Shin'+side),foot=joint('Foot'+side)
    const a=thigh.quaternion.clone(),b=a.clone().multiply(shin.quaternion),c=b.clone().multiply(foot.quaternion)
    const upper=shin.position.clone().applyQuaternion(a),lower=foot.position.clone().applyQuaternion(b)
    const l1=Math.hypot(upper.y,upper.z),l2=Math.hypot(lower.y,lower.z)
    const rest1=Math.atan2(upper.z,-upper.y),rest2=Math.atan2(lower.z,-lower.y)
    function reset(){
      thigh.quaternion.copy(a)
      shin.quaternion.copy(a).invert().multiply(b)
      foot.quaternion.copy(b).invert().multiply(c)
    }
    function stride(u:number,run:boolean){
      // One planted tile followed by one swing. The shoe rolls from
      // the heel to the toe; compensate for that pivot in both axes.
      const t=Math.max(0,u-1)
      const angle=u<1 ? 1.05*ease((u-.68)/.32)-.58*ease((.29-u)/.29) : 1.05-1.63*ease(t)
      const sole=angle>0?.150:-.066,cs=Math.cos(angle),sn=Math.sin(angle)
      const lift=(run?.218:.116)*Math.sin(Math.PI*t)**2
      const ankle=.007+.089*cs+sole*sn+lift
      const travel=u<1?.445-u:t-.555-.25*Math.sin(2*Math.PI*t)
      const z=travel/scale-.007+.089*sn+sole*(1-cs)
      const y=Math.min(hips.position.y+thigh.position.y-ankle,Math.sqrt(Math.max(0,(l1+l2-.001)**2-z*z)))
      // Solve the two segments in the sagittal plane while preserving
      // the original lateral offsets and the artist's foot orientation.
      const r=Math.hypot(z,y),aim=Math.atan2(z,y)
      const bend=Math.acos(T.MathUtils.clamp((l1*l1+r*r-l2*l2)/(2*l1*r),-1,1))
      const knee=Math.asin(T.MathUtils.clamp(l1*Math.sin(bend)/l2,-1,1))
      thigh.quaternion.setFromAxisAngle(pitch,rest1-aim-bend).multiply(a)
      inv.copy(thigh.quaternion).invert()
      turn.setFromAxisAngle(pitch,rest2-aim+knee).multiply(b)
      shin.quaternion.copy(inv).multiply(turn)
      foot.quaternion.copy(turn).invert().multiply(turn.setFromAxisAngle(pitch,angle)).multiply(c)
    }
    return {reset,stride}
  })
  function pose(phase:number,motion:'idle'|'walk'|'run'){
    for(const {b,q} of neutral)b.quaternion.copy(q)
    hips.position.set(0,.77,0)
    if(motion==='idle'||!Number.isFinite(phase)){for(const leg of legs)leg.reset();return}
    const run=motion==='run',cycle=phase-Math.floor(phase),step=(cycle*2+.5)%2
    const sway=Math.sin(cycle*2*Math.PI),dip=Math.cos(Math.PI*(step+.042))**2
    hips.position.y-=.013+.098*dip
    legs[0].stride(step,run)
    legs[1].stride((step+1)%2,run)
    back.rotateX(run?.145:.068).rotateY((run?.12:.08)*sway)
    head.rotateX(run?-.085:-.04).rotateY(-.05*sway)
    // The left hand keeps cradling the rabbit.
    arm.rotateX((run?.51:.32)*sway)
    hair.rotateX((run?.16:.08)*dip).rotateZ(.11*sway)
    ears.rotateX(-.07*dip)
    bag.rotateZ(.065*sway)
  }
  return {root,pose,dispose}
}
