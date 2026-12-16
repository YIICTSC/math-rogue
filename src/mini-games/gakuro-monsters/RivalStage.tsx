import {useEffect, useRef, useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'

type Rival='mio'|'saku'|'ritsu'
type Reaction='meet'|'vs'|'win'|'lose'
type Props={id:Rival; mode:Reaction; lowPower:boolean}

const rivals={
  mio:{label:'朝葉 澪',index:0,yaw:-.14,height:2.56},
  saku:{label:'岩戸 朔',index:1,yaw:-.084,height:2.48},
  ritsu:{label:'星崎 律',index:2,yaw:.086,height:2.46},
} as const
const fill={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'} as const

/** Modes are from the player's perspective: win is the rival's defeat. */
export default function RivalStage({id,mode,lowPower}:Props){
  const canvas=useRef<HTMLCanvasElement>(null)
  const play=useRef<((next:Reaction)=>void)|null>(null)
  const current=useRef(mode)
  const [visible,setVisible]=useState<Rival|null>(null)
  const [failed,setFailed]=useState(false)
  const spec=rivals[id]
  useEffect(()=>{
    current.current=mode
    play.current?.(mode)
  },[mode])
  useEffect(()=>{
    const node=canvas.current
    setVisible(null)
    if(!node||lowPower||typeof ResizeObserver==='undefined')return
    let stopped=false
    let cleanup=()=>{}
    function stop(){
      if(stopped)return
      stopped=true
      play.current=null
      cleanup()
    }
    function fail(){if(!stopped){stop();setVisible(null)}}
    node.addEventListener('webglcontextlost',fail)
    async function mount(surface:HTMLCanvasElement){
      const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')])
      if(stopped)return
      const context=surface.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'})
      if(!context)return fail()
      const release=()=>{if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()}
      cleanup=release
      const model=await new GLTFLoader().loadAsync(assetUrl('models/gakuro-monsters/rival-'+id+'.glb'))
      const root=model.scene
      const mixer=new T.AnimationMixer(root)
      function disposeModel(){
        mixer.stopAllAction()
        mixer.uncacheRoot(root)
        root.traverse(mesh=>{
          if(mesh instanceof T.SkinnedMesh)mesh.skeleton.dispose()
          if(mesh instanceof T.Mesh){
            mesh.geometry.dispose()
            for(const mat of [mesh.material].flat()){
              if(mat.map){mat.map.dispose();mat.map.image?.close?.()}
              mat.dispose()
            }
          }
        })
      }
      if(stopped){disposeModel();return}
      cleanup=()=>{disposeModel();release()}
      const clips=new Map(model.animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
      const renderer=new T.WebGLRenderer({canvas:surface,context,alpha:true,antialias:true})
      const scene=new T.Scene()
      const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
      const main=new T.DirectionalLight(0xfff4e6,1.85)
      const rim=new T.DirectionalLight(0xc3eeff,2.3)
      main.position.set(-3,4,5)
      rim.position.set(2,3,-3)
      const shadow=new T.Mesh(new T.CircleGeometry(.43,32),new T.MeshBasicMaterial({color:'#173247',opacity:.23,transparent:true}))
      shadow.rotation.x=-Math.PI/2
      shadow.scale.y=.59
      scene.add(root,main,rim,shadow,new T.HemisphereLight(0xfffdf7,0xffead9,2.03))
      const motion=matchMedia('(prefers-reduced-motion: reduce)')
      let w=0,h=0,frame=0,last=0,time=0,shown=true,reaction=current.current,revealed=false
      function paint(now:number){
        frame=0
        if(stopped||!shown||document.hidden||!w||!h)return
        if(!last||now-last>40||motion.matches){
          time+=!last||motion.matches?0:Math.min(.075,(now-last)/1000)
          last=now
          const duration=clips.get(reaction)!.getClip().duration
          const t=motion.matches?duration*.18:time
          mixer.setTime(t)
          const entrance=reaction==='vs'&&!motion.matches?Math.max(0,1-time/.54)**3:0
          root.rotation.y=spec.yaw+.41*entrance+.044*Math.sin(1.75*t)
          camera.zoom=1-.136*entrance
          camera.updateProjectionMatrix()
          try{renderer.render(scene,camera)}catch{fail();return}
          if(!revealed){revealed=true;setVisible(id)}
        }
        if(!motion.matches)wake()
      }
      function wake(){
        if(!stopped&&!frame)frame=requestAnimationFrame(paint)
      }
      function resize(){
        w=surface.clientWidth;h=surface.clientHeight
        if(!w||!h)return
        const half=Math.max(spec.height/2,1.089*h/w)
        const y=spec.height*.472
        camera.position.set(.033,y+.39,5)
        camera.lookAt(.033,y,0)
        camera.left=-half*w/h;camera.right=half*w/h
        camera.top=half;camera.bottom=-half
        renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,700/Math.max(w,h)))
        renderer.setSize(w,h,false)
        last=0;wake()
      }
      const observer=new ResizeObserver(resize)
      const view=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{
        shown=entry.isIntersecting
        if(shown){last=0;wake()}
      }):null
      cleanup=()=>{
        cancelAnimationFrame(frame)
        observer.disconnect();view?.disconnect()
        document.removeEventListener('visibilitychange',wake)
        motion.removeEventListener('change',wake)
        disposeModel()
        shadow.geometry.dispose();shadow.material.dispose()
        renderer.dispose()
        release()
      }
      play.current=next=>{
        const action=clips.get(next)
        if(!action){fail();return}
        reaction=next;time=last=0
        mixer.stopAllAction();action.reset().play();wake()
      }
      observer.observe(surface);view?.observe(surface)
      document.addEventListener('visibilitychange',wake)
      motion.addEventListener('change',wake)
      play.current(current.current)
      resize()
    }
    void mount(node).catch(fail)
    return ()=>{node.removeEventListener('webglcontextlost',fail);stop()}
  },[id,spec,lowPower])
  const ready=!lowPower&&visible===id
  return <div role="img" aria-label={spec.label} data-rival-stage={ready?'3d':'2d'}
    style={{position:'relative',width:'100%',height:'100%',overflow:'hidden',borderRadius:'inherit',pointerEvents:'none'}}>
    {!ready&&(failed?<span style={{...fill,display:'grid',placeItems:'center',color:'#fff',background:'#223858'}}>{spec.label}</span>:
       <img alt="" src={assetUrl('sprites/gakuro-monsters/rivals.webp')} onError={()=>setFailed(true)}
         style={{...fill,objectFit:'cover',objectPosition:spec.index*50+'% 50%'}}/>)}
    {!lowPower&&<canvas key={id} aria-hidden ref={canvas} style={{...fill,opacity:ready?1:0}}/>}
  </div>
}
