import { useEffect, useRef } from 'react'
import type * as Three from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { assetUrl } from '../../utils/assetPaths'
import { HERO_ID } from './MonsterHero'

type Photo = {
  companion?: 'gremlin' | 'hornet' | 'goldfish' | 'stray' | 'crow' | 'chalk' | 'golem' | 'schoolwyrm'
  pose: 'stand' | 'wave' | 'study'
  angle: 'front' | 'side' | 'back' | 'three'
  framing: 'full' | 'close'
}
type Props = Photo & { lowPower: boolean; onFrame: (dataUrl: string | null) => void }
const yaw = { front: 0, side: -Math.PI/2, back: Math.PI, three: -Math.PI/5 }

function release(objects: Iterable<Three.Object3D>) {
  // Rig and accessories may share a skeleton, atlas or geometry.
  const resources = new Set<{dispose():void}>()
  const images = new Set<{close?():void}>()
  for (const root of objects) root.traverse(o => {
    const mesh = o as Three.SkinnedMesh
    if (!mesh.isMesh) return
    if (mesh.skeleton) resources.add(mesh.skeleton)
    resources.add(mesh.geometry)
    for (const material of [mesh.material].flat()) {
      resources.add(material)
      for (const t of Object.values(material)) {
        if (t?.isTexture) {
          resources.add(t)
          if (t.image) images.add(t.image)
        }
      }
    }
  })
  resources.forEach(r => r.dispose())
  images.forEach(i => i.close?.())
}

// One unmounted WebGL surface for a sitting. Nothing is animated between
// exposures. The caller composites the same transparent image it displays.
function openStudio() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {alpha: true, antialias: true, powerPreference:'low-power'})
  if (!context) return null
  let closed = false
  const models = new Map<string, Promise<GLTF>>()
  const owned = new Set<Three.Object3D>()
  let renderer: Three.WebGLRenderer | undefined
  let floor: Three.Mesh | undefined
  const modules = Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js'), import('./photoHero')])

  function load(id: string) {
    const model = models.get(id)
    if (model) return model
    const result = modules.then(async ([, {GLTFLoader}]) => {
      if (closed) throw Error('Studio closed')
      const gltf = await new GLTFLoader().loadAsync(assetUrl('models/gakuro-monsters/'+id+'.glb'))
      if (closed) {
        release([gltf.scene])
        throw Error('Studio closed')
      }
      owned.add(gltf.scene)
      return gltf
    })
    models.set(id, result)
    result.catch(() => models.delete(id))
    return result
  }

  async function shoot(photo: Photo, cancelled: () => boolean) {
    const [[T, , {poseHero}], hero, friend] = await Promise.all([
      modules, load(HERO_ID), photo.companion ? load(photo.companion) : undefined,
    ])
    if (closed || cancelled() || !context || context.isContextLost()) return null
    if (!renderer) {
      renderer = new T.WebGLRenderer({canvas,context,alpha:true})
      renderer.setClearColor(0,0)
      renderer.setSize(960,640,false)
    }
    const scene = new T.Scene()
    const key = new T.DirectionalLight(0xfff3d6,2.0)
    const rim = new T.DirectionalLight(0xbcefff,2.4)
    key.position.set(-3,5,4)
    rim.position.set(3,3,-4)
    scene.add(key,rim,new T.HemisphereLight(0xfff9ed,0xffdfd1,1.8))
    const close = photo.framing === 'close'

    // Rotate both subjects around their own local vertical axis. Orbiting
    // them as a pair would hide one directly behind the other in profile.
    function subject(root: Three.Group, scale: number) {
      const slot = new T.Group()
      slot.add(root)
      slot.rotation.y = yaw[photo.angle]
      slot.scale.setScalar(scale)
      scene.add(slot)
      slot.updateMatrixWorld(true)
      // Do not count the hidden waving palm when returning to stand/study.
      const box = new T.Box3(), vertex = new T.Vector3()
      slot.traverseVisible(o => {
        const mesh = o as Three.Mesh
        if (!mesh.isMesh) return
        mesh.frustumCulled = false
        const count = mesh.geometry.getAttribute('position').count
        for (let i=0; i<count; i++) {
          mesh.getVertexPosition(i,vertex)
          box.expandByPoint(vertex.applyMatrix4(mesh.matrixWorld))
        }
      })
      if (box.isEmpty()) throw Error('Missing subject')
      return { slot, box }
    }
    // Soft contact marks are part of the transparent portrait, not the
    // swappable backdrop. Share one vertex-alpha disk across both figures.
    function footprint(x: number, width: number, strength: number) {
      if (close) return
      if (!floor) {
        const circle = new T.CircleGeometry(1,36)
        const rgba = new Float32Array(circle.getAttribute('position').count*4)
        rgba[3] = .34
        circle.setAttribute('color',new T.BufferAttribute(rgba,4))
        floor = new T.Mesh(circle,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
        owned.add(floor)
      }
      const disk = floor.clone()
      disk.position.set(x,-.003,-1.9)
      disk.scale.set(width,.082,1)
      // Hovering subjects cast a smaller, shallower shadow.
      disk.scale.y *= strength
      scene.add(disk)
    }
    const person = poseHero(hero,photo.pose)
    const senior = subject(person,1)
    const left = senior.box.min.x
    let right = senior.box.max.x
    footprint(0,.427,1)
    let top = senior.box.max.y
    let mixer: Three.AnimationMixer | undefined
    if (friend) {
      const clip = friend.animations.find(a => a.name === ({stand:'idle',wave:'win',study:'guard'})[photo.pose])
      if (!clip) throw Error('Missing companion pose')
      mixer = new T.AnimationMixer(friend.scene)
      mixer.clipAction(clip).play()
      mixer.setTime(clip.duration * (photo.pose === 'stand' ? .18 : .43))
      const chalk = photo.companion === 'chalk'
      const school = photo.companion === 'schoolwyrm'
      const bird = photo.companion === 'crow'
      const gremlin = photo.companion === 'gremlin'
      const dog = photo.companion === 'stray'
      const hovering = photo.companion === 'goldfish' || photo.companion === 'hornet'
      const other = subject(friend.scene, gremlin ? (close ? .834 : .684) : hovering ? .738 : bird ? .685 : dog ? (close ? .81 : .787) : school ? 1 : chalk ? .74 : close ? .78 : 1.06)
      other.slot.position.x = right + (close ? .052 : .16) - other.box.min.x
      other.slot.position.y = hovering ? (close ? 1.91 - other.box.max.y : .582) : chalk ? (close ? 1.64 : 1.26) - other.box.getCenter(new T.Vector3()).y
        : close ? 1.94 - other.box.max.y : 0
      // In a close portrait keep the snout and horns beside the senior;
      // the far end of the long hall extends out of frame in profile.
      right = other.slot.position.x + (school && close
        ? Math.min(other.box.max.x,other.box.min.x+1.57) : other.box.max.x)
      top = Math.max(top, other.slot.position.y + other.box.max.y)
      footprint(other.slot.position.x, school ? Math.max(.8, (other.box.max.x-other.box.min.x)*.39) : gremlin ? .427 : hovering ? .415 : chalk ? .396 : bird ? .371 : dog ? .599 : .86, hovering ? .35 : chalk || bird ? .55 : 1)
    }
    const span = close ? Math.max(1.2,(right-left)*.71) : Math.max(top/.81,(right-left)/1.35)
    const camera = new T.OrthographicCamera(-.75*span,.75*span,.5*span,-.5*span,.01,20)
    camera.position.set((left+right)/2, close ? top-.41*span : .4*span,6)
    try { renderer.render(scene,camera) }
    finally {
      if (friend) mixer?.uncacheRoot(friend.scene)
      person.removeFromParent()
      friend?.scene.removeFromParent()
    }
    if (!renderer.info.render.triangles) return null
    // Read synchronously, before the default drawing buffer can be discarded.
    const image = canvas.toDataURL('image/png')
    if (context.isContextLost() || !image.startsWith('data:image/png;base64,')) return null
    return image
  }

  return {
    shoot,
    close() {
      closed = true
      release(owned)
      owned.clear()
      models.clear()
      renderer?.dispose()
      if (!context.isContextLost()) context.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

export default function PhotoStage({companion, pose, angle, framing, lowPower, onFrame}: Props) {
  const studio = useRef<ReturnType<typeof openStudio>>(null)
  const callback = useRef(onFrame)
  useEffect(() => {callback.current = onFrame}, [onFrame])
  useEffect(() => {
    if (lowPower) return
    try { studio.current = openStudio() } catch { studio.current = null }
    return () => {
      studio.current?.close()
      studio.current = null
    }
  },[lowPower])
  useEffect(() => {
    if (!studio.current) { callback.current(null); return }
    let cancelled = false
    function finish(image: string | null) {
      if (cancelled) return
      cancelled = true
      clearTimeout(timer)
      callback.current(image)
    }
    const timer = window.setTimeout(() => finish(null), 15000)
    studio.current.shoot({companion,pose,angle,framing}, () => cancelled).then(finish, () => finish(null))
    return () => { cancelled = true; clearTimeout(timer) }
  },[companion,pose,angle,framing,lowPower])
  return null
}
