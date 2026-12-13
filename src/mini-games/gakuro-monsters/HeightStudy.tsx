import {useEffect,useMemo,useRef,useState} from 'react'
import type * as Three from 'three'
import {assetUrl} from '../../utils/assetPaths'
import './heightStudy.css'

type Props={seen:readonly string[];lowPower:boolean;t:(ja:string,en:string)=>string;onClose:()=>void}
type View='group'|'line'|'hall'

// Visible bind-pose vertices, not asset.extras.height, actor collision
// bounds, or the separately fitted battle/photo poses. Units are internal.
// The pre-rendered stills use these same turns and 118 pixels per unit.
const models=[
 {id:'high-school-caretaker',name:['生物部の先輩','Club senior'],yaw:.08,w:.637262,h:1.688444},
 {id:'chalk',name:['チョークの精','Chalk Spirit'],yaw:0,w:.976,h:1.265002},
 {id:'golem',name:['チョーク・ゴーレム','Chalk Golem'],yaw:0,w:1.833,h:1.6265},
 {id:'schoolwyrm',name:['校舎の古龍','School Dragon'],yaw:-.86,w:3.656604,h:2.432}
]
function layout(available:typeof models,view:View){
 const list=available.filter((m,i)=>!i||view==='group'||(view==='hall')===(m.id==='schoolwyrm'))
 const width=Math.max(2.35,list.reduce((sum,m)=>sum+m.w+.4,.27))
 const height=Math.max(...list.map(m=>m.h))+.21
 let left=list.length===1?(width-list[0].w)/2:.335
 const slots=list.map(m=>{
  const x=left+m.w/2
  left+=m.w+.4
  return {...m,x}
 })
 return {slots,width,height}
}
type Chart=ReturnType<typeof layout>
type Engine={draw:(chart:Chart)=>void;dispose:()=>void}

function lightTable(canvas:HTMLCanvasElement,available:typeof models,ready:()=>void,failed:()=>void):Engine{
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
 if(!context)throw Error('WebGL unavailable')
 const gl=context
 const instances=new Map<string,{root:Three.Group;cx:number}>()
 let disposed=false,renderer:Three.WebGLRenderer|undefined
 let current:Chart|undefined,paint:((chart:Chart)=>void)|undefined

 function retire(root:Three.Group){
  const resources=new Set<{dispose:()=>void}>(),images=new Set<{close?:()=>void}>()
  root.traverse(o=>{
   const mesh=o as Three.SkinnedMesh
   if(!mesh.isMesh)return
   resources.add(mesh.geometry)
   if(mesh.skeleton)resources.add(mesh.skeleton)
   for(const material of [mesh.material].flat()){
    resources.add(material)
    for(const tex of Object.values(material)){
     if(tex?.isTexture){resources.add(tex);if(tex.image)images.add(tex.image)}
    }
   }
  })
  resources.forEach(r=>r.dispose())
  images.forEach(i=>i.close?.())
  root.removeFromParent()
 }
 function dispose(){
  if(disposed)return
  disposed=true
  canvas.removeEventListener('webglcontextlost',failed)
  instances.forEach(m=>retire(m.root))
  instances.clear()
  renderer?.dispose()
  if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()
 }
 canvas.addEventListener('webglcontextlost',failed)
 async function build(){
  const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')])
  if(disposed)return
  const scene=new T.Scene(),key=new T.DirectionalLight(0xfff2dc,1.97),rim=new T.DirectionalLight(0xb4ecff,2.45)
  key.position.set(-3.3,4.2,4.5)
  rim.position.set(3.2,3.1,-4.2)
  scene.add(key,rim,new T.HemisphereLight(0xfff9ed,0xffe1cf,1.81))
  await Promise.all(available.map(async m=>{
   const {scene:subject}=await new GLTFLoader().loadAsync(assetUrl('models/gakuro-monsters/'+m.id+'.glb'))
   if(disposed){retire(subject);return}
   const root=new T.Group()
   instances.set(m.id,{root,cx:0})
   root.add(subject)
   root.rotation.y=m.yaw
   root.updateMatrixWorld(true)
   const vertex=new T.Vector3(),box=new T.Box3()
   root.traverseVisible(o=>{
    const mesh=o as Three.Mesh
    if(!mesh.isMesh)return
    mesh.frustumCulled=false
    for(let i=0;i<mesh.geometry.getAttribute('position').count;i++)
     box.expandByPoint(mesh.getVertexPosition(i,vertex).applyMatrix4(mesh.matrixWorld))
   })
   // If a different revision of a model is served, do not stretch it to
   // fit an outdated measurement. Revert to the matched reference set.
   const size=box.getSize(vertex)
   if(!(Math.abs(size.x-m.w)<.001&&Math.abs(size.y-m.h)<.001))throw Error('Reference shape changed')
   root.position.y=-box.min.y
   instances.set(m.id,{root,cx:box.getCenter(vertex).x})
   scene.add(root)
  }))
  if(disposed)return
  const surface=new T.WebGLRenderer({canvas,context:gl,alpha:true})
  renderer=surface
  surface.setClearColor(0,0)
  const camera=new T.OrthographicCamera(0,1,1,0,.01,20)
  camera.position.set(0,0,7)
  paint=({slots,width,height})=>{
   instances.forEach(({root})=>{root.visible=false})
   for(const m of slots){
    const {root,cx}=instances.get(m.id)!
    root.visible=true
    root.position.x=m.x-cx
   }
   camera.right=width
   camera.top=height
   camera.updateProjectionMatrix()
   const density=Math.min(1600/width,800/height,Math.max(118,canvas.clientWidth*2/width))
   surface.setSize(Math.round(width*density),Math.round(height*density),false)
   surface.render(scene,camera)
   if(!surface.info.render.triangles||gl.isContextLost())throw Error('Frame unavailable')
  }
  if(current)draw(current)
 }
 function draw(chart:Chart){
  current=chart
  if(disposed||!paint)return
  try{paint(chart);ready()}
  catch{failed()}
 }
 void build().catch(()=>{if(!disposed)failed()})
 return {draw,dispose}
}

function Board({chart,lowPower,available}:{chart:Chart;lowPower:boolean;available:typeof models}){
 const canvas=useRef<HTMLCanvasElement>(null),engine=useRef<Engine|null>(null)
 const holder=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const node=canvas.current,host=holder.current
  if(lowPower||!node||!host)return
  let closed=false
  const fail=()=>{
   if(closed)return
   closed=true
   host.dataset.view='2d'
   engine.current?.dispose()
   engine.current=null
  }
  // Stills are visible and interactive immediately. No animation loop or
  // additional scene for zoom, and no automatic network retries.
  const ready=()=>{if(!closed)host.dataset.view='3d'}
  // StrictMode probes mount/unmount on the same canvas. Do not allocate
  // a context for a mount that did not survive the first microtask.
  queueMicrotask(()=>{
   if(closed)return
   try{engine.current=lightTable(node,available,ready,fail);engine.current.draw(chart)}
   catch{fail()}
  })
  return fail
 },[available,lowPower])
 useEffect(()=>{engine.current?.draw(chart)},[chart,available,lowPower])
 const {slots,width,height}=chart
 return <div className="gh-board" ref={holder} data-view="2d" aria-hidden="true">
  <div className="gh-span" style={{'--gh-ratio':width/height} as React.CSSProperties}>
   <div className="gh-plane">
    <i className="gh-rule" style={{bottom:models[0].h/height*100+'%'}}/>
    {slots.map((m,i)=><div key={m.id} className="gh-spot" style={{left:m.x/width*100+'%',width:m.w/width*100+'%',height:m.h/height*100+'%'}}>
     <b>{i+1}</b>
     <img alt="" draggable={false} src={assetUrl('sprites/gakuro-monsters/height/'+m.id+'.png')}
      style={{width:Math.ceil(m.w*118+2)/(m.w*118)*100+'%',height:(Math.ceil(m.h*118)+1)/(m.h*118)*100+'%'}}
      onError={e=>{e.currentTarget.hidden=true}}/>
    </div>)}
    {!lowPower&&<canvas ref={canvas}/>}
   </div>
  </div>
 </div>
}

export default function HeightStudy({seen,lowPower,t,onClose}:Props){
 const [view,choose]=useState<View>('group')
 const close=useRef<HTMLButtonElement>(null)
 useEffect(()=>{close.current?.focus({preventScroll:true});close.current?.closest('.gm-game')?.scrollTo({top:0})},[])
 const mask=models.map((m,i)=>(!i||seen.includes(m.id))?'1':'0').join('')
 const available=useMemo(()=>models.filter((_,i)=>mask[i]==='1'),[mask])
 const line=mask[1]==='1'&&mask[2]==='1',hall=mask[3]==='1'&&available.length>2
 const active=(view==='line'&&!line||view==='hall'&&!hall)?'group':view
 const chart=useMemo(()=>layout(available,active),[active,available])
 const intro=available.length===1
 const tab=(kind:View,name:string)=><button type="button" aria-pressed={active===kind} onClick={()=>choose(kind)}>{name}</button>
 return <section className="gm-height-study" data-height-study="">
  <header>
   <button type="button" ref={close} onClick={onClose}>{t('‹ 図鑑へ','‹ Guide')}</button>
   <h2>{t('生物室の背くらべ','Height lab')}</h2>
  </header>
  {hall?<div className="gh-views">
   {tab('group',t('全員','All'))}
   {line&&tab('line',t('進化の前後','Evolution'))}
   {tab('hall',t('古龍と比べる','Dragon'))}
  </div>:<p>{intro?t('今は先輩が基準だよ。対象の姿を発見したら、ここで一緒に比べよう。','Start with the senior. Discover a matching form to compare it here.'):line?t('進化の前後を先輩と比べてみよう。','Compare both forms with the senior.'):t('同じ縮尺で並べてみよう。','Compare at a shared scale.')}</p>}
  <Board key={mask+(lowPower?'L':'N')} chart={chart} lowPower={lowPower} available={available}/>
  <div className="gh-list" aria-live="polite">
   {chart.slots.map((m,i)=><article key={m.id}>
    <span><b>{i+1}</b>{t(m.name[0],m.name[1])}</span>
    <strong>{(m.h/models[0].h).toFixed(2)}{t(' 倍','×')}</strong>
   </article>)}
  </div>
  <div className="gh-info">
   <b>{t('黄線が先輩の高さ。試作モデルの比率で、公式身長ではありません。','Gold line: senior. Prototype model ratios, not official heights.')}</b>
   <p>{chart.slots.some(m=>m.id==='chalk')?t('最下点から頂点までを比較。チョークの精は浮いたかけらも含みます。','Lowest to highest point, including floating chalk fragments.'):t('同じ地面から一番高いところまでを比べています。','Measured from a shared baseline to the highest point.')}</p>
  </div>
 </section>
}
