import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ProtagonistModel } from '../../three/protagonistModel'

/** Biology club field gear. The handle origin is the centre of the right palm. */
function buildNet() {
  const root = new T.Group()
  root.name = 'SeniorFieldNet'
  const pieces: T.BufferGeometry[] = []
  function part(geo: T.BufferGeometry, ink: number) {
    const rgb = new T.Color(ink)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(geo)
  }
  const teal = 0x14665d, pine = 0x104b44, brass = 0xf4ab3e
  function shaft(top: number, base: number, length: number, y: number, ink: number) {
    part(new T.CylinderGeometry(top,base,length,8).translate(0,y,0), ink)
  }
  shaft(.015,.023,.53,.188,0x99522c)
  shaft(.034,.033,.216,-.018,pine)
  shaft(.036,.032,.034,-.137,brass)
  shaft(.035,.035,.025,.097,brass)
  shaft(.048,.023,.092,.428,teal)
  shaft(.039,.039,.03,.404,brass)
  const radius = .222, centre = .672
  part(new T.TorusGeometry(radius,.021,6,28).translate(0,centre,0),teal)
  part(new T.TorusGeometry(radius-.021,.007,4,28).translate(0,centre,.008),brass)
  // Pin the club's paired leaves at the ferrule; the warm bead marks the seam.
  for (const sign of [-1,1]) {
    part(new T.SphereGeometry(1,8,5).scale(.027,.064,.014)
      .rotateZ(-sign*.98).translate(sign*.055,.468,.04),sign<0?0x72b440:0x529543)
  }
  part(new T.SphereGeometry(.035,8,5).translate(0,.453,.051),brass)
  const frame = mergeGeometries(pieces)
  pieces.forEach(g=>g.dispose())
  const wood = new T.MeshStandardMaterial({vertexColors:true, roughness:.72})
  root.add(new T.Mesh(frame,wood))

  // A real open lattice, not a painted disc. Both helices meet at the knot.
  const thread: number[] = []
  const strands = 10, rows = 7
  function stitch(angle: number, depth: number) {
    const r = (radius-.013) * Math.sqrt(1-depth*depth)
    thread.push(Math.cos(angle)*r-.092*depth*depth, Math.sin(angle)*r-.16*depth*depth, -.31*depth)
  }
  for (const sign of [-1,1]) for (let s=0; s<strands; s++) for (let i=0; i<rows; i++) {
    for (const j of [i,i+1]) stitch((2*s+sign*j)*Math.PI/strands, j/rows)
  }
  const lace = new T.BufferGeometry()
  lace.setAttribute('position',new T.Float32BufferAttribute(thread,3))
  const cotton = new T.LineBasicMaterial({color:0x357b79, transparent:true, opacity:.67, depthWrite:false})
  const bag = new T.LineSegments(lace,cotton)
  bag.position.y = centre
  root.add(bag)
  return {root, bag, dispose() {
    root.removeFromParent()
    frame.dispose(); wood.dispose(); lace.dispose(); cotton.dispose()
  }}
}

/** Only the per-instance cloned caretaker mesh has these authored face parts.
 * Read bind-space coordinates rather than assuming the GLB isn't quantized.
 * Unknown geometry or authored morphs keep their original expression. */
function prepareExpression(root: T.Object3D) {
  const mesh = root.getObjectByName('HeroMesh')
  if (!(mesh instanceof T.SkinnedMesh)) return
  const {geometry, skeleton} = mesh
  const {position, skinIndex, color} = geometry.attributes
  const head = skeleton.bones.findIndex(b => b.name === 'head')
  if (head < 0 || !skinIndex || !color || geometry.morphAttributes.position) return
  const bind = skeleton.boneInverses[head].clone().multiply(mesh.bindMatrix)
  const inverse = bind.clone().invert()
  const point = new T.Vector3(), tint = new T.Color()
  const blink = new T.Float32BufferAttribute(new Float32Array(position.count*3),3)
  let eyeCount = 0
  for (let i=0; i<position.count; i++) {
    if (skinIndex.getX(i)!==head) continue
    point.fromBufferAttribute(position,i).applyMatrix4(bind)
    const ink = tint.fromBufferAttribute(color,i).getHex()
    const x = Math.abs(point.x)
    if (ink===0xa16e63 && x<.035 && point.z>.2 && point.y<.15) {
      // Lift the mouth corners without adding an overlay or changing the palette.
      point.x *= 1.35
      point.y += .015 * (x/.0285)**2 - .006
      point.applyMatrix4(inverse)
      position.setXYZ(i,point.x,point.y,point.z)
    } else if (x>.05 && x<.16 && point.y>.19 && point.y<.29 && point.z>.2 &&
               (ink===0x35323b || ink===0x7d6d51 || ink===0xfff5df)) {
      point.y = .23 + (point.y-.24)*.11 - .011*((x-.114)/.034)**2
      if (ink!==0x35323b) point.z -= .055
      point.applyMatrix4(inverse)
      blink.setXYZ(i,point.x-position.getX(i),point.y-position.getY(i),point.z-position.getZ(i))
      eyeCount++
    }
  }
  if (!eyeCount) return
  position.needsUpdate = true
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [blink]
  mesh.updateMorphTargets()
  return mesh.morphTargetInfluences
}

export function equipSenior(model: ProtagonistModel) {
  const arm = model.root.getObjectByName('forearmR')
  if (!arm) return
  const expression = prepareExpression(model.root)
  const net = buildNet()
  model.root.add(net.root)
  return {
    pose(t: number, still: boolean) {
      const greet = still ? .55 : Math.sin(Math.PI*Math.min(t/1.55,1))**2
      const breath = still ? 0 : Math.sin(t*2.1)
      // Left arm cradles the original rabbit. Keep it level and tip the net forward.
      model.pose('upper_arm.R',-.18,.18)
      model.pose('forearm.R',-1.04-.32*greet+breath*.045,.12)
      model.pose('head',.08*greet,-.045-.045*greet,-.09+.11*greet+.036*breath)
      if (expression) {
        const distance = Math.abs((t+2.3)%4.15-3.35)
        expression[0] = still ? 0 : 1-T.MathUtils.smoothstep(distance,.036,.125)
      }
      const grip = net.root.position.set(0,.24,-.014)
      model.root.worldToLocal(arm.localToWorld(grip))
      net.root.rotation.set(.18+.06*greet, .25, .46-.14*greet+.018*breath)
      net.bag.rotation.x = .08 + (still ? 0 : .095*Math.sin(t*2.1-.62))
    },
    dispose: net.dispose,
  }
}
