import { useEffect, useRef, useState } from 'react'
import { assetUrl } from '../../utils/assetPaths'
import MonsterHero, { HERO_ID, HERO_ART } from './MonsterHero'

/** The partner selection is interactive even without WebGL, while loading, or when offline. */
export default function MonsterHero3D({ lowPower = false }: { lowPower?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [showModel, setShowModel] = useState(false)
  const [noArt, setNoArt] = useState(false)
  useEffect(() => {
    const node = canvas.current
    if (lowPower) { setShowModel(false); return }
    if (!node || typeof ResizeObserver === 'undefined') return
    let stopped = false
    let cleanup = () => {}
    const stop = () => {
      if (!stopped) { stopped = true; cleanup() }
    }
    const fallback = () => { if (!stopped) { stop(); setShowModel(false) } }
    node.addEventListener('webglcontextlost', fallback)
    async function mount(surface: HTMLCanvasElement) {
      const [T, { ProtagonistModel }, { equipSenior }] = await Promise.all([
        import('three'), import('../../three/protagonistModel'), import('./seniorNet')
      ])
      if (stopped) return
      const model = new ProtagonistModel()
      cleanup = () => model.dispose()
      await model.set(HERO_ID)
      if (stopped || !model.ready) return
      const context = surface.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
      if (!context) { fallback(); return }
      const renderer = new T.WebGLRenderer({ canvas: surface, context, alpha: true })
      const scene = new T.Scene()
      const camera = new T.OrthographicCamera(-1,1,1,-1,.01,20)
      const key = new T.DirectionalLight(0xfff3d6,2.0)
      const rim = new T.DirectionalLight(0xbcefff,2.4)
      key.position.set(-3,5,4)
      rim.position.set(3,3,-4)
      scene.add(model.root, key, rim, new T.HemisphereLight(0xfff9ed,0xffdfd1,1.8))
      const gear = equipSenior(model)
      model.root.rotation.y = -.17
      gear?.pose(0,false)
      const box = new T.Box3().setFromObject(model.root, true)
      const {x,y,z} = box.getCenter(new T.Vector3())
      const size = box.getSize(new T.Vector3())
      camera.position.set(x,y+.12,z+4)
      camera.lookAt(x,y,z)
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
      let frame = 0, last = 0, elapsed = 0, visible = false
      function draw(now: number) {
        if (stopped || !visible || document.hidden) return
        if (now - last >= 1000/24 || !last) {
          const step = motion.matches || !last ? 0 : Math.min((now-last)/1000,.08)
          last = now
          elapsed += step
          model.update(step, 'Idle', motion.matches)
          model.root.rotation.y = -.17 + (motion.matches ? 0 : .06 * Math.sin(elapsed*.85))
          gear?.pose(elapsed,motion.matches)
          renderer.render(scene, camera)
        }
        if (!motion.matches) frame = requestAnimationFrame(draw)
      }
      function resize() {
        cancelAnimationFrame(frame)
        if (stopped) return
        const w = surface.clientWidth, h = surface.clientHeight
        visible = w > 0 && h > 0
        if (!visible || document.hidden) return
        const aspect = w/h, half = Math.max(size.y*.56, size.x*.565/aspect)
        camera.left = -half*aspect; camera.right = half*aspect
        camera.top = half; camera.bottom = -half
        camera.updateProjectionMatrix()
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2, 640/Math.max(w,h)))
        renderer.setSize(w,h,false)
        last = 0
        draw(performance.now())
        if (!stopped) setShowModel(true)
      }
      const observer = new ResizeObserver(resize)
      cleanup = () => {
        cancelAnimationFrame(frame)
        observer.disconnect()
        document.removeEventListener('visibilitychange',resize)
        motion.removeEventListener('change',resize)
        gear?.dispose()
        model.dispose()
        renderer.dispose()
        // Retire the detached canvas, not the app's other scenes. Defer the driver
        // teardown so clicking through to exploration never waits on the GPU.
        if (!context.isContextLost()) setTimeout(() => {
          if (!surface.isConnected) renderer.forceContextLoss()
        }, 0)
      }
      observer.observe(surface)
      document.addEventListener('visibilitychange',resize)
      motion.addEventListener('change',resize)
      resize()
    }
    mount(node).catch(fallback)
    return () => {
      node.removeEventListener('webglcontextlost', fallback)
      stop()
    }
  }, [lowPower])
  return <div aria-hidden="true" data-hero-view={showModel ? 'model' : 'fallback'}
    style={{position:'relative',width:'100%',height:'100%',pointerEvents:'none'}}>
    {!showModel && (noArt ? <MonsterHero dx={0} dy={1} moving={false}/> :
      <img alt="" draggable={false} src={assetUrl(HERO_ART)} onError={()=>setNoArt(true)}
        style={{width:'100%',height:'100%',objectFit:'contain'}}/>)}
    <canvas key={lowPower ? 'flat' : '3d'} ref={canvas} style={{position:'absolute',inset:0,width:'100%',height:'100%',opacity:showModel?1:0}}/>
  </div>
}
