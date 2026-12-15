import React from 'react'

type Props={id:'glidlet'|'skysail';variant?:boolean}

// A banked overhead view. The membrane extends from the ribs, not the arms.
// Each portrait is self-contained, including when both fighters are the same species.
export default function GliderLite({id,variant}:Props){
 const adult=id==='skysail'
 const ink='#182e39',ivory='#fff2ca',sand='#efc787'
 const body=variant?'#6e5897':adult?'#35625f':sand
 const stripe=variant?'#f6b7c5':adult?sand:'#4eaea7'
 const membrane=variant?'#e69ab7':'#84d5c4'
 const fan=adult?'M9 107Q75 124 112 74Q99 75 99 56Q84 61 80 43Q68 51 61 36Q52 47 42 34Q35 46 23 40L8 47Z':
   'M10 103Q65 113 88 75Q76 76 74 59Q62 66 57 49Q43 57 39 45Q34 54 15 50Z'
 const tips=adult?[[112,74],[99,56],[80,43],[61,36],[42,34],[23,40]]:[[88,75],[74,59],[57,49],[39,45]]
 return <svg aria-hidden="true" data-glider-badge={id} viewBox="0 0 240 180"
  style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1}}
  stroke={ink} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
  <ellipse cx="114" cy="166" rx={adult?67:45} ry="6" fill="#10203940" stroke="none"/>
  <g transform="rotate(10 120 90)">
   <path d="M108 67Q109 36 132 3Q126 31 132 67Z" fill={adult?ivory:body}/>
   <path d={adult?'M120 56L126 22L127 54Z':'M120 28L128 30M114 42L126 44'} stroke={stripe} fill={body} strokeWidth="4"/>
   {[-1,1].map(sign=><g key={sign} transform={'translate(120 0) scale('+sign+' 1)'}>
    <g data-glider-leg="rear" fill={body}>
     <path d="M6 62L34 42 30 29 23 24 30 23 33 15 37 23 45 20 39 31 45 47 19 73Z"/>
     <path d="M38 42L34 27" stroke={stripe} strokeWidth="4"/>
    </g>
    <g data-rib-fan="">
     <path d={fan} fill={membrane}/>
     {adult&&<path d="M12 104Q72 121 106 79Q95 78 90 68Q80 70 73 59Q65 66 56 51Q48 61 39 48Q29 59 12 49Z" fill={variant?'#a592da':'#e7ad54'} stroke="none"/>}
     {tips.map(([x,y],i)=><path key={i} d={'M15 '+(100-i*3)+' Q'+(x*.7)+' '+(107-i*12)+' '+x+' '+y} stroke={ivory} strokeWidth="2.6" fill="none"/>)}
     <path d={fan} fill="none"/>
    </g>
    <g data-glider-leg="front">
     <path d="M11 92L42 112 55 106 62 109 53 118 40 122 13 110Z" fill={body}/>
     <path d="M47 114Q48 100 55 103L55 109Q56 99 63 103L62 110Q65 101 70 106L67 115 54 119Z" fill={sand} strokeWidth="2"/>
    </g>
   </g>)}
   <path d="M120 44C142 42 139 79 134 112L106 112C101 79 98 42 120 44Z" fill={body}/>
   <path d="M120 45L124 69 134 56 127 77 120 87 113 77 106 56 116 69Z" fill={stripe} stroke="none"/>
   <g transform={adult?'translate(0 8)':'translate(-12 -5) scale(1.1)'}>
    {[-1,1].map(sign=><path key={sign} transform={'translate(120 0) scale('+sign+' 1)'}
     d={adult?'M10 105L22 70 25 87 39 76 35 95 43 94 31 116Z':'M10 105L29 86 29 96 37 96 27 116Z'} fill={stripe}/>)}
    <path d="M87 115C87 82 153 82 153 115L143 136Q120 158 97 136Z" fill={body}/>
    <path d="M94 127Q120 114 146 127Q120 162 94 127Z" fill={ivory} stroke="none"/>
    <path d="M113 134Q120 139 127 134" strokeWidth="2" fill="none"/>
    {[100,140].map(x=><g key={x}>
     <ellipse cx={x} cy="114" rx="8" ry="11" fill={adult?'#ffdb6e':'#83eceb'}/>
     <ellipse cx={x} cy="112" rx="4.5" ry="7" fill={ink}/>
     <circle cx={x-2} cy="109" r="3" stroke="none" fill="white"/>
    </g>)}
    <path d="M107 95L120 100 133 95 120 115Z" fill={stripe} stroke="none"/>
   </g>
  </g>
 </svg>
}
