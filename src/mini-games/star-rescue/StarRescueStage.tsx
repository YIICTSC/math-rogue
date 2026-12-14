import {useEffect, useLayoutEffect, useRef, useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'

type Pose={
  x:number; y?:number; bank?:number; aimX?:number; aimY?:number
  shot?:boolean; reducedMotion?:boolean; lowPower?:boolean; showpiece?:boolean; flight?:boolean
}

// Keep only the bytes, never WebGL objects. One flight shell spans title,
// pilot selection, all rounds and retries, and is collectible on game exit.
const flights=new WeakMap<Element,Promise<ArrayBuffer>>()

const fill={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'} as const

// Painted lacquer, teal canopy and a moving wave inside the light guides.
// View-space lighting keeps the silhouette readable without a cube map or post FX.
const vertexShader=`
  varying vec3 N, V, C;
  varying float bow;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    V=-p.xyz; N=normalMatrix*normal; C=color.rgb;
    bow=position.y;
    gl_Position=projectionMatrix*p;
  }`
const fragmentShader=`
  uniform float materialId, phase;
  varying vec3 N, V, C;
  varying float bow;
  void main(){
    vec3 n=normalize(N), v=normalize(V);
    vec3 key=normalize(vec3(-.55,.64,.67));
    vec3 edge=normalize(vec3(.9,.06,-.1));
    vec3 r=reflect(-v,n);
    float fresnel=pow(1.-clamp(dot(n,v),0.,1.),2.4);
    float stripe=1.-smoothstep(.035,.155,abs(dot(r,vec3(.45,.83,.18))-.59));
    float spec=pow(max(0.,dot(key,r)),30.);
    float rim=pow(max(0.,dot(edge,n)),3.);
    vec3 c=C*(vec3(.19,.25,.40)+vec3(.83,.79,.78)*max(0.,dot(key,n)));
    c+=vec3(.12,.52,1.)*(rim*.7+fresnel*.48)+vec3(.78,.93,1.)*(.69*spec+.115*stripe);
    if(materialId==1.){
      float deep=smoothstep(.2,.66,bow+.09*r.x+.018*r.y);
      c=mix(vec3(.003,.014,.056),vec3(.003,.42,.58),deep)
        +vec3(.035,.96,1.)*fresnel+vec3(.56,.93,1.)*(stripe*.54+spec+pow(max(0.,dot(n,normalize(vec3(-.34,.74,.59)))),80.));
    }else if(materialId==2.){
      float wave=pow(.5+.5*cos(bow*6.7+phase),3.);
      c=C*(.78+wave*.5)+vec3(.06,.48,.83)*wave;
      if(bow < -1.015)c=mix(c,vec3(.005,.29,.98),smoothstep(1.015,1.105,-bow));
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`

/** Coordinates are relative to the playfield, not the viewport. The DOM owns
 * motion and aim, so a delayed model or a lost context never interrupts play. */
export default function StarRescueStage(props:Pose){
  const {x,y=.82,aimX=x,aimY=.2,showpiece,shot,lowPower}=props
  const canvas=useRef<HTMLCanvasElement>(null)
  const {bank,reducedMotion,flight}=props
  const latest=useRef({bank,y,showpiece,reducedMotion,flight}), redraw=useRef<(()=>void)|null>(null)
  const [ready,setReady]=useState(false)
  // Physics rerenders on every tick. Only a changed pose should force a draw.
  useLayoutEffect(()=>{latest.current={bank,y,showpiece,reducedMotion,flight};redraw.current?.()},[bank,y,showpiece,reducedMotion,flight])
  useEffect(()=>{
    setReady(false)
    const node=canvas.current
    if(lowPower||!node||typeof ResizeObserver==='undefined')return
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    let stopped=false,frame=0
    let cleanup=()=>{}
    function stop(){
      if(stopped)return
      stopped=true;redraw.current=null
      cancelAnimationFrame(frame)
      node?.removeEventListener('webglcontextlost',fail)
      cleanup()
    }
    function fail(){if(!stopped){stop();setReady(false)}}
    node.addEventListener('webglcontextlost',fail)
    async function start(surface:HTMLCanvasElement){
      const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')])
      if(stopped)return
      const context=surface.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'})
      if(!context)return fail()
      const release=()=>{if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()}
      cleanup=release
      const shell=surface.closest('.sr-root')??surface
      let bytes=flights.get(shell)
      if(!bytes){
        const file=new T.FileLoader().setResponseType('arraybuffer')
        bytes=file.loadAsync(assetUrl('models/star-rescue/aurora.glb')).then(data=>{
          if(!(data instanceof ArrayBuffer))throw Error('Invalid Aurora model')
          return data
        })
        flights.set(shell,bytes)
      }
      const model=await bytes.then(data=>{
        if(stopped)return null
        return new GLTFLoader().parseAsync(data,'')
      }).catch(err=>{
        if(flights.get(shell)===bytes)flights.delete(shell)
        throw err
      })
      if(!model)return
      const ship=model.scene
      function dispose(){
        ship.traverse(obj=>{
          if(obj instanceof T.Mesh){
            obj.geometry.dispose()
            for(const mat of [obj.material].flat())mat.dispose()
          }
        })
      }
      if(stopped){dispose();return}
      cleanup=()=>{dispose();release()}
      const phase={value:0}
      for(const [index,name] of ['Ceramic','Lagoon','Guides'].entries()){
        const obj=ship.getObjectByName(name)
        if(!(obj instanceof T.Mesh))return fail()
        obj.material.dispose()
        obj.material=new T.ShaderMaterial({
          uniforms:{materialId:{value:index},phase},vertexShader,fragmentShader,vertexColors:true
        })
      }
      const scene=new T.Scene(), camera=new T.PerspectiveCamera(31,1,.1,20)
      scene.add(ship)
      // Soft ion trails. No postprocessing passes or texture downloads.
      const flareGeometry=new T.PlaneGeometry(.55,.55)
      const flareMaterial=new T.ShaderMaterial({
        vertexShader:`
          varying vec2 q;
          void main(){
            q=uv*2.-1.;
            vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
            gl_Position=projectionMatrix*(center+vec4(position.xy,0.,0.));
          }`,
        fragmentShader:`
          varying vec2 q;
          void main(){
            vec2 p=q*vec2(1.3,.95);
            float d=dot(p,p);
            gl_FragColor=vec4(.06,.61,1.,.99*exp(-d*6.));
          }`,
        transparent:true,blending:T.AdditiveBlending,depthWrite:false
      })
      for(const sign of [-1,1]){
        const flare=new T.Mesh(flareGeometry,flareMaterial)
        flare.position.set(sign*.283,-1.116,.007)
        ship.add(flare)
      }
      const renderer=new T.WebGLRenderer({canvas:surface,context,antialias:true,alpha:true})
      cleanup=()=>{renderer.dispose();dispose();release()}
      renderer.debug.onShaderError=()=>{throw Error('Aurora material unavailable')}
      let last=0,shown=true,painted=false,dirty=true
      function wake(){
        if(!stopped&&!frame&&!document.hidden&&shown)frame=requestAnimationFrame(paint)
      }
      function refresh(){dirty=true;wake()}
      function paint(now:number){
        frame=0
        if(stopped||document.hidden||!shown||!surface.clientWidth||!surface.clientHeight)return
        const p=latest.current, still=motion.matches||p.reducedMotion
        if(dirty||now-last>=40){
          dirty=false;last=now
          const t=still?0:now*.001
          const bank=p.showpiece ? .54*Math.cos(t*.82):Math.max(-1,Math.min(1,p.bank??0))
          const roll=bank*(still ? .18:.53)
          ship.rotation.set(p.flight?-1.15+((p.y??.76)-.66)*.42:-.56+(p.showpiece?-.24:((p.y??.82)-.72)*.61),roll,-bank*.18,'ZXY')
          phase.value=t*3.1+roll*3.8
          try{renderer.render(scene,camera)}catch{fail();return}
          if(!painted){painted=true;setReady(true)}
        }
        if(!still)wake()
      }
      function resize(){
        const w=surface.clientWidth,h=surface.clientHeight
        if(!w||!h)return
        camera.aspect=w/h
        camera.position.z=4.84*Math.max(1,h/w)
        camera.updateProjectionMatrix()
        renderer.setPixelRatio(Math.min(2.5,Math.max(1.5,devicePixelRatio||1),680/Math.max(w,h)))
        renderer.setSize(w,h,false)
        refresh()
      }
      const observer=new ResizeObserver(resize)
      const view=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>{
        shown=entry.isIntersecting;if(shown)refresh()
      }):null
      cleanup=()=>{
        observer.disconnect();view?.disconnect()
        motion.removeEventListener('change',refresh)
        document.removeEventListener('visibilitychange',refresh)
        renderer.dispose();dispose();release()
      }
      redraw.current=refresh
      observer.observe(surface);view?.observe(surface)
      motion.addEventListener('change',refresh)
      document.addEventListener('visibilitychange',refresh)
      resize()
    }
    start(node).catch(fail)
    return stop
  },[lowPower])

  const size=showpiece?'100%':props.flight?'28%':'32%'
  const is3D=ready&&!lowPower
  return <div aria-hidden="true" data-aurora={is3D?'3d':'2d'} style={{...fill,pointerEvents:'none',overflow:'hidden',zIndex:props.flight?117:undefined}}>
    {!showpiece&&!props.flight&&<svg style={fill} viewBox="0 0 100 100" preserveAspectRatio="none">
      <line x1={x*100} y1={y*100} x2={aimX*100} y2={aimY*100} vectorEffect="non-scaling-stroke"
        stroke={shot?'#abfaff':'#7edbff'} strokeOpacity={shot ? .95:.58} strokeWidth={shot?4:1.5}
        strokeLinecap="round" strokeDasharray={shot?undefined:'3 6'}/>
    </svg>}
    <div style={{position:'absolute',left:x*100+'%',top:y*100+'%',transform:'translate(-50%,-50%)',width:size,height:size}}>
      {!is3D&&<img src={assetUrl('images/star-rescue/ship.webp')} alt="" draggable={false}
        style={{...fill,objectFit:'contain',transform:'rotate('+((props.bank??0)*10)+'deg) scale(.89)'}}/>}
      {!lowPower&&<canvas ref={canvas} style={{...fill,visibility:is3D?'visible':'hidden'}}/>}
    </div>
  </div>
}
