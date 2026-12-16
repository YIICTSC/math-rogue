import React,{useId} from 'react'
import {starterEvolutionForms,type StarterEvolutionId} from './starterEvolutionForms'

export default function StarterEvolutionBadge({id,variant=false}:{id:StarterEvolutionId;variant?:boolean}){
 const {family,stage}=starterEvolutionForms[id], last=stage===4
 const uid=useId(),body='url(#'+uid+'a)',fin='url(#'+uid+'b)'
 const ramp=family==='fire'?['#ffae55','#b52751','#ffd174','#d93845']:family==='leaf'?['#9dd88a','#2a6650','#e0f4a4','#3b985f']:['#75d8e2','#274c93','#c4fffb','#3393bd']
 const face=family==='leaf'?'#ffe8bd':family==='fire'?'#fff1bd':'#eafffb'
 const iris=family==='fire'?'#e59633':family==='leaf'?'#aabc50':'#50abd9'
 const eye=(x:number,y:number,side:number)=><g transform={`translate(${x} ${y}) rotate(${side*7})`}>
  <ellipse rx="9.4" ry="12.1" fill="#1b2f3a"/><ellipse cy="-1" rx="7.1" ry="9.8" fill="#fffef3"/>
  <ellipse cy=".1" rx="5.5" ry="8.1" fill={iris}/><ellipse cy="-.1" rx="3.15" ry="6.9" fill="#172536"/>
  <ellipse cx="-2.5" cy="-4.25" rx="2.2" ry="2.6" fill="white"/>
  <circle cx="2.5" cy="4.4" r="1" fill="#fff3ce"/>
  <path d={`M-8 ${-10+side} Q0 -14 8 ${-10-side}`} fill="none" stroke="#263137" strokeWidth="2" strokeLinecap="round"/>
 </g>
 const glow=stage===4?'#fff3bc':'#e9ffff'
 return <svg data-starter-evolution={id} aria-hidden viewBox="0 0 260 216" preserveAspectRatio="xMidYMid meet"
  style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1,filter:variant?'hue-rotate(24deg)':undefined}}>
  <defs><linearGradient id={uid+'a'} x2="27%" y2="100%"><stop stopColor={ramp[0]}/><stop offset="1" stopColor={ramp[1]}/></linearGradient>
   <linearGradient id={uid+'b'} x2="67%" y2="99%"><stop stopColor={ramp[2]}/><stop offset="1" stopColor={ramp[3]}/></linearGradient>
  </defs>
  <ellipse cx="130" cy="199" rx={last?'82':'67'} ry="9" fill="#152e40" opacity=".13"/>
  <g stroke="#192833" strokeWidth="2.25" strokeLinejoin="round">
   {family==='fire'?<>
    {last&&<><path d="M91 94 A58 58 0 1 1 170 94" fill="none" stroke="#e59732" strokeWidth="5"/>
     <path d="M91 94 A58 58 0 1 1 170 94" fill="none" stroke="#ffe59c" strokeWidth="2"/>
     <path d="M130 8 l4 6 -4 6 -4 -6z" fill="#ffe58a" stroke="#d99436"/></>}
    {[-1,1].map(s=><g key={s} transform={s===-1?'translate(260 0) scale(-1 1)':undefined}>
     <path d={last?'M128 132 Q76 135 64 200 Q90 152 116 162 L132 157z':'M128 126 Q92 131 77 188 Q102 158 126 152z'} fill={fin}/>
     <path d={last?'M121 112 Q91 58 12 46 Q39 62 35 83 L18 80 Q31 102 57 111 L34 121 Q51 137 90 141 L68 156 Q100 156 127 137Z':'M118 108 Q77 69 25 65 L43 91 L28 92 Q47 117 75 118 L54 134 Q88 146 127 130z'} fill={body}/>
     <path d={last?'M28 52 Q81 83 99 117 M33 86 Q61 90 91 121 M60 119 Q82 124 106 124 M81 140 L116 128':'M36 73 Q76 85 101 115 M48 98 Q72 107 98 119 M68 129 L109 126'} fill="none" stroke="#ffb548" strokeWidth="4"/>
     <path d="M116 156 l-3 30 -11 7 h20 l-3-7 3-28z" fill="#fbba55"/>
    </g>)}
    {last&&<path d="M127 149 Q119 171 130 208 Q142 178 134 149Z" fill={fin}/>}
    <path d="M107 93 Q86 119 103 150 Q130 180 158 150 Q173 120 151 93Z" fill={body}/>
    <path d="M115 106 Q104 122 108 145 Q125 164 150 145 Q154 128 145 106 L128 128Z" fill={face}/>
    <path d="M95 78 L108 66 Q103 54 99 53 Q112 56 115 62 L118 43 L127 56 L131 33 L143 60 Q153 48 160 45 L153 67 Q177 83 160 112 Q130 130 101 111 Q88 101 95 78Z" fill={fin}/>
    <path d="M101 97 Q111 93 129 97 Q149 91 159 98 Q151 115 130 118 Q110 115 101 97Z" fill={face}/>
    {eye(111,87,-1)}{eye(149,87,1)}
    <path d="M117 103 Q125 98 131 101 Q142 100 147 105 L129 116Z" fill="#fcb458"/>
   </>:family==='leaf'?<>
    <path d="M105 102 Q75 95 56 115 Q54 123 43 120 L47 133 Q59 135 75 125 L83 163 L76 183 L85 190 H102 L99 183 L103 153 H153 L160 184 L157 190 H175 L178 184 L168 143 L178 114Z" fill={body}/>
    <path d="M97 119 Q86 129 85 147 M170 120 Q180 147 167 164 M106 154 L108 179 M159 152 L157 174" fill="none" stroke="#e5cf8c" strokeWidth="2.7"/>
    {[-1,1].map(s=><g key={s} transform={s===-1?'translate(260 0) scale(-1 1)':undefined}>
     <path d={last?'M144 80 Q165 53 192 19 M171 51 L164 24 M169 54 L196 54 M182 34 L211 25':'M144 82 Q159 57 170 35 M158 58 L153 43'} fill="none" stroke="#243836" strokeLinecap="round" strokeWidth="9"/>
     <path d={last?'M144 80 Q165 53 192 19 M171 51 L164 24 M169 54 L196 54 M182 34 L211 25':'M144 82 Q159 57 170 35 M158 58 L153 43'} fill="none" stroke="#edcd7a" strokeLinecap="round" strokeWidth="6"/>
     {(last?[[170,43],[188,22],[192,53],[208,26]]:[[165,43],[154,48]]).map(([x,y],i)=><g key={i}>
      <path d={`M${x} ${y} q2 -13 16 -15 q0 13 -16 15z`} fill={fin} strokeWidth="1.65"/>
      {last&&i%2===0&&<><path d={`M${x+8} ${y}m-6 0q-3 -7 4 -6q4 -6 7 1q8 1 3 6q1 7 -6 4q-7 4 -8 -5z`} stroke="#b98574" fill="#ffccb2" strokeWidth="1.2"/>
       <circle cx={x+9} cy={y-2} r="2.3" fill="#fff49c" strokeWidth="1"/></>}
     </g>)}
     <path d="M151 91 Q178 71 190 78 Q186 102 159 106Z" fill={fin}/>
     <path d="M159 94 Q177 81 183 82 Q175 97 160 100Z" fill="#efbe97" strokeWidth="1"/>
     <path d="M158 110 Q183 113 182 134 Q158 145 147 128Z" fill={fin}/>
    </g>)}
    <path d="M94 92 Q97 64 130 69 Q163 65 167 93 Q172 111 153 131 Q130 146 107 132 Q89 116 94 92Z" fill={body}/>
    <path d="M105 111 Q115 101 130 108 Q146 101 155 111 Q152 134 130 135 Q108 133 105 111Z" fill={face}/>
    {eye(109,100,-1)}{eye(151,100,1)}
    <path d="M123 115 Q130 111 137 115 Q131 120 127 119Z" fill="#504637"/>
    <path d="M123 124 Q131 129 138 124" fill="none" strokeWidth="1.4"/>
    <path d="M130 76 l5 6 -5 9 -5 -9z" fill="#f7d989" strokeWidth="1.25"/>
   </>:<>
    {[-1,1].map(s=><g key={s} transform={s===-1?'translate(260 0) scale(-1 1)':undefined}>
     <path d={last?'M136 155 Q162 172 220 192 Q176 211 140 185 L133 174Z':'M139 153 Q172 166 190 187 Q160 192 138 170Z'} fill={fin}/>
     <path d={last?'M144 105 Q178 79 240 65 Q226 104 209 116 L243 123 Q214 145 182 141 L201 153 Q171 155 151 138Z':'M144 112 Q177 94 207 92 Q195 117 176 126 L197 135 Q169 148 144 136Z'} fill={fin}/>
     <path d={last?'M228 73 Q198 108 166 117 M232 125 Q205 124 171 129 M190 149 L159 138':'M200 98 Q177 119 162 121 M192 136 L163 132'} fill="none" stroke="#efffff" strokeWidth="2.7" opacity=".85"/>
    </g>)}
    {last&&<path d="M128 73 Q120 36 157 23 Q143 52 146 75Z" fill={fin}/>}
    <path d="M105 102 Q85 137 97 165 Q114 184 128 174 Q141 186 160 167 Q169 145 157 104Z" fill={body}/>
    <path d="M111 109 Q98 137 112 159 Q130 174 148 159 Q159 138 147 109Z" fill={face}/>
    <path d="M100 83 Q84 81 73 62 Q95 62 109 76 Q131 54 151 76 Q169 60 185 62 Q174 81 161 84 Q179 109 153 125 Q131 141 107 126 Q83 110 100 83Z" fill={body}/>
    <path d="M100 105 Q113 96 130 106 Q148 96 164 105 Q157 128 130 128 Q104 129 100 105Z" fill={face}/>
    {eye(110,94,-1)}{eye(151,94,1)}
    <ellipse cx="130" cy="105" rx="6.5" ry="4.5" fill="#1a3146"/>
    <path d="M130 111 Q122 121 116 114 M130 111 Q138 121 144 114" fill="none" strokeWidth="1.6"/>
    <path d="M130 139 l9 -6 -4 14 -5 7 -5-7 -4-14z" fill={fin} strokeWidth="1.25"/>
   </>}
  </g>
  {last&&<g fill={glow} stroke="#e6be83" strokeWidth=".8">
   <path d="M33 47 l3 8 7 2 -7 2 -3 8 -3-8-6-2 6-2z"/>
   <path d="M227 35 l2 7 6 1 -6 2 -2 7 -2-7-6-2 6-1z"/>
  </g>}
 </svg>
}
