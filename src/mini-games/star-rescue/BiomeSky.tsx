import type {Route} from './flight'

// These ribbons and distant fixtures remain behind the HUD, the ship, and the
// entire collidable view. Automatic motion comes only from the flight clock.
export default function BiomeSky({route,t,x,lite}:{route:Route;t:number;x:number;lite:boolean}){
  const count=lite?7:14
  const fraction=(n:number)=>n-Math.floor(n)
  const items=(fn:(i:number,d:number)=>React.ReactNode)=>
    Array.from({length:count},(_,i)=>fn(i,fraction(i/count+t*.083)))
  const side=(i:number)=>i%2?1:-1
  const sway=Math.sin(t*.65)*1.25-x*4
  const pane=()=>{
    switch(route){
      case 'storm':return <>
        <g opacity=".65" fill="#887aa9">
          {items((i,d)=><ellipse key={i} cx={sway+50+side(i)*(32+d*26)} cy={21+8*Math.sin(i)} rx="18" ry="5"/>)}
        </g>
        {[-1,1].map(s=><g key={s} transform={'translate('+(50+s*(34+sway))+' 15) scale('+s+' 1)'}>
          <path d="M0 0 -5 11 -1 11 -8 23 -2 21 -11 37 2 18 -3 19 5 9 1 10 8 0" fill="#ffd587" opacity={.51+Math.sin(t*1.7+s)*.18}/>
          <path d="M6 4 0 13 10 21 7 26" fill="none" stroke="#fad6ac" strokeWidth=".5"/>
        </g>)}
        {items((i,d)=><line key={i} x1={i*100/count} x2={i*100/count-5} y1={86*d} y2={86*d+14} stroke="#bce2ff" strokeWidth=".18" opacity=".4"/>)}
      </>
      case 'vein':return <>
        {['#37dfde','#85f6ff','#fff2ac','#84f0ff'].map((color,i)=><path key={color} d="M25 106Q90 71 52 58T54 38L91 23"
          transform={'translate('+(sway+i*2)+' 0)'} fill="none" stroke={color} strokeWidth={i?1.4:14}
          opacity={i?.57:.18} strokeDasharray={i?'5 1':undefined} strokeDashoffset={t*3}/>)}
        {items((i,d)=><g key={i} transform={'translate('+(50+side(i)*(11+40*d))+' '+(37+46*d*d)+') scale('+(.2+d)+')'}>
          <path fill="#1c675e" d="M-8 0L-3 5 3 7 7 1Z"/><path fill="#93d7a6" d="M-8 0L0 -3 7 1 0 2Z"/>
          <path stroke="#83e1ff" d="M-2 1V10M1 2V7"/>
        </g>)}
      </>
      case 'ice':return <>
        <path d="M-4 80L50 39 104 80 104 100 -4 100Z" fill="#69d6ff" opacity=".35"/>
        {items((i,d)=><g key={i} transform={'translate('+(50+side(i)*(13+51*d)+sway)+' '+(44+45*d*d)+') scale('+((.18+d)*side(i))+' '+(.27+d)+')'}>
          <path fill="#90cdf2" d="M-7 0 -10 -22 -1 -36 5 -23 6 0Z"/>
          <path fill="#4a83cc" d="M-5 0 -1 -36 5 -23 6 0Z"/>
          <path fill="#edffff" d="M-10 -22 -1 -36 -4 -22Z"/>
          <path fill="#588ebb" opacity=".52" d="M-7 0 6 0 -2 10Z"/>
        </g>)}
      </>
      case 'mist':return <>
        {items((i,d)=><ellipse key={i} cx={i*10-6+4*Math.sin(i+t*.51)} cy={48+33*d} rx="29" ry="5.5" fill={i%2?'#cb9bdd':'#84d5e3'} opacity=".14"/>)}
        {[-1,1].map(s=><g key={s} transform={'translate('+(50+s*36+sway)+' 44) scale('+(-s)+' 1)'}>
          <path fill="#fffbe2" d="M-3 19L-1 -6 1 -6 3 19Z"/>
          <path fill="#59406f" d="M-3 -8L0 -13 3 -8V-5H-3Z"/>
          <path fill="#ffecac" d="M-1 -7H2L28 -11V-2L1 -5H-1Z" opacity=".67" transform={'rotate('+9*Math.sin(t*.73+s)+')'}/>
        </g>)}
      </>
      case 'flare':return <>
        {items((i,d)=><g key={i} transform={'translate('+(50+side(i)*(12+49*d))+' '+(42+d*26+Math.sin(t*.67+i)*2)+') scale('+(.27+d)+')'}>
          <path fill="#854336" d="M-8 1L-3 9 3 6 8 0 4 -2 -5 -3Z"/>
          <path fill="#d9854a" d="M-3 9L-4 1 5 0Z"/><path fill="#ffdb7d" d="M-8 0L4 -2 8 0 -1 2Z"/>
        </g>)}
        {[0,1,2,3,4].map(i=><path key={i} d="M-9 4H108" strokeWidth=".66" stroke="#ffb35b" opacity=".52" transform={'translate(0 '+(36+i*9+sway)+') skewY(-8)'}/>)}
      </>
      case 'garden':return <>
        {[-1,1].map(s=><g key={s} transform={'translate('+(50+s*39+sway)+' 40) scale('+s+' 1)'}>
          <path d="M8 46Q-11 -8 3 -46M-3 33Q-6 12 -21 3M2 -3L-22 -14" fill="none" strokeWidth="6" stroke="#3e342d"/>
          {items((i,d)=><ellipse key={i} fill={i%2?'#8fce5b':'#387947'} cx={-13-i%3*3} cy={i*1.6-14+Math.sin(d*6.283)} rx="6" ry="3" transform={'rotate('+(i%3-1)*17+')'}/>)}
        </g>)}
        {items((i,d)=><path key={i} d="M0 0Q-4 -3 -4 0T0 0" fill="#dbef85" transform={'translate('+(50+side(i)*(21+d*26))+' '+(15+d*65)+') rotate('+(i+t)*28+')'}/>)}
      </>
      case 'rings':return <g transform={'rotate(-17 50 49) translate('+sway+' 0)'} fill="none">
        {[0,1,2,3].map(i=><ellipse key={i} cx="50" cy="42" rx={52+i*5} ry={17+i*4} strokeWidth={i%2?.52:2}
          stroke={i%2?'#ebcb92':'#c2ceff'} strokeDasharray="13 1 6 2 3 1" strokeDashoffset={t*2} opacity=".55"/>)}
        {items((i,d)=><path key={i} d="M-3 1L-1 -2 2 -1 3 1 0 2Z" fill="#baaaf0"
          transform={'translate('+(50+50*Math.cos(d*Math.PI*2))+' '+(42+24*Math.sin(d*Math.PI*2))+') rotate('+t*8+')'}/>)}
      </g>
      case 'forge':return <>
        <path d="M-4 100L43 43H52L94 100" fill="#d04a20" opacity=".62"/>
        {items((i,d)=><path key={i} d="M-7 0L1 -1 8 0 -2 2Z" transform={'translate('+(50+Math.cos(i)*29*d)+' '+(44+d*d*57)+') scale('+d+')'} fill="#ffd286"/>)}
        {[-1,1].map(s=><g key={s} transform={'translate('+(50+s*37+sway)+' 65)'}>
          <path d="M-9 14V-15H-5V-35H-1V-10H3V-24H7V14Z" fill="#3c283b"/>
          <path d="M-9 0H7M-9 4H7M-9 8H7M-5 -32H-1M3 -21H7" stroke="#ff9628"/>
          {items((i,d)=><circle key={i} cx={-3+Math.sin(i+d*5)*d*8} cy={-36-28*d} r={.5+d*5} fill="#9e726a" opacity={.34*(1-d)}/>)}
        </g>)}
      </>
      default:return null
    }
  }
  return <g data-biome={route} opacity=".78">{pane()}</g>
}
