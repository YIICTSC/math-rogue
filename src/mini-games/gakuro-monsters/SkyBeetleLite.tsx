import React from 'react'

type Props={id:'starroller'|'skybeetle';variant?:boolean}

// Low-power portrait. No timers, external files, filters or shared SVG ids:
// both sides of a battle can display the same creature at once.
export default function SkyBeetleLite({id,variant}:Props){
 const adult=id==='skybeetle'
 const ink='#121638',night=variant?'#163a54':'#29275e',blue=variant?'#24788b':'#444291'
 const glow=variant?'#82edce':'#8384ec',gold='#ffbf4b',lit='#fff0a0'
 const star='M0 -12 L3 -4 12 -4 5 2 7 11 0 6 -7 11 -5 2 -12 -4 -3 -4Z'
 return <svg aria-hidden="true" data-sky-beetle={id} viewBox="0 0 224 166"
   style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1}}
   stroke={ink} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
  <ellipse cx="111" cy="148" rx="99" ry="8" fill="#12163848" stroke="none"/>
  {/* Distant legs behind the thorax and far side of the rolling ball. */}
  <path fill="none" strokeWidth="9" d="M50 111L37 129 31 144H23 M83 108L96 126 88 140H81 M99 99L139 61 173 101"/>
  <g data-moss-ball="" transform={adult?'translate(171 101)':'translate(165 115) scale(.7)'}>
   <circle r="46" fill="#165b5a"/>
   <path fill="#42ac67" stroke="none" d="M-44 1A44 44 0 0 1 44 -2Q29 -10 22 6Q19 17 8 14Q-6 10 -14 23Q-28 29 -35 13Z"/>
   <path fill="#92d957" stroke="none" d="M-42 -13A44 44 0 0 1 37 -23Q23 -28 16 -18Q10 -10 0 -15Q-8 -14 -15 -7Q-27 1 -42 -13Z"/>
   <path d="M-23 -30l9 4 5 -10M9 2l7 -7 3 4M-8 32l8 -7 4 3M27 21l7 -8" stroke="#d8fa82" fill="none" strokeWidth="4"/>
   <path d="M2 -40Q-22 -47 -16 -62Q1 -63 2 -40Q6 -63 25 -58Q25 -41 2 -40Z" fill="#bcec58"/>
   {adult&&<g transform="translate(2 -11) rotate(18)">
    <path d="M-32 5L-10 2 2 -20 22 -8 35 -14" fill="none" stroke={lit} strokeWidth="2"/>
    <circle cx="2" cy="-20" r="4" fill={lit} stroke="none"/>
    <path d={star} transform="translate(-10 2) scale(.75)" fill={lit} strokeWidth="2"/>
   </g>}
  </g>
  <g transform={adult?'translate(0 0)':'translate(9 28) scale(.82)'}>
   {/* Two long folded wing cases open into a constellation fan. */}
   {adult&&<g data-star-fan="">
    <path d="M70 67Q84 15 142 8L129 32 149 28Q123 66 99 75Z" fill={night}/>
    <path d="M80 61Q94 36 135 14L117 40 137 34 101 63" fill={blue} stroke={gold}/>
    <path d="M92 67Q126 47 157 46Q141 73 105 85Z" fill={blue}/>
    <path d="M117 64L144 53" stroke={lit}/>
   </g>}
   <path d="M81 107L62 129 66 144H50M89 113L113 125 120 144H105" strokeWidth="10" fill="none"/>
   <path d="M62 128L66 139M113 126L118 137" stroke={blue} strokeWidth="5"/>
   <path d={adult?'M105 104L132 116 142 85 149 82':'M104 105L141 118 155 94 163 92'} strokeWidth="12" fill="none"/>
   <path d={adult?'M105 104L132 116 142 85 149 82':'M104 105L141 118 155 94 163 92'} stroke={gold} strokeWidth="5" fill="none"/>
   <path d="M40 97Q31 66 66 53Q110 37 124 77Q136 108 98 122Q51 132 40 97Z" fill={night}/>
   <path d="M42 86Q32 47 82 41Q117 38 128 76Q99 109 42 86Z" fill={blue}/>
   <path d="M55 62Q77 36 106 53Q90 48 64 72Z" fill={glow} stroke="none"/>
   <path d="M81 43Q107 46 114 75" fill="none" stroke={night}/>
   {/* Engraved gold belt follows the curvature of the shell. */}
   <path d="M61 81Q105 90 126 66L130 82Q106 111 63 100Z" fill={gold}/>
   <path d="M78 91Q105 94 126 77" stroke="#ad4a29" fill="none"/>
   <path d={star} transform="translate(99 89) rotate(-14) scale(1.15)" fill={lit} strokeWidth="2.4"/>
   <path d="M117 83l2 -6 5 2 -3 6Z" fill={ink} stroke="none"/>
   {/* Clubbed feelers on the young roller, a forked compass horn on the adult. */}
   <path d="M33 81Q19 69 22 55M58 78Q59 54 74 51" fill="none" strokeWidth="5"/>
   <ellipse cx="21" cy="53" rx="6" ry="8" fill={gold}/>
   <ellipse cx="75" cy="50" rx="7" ry="6" fill={gold}/>
   <path d="M12 99Q8 70 45 67Q82 64 85 94Q92 125 53 130Q17 132 12 99Z" fill={blue}/>
   {adult&&<path d="M30 74Q42 51 27 25L43 34 51 10 57 35 69 27Q55 54 56 73L44 84Z" fill={gold}/>}
   {adult&&<path d="M44 57L49 38 52 56 45 71Z" fill={lit} stroke="none"/>}
   <path d="M14 95Q24 81 41 91Q63 76 78 94Q88 119 50 125Q11 126 14 95Z" fill={ink} stroke="none"/>
   <path d={star} transform="translate(43 80) scale(.65)" fill={lit}/>
   {[28,57].map(x=><g key={x} stroke="none">
    <ellipse cx={x} cy="103" rx="5" ry={adult?8:10} fill="#77f5ee"/>
    <circle cx={x-1} cy="99" r="3" fill="white"/>
   </g>)}
   <path d="M39 113Q43 117 47 112" stroke={lit} fill="none" strokeWidth="2"/>
   <path d="M20 112l4 1M64 111l5 -1" stroke="#fa91a1"/>
  </g>
 </svg>
}
