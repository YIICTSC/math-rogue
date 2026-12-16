import {useEffect,useRef,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'

type Props={lowPower:boolean;skip:boolean;onReady?:()=>void;reel?:number;onLoading?:(pending:boolean)=>void}
const art=['チョークの精','チョーク・ゴーレム']
const fill={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'} as const
const ease=(t:number)=>{const x=Math.min(1,Math.max(0,t));return x*x*(3-2*x)}
const lengthSec=3.1

/** A one-shot presentation. The roster transaction belongs to the parent, never to this animation. */
export default function ChalkEvolution({lowPower,skip,onReady,reel=0,onLoading}:Props){
 const canvas=useRef<HTMLCanvasElement>(null)
 const glow=useRef<HTMLDivElement>(null)
 // Re-entering the comparison is distinct from interrupting a load.
 const initialStill=useRef(skip)
 const previous=useRef(reel)
 const rewind=useRef<null|(()=>void)>(null)
 const [attempt,retry]=useState(0)
 const ready=useRef(onReady)
 const done=useRef(false)
 const finish=useRef<null|(()=>void)>(null)
 const [phase,setPhase]=useState<'loading'|'orbit'|'light'|'reveal'|'compare'|'flat'|'waiting'>('loading')
 useEffect(()=>{ready.current=onReady},[onReady])
 useEffect(()=>{
   const surface=canvas.current
   let stopped=false,teardown=()=>{},timer:number|undefined,deadline:number|undefined
   function notify(){
     if(!done.current){done.current=true;ready.current?.()}
   }
   function stop(){
     if(stopped)return
     stopped=true
     finish.current=null;rewind.current=null
     window.clearTimeout(timer);window.clearTimeout(deadline)
     surface?.removeEventListener('webglcontextlost',fallback)
     teardown()
   }
   function fallback(){
     if(stopped)return
     stop()
     if(glow.current)glow.current.style.opacity='0'
     setPhase('flat');onLoading?.(false);notify()
   }
   if(lowPower||!surface||typeof ResizeObserver==='undefined'){fallback();return}
   setPhase('loading')
   // A slow network is not a failed model. Make the same controls available
   // as in lightweight mode, then promote to the final pose, not a late cut-in.
   function compareWhileLoading(){
     if(stopped)return
     window.clearTimeout(timer)
     setPhase('waiting');notify()
   }
   deadline=window.setTimeout(fallback,60000)
   onLoading?.(true)
   finish.current=compareWhileLoading
   surface.addEventListener('webglcontextlost',fallback)
   if(initialStill.current)compareWhileLoading()
   else timer=window.setTimeout(compareWhileLoading,3000)
   async function mount(node:HTMLCanvasElement){
     const [T,{chalkActor}]=await Promise.all([import('three'),import('./chalkActor')])
     if(stopped)return
     const context=node.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
     if(!context)return fallback()
     const release=()=>{if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()}
     teardown=release
     const renderer=new T.WebGLRenderer({canvas:node,alpha:true,antialias:true,context})
     let loaded=0
     function modelLoaded(){
       if(!stopped&&++loaded===2){
         window.clearTimeout(timer);window.clearTimeout(deadline)
         finish.current=compare
         rewind.current=()=>{
           end=false;start=-1;last=-1;phaseShown=''
           wake()
         }
         resize()
       }
     }
     const before=chalkActor('chalk',modelLoaded,fallback)
     const after=chalkActor('golem',modelLoaded,fallback)
     const scene=new T.Scene()
     const camera=new T.OrthographicCamera(-1,1,1,-1,.1,15)
     const key=new T.DirectionalLight(0xffedd9,1.44)
     const rim=new T.DirectionalLight(0x83ffdb,2.75)
     key.position.set(-3,4,4);rim.position.set(2,3,-3)
     scene.add(before.parent,after.parent,key,rim,new T.HemisphereLight(0xfffafa,0x8ab4ca,1.94))
     const dust=new T.InstancedMesh(new T.OctahedronGeometry(.034),new T.MeshBasicMaterial({color:0xe7ffe7}),72)
     const grain=new T.Object3D()
     dust.frustumCulled=false
     const ink=new T.MeshBasicMaterial({color:0x163a3f})
     // A single piece of chalk draws both wings, then its dust gathers at the centre.
     const chalk=new T.BufferGeometry()
     const strokes=new Float32Array(121*3)
     for(let i=0;i<=120;i++){
       const a=i*Math.PI/60
       const r=1+.41*Math.sin(3*a)**2
       strokes.set([Math.sin(a)*r,.96+.46*Math.sin(2*a)*r,-.74],i*3)
     }
     chalk.setAttribute('position',new T.BufferAttribute(strokes,3))
     const wings=new T.Line(chalk,new T.LineBasicMaterial({color:0xc1ffde,transparent:true,depthWrite:false}))
     scene.add(dust,wings)
     const motion=matchMedia('(prefers-reduced-motion: reduce)')
     let w=0,h=0,frame=0,start=-1,last=-1,end=false
     let phaseShown=''
     function paint(now:number){
       frame=0
       if(stopped||loaded<2||!w||!h)return
       if(document.hidden)return
       if(!end&&last>=0&&now-last<33){wake();return}
       if(start<0)start=now
       last=now
       const t=end||initialStill.current||done.current||motion.matches?lengthSec:Math.min(lengthSec,(now-start)*.001)
       end=t>=lengthSec
       const split=ease((t-2.42)/.68)
       const gather=ease((t-.75)/.67)
       const burst=ease((t-1.42)/.74)
       const halo=gather*(1-burst)
       const show=t>=1.42
       const shade=t>=1.15&&t<1.65
       const actor=show?after:before
       const aspect=w/h
       // The final two actors are centred at 25% and 75% of the frame.
       const half=Math.max(1.18,1.66/aspect)+split*(Math.max(1.22,2.47/aspect)-Math.max(1.18,1.66/aspect))
       const x=half*aspect*.5
       const angle=(1-split)*(.62-1.14*ease(t/1.63)+.32*burst)
       camera.position.set(6*Math.sin(angle),1.48+.49*gather-.53*burst,6*Math.cos(angle))
       camera.lookAt(0,.901,0)
       camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half
       camera.updateProjectionMatrix()
       before.parent.visible=!show||split>0
       after.parent.visible=show
       before.parent.position.set(show?-x:0,show?.147:.07+.08*gather,0)
       before.parent.scale.setScalar(show?.89*split:1.061-.159*gather)
       before.parent.rotation.y=show?.255:0
       after.parent.position.set(x*split,0,0)
       after.parent.rotation.y=-.254*split
       after.parent.scale.setScalar(.784+.216*ease((t-1.42)/.39))
       before.pose(t,'evolve',show?.176:Math.min(.99,t/1.43))
       after.pose(t,'win',Math.min(.936,Math.max(0,(t-1.61)/1.19)))
       if(glow.current)glow.current.style.opacity=String(halo)
       wings.visible=t<1.45
       wings.geometry.setDrawRange(0,Math.round(121*ease(t/.84)))
       wings.material.opacity=.87*(1-gather)
       dust.visible=t>.21&&t<2.16
       if(dust.visible){
         for(let i=0;i<dust.count;i++){
           const j=Math.floor(i*120/dust.count)*3
           const arc=t*2.3+i*2.4
           const spread=1-gather+.16*gather+burst*1.17
           grain.position.set(strokes[j]*spread,.96+(strokes[j+1]-.96)*spread+.117*Math.sin(arc),.64*Math.cos(arc))
           grain.rotation.set(arc,arc*.6,0)
           grain.scale.setScalar((.84+.38*Math.sin(arc))*ease((t-.21)/.65)*(1-burst))
           grain.updateMatrix();dust.setMatrixAt(i,grain.matrix)
         }
         dust.instanceMatrix.needsUpdate=true
       }
       // Only override the creature's material; keep the chalk particles visible.
       const layer=actor.parent
       const saved=new Map<import('three').Mesh,import('three').Material|import('three').Material[]>()
       if(shade)layer.traverse(part=>{
         if(part instanceof T.Mesh){saved.set(part,part.material);part.material=ink}
       })
       let error=false
       try{renderer.render(scene,camera)}catch{error=true}
       finally{saved.forEach((mat,mesh)=>{mesh.material=mat})}
       if(error){fallback();return}
       const phaseNow=end?'compare':shade?'light':show?'reveal':'orbit'
       if(phaseNow!==phaseShown){if(!phaseShown)onLoading?.(false);phaseShown=phaseNow;setPhase(phaseNow)}
       if(end)notify()
       else wake()
     }
     function wake(){
       if(!stopped&&!frame&&loaded===2)frame=requestAnimationFrame(paint)
     }
     function compare(){
       end=true;last=-1;wake()
     }
     function resize(){
       w=node.clientWidth;h=node.clientHeight
       if(!w||!h||loaded<2)return
       renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,1024/Math.max(w,h)))
       renderer.setSize(w,h,false);last=-1;wake()
     }
     const observer=new ResizeObserver(resize)
     teardown=()=>{
       cancelAnimationFrame(frame)
       observer.disconnect()
       document.removeEventListener('visibilitychange',wake)
       motion.removeEventListener('change',wake)
       before.parent.userData.releaseChalk();after.parent.userData.releaseChalk()
       dust.geometry.dispose();dust.material.dispose();dust.dispose()
       chalk.dispose();wings.material.dispose();ink.dispose()
       renderer.dispose();release()
     }
     observer.observe(node)
     document.addEventListener('visibilitychange',wake)
     motion.addEventListener('change',wake)
   }
   void mount(surface).catch(fallback)
   return stop
 },[lowPower,attempt,onLoading])
 // Keep a single renderer and both loaded rigs while this comparison is open.
 // A true error gets a fresh mount on explicit retry; leaving frees everything.
 useEffect(()=>{
   if(previous.current===reel)return
   previous.current=reel
   initialStill.current=false;done.current=false
   if(rewind.current)rewind.current()
   else retry(n=>n+1)
 },[reel])
 useEffect(()=>{if(skip&&!initialStill.current)finish.current?.()},[skip,lowPower])
 const lite=lowPower||phase==='flat'||phase==='waiting'
 const rendered=!lite&&phase!=='loading'
 return <div aria-hidden data-stage={rendered?'3d':'2d'} data-evolution={phase}
   style={{position:'relative',width:'100%',height:'100%',borderRadius:'inherit',overflow:'hidden',pointerEvents:'none',
     background:'radial-gradient(ellipse at 50% 62%,#34756b,#163f42 68%,#092330)',boxShadow:'inset 0 0 0 3px #997446'}}>
   <svg style={fill} viewBox="0 0 500 200" preserveAspectRatio="none">
     <g fill="none" stroke="#d0feeb" strokeWidth="1.5" opacity=".39">
       <path d="M25 50L54 21L83 50H25L25 80H83V50 M47 80V60H60V80 M408 53Q441 10 478 29Q444 57 408 53ZM408 56Q452 45 473 81Q427 76 408 56ZM396 42L418 72"/>
       <path strokeDasharray="3 9" d="M21 103H479M21 142H479"/>
     </g>
     <path fill="#bb9760" d="M3 190H497V197H3Z"/>
     <path fill="#e7ebdf" d="M34 185H56V190H34ZM60 185H72V190H60Z"/>
     <path fill="#e9a99d" d="M80 185H97V190H80Z"/>
   </svg>
   <div ref={glow} style={{...fill,opacity:0,background:'radial-gradient(ellipse closest-side,#f6ffe9 21%,#83ffdc 65%,#4bcaac00)'}}/>
   {!lite&&phase==='loading'&&<img alt="" src={assetUrl('enemy-illustrations/'+art[0]+'.svg')}
     style={{...fill,objectFit:'contain',transform:'scale(1.84) translateY(-3.125%)'}}/>}
   {lite&&<div style={{...fill,display:'flex'}}>
     {art.map((name,i)=><div key={name} style={{width:'50%',height:'100%',overflow:'hidden'}}>
       <img alt="" src={assetUrl('enemy-illustrations/'+name+'.svg')}
         style={{display:'block',width:'100%',height:'100%',objectFit:'contain',transform:i?'scale(1.18) translateY(-6.25%)':'scale(1.74) translateY(-3.125%)'}}/>
     </div>)}
   </div>}
   {!lowPower&&<canvas key={attempt} aria-hidden ref={canvas} style={{...fill,opacity:rendered?1:0}}/>}
   {(lite||phase==='compare')&&<svg viewBox="0 0 32 32" style={{position:'absolute',left:'46%',top:'42%',height:'16%',width:'8%'}}>
     <path d="M3 16H26M17 6L27 16L17 26" stroke="#ffe997" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
   </svg>}
 </div>
}
