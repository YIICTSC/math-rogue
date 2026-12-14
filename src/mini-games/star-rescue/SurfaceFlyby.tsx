import {memo,useLayoutEffect,useRef,useState} from 'react'
import {renderSurface} from './renderSurface'
import BiomeSkyline from './BiomeSkyline'
import './surface.css'

type Props={returning:boolean;route:'calm'|'ruins';tick:number;x:number;y:number;lowPower:boolean;reduced:boolean;backdrop:string}
function Flyby({returning,route,tick,x,y,lowPower,reduced,backdrop}:Props){
  const canvas=useRef<HTMLCanvasElement>(null)
  const [view,setView]=useState({w:1,h:1,skyWidth:1,skyHeight:1,horizon:1})
  const coast=route==='calm'
  const frame=reduced?0:tick,cx=reduced?.5:x,cy=reduced?.62:y
  useLayoutEffect(()=>{
    const surface=canvas.current!
    const world=surface.closest('.sr-root')!
    const stage=world.querySelector('.sr-free .sr-sky')
    if(!stage)return
    const measure=()=>{
      const full=surface.getBoundingClientRect(), sky=stage.getBoundingClientRect()
      if(!full.width||!sky.height)return
      const ratio=Math.min(devicePixelRatio||1,lowPower?1:1.5,(lowPower?950:1700)/Math.max(full.width,full.height))
      surface.width=Math.round(full.width*ratio);surface.height=Math.round(full.height*ratio)
      setView({w:full.width,h:full.height,skyWidth:sky.width,skyHeight:sky.height,
        horizon:sky.top-full.top+.31*sky.height})
    }
    measure()
    const ro=new ResizeObserver(measure)
    ro.observe(surface);ro.observe(stage)
    return ()=>ro.disconnect()
  },[lowPower])
  useLayoutEffect(()=>{
    const surface=canvas.current!,context=surface.getContext('2d')
    if(!context||view.w<=1)return
    context.setTransform(surface.width/view.w,0,0,surface.height/view.h,0,0)
    renderSurface(context,view,{returning,coast,tick:frame,x:cx,y:cy,lowPower})
  },[returning,view,frame,cx,cy,lowPower,coast])
  const {w,h,horizon}=view
  const imageLine=coast?.353:.43
  const height=Math.max(horizon/imageLine,(h-horizon)/(1-imageLine))*1.08
  const shift=(.5-cx)*.05+.008*Math.sin(frame*.004)
  const tilt=(cy-.58)*.011
  const land=(coast?'M-20 1H11L12 -2 20 -4 22 -9 28 -10 32 -4 39 -3 42 1H70L74 -2 82 -2 83 -5 87 -8 120 -9V2H-20Z':
      'M-20 3V-15L14 -5 26 -14 30 -7 46 1 62 1 73 -6 81 -4 94 -12 120 -10V4H-20Z')
  return <div aria-hidden="true" data-biome={route} data-planet-horizon={route} data-surface={coast?'coast':'valley'}
      data-scenery-tick={frame} className="sr-surface">
    <div data-drift-sky="" style={{position:'absolute',height,top:horizon-imageLine*height,
      width:Math.max(w*1.10,height*1.52),left:'50%',backgroundImage:'url("'+backdrop+'")',
      backgroundSize:'100% 100%',transform:'translate('+(-50+shift*100)+'%,'+tilt*100+'%)'}}/>
    <svg viewBox="0 -20 100 40" preserveAspectRatio="none" style={{position:'absolute',left:0,
      top:horizon-h*.16,width:'100%',height:'32%'}}>
      <g data-distance="terrain">
        <path d={land} transform={'translate('+shift*138+' 0)'} fill={coast?'#318ba6':'#1f7468'} opacity=".42"/>
        <path d={land} transform={'translate('+(-3+shift*176)+' 1.7) scale(1 .55)'}
          fill={coast?'#326594':'#2e8053'} opacity=".51"/>
      </g>
    </svg>
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" style={{position:'absolute',inset:0,width:'100%',height:'100%'}}>
      <BiomeSkyline route={route} t={frame/60} x={cx} lite={lowPower}/>
    </svg>
    <canvas ref={canvas} data-water={coast||undefined} data-causeway={!coast||undefined}/>
  </div>
}
const stamp=(p:Props)=>p.reduced?0:Math.floor(p.tick/(p.lowPower?5:2))
export const SurfaceFlyby=memo(Flyby,(a,b)=>a.returning===b.returning&&a.route===b.route&&a.lowPower===b.lowPower&&
  a.reduced===b.reduced&&a.backdrop===b.backdrop&&stamp(a)===stamp(b))
