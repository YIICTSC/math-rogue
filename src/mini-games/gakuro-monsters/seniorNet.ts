import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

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

/** Standalone asset for partner selection. The rest of the game keeps the
 * original senior, rig, sprites and shared material/animation cache. */
export async function loadSenior(url: string) {
  const {scene: root, animations} = await new GLTFLoader().loadAsync(url)
  const materials = new Set<T.Material>()
  const skins = new Set<T.Skeleton>()
  root.traverse(node => {
    if (node instanceof T.Mesh) {
      for (const m of [node.material].flat()) materials.add(m)
      if (node instanceof T.SkinnedMesh) skins.add(node.skeleton)
    }
  })
  function release() {
    root.traverse(node=>{ if (node instanceof T.Mesh) node.geometry.dispose() })
    skins.forEach(s=>s.dispose())
    materials.forEach(m=>m.dispose())
    root.removeFromParent()
  }
  const hand = root.getObjectByName('NetGrip')
  const face = root.getObjectByName('SeniorExpression')
  const idle = animations.find(clip=>clip.name==='FieldReady')
  if (!hand || !idle || !(face instanceof T.SkinnedMesh)) {
    release()
    throw new Error('Incomplete biology club rig')
  }
  const mixer = new T.AnimationMixer(root)
  mixer.clipAction(idle).play()
  const expression = face.morphTargetInfluences
  const blink = face.morphTargetDictionary?.Blink, smile = face.morphTargetDictionary?.Smile
  const net = buildNet()
  root.add(net.root)
  net.root.scale.setScalar(.79)
  return {
    root,
    pose(t: number, still: boolean) {
      const greet = still ? .55 : Math.sin(Math.PI*Math.min(t/1.55,1))**2
      mixer.setTime(still ? .35 : t)
      if (expression && blink!==undefined && smile!==undefined) {
        const distance = Math.abs((t+2.3)%4.15-3.35)
        expression[blink] = still ? 0 : 1-T.MathUtils.smoothstep(distance,.036,.125)
        expression[smile] = .27+.68*greet
      }
      root.worldToLocal(hand.getWorldPosition(net.root.position))
      net.root.rotation.set(.07+.05*greet,.34,.39-.15*greet+.018*Math.sin(t*1.7))
      net.bag.rotation.x = .08 + (still ? 0 : .095*Math.sin(t*2.1-.62))
    },
    dispose() {
      mixer.stopAllAction()
      mixer.uncacheRoot(root)
      net.dispose()
      release()
    },
  }
}
