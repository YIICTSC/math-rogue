import React from 'react'
import type * as Three from 'three'

// A higher skyline, different sky and light colour at each checkpoint.
// Floor numbers are one-based in the battle API.
const sky=[
  ['#66b6da','#ffdca7','#529cab','#8ff4af'],
  ['#468be7','#c3fffb','#4a8db8','#8bf6fd'],
  ['#ad5f97','#ffac7c','#af6884','#ffb8b7'],
  ['#413b84','#bba9fa','#67509d','#c6b8ff'],
  ['#112455','#8a82db','#384583','#ffe381'],
]
const fill:React.CSSProperties={position:'absolute',inset:0,width:'100%',height:'100%',display:'block',pointerEvents:'none'}
export const TowerArena=React.memo(function TowerArena({floor,lite}:{floor:number;lite:boolean}){
  const [high,horizon,skyline,trim]=sky[floor-1]
  return <svg aria-hidden data-tower={floor} viewBox="0 0 500 200" preserveAspectRatio="none" style={{...fill,background:'linear-gradient('+high+','+horizon+' 53%)'}}>
    <circle cx={floor===5?325:192} cy={floor===5?39:70} r={floor===5?22:27} fill="#fff5d1"/>
    {floor>=4&&<path stroke="#fffce0" strokeWidth="1.7" d="M76 27h2m38 18h2m75-17h2m183 2h2m49 20h2M277 55h2M296 20h2M148 34h2M179 57h2"/>}
    <path fill={skyline} transform={'translate(0 '+(floor-1)*13+')'} d="M0 26H25V43H39V19H54V52H74V38H90V82H97V56H128V79H148V39H162V21H172V37H179V64H211V49H230V66H273V32H294V47H312V56H360V46H396V60H408V26H434V55H447V14H463V41H500V125H0Z"/>
    <path opacity=".7" fill="#f1f9ff" transform={'translate(0 '+(16-floor*5)+')'} d="M0 98V64Q28 51 54 69Q88 43 132 76Q156 60 184 78Q243 53 288 81Q316 63 334 74Q382 57 424 66Q472 32 500 52V130Z"/>
    <path fill="#133453" d="M0 0H65L84 87H99L90 0H99L111 95H175L171 0H178L184 95H316L322 0H329L325 95H389L401 0H410L401 87H416L435 0H500V200H0Z"/>
    <path fill="#345878" d="M0 0H50L65 76H0ZM500 0H450L435 76H500Z"/>
    <path stroke={trim} strokeWidth="4" fill="none" d="M22 5L35 62H53M478 5L465 62H447"/>
    <path stroke="#163854" strokeWidth="4" fill="none" d="M0 44Q250 79 500 44M0 72Q250 97 500 72"/>
    <path stroke="#b6eff9" strokeWidth="2" fill="none" d="M0 42Q250 77 500 42"/>
    {/* The research core is a double helix inside a transparent chamber. */}
    <path fill="#143451" d="M218 0H282V89L298 102H202L218 89Z"/>
    <path fill="#21526a" d="M224 0H276V89H224Z"/>
    <path fill="none" stroke="#bce7ff" strokeWidth="1.4" d="M238 24h24m-27 7h30m-25 7h20m-20 12h20m-25 7h30m-27 7h24m-22 12h20"/>
    <path fill="none" stroke={trim} strokeWidth="3.5" d="M250 17C303 45 198 44 250 69Q263 75 265 84"/>
    <path fill="none" stroke="#f5f9ff" strokeWidth="3.5" d="M250 17C197 45 302 44 250 69Q237 75 235 84"/>
    <path fill="#152c48" d="M0 79H88L182 87H318L412 79H500V200H0Z"/>
    <path fill="#386281" d="M0 87H88L182 95H318L412 87H500V200H0Z"/>
    <path fill="none" stroke={trim} strokeWidth="2.2" d="M0 91H88L182 99H318L412 91H500"/>
    <path d="M222 85H278L346 128H154Z" fill="#243f61"/>
    {[0,1,2,3].map(i=><path key={i} stroke="#6b9db1" strokeWidth="4.5" d={'M'+(218-14*i)+' '+(87+9*i)+'h'+(64+28*i)}/>)}
    <path fill="#6994a5" d="M0 160L131 117H369L500 160V200H0Z"/>
    <path fill="#97bfc2" d="M0 182L131 127H369L500 182V200H0Z"/>
    <path stroke="#588395" strokeWidth="1.7" fill="none" d="M32 200L153 126M468 200L347 126M190 200L216 126M310 200L284 126M31 169H469M96 142H404"/>
    <path stroke={trim} strokeWidth="2" fill="none" d="M0 178L131 123H369L500 178M250 130V200"/>
    <path fill="#427291" stroke={trim} strokeWidth="2" d="M250 144L273 155L250 166L227 155Z"/>
    <path fill={trim} d="M235 156L250 148L265 156L250 153Z"/>
    {lite&&[0,1].map(i=><g key={i} transform={i?'translate(341 170)':'translate(159 170)'}>
      <ellipse cy="6" rx="77" ry="14" fill="#203553"/>
      <ellipse rx="77" ry="14" fill="#497187" stroke={trim} strokeWidth="2"/>
      <ellipse rx="66" ry="11" fill="#bfe2df" stroke="#eaffff" strokeWidth="1.7"/>
    </g>)}
  </svg>
})

export function TowerIntent({floor,intentLabel,english}:{floor:number;intentLabel?:string;english?:boolean}){
  const title=(english?'Tower ':'研究塔 ')+floor+'F'
  return <div style={{...fill,containerType:'size'}} aria-hidden>
    <div data-tower-intent style={{position:'absolute',left:0,top:0,width:'100%',height:'clamp(17px,15%,30px)',
      display:'flex',alignItems:'center',justifyContent:'space-between',gap:'.3em',paddingInline:'.72em',
      boxSizing:'border-box',fontVariantNumeric:'tabular-nums',color:'#fff',fontWeight:800,fontSize:'clamp(10px,min(3.75cqw,10cqh),16px)',
      background:'#0d2643',letterSpacing:0,lineHeight:1.16,whiteSpace:'nowrap',borderBottom:'1px solid '+sky[floor-1][3]}}>
      <span>{title}</span>
      <svg style={{height:'1em',width:'4.2em',marginRight:'auto'}} viewBox="0 0 80 20" aria-hidden>
        {[1,2,3,4,5].map(n=><path key={n} d={'M'+(n*16-13)+' 18v-'+(n*3)+'h10v'+(n*3)+'Z'} fill={n<=floor?sky[floor-1][3]:'none'} stroke={n===floor?'#fff':'#bcd3e3'} strokeWidth={n===floor?2:1}/>)}
      </svg>
      {intentLabel&&<span style={{overflow:'hidden',textOverflow:'ellipsis',color:'#fffce0'}}>{intentLabel}</span>}
    </div>
  </div>
}

// Two small stepped turntables, one opaque draw each. The rings are
// physically below the contact shadows, not screen-space decorations.
export function installTower(T:typeof Three, scene:Three.Scene, floor:number){
  const trim=sky[floor-1][3]
  const bands:[number,number,string][]=[
    [.82,-.109,'#172e45'],[1,-.091,'#243852'],[1,-.069,trim],[.98,-.057,trim],
    [.96,-.053,'#244969'],[.94,-.035,'#426785'],[.94,-.025,'#cbf8ff'],
    [.9,-.017,'#6d94ac'],[.83,-.017,'#527890'],[.79,-.008,trim],[.75,-.008,trim],[.73,-.008,'#b8e0df'],[0,-.008,'#b8e0df'],
  ]
  const geometry=new T.LatheGeometry(bands.map(([x,y])=>new T.Vector2(x,y)),32)
  const colors=bands.flatMap(([,,c])=>new T.Color(c).toArray())
  geometry.setAttribute('color',new T.Float32BufferAttribute(Array(33).fill(colors).flat(),3))
  const material=new T.MeshBasicMaterial({vertexColors:true})
  const left=new T.Mesh(geometry,material),right=left.clone()
  scene.add(left,right)
  return (gap:number)=>{
    const radius=Math.min(.84,gap*.91)
    left.position.set(-gap,-.711,.42)
    right.position.set(gap,-.455,-.472)
    left.scale.set(radius,1,.51)
    right.scale.set(radius,1,.51)
  }
}
