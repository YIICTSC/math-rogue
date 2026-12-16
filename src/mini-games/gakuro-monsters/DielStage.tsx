import {useEffect,useRef,useState} from 'react'
import type * as Three from 'three'

type Props={id:'wing'|'lantern'|'chime';step:0|1|2;lowPower:boolean}
const area={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'} as const
const view='0 0 400 240'
const skies={
 wing:'linear-gradient(#54b9e5,#ffe89c 60%,#8cbe66)',
 lantern:'linear-gradient(#112046,#205368 56%,#182c42)',
 chime:'linear-gradient(#595387,#e8a694 56%,#367697)'
}
// Fixed film coordinates, shared by the 3D camera and the illustrated view.
// The three poses are observation results, never a clock or a reaction test.
function frame(id:Props['id'],step:Props['step']){
 const water=id==='chime'
 const h=step===2?(water?153:154):step===1?(water?86:98):128
 const y=water?[169,193,97][step]:[117,163,106][step]
 return {x:[175,255,200][step],y,h}
}

function flower(x:number,y:number,s:number){
 return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
   <path d="M0 48Q8 24 0 0M2 32Q-12 7 -21 15Q-18 30 2 32M3 27Q14 7 24 8Q22 21 3 27" fill="#458451" stroke="#458451" strokeWidth="2"/>
   {[0,72,144,216,288].map(a=><ellipse key={a} cy="-8" rx="5.4" ry="8" fill="#fff8cd" transform={'rotate('+a+')'}/>)}
   <circle r="5" fill="#ffab2f"/>
 </g>
}
function Scenery({id}:Pick<Props,'id'>){
 const night=id==='lantern',water=id==='chime'
 return <svg viewBox={view} style={area}>
   {night?<g>
     <path d="M343 19a24 24 0 1 0 21 34q-27 8 -32 -11q-4 -14 11 -23" fill="#fff5c9"/>
     <path d="M-5 0L33 0 10 48 39 80 56 0 83 0 64 90 144 18 86 91 63 115 65 206 -5 206M408 0L384 0 368 78 325 38 355 84 368 100 352 195H409" fill="#092f40"/>
     <path d="M0 93Q112 65 203 93T402 85 M-20 116Q95 90 125 118T460 104 M-30 155Q120 128 200 147T410 145" stroke="#b2d9e9" strokeWidth="13" strokeLinecap="round" opacity=".25" fill="none"/>
     <path d="M14 81H94M43 112H170M289 103H367M257 76H302" stroke="#b7dcea" strokeWidth="3" strokeLinecap="round" opacity=".72"/>
   </g>:water?<g>
     <path d="M0 49Q20 25 42 39Q54 17 81 31Q93 24 113 42Q165 52 97 54H0M275 38Q304 19 331 24Q358 3 399 22V40Z" fill="#c9bad1" opacity=".58"/>
     <path d="M0 143L69 76 114 118 135 96 223 148 278 104 313 121 353 78 400 108V172H0Z" fill="#69648b"/>
     {Array.from({length:32},(_,i)=><path key={i} d={'M'+((i*47)%405)+' '+((i*23)%139)+'l-5 12'} stroke="#ffede3" strokeWidth={i%3?1.5:2.6} opacity=".75" strokeLinecap="round"/>)}
   </g>:<g>
     <circle cx="64" cy="47" r="36" fill="#fff88b" opacity=".34"/>
     <circle cx="64" cy="47" r="24" fill="#fffcc8"/>
     {Array.from({length:8},(_,i)=><path key={i} transform={'rotate('+i*45+' 64 47)'} d="M64 10v6" stroke="#fffce6" strokeWidth="3" strokeLinecap="round"/>)}
     <path d="M238 54q13 -15 27 -11q20 -36 46 -7q21 -12 30 8q43 0 25 10Z M-18 109q17 -21 33 -17q21 -36 43 5q38 2 29 12Z" fill="#fff" opacity=".81"/>
   </g>}
   <path d="M0 142Q60 89 170 153Q277 98 400 131V240H0Z" fill={night?'#164456':water?'#43587b':'#5ca57d'}/>
   <path d="M0 177Q100 132 210 168Q313 111 400 152V240H0Z" fill={night?'#16514c':water?'#23618a':'#86bd52'}/>
   {water?<path d="M0 159Q60 154 150 160T400 154V240H0Z" fill="#4286a6"/>:
      <path d="M0 170Q80 150 200 191T400 165V240H0Z" fill={night?'#143442':'#47855e'}/>}
   {id==='wing'&&<>{flower(102,176,.73)}{flower(337,156,.82)}{flower(49,162,.5)}</>}
 </svg>
}

function Foreground({id,step}:Props){
 const night=id==='lantern',water=id==='chime',reveal=step===2
 const {x}=frame(id,step)
 return <svg viewBox={view} style={area}>
   {water?<g>
     <path d="M0 165Q62 155 128 164T263 166T400 161V240H0Z" fill="#24628a" opacity={reveal?.62:step===1?1:.91}/>
     <path d="M-3 167Q46 155 124 165M311 167Q347 159 410 161M13 189h45m294 -4h37m-370 32h98m210 4h66" fill="none" stroke="#98d6ec" strokeWidth="3.5" strokeLinecap="round"/>
     {reveal?<g fill="none" stroke="#edffff" strokeWidth="3.75">
       <ellipse cx={x} cy="182" rx="68" ry="13"/>
       <ellipse cx={x} cy="182" rx="118" ry="29"/>
     </g>:<path d={'M'+(x-33)+' 166q36 7 66 -1'} stroke="#b7e7ef" strokeWidth="3" fill="none"/>}
   </g>:<>
     <path d="M0 149Q21 159 26 192Q38 132 59 128Q46 163 49 188Q72 148 103 164Q63 178 67 208Q120 179 167 212Q215 185 278 208Q316 162 333 173Q352 144 393 129L373 173L402 153V240H0Z" fill={night?'#0a2636':'#255948'}/>
     <path d="M186 226 Q224 192 247 210Q186 194 172 166Q211 153 251 191Q228 170 222 141Q252 142 266 179Q270 145 317 130Q307 165 277 185Q313 154 343 168Q325 194 298 204L345 222Z" transform={step===1?undefined:'translate(98 28)'} fill={night?'#11625e':'#509b55'}/>
     {night?<path d="M-10 201q62 -36 124 -5T236 204M274 216q64 -18 148 -22" stroke="#74c3c4" strokeWidth="6" opacity=".29" fill="none"/>:
       <>{flower(51,201,1.38)}{flower(106,222,.88)}{flower(351,203,1.18)}</>}
     {night&&reveal&&<g transform="translate(200 155)" stroke="#fff8a4" strokeWidth="3.5" strokeLinecap="round">
       {[-80,-55,-27,0,27,55,80].map(a=><path key={a} d="M0 28V42" transform={'rotate('+a+')'}/>)}
     </g>}
   </>}
 </svg>
}


function Painted({id,step}:Props){
 const {x,y,h}=frame(id,step)
 const night=id==='lantern',water=id==='chime',reveal=step===2
 return <svg viewBox={view} style={area}>
  <g transform={'translate('+x+' '+y+') scale('+h/120+')'} stroke="#152f48" strokeWidth="2.3" strokeLinejoin="round">
    {water?<g>
      {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
        <path d="M5 -26Q14 -58 35 -53L23 -26Q34 -26 51 -41Q53 -19 31 -15M4 1Q50 4 46 46Q36 16 20 14Q36 45 14 59Q23 22 4 19Z" fill="#8ce8fe"/>
        <circle cx="34" cy="-54" r="4" fill="#ffc966"/>
      </g>)}
      <path d="M0 6V39" strokeWidth="4"/>
      <ellipse cy="42" rx="7" ry="9" fill="#ffcd66"/>
      <path d="M-39 8Q-26 -72 11 -40Q31 -25 39 8Q11 35 -39 8Z" fill="#a394fa"/>
      <circle cy="-41" r="5" fill="#ffca66"/>
      {[-30,-20,-10,0,10,20,30].map((a,i)=><circle key={a} cx={a} cy={17-a*a/140} r="5.5" strokeWidth="1.4" fill={i%2?'#46c6ff':'#ddffff'}/>)}
    </g>:<g>
      {[-1,1].map(s=><g key={s} transform={'scale('+s+' 1)'}>
        <g transform={'scale('+(reveal?1:night?.62:.321)+' 1)'}>
          <path d="M3 2Q58 -11 79 -45Q92 0 53 9Q77 60 13 49L1 19Z" fill={night?'#19a994':'#de5981'}/>
          <path d="M9 4Q49 -7 73 -36M15 20Q42 18 49 45" stroke={night?'#a7ffe6':'#ffbbbb'} fill="none" strokeWidth="4"/>
          {reveal&&!night&&[[-8,9],[26,7]].map(([cy,r],k)=><g key={k}>
            <circle cx={k?36:54} cy={cy} r={r} fill="#ffde5e"/>
            <circle cx={k?36:54} cy={cy} r={r*.48} fill="#44234a" stroke="none"/>
          </g>)}
        </g>
        <path d="M4 -13Q5 -41 21 -52" fill="none" strokeWidth="3.2"/>
        <circle cx="22" cy="-52" r="5" fill="#ffd877"/>
      </g>)}
      <ellipse cy="33" rx="16.5" ry="24" fill={night?reveal?'#ffeb72':'#24505d':'#8c437f'}/>
      <path d="M-16 34H16M-13 45H13" strokeWidth="3"/>
      <ellipse cy="-3" rx="28" ry="23" fill={night?'#64e6c3':'#ed8ac2'}/>
    </g>}
    {[-1,1].map(s=><g key={s}>
      <ellipse cx={s*12} cy="-6" rx="4.5" ry="6" fill="#1f1e40" stroke="none"/>
      <circle cx={s*12-1} cy="-8" r="1.6" fill="white" stroke="none"/>
    </g>)}
    <path d="M-4 1Q0 7 4 1" fill="none" strokeLinecap="round"/>
  </g>
 </svg>
}


type SceneUpdate=(step:Props['step'])=>void
export default function DielStage({id,step,lowPower}:Props){
 const props={id,step,lowPower}
 const node=useRef<HTMLCanvasElement>(null)
 const update=useRef<SceneUpdate|null>(null)
 const current=useRef(step)
 const [loaded,ready]=useState<Props['id']|null>(null)
 useEffect(()=>{current.current=step;update.current?.(step)},[step])
 useEffect(()=>{
   const canvas=node.current
   ready(null)
   if(!canvas||lowPower||typeof ResizeObserver==='undefined')return
   let stopped=false,teardown=()=>{}
   function stop(){
     if(stopped)return
     stopped=true
     update.current=null
     canvas?.removeEventListener('webglcontextlost',fail)
     teardown()
   }
   function fail(){if(!stopped){stop();ready(null)}}
   canvas.addEventListener('webglcontextlost',fail)
   async function start(surface:HTMLCanvasElement){
     const [T,{sculptMonster}]=await Promise.all([import('three'),import('./monsterModels')])
     if(stopped)return
     const context=surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
     if(!context)return fail()
     const release=()=>{if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()}
     teardown=release
     const renderer=new T.WebGLRenderer({canvas:surface,context,alpha:true,antialias:true})
     teardown=()=>{renderer.dispose();release()}
     const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,1.2,-1.2,.1,12)
     camera.position.set(0,0,6)
     const key=new T.DirectionalLight(0xfff8d8,1.964),rim=new T.DirectionalLight(0xb8edff,2.62)
     key.position.set(-2.1,3.8,5);rim.position.set(2,3,-4)
     const animal=sculptMonster(id),slot=new T.Group()
     const motion=matchMedia('(prefers-reduced-motion: reduce)')
     let animation=0,started=performance.now(),last=-1,shown=false,first=true
     let previous=current.current,next=current.current
     animal.pose(0,'idle',1)
     const box=new T.Box3().setFromObject(animal.parent,true)
     const height=box.max.y-box.min.y
     animal.parent.position.copy(box.getCenter(new T.Vector3())).negate()
     slot.add(animal.parent)
     scene.add(slot,key,rim,new T.HemisphereLight(0xfffaff,0xffeee8,1.92))
     function paint(now:number){
       animation=0
       if(stopped||!shown||document.hidden)return
       const t=motion.matches?1:Math.min(1,Math.max(0,(now-started)/(next===2?1340:690)))
       if(last>=0&&now-last<44&&t<1){wake();return}
       last=now
       const p=Math.min(1,t*1.96),q=p*p*(3-2*p)
       const a=frame(id,previous),b=frame(id,next)
       const mix=(x:number,y:number)=>x+(y-x)*q
       const focus=mix(Number(previous===2),Number(next===2))
       const arc=Math.sin(Math.PI*t)
       const flash=next===2?1-.995*Math.sin(2*Math.PI*t)**2:1
       animal.pose(arc*.31,'idle',1)
       if('displayField' in animal)animal.displayField(focus,focus*flash)
       slot.position.set((mix(a.x,b.x)-200)*.01,(120-mix(a.y,b.y))*.01,0)
       slot.scale.setScalar(mix(a.h,b.h)*.01/height)
       slot.rotation.y=(id==='wing'?0:-.22*(1-focus))+.12*arc
       try{renderer.render(scene,camera)}catch{fail();return}
       if(first){first=false;ready(id)}
       if(t<1)wake()
     }
     function wake(){
       if(!stopped&&!animation)animation=requestAnimationFrame(paint)
     }
     function resize(){
       const w=surface.clientWidth,h=surface.clientHeight
       if(!w||!h)return
       const half=Math.max(1.2,2*h/w)
       camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half
       camera.updateProjectionMatrix()
       renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,960/Math.max(w,h)))
       renderer.setSize(w,h,false);last=-1;wake()
     }
     const resizeObserver=new ResizeObserver(resize)
     const visibility=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{
       shown=entry.isIntersecting;if(shown)wake()
     }):null
     teardown=()=>{
       cancelAnimationFrame(animation)
       resizeObserver.disconnect();visibility?.disconnect()
       document.removeEventListener('visibilitychange',wake)
       motion.removeEventListener('change',wake)
       const materials=new Set<Three.Material>()
       slot.traverse(o=>{
         if(o instanceof T.Mesh){
           o.geometry.dispose()
           for(const m of [o.material].flat())materials.add(m)
         }
       })
       materials.forEach(m=>m.dispose())
       renderer.dispose();release()
     }
     update.current=value=>{
       previous=next;next=value;started=performance.now();last=-1;wake()
     }
     shown=!visibility
     resizeObserver.observe(surface);visibility?.observe(surface)
     document.addEventListener('visibilitychange',wake)
     motion.addEventListener('change',wake)
     resize()
   }
   void start(canvas).catch(fail)
   return stop
 },[id,lowPower])
 const active=loaded===id&&!lowPower
 return <div aria-hidden data-stage={active?'3d':'2d'} data-diel-step={step}
   style={{position:'relative',height:'100%',width:'100%',overflow:'hidden',borderRadius:'inherit',pointerEvents:'none',background:skies[id]}}>
   <Scenery id={id}/>
   {!active&&<Painted {...props}/>}
   {!lowPower&&<canvas key={id} ref={node} style={{...area,opacity:active?1:0}}/>}
   <Foreground {...props}/>
 </div>
}
