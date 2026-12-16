import {useEffect,useRef,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import type * as Three from 'three'

type Subject='silk'|'glint'|'ripple'
type Props={
 id:Subject; range:number; height:number; reach:number; aim:number
 net:'basic'|'bug'|'water'; phase:'watch'|'swing'|'catch'|'dodge'; matched:boolean; lowPower:boolean
}
const view='-1.5 -2.68 6.32 3.92'
const fill={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'} as const
const palette={basic:'#ffc36a',bug:'#acffae',water:'#7ee9ff'}
const colors={silk:'#be9eff',glint:'#53d69c',ripple:'#84aaff'}
const bright='#fff4af'
const radius=.465

function environment(id:Subject){
 return id==='ripple'?'linear-gradient(#17466b,#277f92 66%,#185979)':id==='glint'?
  'linear-gradient(#142642,#234654 63%,#10534b)':'linear-gradient(#175460,#458b74 72%,#316a53)'
}

// Same 1:1 unit grid as the orthographic camera. It stays visible even if GL is lost.
function Habitat({id,range,height,reach,aim,phase,matched}:Props){
 const water=id==='ripple',flying=id==='glint'
 return <svg viewBox={view} style={fill}>
   <path d="M-1.5 -.64Q.1 -1.82 1.74 -.68Q3.38 -1.64 4.82 -1V1.24H-1.5Z" fill="#083d3c" opacity=".43"/>
   <path d="M-1.5 .41Q0 .13 1.3 .38T4.82 .32V1.24H-1.5Z" fill={water?'#2993a9':'#32684e'}/>
   <path d="M-1.44 .91Q-.7 .61 .19 .81L.43 1.1H-1.5Z" fill="#142f37" opacity=".72"/>
   {water?<g fill="none" stroke="#a5fbff" opacity=".66" strokeWidth=".027">
     <path d="M.48 .56q.27 -.08 .59 0t.61 0 M2.4 .61q.35 -.08 .63 0t.54 0 M3.94 .54q.31 .14 .66 -.04"/>
     <ellipse cx={range} cy=".405" rx=".55" ry=".066"/><ellipse cx={range} cy=".41" rx=".32" ry=".031"/>
     <circle cx=".66" cy="-1.63" r=".071"/><circle cx=".81" cy="-1.83" r=".035"/>
   </g>:<g fill="#a2dca4" opacity=".61">
     <path d="M.72 .47Q.34 .19 .54 .15Q.67 .24 .75 .43Q.8 .05 .97 .19Q.85 .41 .72 .47 M3.57 .29Q3.06 -.1 3.49 .1L3.58 .24Q3.83 -.15 3.74 .21Z"/>
     {flying?Array.from({length:12},(_,i)=><circle key={i} cx={(i*1.74)%6-1.35} cy={-2.4+(i*1.28)%2.2} r={i%2?.03:.017} fill="#fff8a5"/>):
       <path d={'M'+(range-.48)+' '+.36+'q.54 -.16 1 .06q-.46 .23 -1 -.06'} fill="#a7df72"/>}
   </g>}
   {phase==='watch'&&id==='silk'&&height>0&&<path d={'M'+range+' -2.68V'+(-height)} stroke="#fff0d2" strokeWidth=".025" fill="none"/>}
   {phase==='watch'&&flying&&<ellipse cx={range} cy={-height} rx=".54" ry=".29" stroke="#a7f9c5" strokeDasharray=".047 .093" strokeWidth=".024" fill="none"/>}
   <g stroke="#eefff9" strokeWidth=".018" opacity=".52" fill="none" strokeDasharray=".035 .074">
     {[1,2,3,4].map(x=><line key={x} x1={x} x2={x} y1="-2.4" y2=".76"/>)}
     {[0,1,2].map(y=><line key={y} x1=".16" x2="4.48" y1={-y} y2={-y}/>)}
   </g>
   <g fontSize=".266" fontWeight="800" textAnchor="middle" fill="white">
     {[1,2,3,4].map(x=><g key={x}>
       <rect x={x-.196} y=".798" width=".392" height=".354" rx=".087" fill={x===range?'#ffe493':'#123b43'}/>
       <text x={x} y="1.066" fill={range===x?'#163644':'white'}>{x}</text>
     </g>)}
     {[0,1,2].map(y=><g key={y}>
       <rect x="4.411" y={-y-.184} width=".347" height=".356" rx=".085" fill={height===y?'#ffe493':'#15394e'}/>
       <text x="4.583" y={-y+.087} fill={height===y?'#163644':'white'}>{y}</text>
     </g>)}
   </g>
   {phase==='watch'&&<g fill="none" stroke={bright} strokeWidth=".038">
     <circle cx={reach} cy={-aim} r={radius} strokeDasharray=".112 .067"/>
     <path transform={'translate('+reach+' '+(-aim)+')'} d="M-.59 0H-.36 M.59 0H.36 M0 -.59V-.36M0 .59V.36"/>
   </g>}
   {phase==='dodge'&&matched&&<path d={'M'+range+' '+(-height)+' l.22 -.16 .15 .12 .2 -.14'} fill="none" stroke="#fef4ae" strokeWidth=".049"/>}
 </svg>
}

function LiteSubject({id}:Pick<Props,'id'>){
 return <g fill={colors[id]} stroke="#183042" strokeWidth=".031" strokeLinejoin="round">
   {id==='glint'?<>
      <path fill="#dcffec" d="M-.07 -.04Q-.48 -.5 -.44 -.07L-.32 -.04Q-.51 .32 -.11 .12M.07 -.04Q.48 -.5 .44 -.07L.32 -.04Q.51 .32 .11 .12"/>
      <circle cy=".13" r=".15" fill="#ffe764"/>
      <path d="M-.095 -.15L-.18 -.31M.095 -.15L.18 -.31"/>
      <ellipse cy="-.054" rx=".211" ry=".18"/>
   </>:id==='ripple'?<>
      <path d="M-.122 .082C-.24 .27 .06 .21 -.19 .38 M.122 .082C.24 .27 -.06 .21 .19 .38" fill="none" stroke="#c3f1ff" strokeWidth=".05"/>
      <circle cy=".19" r=".079" fill="#ffd572"/>
      <path d="M-.31 .117Q-.32 -.32 0 -.32T.31 .117Q.24 .18 .18 .12Q0 .24 -.18 .12Q-.27 .17 -.31 .117"/>
   </>:<>
      <path d="M-.13 -.17L-.24 -.32M.13 -.17L.24 -.32" stroke="#e7c6ff" strokeWidth=".046"/>
      <ellipse cy=".13" rx=".177" ry=".194" fill="#ffe5a8"/>
      <ellipse cy="-.044" rx=".229" ry=".194"/>
   </>}
   <g fill="#172a42" stroke="none"><circle cx="-.083" cy="-.061" r=".033"/><circle cx=".083" cy="-.061" r=".033"/></g>
   <path d="M-.04 .008Q0 .046 .04 .008" fill="none" strokeWidth=".015"/>
 </g>
}

function LiteNet({id,range,height,reach,aim,phase,matched,net}:Props){
 const watching=phase==='watch'
 const x=watching?.012:reach,y=watching?-1.51:-aim
 const escaped=phase==='dodge'&&matched
 return <svg viewBox={view} style={fill}>
   <svg x="-1.37" y="-1.076" width="1.89" height="1.89" viewBox="256 0 128 128" overflow="hidden">
     <image href={assetUrl('sprites/wandering-student/high-school-caretaker.webp')} width="512" height="256"/>
   </svg>
   <g transform={'translate('+x+' '+y+')'} stroke={palette[net]} fill="none" strokeWidth=".018" opacity=".73">
     {[-.3,-.14,0,.14,.3].map(v=><g key={v}>
       <line x1={v} x2={v} y1={-Math.sqrt(radius*radius-v*v)} y2={Math.sqrt(radius*radius-v*v)}/>
       <line y1={v} y2={v} x1={-Math.sqrt(radius*radius-v*v)} x2={Math.sqrt(radius*radius-v*v)}/>
     </g>)}
   </g>
   <g transform={'translate('+(range+(escaped?.77:0))+' '+(-height-(escaped?.265:0))+')'}><LiteSubject id={id}/></g>
   <line x1="-.216" y1=".02" x2={x} y2={y} stroke="#b57639" strokeWidth=".07" strokeDasharray={(Math.hypot(x+.216,y-.02)-radius)+' 2'}/>
   <circle cx={x} cy={y} r={radius} fill="none" stroke={palette[net]} strokeWidth=".064"/>
   <circle cx={x} cy={y} r={radius-.056} fill="none" stroke="#153d49" strokeWidth=".022"/>
 </svg>
}

// A grip, body and open weave. The shaft telescopes without
// changing the opening's size, keeping the player's chosen target authoritative.
function makeNet(T:typeof Three,kind:Props['net']){
 const group=new T.Group(),handle=new T.Group(),rim=new T.Group()
 group.add(handle,rim)
 const enamel=new T.MeshStandardMaterial({color:palette[kind],roughness:.43})
 const pine=new T.MeshStandardMaterial({color:0x174758})
 const trim=new T.MeshStandardMaterial({color:0xf8b95e,metalness:.25})
 function rod(r:number,x:number,end:number,material:Three.Material){
   const geo=new T.CylinderGeometry(r,r,end-x,9).rotateZ(Math.PI/2)
   const part=new T.Mesh(geo,material)
   part.position.x=(x+end)/2;handle.add(part)
   return part
 }
 const shaft=rod(.033,0,1,trim)
 rod(.054,-.118,.193,pine);rod(.06,.173,.217,enamel)
 rod(.06,-.123,-.082,trim)
 const yoke=new T.Mesh(new T.CylinderGeometry(.076,.059,.133,9).rotateZ(Math.PI/2),pine)
 const edge=new T.Mesh(new T.TorusGeometry(radius,.039,7,40),enamel)
 const seam=new T.Mesh(new T.TorusGeometry(radius-.032,.014,5,40),pine)
 rim.add(edge,seam,yoke)
 if(kind==='water'){
   rim.add(new T.Mesh(new T.TorusGeometry(radius+.043,.016,6,40),enamel))
 }
 const points:number[]=[],count=kind==='bug'?11:kind==='water'?7:8
 const loop=(a:number,f:number)=>{
   const r=(radius-.041)*Math.sqrt(1-f*f)
   points.push(r*Math.cos(a),r*Math.sin(a)-.125*f*f,-f*.55)
 }
 for(const side of [-1,1])for(let i=0;i<count;i++)for(let j=0;j<7;j++){
   for(const k of [j,j+1])loop((2*i+k*side)*Math.PI/count,k/7)
 }
 const threads=new T.BufferGeometry()
 threads.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const bag=new T.LineSegments(threads,new T.LineBasicMaterial({color:0xdffffa,transparent:true,opacity:.55,depthWrite:false}))
 rim.add(bag)
 const clip=new T.Group()
 for(const s of [-1,1]){
   const leaf=new T.Mesh(new T.SphereGeometry(.089,8,5).scale(.42,1,.44),kind==='basic'?trim:enamel)
   leaf.position.set(.026,s*.069,.052)
   leaf.rotation.z=-s*.76
   clip.add(leaf)
 }
 rim.add(clip)
 const axis=new T.Vector3(1,0,0),direction=new T.Vector3()
 function place(from:Three.Vector3,x:number,y:number,lag:number){
   handle.position.copy(from)
   rim.position.set(x,y,.43)
   direction.subVectors(rim.position,from)
   const len=direction.length()-radius
   handle.quaternion.setFromUnitVectors(axis,direction.normalize())
   shaft.position.x=len/2;shaft.scale.x=len
   yoke.position.copy(direction).multiplyScalar(-radius-.023)
   yoke.quaternion.copy(handle.quaternion)
   clip.position.copy(yoke.position);clip.quaternion.copy(yoke.quaternion)
   bag.rotation.y=lag*.53
   bag.rotation.x=.072+lag*.23
 }
 return {group,place}
}

function retire(T:typeof Three,group:Three.Object3D){
 const materials=new Set<Three.Material>()
 group.traverse(obj=>{
   if(obj instanceof T.Mesh||obj instanceof T.Line){
     obj.geometry.dispose()
     for(const m of [obj.material].flat())materials.add(m)
   }
 })
 materials.forEach(m=>m.dispose());group.removeFromParent()
}

const smooth=(t:number)=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)}
// No clock feeds back into the simulation. A switch to catch/dodge always
// finalises the sweep at the saved point, including when frames were skipped.
export default function FieldNetStage(props:Props){
 const {id,lowPower}=props
 const canvas=useRef<HTMLCanvasElement>(null)
 const update=useRef<null|((p:Props)=>void)>(null)
 const state=useRef(props)
 const [ready,setReady]=useState(false)
 useEffect(()=>{state.current=props;update.current?.(props)},[props])
 useEffect(()=>{
   const node=canvas.current
   setReady(false)
   if(!node||lowPower||typeof ResizeObserver==='undefined')return
   let stopped=false,teardown=()=>{}
   function stop(){
     if(stopped)return
     stopped=true;update.current=null
     node?.removeEventListener('webglcontextlost',fail)
     teardown()
   }
   function fail(){if(!stopped){stop();setReady(false)}}
   node.addEventListener('webglcontextlost',fail)
   async function mount(surface:HTMLCanvasElement){
     const [T,{sculptMonster},{loadFieldSenior}]=await Promise.all([import('three'),import('./monsterModels'),import('./fieldSenior')])
     if(stopped)return
     const context=surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
     if(!context)return fail()
     const release=()=>{if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()}
     teardown=release
     const senior=await loadFieldSenior()
     if(stopped){senior.dispose();return}
     teardown=()=>{senior.dispose();release()}
     const renderer=new T.WebGLRenderer({canvas:surface,context,alpha:true,antialias:true})
     const scene=new T.Scene()
     const camera=new T.OrthographicCamera(-1,1,1,-1,.1,12)
     camera.position.set(1.66,.72,6)
     const key=new T.DirectionalLight(0xfff7dc,1.87),rim=new T.DirectionalLight(0xbfecff,2.17)
     key.position.set(-2,4,5);rim.position.set(3,2,-3)
     const animal=sculptMonster(id)
     const slot=new T.Group()
     animal.pose(0,'idle',1)
     const body=new T.Box3().setFromObject(animal.parent,true)
     const centre=body.getCenter(new T.Vector3())
     const scale=(id==='glint'?.832:id==='ripple'?.821:.742)/Math.max(animal.size.y,animal.spinWidth)
     animal.parent.position.copy(centre).negate()
     slot.scale.setScalar(scale)
     slot.add(animal.parent)
     let p=state.current,net=makeNet(T,p.net),start=performance.now()
     scene.add(senior.root,slot,net.group,key,rim,new T.HemisphereLight(0xfffaff,0xfff4e6,1.788))
     const motion=matchMedia('(prefers-reduced-motion: reduce)')
     let frame=0,shown=true,w=0,h=0,last=-1,first=true
     function draw(now:number){
       frame=0
       if(stopped||!shown||document.hidden||!w||!h)return
       const watching=p.phase==='watch',swing=p.phase==='swing',caught=p.phase==='catch'
       const resting=motion.matches
       const elapsed=resting?2:Math.max(0,(now-start)/1000)
       const moving=!resting&&(watching||elapsed<(swing?.7:.72))
       if(last>=0&&now-last<41&&moving){wake();return}
       last=now
       const t=watching&&!resting?elapsed:0
       const path=watching?0:swing?smooth(elapsed/.7):1
       const arc=Math.sin(path*Math.PI)
       const x=.012+(p.reach-.012)*path-.13*arc
       const y=1.51+(p.aim-1.51)*path+.267*arc
       const hand=senior.pose(Math.atan2(y,x),resting)
       net.place(hand,x,y,arc+(watching?.045*Math.sin(t*2.8):0))
       const escaped=p.phase==='dodge'&&p.matched?smooth(elapsed/.43):0
       const flight=id==='glint'&&watching
       const turn=flight?.14*Math.sin(t*2.69):0
       const rise=flight?.067*Math.sin(t*5.38):id==='ripple'?.079*Math.sin(t*3.1):0
       slot.position.set(p.range+turn+escaped*.81,p.height+rise+escaped*.272,0)
       slot.rotation.y=-.38+(flight?.675*Math.sin(t*2.69):0)
       const kick=caught?smooth(elapsed/.72):0
       animal.pose(t,caught?'win':p.phase==='dodge'?'walk':'idle',kick)
       try{renderer.render(scene,camera)}catch{fail();return}
       if(first){first=false;setReady(true)}
       if(moving)wake()
     }
     function wake(){
       if(!stopped&&!frame)frame=requestAnimationFrame(draw)
     }
     function resize(){
       w=surface.clientWidth;h=surface.clientHeight
       if(!w||!h)return
       const half=Math.max(1.96,3.16*h/w)
       camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half
       camera.updateProjectionMatrix()
       renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,900/Math.max(w,h)))
       renderer.setSize(w,h,false);last=-1;wake()
     }
     const observer=new ResizeObserver(resize)
     const visibility=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{
       shown=entry.isIntersecting;if(shown)wake()
     }):null
     teardown=()=>{
       cancelAnimationFrame(frame)
       observer.disconnect();visibility?.disconnect()
       document.removeEventListener('visibilitychange',wake)
       motion.removeEventListener('change',wake)
       senior.dispose();retire(T,net.group);retire(T,slot);renderer.dispose();release()
     }
     update.current=next=>{
       if(next.id!==id)return
       if(next.phase!==p.phase)start=performance.now()
       if(next.net!==p.net){
         retire(T,net.group);net=makeNet(T,next.net);scene.add(net.group)
       }
       p=next;last=-1;wake()
     }
     observer.observe(surface);visibility?.observe(surface)
     document.addEventListener('visibilitychange',wake)
     motion.addEventListener('change',wake)
     resize()
   }
   void mount(node).catch(fail)
   return stop
 },[id,lowPower])
 const rendered=ready&&!lowPower
 return <div aria-hidden data-stage={rendered?'3d':'2d'} data-sweep={props.phase}
   style={{position:'relative',width:'100%',height:'100%',overflow:'hidden',borderRadius:'inherit',background:environment(id),pointerEvents:'none'}}>
   <Habitat {...props}/>
   {!rendered&&<LiteNet {...props}/>}
   {!lowPower&&<canvas key={id} ref={canvas} style={{...fill,opacity:rendered?1:0}}/>}
 </div>
}
