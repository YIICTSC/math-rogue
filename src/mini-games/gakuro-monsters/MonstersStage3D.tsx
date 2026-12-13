import React, {useEffect, useRef, useState} from 'react'
import type {Motion} from './monsterModels'
import type * as Three from 'three'

type StageProps = {
  monsterId: string
  name: string
  mode?: 'battle'|'capture'|'evolution'|'dex'|'partner'
  allyId?: string
  allyName?: string
  action?: Motion
  actionKey?: number|string
  lowPower?: boolean
  className?: string
  english?: boolean
}

const silhouettes:Record<string,[string,string]> = {
  ember:['#ff9748','M28 52Q18 25 41 29Q31 12 58 7L52 18L70 12L62 28Q84 28 73 54L88 64L74 65Q74 84 60 84L63 92L47 89L32 92L37 83Q24 77 25 65L12 66Z'],
  blaze:['#ec5953','M30 60L12 58L4 27L29 44L32 33L22 21L42 24L52 6L55 21L76 16L66 32L71 47L97 22L89 61L72 59L63 80L74 91L53 87L27 90L38 82Z'],
  leaf:['#8bca58','M29 50Q13 53 8 28L33 32L47 23Q27 23 29 7Q48 9 50 21Q53 5 74 8Q71 27 54 23L69 34L93 24Q90 52 72 47L66 66L75 77L69 91H56L54 77H46L43 91H30L25 76L33 61Z'],
  grove:['#51ad6b','M27 48L9 33L27 34L13 21L5 22L6 15L16 16L22 5L26 12L24 20L40 29L50 22L60 30L77 20L75 6L83 10L84 17L94 15L94 22L87 21L71 37L92 30L71 51L65 71L71 91L56 92L51 78L45 93L30 91L34 71Z'],
  aqua:['#32c8ec','M28 39Q24 29 49 24L62 8L64 28Q76 26 79 47Q83 53 97 40Q95 69 67 65L66 73L81 78L61 86L48 74Q38 76 27 63Q8 66 2 40L23 48Z'],
  tide:['#398ecc','M27 44L11 19L36 29L48 5L57 28L85 17L73 45L97 31L93 67L64 62Q52 74 69 78L86 69L79 90Q49 94 41 72L27 62L7 69L1 32Z'],
  silk:['#ba95f8','M29 46L34 32L21 18L30 15L39 29L62 29L74 15L82 19L68 33L74 52L68 62Q83 89 52 93Q19 91 31 62Z'],
  wing:['#ed8fc1','M29 50Q4 41 7 9L41 31L35 15L47 28L56 28L64 14L59 33L94 10Q97 40 75 54Q99 69 80 87L58 75L51 93L40 75L13 88Q2 64 29 50Z'],
}
const fill:React.CSSProperties={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'}
function Badge({id}:{id:string}) {
  const [color,d]=(Object.hasOwn(silhouettes,id)?silhouettes[id]:null)??['#d9ece5','M20 30Q50 0 80 30V68Q50 98 20 68Z']
  return <svg aria-hidden viewBox="0 0 100 100" style={{height:'90%',maxWidth:'48%',flex:1}}>
    <ellipse cx="50" cy="93" rx="26" ry="4" fill="#234447" opacity=".28"/>
    <path d={d} fill={color} stroke="#26374b" strokeWidth="3.5" strokeLinejoin="round"/>
    <ellipse cx="50" cy="65" rx="15" ry="9" fill="#fff6d3"/>
    {[39,61].map(x=><g key={x}><ellipse cx={x} cy="45" rx="4.2" ry="6.4" fill="#2e2644"/><circle cx={x-1} cy="43" r="1.5" fill="white"/></g>)}
    <path d="M46 53Q50 58 54 53" fill="none" stroke="#34213c" strokeWidth="2"/>
  </svg>
}

type Engine=typeof import('three')
function fieldNet(T:Engine) {
  const holder=new T.Group()
  const brass=new T.MeshStandardMaterial({color:'#ffc65b',metalness:.32})
  holder.add(new T.Mesh(new T.TorusGeometry(.91,.031,6,42),brass))
  const handle=new T.Mesh(new T.CylinderGeometry(.024,.042,1.52,8),brass)
  handle.position.y=-1.656; holder.add(handle)
  const grip=new T.Mesh(new T.CylinderGeometry(.055,.052,.46,8),new T.MeshStandardMaterial({color:'#194653'}))
  grip.position.y=-2.19;holder.add(grip)
  const points:Three.Vector3[]=[]
  for(let k=0;k<18;k++)for(const side of [-1,1])for(let n=0;n<7;n++)for(const i of [n,n+1]){
    const a=Math.PI*(k+side*i*.5)/9, r=.906*Math.cos(i*.209)
    points.push(new T.Vector3(r*Math.cos(a),r*Math.sin(a),-.13*i))
  }
  const net=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:'#fffddd',transparent:true,opacity:.69}))
  holder.add(net)
  return holder
}

type ModelEngine=typeof import('./monsterModels')
function makeStage(T:Engine, models:ModelEngine, canvas:HTMLCanvasElement, props:StageProps,
    controls:{current:{zoom:number; yaw:number}}, fail:()=>void) {
  const {monsterId,allyId,mode}=props
  if(!models.isSpecies(monsterId))throw Error('No model')
  const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!ctx)throw Error('No WebGL2')
  const renderer=new T.WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true})
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,24)
  camera.position.set(0,1.66,7.8);camera.lookAt(0,0,0)
  const light=new T.DirectionalLight(0xfff2d9,2.2), rim=new T.DirectionalLight(0xb9ffff,2.65)
  light.position.set(-3,5,4);rim.position.set(2,3,-3)
  scene.add(light,rim,new T.HemisphereLight(0xf5ffff,0xffe5d4,1.94))
  const foe=models.sculptMonster(monsterId)
  const ally=allyId&&models.isSpecies(allyId)?models.sculptMonster(allyId):null
  const origin=mode==='evolution'?models.sculptMonster(models.forms[monsterId][1]):null
  function install(m:typeof foe) {
    const shadow=new T.Group()
    for(let i=0;i<6;i++){
      const disk=new T.Mesh(new T.CircleGeometry(.37+i*.08,26),
        new T.MeshBasicMaterial({color:'#123343',transparent:true,opacity:.072,depthWrite:false}))
      disk.rotation.x=-Math.PI/2;shadow.add(disk)
    }
    scene.add(shadow,m.parent)
    return shadow
  }
  const foeShadow=install(foe),allyShadow=ally?install(ally):null
  if(origin)scene.add(origin.parent)
  const net=fieldNet(T);scene.add(net)
  const sparks=Array.from({length:14},()=>{
    const mesh=new T.Mesh(new T.OctahedronGeometry(.045),new T.MeshBasicMaterial({color:foe.color}))
    scene.add(mesh);return mesh
  })
  const barrier=new T.Mesh(new T.IcosahedronGeometry(.69,1),
    new T.MeshBasicMaterial({color:'#82fff6',transparent:true,opacity:.34,wireframe:true}))
  scene.add(barrier)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let ratio=1, width=0, height=0, raf=0, last=-100, tick=0, since=0, alive=true, onScreen=true
  let action:Motion='idle'
  function paint(){
    const pair=!!ally, t=reduce.matches?0:tick, p=reduce.matches?1:Math.min(1,(tick-since)/(origin?1.43:action==='capture'?1.18:.794))
    const gap=pair?Math.min(.94,ratio*.251):0
    const attack=action==='attack'||action==='special', retaliate=action==='hit'
    const strike=Math.sin(Math.PI*Math.min(1,p*1.5)), rebound=Math.sin(Math.PI*Math.max(0,(p-.48)/.52))
    function place(m:typeof foe,shadow:Three.Group|null,left:boolean){
      const active=(left?attack:retaliate)||(attack&&!pair), hurt=left?retaliate:attack&&pair
      const face=left?1:-1
      const base=pair?(left?-.711:-.455):-.769
      const distance=gap*(1-.25*(active?strike:0)+.095*(hurt?rebound:0))
      const size=(m.mature?1:.88)*(pair?(left?1.31:1.17):(monsterId==='wing'?1.355:1.548))
      const factor=Math.min(size/Math.max(m.size.y,1.35), (pair?Math.min(ratio*.86,1.53):ratio*1.66)/Math.max(m.size.x,m.size.z))
      m.parent.position.set(-face*distance,base,left?.42:pair?-.472:0)
      m.parent.rotation.y=(pair?face*(left?1.164:.769):-.359)+controls.current.yaw
      m.parent.scale.setScalar(factor*(pair?1:controls.current.zoom))
      if(shadow){
        shadow.position.copy(m.parent.position);shadow.scale.set(factor,1,factor*.639)
      }
      m.pose(t,active?(action==='special'?'special':'attack'):hurt?'hit':left||!pair?action:'idle',active?Math.min(1,p*1.5):hurt?Math.max(0,(p-.48)/.52):p)
    }
    if(ally)place(ally,allyShadow,true)
    place(foe,foeShadow,false)
    if(origin){
      place(origin,null,false)
      origin.parent.visible=p<.5;foe.parent.visible=!origin.parent.visible
      const subject=origin.parent.visible?origin:foe
      subject.parent.rotation.y+=2*Math.PI*p
      subject.parent.scale.multiplyScalar(.25+.75*Math.abs(Math.cos(p*Math.PI)))
    }
    const capture=action==='capture'
    net.visible=capture&&p<.9
    if(net.visible){
      const arc=Math.min(1,p/.599)
      net.scale.setScalar((pair?.654:.859)*Math.min(1,ratio))
      net.position.set(gap-(1-arc)*1.78,.12+1.587*(1-arc),.91)
      net.rotation.set(-.39+.255*Math.sin(Math.PI*p),.281*Math.sin(6*p),-1.19+.422*arc)
    }
    barrier.visible=action==='guard'&&p<1
    if(barrier.visible){barrier.position.set(-gap,.019,.466);barrier.rotation.y=t;barrier.material.opacity=.42*Math.sin(p*Math.PI)}
    const show=(!!origin||capture||attack||retaliate||action==='win')&&p<1
    sparks.forEach((s,i)=>{
      s.visible=show
      if(!show)return
      const k=i*Math.PI/7+t, r=(.17+.881*p)*(1-i%3*.16)
      const fly=pair&&(retaliate||attack)
      const dx=fly?gap*(retaliate?-1:1)*(Math.min(1,p*1.71)*2-1):gap
      const rad=fly&&p<.58?.079:r
      s.position.set(dx+rad*Math.cos(k),.11+rad*Math.sin(k),.694+.152*Math.cos(3*k))
      s.rotation.z=k;s.scale.set(.781,1.924,.7).multiplyScalar(Math.sin(p*Math.PI))
      s.material.color.set(i%3===0?'#fff5b9':attack&&ally?ally.color:foe.color)
    })
    renderer.render(scene,camera)
  }
  function loop(now:number){
    raf=0
    if(!alive||!onScreen||document.hidden||!width||!height)return
    if(now-last>32||reduce.matches){
      tick+=Math.min(.083,(now-last)/1000)
      last=now
      try{paint()}catch{fail();return}
    }
    if(!reduce.matches)wake()
  }
  function wake(){if(alive&&!raf)raf=requestAnimationFrame(loop)}
  const resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(w===width&&h===height)return
    width=w;height=h
    if(!w||!h)return
    const density=Math.min(devicePixelRatio||1,1.75,1280/w,960/h)
    renderer.setSize(Math.round(w*density),Math.round(h*density),false)
    ratio=w/h
    camera.left=-ratio;camera.right=ratio;camera.updateProjectionMatrix()
    wake()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  const visibility=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{
    onScreen=entries.some(e=>e.isIntersecting)
    if(onScreen)wake()
  }):null
  visibility?.observe(canvas)
  document.addEventListener('visibilitychange',wake)
  reduce.addEventListener('change',wake)
  canvas.addEventListener('webglcontextlost',fail)
  resize()
  return {
    wake,
    play(a:Motion){action=a;since=tick;wake()},
    dispose(){
      alive=false;cancelAnimationFrame(raf)
      observer.disconnect();visibility?.disconnect()
      document.removeEventListener('visibilitychange',wake)
      reduce.removeEventListener('change',wake)
      canvas.removeEventListener('webglcontextlost',fail)
      const mats=new Set<Three.Material>()
      scene.traverse(obj=>{
        if(obj instanceof T.Mesh||obj instanceof T.LineSegments){
          obj.geometry.dispose()
          for(const m of [obj.material].flat())mats.add(m)
        }
      })
      mats.forEach(m=>m.dispose())
      renderer.dispose()
      if(!ctx.isContextLost())renderer.forceContextLoss()
    }
  }
}

export default function MonstersStage3D(props:StageProps){
  const {monsterId,name,allyId,allyName,action,actionKey,mode='partner',className,lowPower,english}=props
  const host=useRef<HTMLDivElement>(null)
  const engine=useRef<ReturnType<typeof makeStage>|null>(null)
  const controls=useRef({zoom:1,yaw:0})
  const initial=action??(mode==='capture'?'capture':mode==='evolution'?'evolve':'idle')
  const current=useRef(initial)
  const [ready,setReady]=useState(false)
  const inspect=mode==='dex'
  useEffect(()=>{
    const target=host.current
    setReady(false)
    controls.current={zoom:1,yaw:0}
    if(lowPower||!target||!silhouettes[monsterId])return
    let active=true
    const canvas=document.createElement('canvas')
    Object.assign(canvas.style,fill)
    const stop=()=>{
      active=false
      engine.current?.dispose();engine.current=null
      canvas.remove()
    }
    const fail=()=>{if(active){stop();setReady(false)}}
    void Promise.all([import('three'), import('./monsterModels')]).then(([T,models])=>{
      if(!active)return
      target.appendChild(canvas)
      const stage=makeStage(T,models,canvas,{monsterId,name,allyId,mode},controls,fail)
      engine.current=stage
      stage.play(current.current)
      setReady(true)
    }).catch(fail)
    return stop
  },[monsterId,allyId,mode,lowPower])
  useEffect(()=>{
    current.current=initial
    engine.current?.play(initial)
  },[initial,actionKey,monsterId,mode])
  const pointer=useRef<{x:number,id:number}|null>(null)
  const label=allyName?allyName+' / '+name:name
  const text=english?['Rotate','Zoom in','Zoom out','Move','Strike','Reset']:['回す','拡大','縮小','歩く','攻撃','正面']
  const zoom=(delta:number)=>{
    controls.current.zoom=Math.max(.65,Math.min(1.75,controls.current.zoom+delta))
    engine.current?.wake()
  }
  const bg=mode==='evolution'?'radial-gradient(ellipse at 50% 74%, #fffbca 0%, #b8f6db 28%, #528dbe 64%, #29356c 100%)':
    inspect?'radial-gradient(ellipse at 49% 66%, #fff8d3 0%, #c3e9d0 50%, #78bcbb 100%)':
    'linear-gradient(#75cbe8, #fff8c3 48%, #a5db74 50%, #deee8f 70%, #83c476)'
  return <div className={className} data-stage={ready?'3d':'2d'} style={{width:'100%',height:'100%',minHeight:0,position:'relative',overflow:'hidden',isolation:'isolate',background:bg,borderRadius:'inherit'}}>
    {!inspect&&mode!=='evolution'&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path fill="#fff9e6" d="M-20 42Q3 42 11 32Q43 0 65 30Q82 23 105 39L160 44H-20ZM343 22Q382 20 394 15Q420 2 430 20Q445 14 467 29H340Z"/>
      <path fill="#85c7bc" d="M0 58L45 62L103 40L141 49L169 70L208 60L258 92L314 68L337 73L420 38L490 59L512 50V113H0Z"/>
      <path fill="#63ae87" d="M0 93Q35 66 114 77T226 93Q303 78 369 75T500 44V112H0Z"/>
      <path fill="#b2dc78" d="M0 101Q200 89 492 97L510 114L0 117Z"/>
      <path fill="#e2ee98" d="M0 142Q178 96 500 134V156L0 169Z"/>
      {[8,34,66,145,198,319,413,465,482].map((x,i)=><g key={x} transform={'translate('+x+' '+(96+i%4*2)+') scale('+(i===0||i===8?1.26:i%3*.17+.264)+')'}>
        <path d="M-4 3L-2-38L2-38L5 3Z" fill="#6a7754"/>
        <path d="M0-79Q37-29 23-19Q-4-3-21-20Q-31-29 0-79" fill="#378e70"/>
        <path d="M0-79Q25-46 16-37Q-3-22-16-38Q-19-48 0-79" fill="#62b65e"/>
      </g>)}
      {[8,23,42,67,176,215,312,352,425,486,493].map((x,i)=><g key={x} transform={'translate('+x+' '+(164+i%4*10)+')'}><path fill="#69ad58" d="M0 5L-11-5L0 1L5-8L4 1L13-3L5 6Z"/><circle r="3" fill={i%2?'#fff6db':'#ffc748'}/></g>)}
    </svg>}
    <div role="img" aria-label={label} ref={host}
      style={{...fill,height:inspect&&ready?'calc(100% - 44px)':'100%',touchAction:inspect?'pan-y':'auto',cursor:inspect&&ready?'grab':'default'}}
      onPointerDown={e=>{if(inspect&&ready){pointer.current={x:e.clientX,id:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId)}}}
      onLostPointerCapture={()=>{pointer.current=null}}
      onPointerMove={e=>{
        const p=pointer.current
        if(!p||p.id!==e.pointerId)return
        controls.current.yaw+=(e.clientX-p.x)*.021;p.x=e.clientX;engine.current?.wake()
      }}/>
    {!ready&&<div style={{...fill,display:'flex',alignItems:'center',justifyContent:'center',pointerEvents:'none'}}>
      {allyId&&<Badge id={allyId}/>}<Badge id={monsterId}/>
    </div>}
    {inspect&&ready&&<div style={{position:'absolute',display:'flex',bottom:0,left:0,right:0,justifyContent:'center',alignItems:'center',gap:3,background:'#244957b0',height:44}}>
      {['↻','+','−',text[3],text[4],'⌖'].map((s,i)=>
        <button key={s} type="button" title={text[i]} aria-label={text[i]}
          style={{height:44,minHeight:44,boxShadow:'none',width:'15%',maxWidth:58,minWidth:0,padding:0,color:'#fff',background:'transparent',border:'none',fontSize:12,cursor:'pointer'}}
          onClick={()=>{
            const c=controls.current
            if(i===0)c.yaw+=Math.PI/2
            else if(i<=2)zoom(i===1?.18:-.18)
            else if(i<=4)engine.current?.play(i===3?'walk':'attack')
            else {c.yaw=.359;c.zoom=1;engine.current?.play('idle')}
            engine.current?.wake()
          }}>{s}</button>)}
    </div>}
  </div>
}
