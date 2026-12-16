import React from 'react'
type Kind='novaBomb'|'waveRay'|'seekers'|'pulse'|'chain'|'stasis'
type P={x:number;y:number}
type Props={kind:Kind;age:number;x:number;y:number;points:P[];reduced:boolean;lowPower:boolean}
const palette:Record<Kind,[string,string,string]>={
  novaBomb:['#ed712f','#ffbd61','#ffe4b6'],
  waveRay:['#2a6adf','#61ccff','#caf8ff'],
  seekers:['#26ae8b','#70f4c4','#d2ffeb'],
  pulse:['#268fc1','#7de1eb','#d9ffff'],
  chain:['#914beb','#b58aff','#f1d9ff'],
  stasis:['#3e7bf5','#a0c2ff','#e4edff'],
}
const unit=(n:number)=>Math.min(1,Math.max(0,Number.isFinite(n)?n:.5))
const xy=(p:P)=>[unit(p.x)*1000,unit(p.y)*1000] as const
const attr=(x:number)=>Math.round(x*10)/10
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function Ring({p,r,color,alpha,shape='round',inner=false}:{p:P;r:number;color:string;alpha:number;shape?:'round'|'hex';inner?:boolean}){
  const size=Math.max(.5,r)
  return <div style={{position:'absolute',left:unit(p.x)*100+'%',top:unit(p.y)*100+'%',width:size+'vmin',
    aspectRatio:'1',transform:'translate(-50%,-50%)',opacity:alpha,pointerEvents:'none'}}>
    <svg viewBox="0 0 100 100" width="100%" height="100%">
      {shape==='hex'?<polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="none" stroke={color} strokeWidth={inner?1.1:2.2} strokeDasharray={inner?'2 3':undefined}/>:
        <circle cx="50" cy="50" r="46" fill="none" stroke={color} strokeWidth={inner?1.1:2.2} strokeDasharray={inner?'3 4':undefined}/>}
    </svg>
  </div>
}
export default function SubFx({kind,age,x,y,points,reduced,lowPower}:Props){
  const p={x:unit(x),y:unit(y)}
  const elapsed=Math.max(0,Number.isFinite(age)?age:0)
  if(elapsed>=60)return null
  const live=Math.min(1,elapsed/54)
  const t=reduced?.56:live
  const fade=reduced?.48:Math.min(.9,(1-live)*1.45)
  const [rim,core,tip]=palette[kind], [px,py]=xy(p)
  const observed=points.filter(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)).slice(0,lowPower?3:6).map(v=>({x:unit(v.x),y:unit(v.y)}))
  const closest=observed[0]??{x:p.x,y:.10}
  const [tx,ty]=xy(closest)
  const arc=(to:P,j:number)=>
    `M ${px} ${py} Q ${attr(mix(px,to.x*1000,.54)+(j%2?-1:1)*(182-j*12))} ${attr(mix(py,to.y*1000,.48)-110)} ${attr(to.x*1000)} ${attr(to.y*1000)}`
  const zig=(from:P,to:P,n:number)=>{
    const [ax,ay]=xy(from),[bx,by]=xy(to),dx=bx-ax,dy=by-ay
    const len=Math.max(1,Math.hypot(dx,dy))
    const ox=-dy/len,oy=dx/len,amp=12+n*2
    return `M ${ax} ${ay} `+Array.from({length:7},(_,k)=>{
      const f=(k+1)/8,v=(k%2?1:-1)*amp*Math.sin(Math.PI*f)
      return `L ${attr(mix(ax,bx,f)+ox*v)} ${attr(mix(ay,by,f)+oy*v)}`
    }).join(' ')+` L ${bx} ${by}`
  }
  const paths=kind==='seekers'?(observed.length?observed:[{x:Math.max(.05,p.x-.21),y:.20},{x:Math.min(.95,p.x+.21),y:.20},{x:p.x,y:.10}]).map(arc):[]
  const links=kind==='chain'?(observed.length?observed:[{x:p.x,y:.18}]).map((q,j)=>zig(j?observed[j-1]:p,q,j)):[]
  const focus=kind==='novaBomb'?{x:mix(p.x,closest.x,.44),y:mix(p.y,closest.y,.57)}:kind==='stasis'?{x:mix(p.x,closest.x,.64),y:mix(p.y,closest.y,.67)}:p
  const wave=kind==='waveRay'?`M ${px} ${py} Q ${attr(mix(px,tx,.40)-35)} ${attr(mix(py,ty,.41))} ${tx} ${ty}`:''
  return <div aria-hidden="true" data-sub-fx={kind} data-sub-fx-age={elapsed} style={{position:'absolute',inset:0,overflow:'hidden',pointerEvents:'none',zIndex:3}}>
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" width="100%" height="100%" focusable="false"
      style={{position:'absolute',inset:0,overflow:'hidden',opacity:fade}}>
      {wave&&<g fill="none" strokeLinecap="round">
        <path d={wave} stroke={rim} strokeOpacity=".43" strokeWidth={52+13*(1-t)} />
        <path d={wave} stroke={core} strokeOpacity=".80" strokeWidth={24} />
        <path d={wave} stroke={tip} strokeWidth={7} />
      </g>}
      {paths.map((d,j)=><g key={j} fill="none" strokeLinecap="round">
        {!lowPower&&<path d={d} stroke={rim} strokeOpacity=".45" strokeWidth="35" />}
        <path d={d} pathLength="100" stroke={core} strokeWidth="11" strokeDasharray="28 72" strokeDashoffset={15-78*t}/>
        <path d={d} pathLength="100" stroke={tip} strokeWidth="6" strokeDasharray="5 95" strokeDashoffset={7-78*t}/>
      </g>)}
      {links.map((d,j)=><g key={j} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={rim} strokeOpacity=".55" strokeWidth="31" />
        <path d={d} stroke={tip} strokeWidth="8" />
      </g>)}
      {(kind==='novaBomb'||kind==='stasis')&&Array.from({length:lowPower?6:12},(_,j)=>{
        const a=j*Math.PI*2/(lowPower?6:12)
        const r=(kind==='novaBomb'?84+440*t:106+217*t)*(j%3===0?.78:1)
        const [ux,uy]=xy(focus)
        return <line key={j} x1={attr(ux+Math.cos(a)*r*.82)} y1={attr(uy+Math.sin(a)*r*.82)}
          x2={attr(ux+Math.cos(a)*r)} y2={attr(uy+Math.sin(a)*r)}
          stroke={j%2?core:tip} strokeWidth={kind==='novaBomb'?5:3} strokeLinecap="round" opacity=".72"/>
      })}
    </svg>
    {kind==='novaBomb'&&<><Ring p={focus} r={12+78*t} color={core} alpha={fade}/>
      {!lowPower&&<Ring p={focus} r={7+57*t} color={tip} alpha={fade*.62} inner/>}</>}
    {kind==='pulse'&&<><Ring p={p} r={22+23*t} color={core} alpha={fade} shape="hex"/>
      <Ring p={p} r={16+15*t} color={tip} alpha={fade*.65} shape="hex" inner/></>}
    {kind==='stasis'&&<><Ring p={focus} r={17+21*t} color={core} alpha={fade} shape="hex"/>
      <Ring p={focus} r={12+16*t} color={tip} alpha={fade*.7} inner/></>}
    {(kind==='chain'||kind==='seekers'||kind==='waveRay')&&observed.map((q,j)=>
      <Ring key={j} p={q} r={5+12*t} color={core} alpha={fade*.8} shape={kind==='chain'?'hex':'round'} inner={kind==='seekers'}/>)}
  </div>
}
