import React, {useEffect, useRef, useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import SkyBeetleLite from './SkyBeetleLite'
import GliderLite from './GliderLite'
import ExpansionBadge from './ExpansionBadge'
import LegendBadge from './LegendBadge'
import {LegendLandscape,legendSiteName} from './LegendLandscape'
import {legendEvidenceMeshes} from './legendEvidenceModel'
import {isLegendVisual} from './legendCreature'
import StarterEvolutionBadge from './StarterEvolutionBadge'
import {isStarterEvolution} from './starterEvolutionForms'
import BattleMarks from './BattleMarks'
import {expansionTraits} from './expansionSpecies'
import type {Motion} from './monsterModels'
import type * as Three from 'three'
import {installTower, TowerArena, TowerIntent} from './towerArena'

type StageProps = {
  monsterId: string
  legendHabitat?: boolean
  legendClueOnly?: boolean
  name: string
  mode?: 'battle'|'capture'|'evolution'|'dex'|'partner'
  allyId?: string
  allyName?: string
  opponentWatch?: {id:string;label:string}
  variant?: boolean
  allyVariant?: boolean
  nursery?: 'forest'|'water'
  action?: Motion
  actionKey?: number|string
  lowPower?: boolean
  className?: string
  english?: boolean
  workshop?: boolean
  habitat?: 'glass'|'tank'
  motionFrame?: number
  yard?: boolean
  cellar?: boolean
  coast?: boolean
  forest?: boolean
  water?: boolean
  mine?: boolean
  city?: boolean
  grove?: boolean
  classroom?: boolean
  tournament?: boolean
  tower?: number
  intentLabel?: string
  dragon?: boolean
  awakened?: boolean
  allyAwakened?: boolean
  stars?: boolean
  snow?: boolean
  volcano?: boolean
  cardEffect?:'burst'|'heal'|'absorb'|'guard'|'normal'
  cardName?: string
  actualDeltas?: {cleanse?:number|boolean;seed?:number;fruit?:number;damage?:number;awakened?:number;breath?:number;summon?:number;mirage?:number;combo?:number;dodged?:number;freeze?:number;frostCost?:number;frostLoss?:number;burn?:number;recoil?:number;charge?:number;discharge?:number;generated?:number;chain?:number;counter?:number;retaliation?:number;heal?:number;block?:number;poison?:number;weak?:number;effective?:boolean;damaging?:boolean;ratio?:number}
}

const silhouettes:Record<string,[string,string]> = {
  crab:['#4160b8',''], pincer:['#b93b48',''], bulwark:['#0670ad',''],
  gremlin:['#66cc66',''],
  hornet:['#ffcc00',''], goldfish:['#ff7733',''],
  stray:['#cb8148',''], crow:['#e0b000',''],
  schoolwyrm:['#81d7ff','M13 39H92V74H13Z'],
  oak:['#fbc14b','M26 30H82V65H26Z'],
  chalk:['#f0f0f0','M22 13H78V69H22Z'],golem:['#f0f0f0','M30 10H70V35H79V75H21V35H30Z'],
  scale:['#ecaf77','M16 52Q12 24 40 20L78 28L88 63L81 75L82 90L63 88L51 76L31 89L15 87L22 70Z'],
  shell:['#c48e63','M10 57L16 25L36 12L73 20L93 46L89 69L81 72L84 89L63 87L50 77L31 88L15 85L20 69Z'],
  fang:['#4ebced','M25 41L20 19L40 24L57 24L82 19L76 43L92 34L83 67L67 69L72 89L51 83L30 90L33 70L15 65L7 34Z'],
  wyrm:['#3586ce','M29 41L18 19L44 23L56 23L82 19L71 41L98 23L92 58L71 71L74 88L50 82L27 88L31 70L8 58L2 23Z'],
  wisp:['#85e4db','M27 35Q50 15 73 35Q106 8 88 46Q109 63 85 68L91 83L61 74L50 89L39 74L9 83L15 68Q-9 63 12 46Q-6 8 27 35Z'],
  bloom:['#24bcbb','M27 35Q50 15 73 35Q101 10 88 46Q105 63 85 68L91 83L61 74L50 91L39 74L9 83L15 68Q-5 63 12 46Q-1 10 27 35Z'],
  veil:['#724da6','M20 45L24 14L40 25Q50 21 60 25L76 14L80 45L93 75L74 68Q69 91 50 89Q31 91 26 68L7 75Z'],
  eclipse:['#573580','M21 44L19 11L37 25Q50 20 63 25L81 11L79 44L98 86L73 72Q64 94 50 89Q36 94 27 72L2 86Z'],
  fluff:['#f1f9fa','M23 54Q13 24 50 24Q87 24 77 54L93 73L76 69Q90 96 50 90Q10 96 24 69L7 73Z'],
  drift:['#f6ffff','M26 53Q13 24 50 24Q87 24 74 53L90 74L78 70Q90 95 50 90Q10 95 22 70L10 74Z'],
  floe:['#5a7a91','M21 49Q13 17 27 20L36 26Q50 21 64 26L73 20Q87 17 79 49L84 61L76 70Q97 83 98 69Q96 86 79 86Q51 96 20 86L22 72L13 60Z'],
  berg:['#adc8df','M19 49Q13 17 27 20L36 26Q50 21 64 26L73 20Q87 17 81 49L89 65L78 70Q97 82 98 67Q96 86 79 86Q51 96 20 86L22 72L11 65Z'],
  spring:['#ffa7b4','M22 50Q20 24 46 24Q80 21 78 52L93 74L74 68L67 83Q82 88 87 70Q96 90 67 91Q30 99 25 69L7 76Z'],
  geyser:['#ff7c9a','M21 52Q17 20 49 24Q81 20 79 52L96 77L77 74L72 80Q90 88 90 70Q99 88 71 91Q19 96 24 74L5 78Z'],
  cinder:['#504a65','M21 54Q16 30 45 27Q67 24 76 46L83 35L92 33L91 67L78 70L83 82L65 78L58 89L36 86L27 78L10 85L18 69L9 63Z'],
  caldera:['#513340','M18 50L33 24L35 11L65 11L74 33L80 46L88 35L94 34L91 68L78 70L85 88L68 80L57 88L33 85L23 80L8 86L15 69L8 60Z'],
  glidlet:['#80dfd0',''], skysail:['#f4c978',''],
  starroller:['#8ce6dd',''], skybeetle:['#f8bf72',''],
  earbat:['#77f1ec',''], sonarwing:['#ffcf68',''],
  conelet:['#b9eb49',''], skycone:['#50edb2',''],
  sledbug:['#ffc144',''], fanfoot:['#63daca',''],
  twinfin:['#ff8e93',''], layerbee:['#e472a3',''],
  pendhorn:['#92e9e3',''], tiltguard:['#ec975b',''],
  spark:['#323968','M18 47Q7 23 20 14Q33 8 40 25L58 25Q71 8 79 17L93 9L87 24L95 23L81 51L96 46L87 70L68 80L65 93L54 93L50 83L45 93H33L31 80L13 72L4 46Z'],
  volt:['#504598','M22 46L4 35L11 29L8 18L23 14L36 23L41 9L59 19L55 22Q70 8 78 16L94 6L89 24L98 22L78 51L96 45L88 72L69 80L65 93L54 93L50 83L45 93H33L31 80L13 72L4 46Z'],
  coil:['#73e8c4','M21 75Q5 39 29 33Q45 23 67 34Q93 37 93 64L94 84L19 88Q4 82 21 75Z'],
  dynamo:['#49ada6','M23 75Q8 43 24 33L41 25L62 29L67 17L83 25L96 52L93 67L96 85L20 88Q2 82 23 75Z'],
  geode:['#7673a0','M21 33L42 18L64 17L82 36L88 60L79 74L73 90L56 90L49 80L43 91L25 89L21 77L8 68L16 45Z'],
  basalt:['#575378','M31 22L67 20L74 38L92 45L95 72L84 79L73 69L77 93L56 93L51 80L44 93L24 92L27 70L17 80L4 74L9 47L27 38Z'],
  mole:['#a85943','M18 68Q10 32 25 32Q18 16 33 21L42 17L46 8L52 17L59 12L63 19Q84 13 78 33Q92 46 79 72L69 90H54L49 83L43 91H24Z'],
  miner:['#774343','M18 73L12 61L18 42Q8 18 27 22L38 19L45 5L51 17L63 12L67 19Q96 9 77 41L89 66L74 83L74 91H56L52 81L43 93H26Z'],
  caddis:['#ffc155','M6 51Q6 24 38 22L87 39Q99 44 89 58L29 73Q6 73 6 51Z'],
  weaver:['#69d9ce','M20 42L45 29L78 3L70 28L96 12L76 48L94 79L56 68L28 76L9 57Z'],
  rootlet:['#c0db48','M40 63Q7 37 76 6Q62 22 73 39Q84 58 55 65L68 84L54 83L46 70L28 82L23 72Z'],
  reedveil:['#5fb785','M36 62L4 37L18 34L9 12L33 21L50 3L66 22L91 12L83 36L96 41L62 61L80 83L65 80L55 66L51 89L43 83L42 67L22 81Z'],
  ripple:['#7abcff','M15 49Q16 17 50 13Q84 17 85 49L90 62Q83 69 76 65Q71 71 64 65Q57 72 50 65Q43 72 36 65Q29 71 24 65Q17 69 10 62Z'],
  chime:['#a384ef','M9 60L18 42L6 24L26 32L22 9L40 23L50 13L60 23L78 9L74 32L94 24L82 42L91 60Q83 69 76 65Q71 71 64 65Q57 72 50 65Q43 72 36 65Q29 71 24 65Q17 69 9 60Z'],
  reed:['#5fc785','M33 57Q12 42 25 29L34 24L55 22L72 26Q90 41 67 57Q85 65 81 79L69 73Q53 90 31 73L19 79Q15 65 33 57Z'],
  crane:['#31af94','M35 57Q18 45 27 29L47 19L71 24Q82 40 65 57L93 38L87 62L74 74L59 69L60 78H40L41 69L26 74L13 62L7 38Z'],
  glint:['#5ee2b3','M39 61Q8 72 9 47L26 42L13 26Q26 17 37 33Q57 15 64 33Q81 14 93 24L76 43L94 46Q93 67 62 63L57 76L40 74Z'],
  lantern:['#25aa92','M31 51Q2 35 6 12Q28 12 40 30Q50 23 59 31Q78 11 96 12Q95 34 71 51Q90 49 88 71L76 88L72 71L59 66L53 84L45 84L41 66L27 71L24 88L12 71Q9 48 31 51Z'],
  spore:['#ffce8b','M30 40L71 40L68 59L79 58L82 68L72 71L85 79L78 84L63 77L57 90L50 73L40 87L36 77L20 86L15 78L26 69L17 65L21 59L33 61Z'],
  cap:['#d98651','M27 39H74L68 58L79 62L80 68L74 72L92 78L82 87L66 78L57 92L50 79L39 91L33 78L19 89L8 78L24 71L19 63L34 58Z'],
  ember:['#ff9748','M28 52Q18 25 41 29Q31 12 58 7L52 18L70 12L62 28Q84 28 73 54L88 64L74 65Q74 84 60 84L63 92L47 89L32 92L37 83Q24 77 25 65L12 66Z'],
  blaze:['#ec5953','M30 60L12 58L4 27L29 44L32 33L22 21L42 24L52 6L55 21L76 16L66 32L71 47L97 22L89 61L72 59L63 80L74 91L53 87L27 90L38 82Z'],
  leaf:['#8bca58','M29 50Q13 53 8 28L33 32L47 23Q27 23 29 7Q48 9 50 21Q53 5 74 8Q71 27 54 23L69 34L93 24Q90 52 72 47L66 66L75 77L69 91H56L54 77H46L43 91H30L25 76L33 61Z'],
  grove:['#51ad6b','M27 48L9 33L27 34L13 21L5 22L6 15L16 16L22 5L26 12L24 20L40 29L50 22L60 30L77 20L75 6L83 10L84 17L94 15L94 22L87 21L71 37L92 30L71 51L65 71L71 91L56 92L51 78L45 93L30 91L34 71Z'],
  aqua:['#32c8ec','M28 39Q24 29 49 24L62 8L64 28Q76 26 79 47Q83 53 97 40Q95 69 67 65L66 73L81 78L61 86L48 74Q38 76 27 63Q8 66 2 40L23 48Z'],
  tide:['#398ecc','M27 44L11 19L36 29L48 5L57 28L85 17L73 45L97 31L93 67L64 62Q52 74 69 78L86 69L79 90Q49 94 41 72L27 62L7 69L1 32Z'],
  silk:['#ba95f8','M29 46L34 32L21 18L30 15L39 29L62 29L74 15L82 19L68 33L74 52L68 62Q83 89 52 93Q19 91 31 62Z'],
  wing:['#ed8fc1','M29 50Q4 41 7 9L41 31L35 15L47 28L56 28L64 14L59 33L94 10Q97 40 75 54Q99 69 80 87L58 75L51 93L40 75L13 88Q2 64 29 50Z'],
}
const fill:React.CSSProperties={position:'absolute',inset:0,width:'100%',height:'100%',display:'block'}
// Build seats in colour batches, not one DOM node per spectator. The
// championship also runs on the lightweight renderer without a canvas.
const TournamentArena=React.memo(function TournamentArena(){
  const palette=['#55c680','#43c1ee','#df9854','#f0d545','#fc794e','#98dcff','#c093f8','#ffbd44']
  const crowd=Array.from({length:8},()=>['',''])
  for(let row=0;row<3;row++)for(let seat=0;seat<49;seat++){
    const x=seat*10+5+row%2*4
    const y=54+row*9-Math.round((x-250)**2*.00031)
    if((seat+5)%10===0)continue
    const pair=crowd[(seat*5+row*11+Math.floor(seat/6))%crowd.length]
    const at='M'+x+' '+y
    pair[0]+=at+'m-4 5q4-7 8 0v2h-8Z'
    pair[1]+=at+'m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0'
  }
  return <svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path d="M0 35Q113 0 250 34T500 26V85H0Z" fill="#96d7df"/>
      <path d="M10 25L80 35L122 19L174 30L237 17L340 35L375 19L423 32L465 18L500 31V70H0Z" fill="#b9e7e6"/>
      <path d="M0 24L65 31V16H71V8H82V16H89V40L158 49V29H195V39H287V19H330V40L390 37V18H410V34L466 23L500 26V67H0Z" fill="#5d9ab9"/>
      <g fill="none" stroke="#ebffff" strokeWidth="2.6" opacity=".91">
        <path d="M0 0Q250 61 500 0M0 21Q250 70 500 21"/>
        {[0,1].map(i=><g key={i} transform={i?'translate(500 0) scale(-1 1)':undefined}>
          <path d="M3 42Q47 8 95 -2M79 53Q97 18 141 -2M142 53Q170 5 189 -2M217 54L228 0"/>
        </g>)}
      </g>
      <path d="M0 28Q250 74 500 28V91Q250 118 0 92Z" fill="#233c64"/>
      {crowd.map(([shirts,heads],i)=><g key={i}>
        <path d={shirts} fill={palette[i]} opacity=".88"/>
        <path d={heads} fill={i%3===0?'#dc9767':i%3===1?'#ffe2b7':'#efb796'}/>
      </g>)}
      <path d="M0 60Q250 103 500 60V200H0Z" fill="#174b63"/>
      <path d="M0 62Q250 105 500 62" fill="none" stroke="#efcd79" strokeWidth="3"/>
      <path d="M0 72Q250 111 500 72V200H0Z" fill="#4ca5a4"/>
      <path d="M0 82Q250 116 500 82V200H0Z" fill="#236678"/>
      <ellipse cx="250" cy="143" rx="266" ry="57" fill="#80c9b8" stroke="#b8e3d3" strokeWidth="1.6"/>
      <ellipse cx="250" cy="136" rx="205" ry="47" fill="#d5ead1" stroke="#f7da97" strokeWidth="4"/>
      <ellipse cx="250" cy="136" rx="182" ry="39" fill="#bddbcf" stroke="#fff6cf" strokeWidth="1.7"/>
      <path d="M250 91V181" stroke="#e9ffe8" strokeWidth="2"/>
      <ellipse cx="250" cy="136" rx="55" ry="21" fill="#98bdad" stroke="#eff7d4" strokeWidth="2"/>
      <path d="M241 124H259M245 125V133L230 145H270L255 133V125" fill="none" stroke="#eef6d6" strokeWidth="3"/>
      <path d="M250 141Q249 130 235 129Q237 139 250 141Q254 130 267 131Q262 141 250 141Z" fill="#f7edc1"/>
      {[0,1].map(i=><g key={i} transform={i?'translate(500 0) scale(-1 1)':undefined}>
        <path d="M0 0L146 22L143 30L0 7Z" fill="#253e69"/>
        <path d="M0 0L146 22L148 19L42 128L0 113Z" fill="#fff9c1" opacity=".083"/>
        {[0,1,2,3].map(k=><g key={k} transform={'translate('+(16+k*32)+' '+(3+k*5)+') rotate(9)'}>
          <path d="M0 0H24V24L12 33L0 24Z" fill={palette[i*4+k]} stroke="#132c55" strokeWidth="1.5"/>
          <path d="M2 4H22V7H2ZM2 22L12 28L22 22V25L12 31L2 25Z" fill="#fff4c4"/>
          <path d={['M6 18Q7 10 19 10Q16 20 6 18','M12 8Q2 20 12 20Q22 20 12 8','M4 18L9 10L13 15L16 12L21 18Z','M14 8L6 16H11L9 21L19 13H14Z',
            'M6 19Q3 14 13 8Q11 13 17 12Q22 17 16 20Z','M11 8V13L6 10L5 12L10 15L5 18L6 20L11 17V22H13V17L18 20L19 18L14 15L19 12L18 10L13 13V8Z','M8 8Q8 18 19 15Q14 24 6 18Q2 12 8 8','M12 8L14 12L20 13L16 16L17 21L12 18L7 21L8 16L4 13L10 12Z'][i*4+k]} fill="#2d4060"/>
        </g>)}
      </g>)}
  </svg>
})

function TournamentIntent({intentLabel,english}:Pick<StageProps,'intentLabel'|'english'>){
  const label=intentLabel||(english?'Championship':'全国大会')
  return <div style={{...fill,pointerEvents:'none',containerType:'size'}} aria-hidden>
    <div data-tournament-intent title={label} style={{position:'absolute',left:'50%',top:0,transform:'translateX(-50%)',
      width:'31%',maxWidth:248,display:'flex',alignItems:'center',justifyContent:'center',gap:'.26em',padding:'.16em .3em .23em',
      fontSize:'clamp(9px,min(3.3cqw,8.6cqh),16px)',lineHeight:1.22,boxSizing:'border-box',color:'#fffce1',fontWeight:800,letterSpacing:0,
      background:'#15294c',borderRadius:'0 0 .77em .77em',boxShadow:'0 2px #ffd97d'}}>
      <svg viewBox="0 0 24 24" style={{height:'1.26em',flex:'0 0 1.26em'}} aria-hidden>
        <path d="M5 5H1Q1 13 8 13M19 5H23Q23 13 16 13" fill="none" stroke="#f6be4f" strokeWidth="2"/>
        <path d="M5 2H19Q19 13 14 15V18L19 20V22H5V20L10 18V15Q5 13 5 2Z" fill="#ffd653"/>
        <path d="M7 3H10L11 12Q7 10 7 3" fill="#fff6bc"/>
      </svg>
      <span style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{label}</span>
    </div>
  </div>
}

function variantLabel(id:string|undefined,variant?:boolean,english?:boolean) {
  if(!variant)return ''
  if(id==='silk'||id==='wing')return english?' · Moondrop':'・月しずく'
  if(id==='ripple'||id==='chime')return english?' · Rainbow Ripple':'・虹の波紋'
  return ''
}
const isFan=(id:string)=>id==='twinfin'||id==='layerbee'
const isSensor=(id:string)=>isFan(id)||id==='pendhorn'||id==='tiltguard'

// The two sides are always screen-relative. No colour or animation cue is
// required: a static front view also serves as the offline study diagram.
function SenseBadge({id,frame}:{id:string;frame?:number}){
  const fan=isFan(id), adult=id==='layerbee'||id==='tiltguard'
  const overlap=fan&&frame===3, y=fan?(adult?70:85):(adult?71:91)
  const sides=[-1,1]
  return <svg aria-hidden data-sense-badge={id} data-sense-frame={frame} viewBox={fan?'-3 -3 166 134':adult?'-12 0 184 122':'-6 0 172 122'}
    style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1}} stroke="#332240" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
    {fan?<g>
      {sides.map(s=><g key={s} transform={'translate('+(80+13*s)+' '+(y-2)+') scale('+s+' 1) rotate('+(overlap?-97:adult?-46:-4)+')'}>
        {(adult?[0,1,2]:[0]).map(i=><g key={i} transform={'scale('+(1-i*.19)+')'}>
          <path fill={adult?['#ffdfd2','#fc988e','#b94570'][i]:'#ed828a'} d="M0 0L36-25Q44-30 49-21Q59-20 58-11Q66-5 61 2Q64 12 57 15Q54 24 46 22Q41 28 35 23Z"/>
          <path stroke="#a74965" fill="none" d="M4 0L46-16M4 0L54 0M4 0L44 15"/>
        </g>)}
      </g>)}
      {adult&&sides.map(s=><path key={s} transform={'translate(80 85) scale('+s+' 1)'} fill="none" strokeWidth="4.8" d="M9 1Q23-4 23 8M8 11Q21 4 22 19M6 20Q17 14 17 27"/>)}
      <path fill="#98365b" transform={'translate(80 '+y+') scale(1 '+(adult?1:.63)+')'} d="M-16 0Q-16 29 0 50Q16 29 16 0ZM-12 20L0 27L12 20M-8 32L0 37L8 32"/>
    </g>:<g>
      {adult?<path fill="#413155" d="M35 102Q34 46 80 46Q126 46 125 102L114 99V109H96V92H64V109H46V99Z"/>:
        <path fill="#44355c" d="M63 112Q66 79 80 77Q94 79 97 112L86 115L80 109L74 115Z"/>}
      {sides.map(s=>{
        const move=frame===(s<0?1:2)
        return <g key={s} transform={'translate(80 0) scale('+s+' 1)'}>
          <path fill="none" strokeWidth="7" stroke="#b75d3c" d={adult?'M18 63Q47 18 51 47':'M6 87Q5 13 23 10Q43 5 41 28'}/>
          <g transform={'translate('+(adult?'51 47':'41 28')+') rotate('+(move?-49:0)+')'}>
            <path d="M0 0V15" stroke="#ffd481" strokeWidth="4"/>
            <path d="M0 10Q-19 41 0 41Q19 41 0 10Z" fill="#91ede4"/>
            <circle r="4" fill="#ef9257"/>
          </g>
          {adult&&<path transform={'rotate('+(move?-55:0)+' 10 54)'} fill="#d87854" d="M6 53Q31 49 45 73L22 69L27 77L6 71Z"/>}
        </g>
      })}
    </g>}
    <g transform={'translate(80 '+y+')'}>
      <path fill={fan?'#fff1d8':'#484070'} stroke={fan?'#6c2445':'#df8154'} d="M0-17Q31 9 0 15Q-31 9 0-17Z"/>
      {sides.map(s=><ellipse key={s} cx={6*s} cy="1" rx="2.4" ry="3.6" stroke="none" fill={fan?'#641135':'#fff5dc'}/>)}
      <path d="M-3 7Q0 10 3 7" stroke={fan?'#651434':'#fff4c2'} fill="none" strokeWidth="1.3"/>
    </g>
  </svg>
}
function SnowBadge({id,frame}:{id:string;frame?:number}){
  const adult=id==='fanfoot'
  const spread=frame===undefined?(adult?1:.24):[2,3,6,4][frame]/6
  // Same six pivots and width ratios as the GLB study clip.
  return <svg aria-hidden data-snow-badge={id} data-snow-frame={frame} viewBox="0 0 192 150"
    style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1}} stroke="#522738" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
    {[-1,1].map(s=><g key={s} transform={'translate(96 0) scale('+s+' 1)'}>
      {[[55,71,-145],[67,99,-86],[41,121,-27]].map(([x,y,angle],i)=><g key={i}>
        <path d={'M22 76 Q'+x+' '+(y-21)+' '+x+' '+y} fill="none" strokeWidth="7"/>
        <path d={'M22 76 Q'+x+' '+(y-21)+' '+x+' '+y} fill="none" stroke="#bc6035" strokeWidth="3.5"/>
        <g transform={'translate('+x+' '+y+') rotate('+angle+') scale('+spread+' 1)'}>
          <path fill={adult?'#208781':'#eca035'} strokeWidth="2" d="M0 0L-22 14Q-22 21-15 20Q-12 26-5 23Q0 28 5 23Q15 25 16 20Q22 20 22 14Z"/>
          <path stroke={adult?'#fff0b6':'#98462b'} strokeWidth="1.9" fill="none" d="M0 2L-12 18M0 2V21M0 2L12 18"/>
        </g>
      </g>)}
    </g>)}
    <ellipse cx="96" cy="73" rx="33" ry="27" fill="#b96a32"/>
    <path fill="#9a4329" d="M21 11C30 43 162 43 171 11Q164 75 96 73Q28 75 21 11Z"/>
    <path fill="#265957" stroke="#fdbf43" strokeWidth="4" d="M21 11Q57 32 96 29Q135 32 171 11Q155 53 96 52Q37 53 21 11Z"/>
    <path fill="none" d="M21 11Q57 32 96 29Q135 32 171 11Q155 53 96 52Q37 53 21 11Z"/>
    <ellipse cx="96" cy="83" rx="24" ry="20" fill="#823025"/>
    <path fill="#fff1b8" d="M96 81Q77 59 74 87Q88 115 118 90Q118 60 96 81Z"/>
    {[-1,1].map(s=><g key={s} transform={'translate(96 0) scale('+s+' 1)'}>
      <path strokeWidth="4" fill="none" d="M7 68Q12 42 23 54Q27 63 18 61"/>
      <ellipse fill="#452037" cx="11" cy="85" rx="3.2" ry="4.6"/>
      <circle fill="white" stroke="none" cx="10" cy="83" r="1.6"/>
    </g>)}
    <path fill="none" strokeWidth="1.6" d="M92 92Q96 96 100 92"/>
  </svg>
}

export function Badge({id,awakened,variant,motionFrame}:{id:string;motionFrame?:number;awakened?:boolean;variant?:boolean}) {
  const [failed,setFailed]=useState('')
  if(isLegendVisual(id))return <LegendBadge id={id} variant={variant}/>
  if(isStarterEvolution(id))return <StarterEvolutionBadge id={id} variant={variant}/>
  const expanded=expansionTraits(id)
  if(expanded)return <ExpansionBadge id={id} traits={expanded} variant={variant}/>
  if(id==='glidlet'||id==='skysail')return <GliderLite id={id} variant={variant}/>
  if(id==='starroller'||id==='skybeetle')return <SkyBeetleLite id={id} variant={variant}/>
  if(id==='earbat'||id==='sonarwing'){
    const adult=id==='sonarwing'
    return <svg data-bat-badge={id} aria-hidden="true" viewBox="0 0 200 150" style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1}} stroke="#181735" strokeWidth="3" strokeLinejoin="round">
     <ellipse cx="100" cy="137" rx="36" ry="6" fill="#171f4340" stroke="none"/>
     {[-1,1].map(sign=><g key={sign} transform={'translate(100 0) scale('+sign+' 1)'}>
      <g transform={adult?'translate(0 0)':'translate(14 25) scale(.69)'}>
       <path fill={adult?'#75decf':'#a589ef'} d="M20 85Q62 38 97 44Q81 65 95 95Q77 84 66 105Q55 94 40 113Z"/>
       <path fill={adult?'#f2a9de':'#6e61bb'} d="M29 87L73 57L66 105Q55 94 40 113Z"/>
       <path fill={adult?'#ffdb6d':'#ac91f5'} d="M35 82L73 57L40 113Z"/>
      </g>
      <path d="M9 48L34 7L49 29L36 68Z" fill="#66dede" stroke={adult?'#fec75b':'#231e55'}/>
      <path d="M34 12L36 63L20 49Z" fill="#2685af" stroke="none"/>
      {adult&&<path d="M38 54L61 24L56 61L42 70Z" fill="#b3fffe" stroke="#ffcc5a"/>}
      <ellipse cx="15" cy="121" rx="10" ry="7" fill="#51456f"/>
     </g>)}
     <ellipse cx="100" cy="87" rx="42" ry="40" fill="#24204b"/>
     <ellipse cx="100" cy="96" rx="24" ry="26" fill="#726ab6"/>
     <ellipse cx="100" cy="71" rx="45" ry="33" fill="#36336c"/>
     {adult&&<path fill="#ffdb67" d="M86 43Q100 52 114 43Q100 71 86 43Z"/>}
     {[-1,1].map(sign=><g key={sign} transform={'translate(100 0) scale('+sign+' 1)'}>
      <ellipse cx="17" cy="69" rx="8" ry="10" fill="#74f6ea"/><circle cx="16" cy="70" r="5" fill="#131c40" stroke="none"/><circle cx="14" cy="66" r="3" fill="white" stroke="none"/>
      <path d="M5 86L9 95L13 85Z" fill="white" strokeWidth="1"/>
     </g>)}
     <path fill="#ff9952" d="M90 78Q100 71 110 78L100 86Z"/>
    </svg>
  }
  if(id==='conelet'||id==='skycone'){
    const mature=id==='skycone'
    return <svg aria-hidden="true" data-cone-badge={id} viewBox="0 0 160 150"
      style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1}} stroke="#4a2532" strokeWidth="3" strokeLinejoin="round">
      <ellipse cx="80" cy="136" rx="43" ry="7" fill="#132a3540" stroke="none"/>
      {[-1,1].map(sign=><g key={sign} transform={'translate(80 0) scale('+sign+' 1)'}>
        <ellipse fill="#70382e" cx="16" cy="128" rx="13" ry="9"/>
        <path d="M28 80Q40 57 64 46Q65 72 28 87Z" fill="#8ee441"/>
        {mature&&<g><path d="M30 89Q48 72 77 77Q64 99 30 96Z" fill="#5beabe"/>
          <path d="M55 120Q58 95 77 99Q75 112 55 120Z" fill="#fff2c3"/><ellipse cx="55" cy="120" rx="5" ry="7" fill="#e9a545"/></g>}
      </g>)}
      <ellipse cx="80" cy="85" rx="42" ry="43" fill="#994a2b"/>
      {[0,1,2].map(i=><g key={i} transform={'translate(80 '+(116-i*12)+')'}>
        {[-1,0,1].map(j=><path key={j} transform={'translate('+j*(20+3*i)+' 0) rotate('+j*24+')'} d="M0 11Q-19 4 -10 -13L0 -19L10 -13Q19 4 0 11Z" fill={i%2?'#ce6e35':'#ec9744'}/>)}
      </g>)}
      <path d="M41 78Q45 43 80 46Q115 43 119 78Q108 98 80 95Q52 98 41 78Z" fill="#ffe59a"/>
      {[-1,1].map(sign=><g key={sign} transform={'translate('+(80+sign*15)+' 0)'}>
        <ellipse fill="#00775e" cy="74" rx="7" ry="10"/><circle fill="white" stroke="none" cx="-2" cy="70" r="3"/>
        <ellipse fill="#fa8861" stroke="none" cx={sign*10} cy="84" rx="6" ry="3"/>
      </g>)}
      <path d="M75 84Q80 90 85 84" fill="none"/>
      {mature?<><path fill="#00845f" d="M11 51L40 27L66 25L80 7L96 25L120 27L149 51L110 45L114 55L80 45L46 55L50 45Z"/>
        <path fill="#5af1ab" d="M37 34L60 16L70 16L80 4L90 16L100 16L123 34L87 28L80 37L73 28Z"/></>:
        <path fill="#abeb49" d="M80 51Q47 45 46 19Q71 20 80 37Q86 17 111 13Q111 40 80 51Z"/>}
    </svg>
  }
  if(id==='sledbug'||id==='fanfoot'){
    if(motionFrame!==undefined||failed===id)return <SnowBadge id={id} frame={motionFrame}/>
    return <img alt="" aria-hidden data-snow-portrait={id} src={assetUrl('sprites/gakuro-monsters/snow/'+id+'.webp')}
      onError={()=>setFailed(id)} draggable={false} style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1,objectFit:'contain'}}/>
  }
  if(isSensor(id)){
    if(motionFrame!==undefined||failed===id)return <SenseBadge id={id} frame={motionFrame}/>
    return <img alt="" aria-hidden data-raimei-badge={id} src={assetUrl('sprites/gakuro-monsters/raimei/'+id+'.webp')}
      onError={()=>setFailed(id)} draggable={false} style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1,objectFit:'contain'}}/>
  }
  if((id==='caddis'||id==='weaver'||id==='rootlet'||id==='reedveil')&&failed!==id){
    return <img alt="" aria-hidden data-river-badge={id} src={assetUrl('sprites/gakuro-monsters/river/'+id+'.webp')}
      onError={()=>setFailed(id)} draggable={false}
      style={{height:'98%',maxWidth:'98%',minWidth:0,flex:1,objectFit:'contain'}}/>
  }
  // The original sprite, trimmed to the creature's silhouette. No image load
  // or animation is needed when the viewer requests the light display.
  if(id==='gremlin')return <svg aria-hidden data-gremlin viewBox="16 28 96 100" shapeRendering="crispEdges" style={{height:'96%',maxWidth:'58%',flex:1}}>
    <path fill="#66cc66" d="M28 36H48V48H28ZM80 36H100V48H80Z"/>
    <path fill="#99ff99" d="M32 40H44V44H32ZM84 40H96V44H84Z"/>
    <path fill="#55aa55" d="M36 40H92V80H36Z"/>
    <path fill="#449944" d="M44 80H84V108H44Z"/>
    <path fill="#338833" d="M48 108H56V120H48ZM72 108H80V120H72Z"/>
    <path fill="#ffff66" d="M52 56H60V64H52ZM68 56H76V64H68Z"/>
    <path fill="#222" d="M56 60H60V64H56ZM72 60H76V64H72ZM56 72H72V76H56Z"/>
    <path fill="#fff" d="M60 76H64V80H60ZM68 76H72V80H68Z"/>
  </svg>
  if(id==='hornet')return <svg aria-hidden data-hornet viewBox="0 0 126 106" style={{height:'96%',maxWidth:motionFrame!=null?'96%':'58%',flex:1}}>
    <g transform={'translate('+([-9,-9,-3,9,0][motionFrame??4])+' 0)'} stroke="#4a2a00" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2">
      {[1,-1].map(a=><g key={a} transform={a===1?undefined:'translate(126) scale(-1 1)'}>
        <g transform={'rotate('+[ -25,48,3,-16,0 ][motionFrame??4]+' 77 42)'}>
          <ellipse cx="91" cy="39" rx="17" ry="8" fill="#dae9f5" stroke="#859bbc"/>
          <ellipse transform="rotate(-25 93 33)" cx="93" cy="33" rx="19" ry="11" fill="#fff" stroke="#bacbd1" strokeWidth="3.2"/>
        </g>
        <path fill="none" d="M72 48L84 46L87 56M73 54L83 55L88 62M71 60L81 63L85 69"/>
      </g>)}
      <path fill="#888" d="M58 71L63 94L68 71Z"/>
      <rect x="46" y="35" width="34" height="45" rx="14" fill="#ffcc00"/>
      <path fill="#4a2a00" d="M46 52H80V56H46ZM47 66H79V70H47Z"/>
      <g transform={motionFrame===2||motionFrame===3?'translate(9)':undefined}>
        <path fill="none" d="M57 31L52 16L48 15M69 31L74 16L78 15"/>
        <rect x="46" y="24" width="34" height="22" rx="8" fill="#ffcc00"/>
        <path fill="#ff4444" d="M50 30L60 32V38H50ZM66 32L76 30V38H66Z"/>
      </g>
    </g>
  </svg>
  if(id==='goldfish'&&motionFrame!=null)return <svg aria-hidden data-fish-study viewBox="0 0 104 120" style={{height:'96%',maxWidth:'96%',flex:1}}>
    <g transform={'translate(0 '+[0,-5,-12.5,-15][motionFrame]+')'} stroke="#b33b09" strokeWidth="2" strokeLinejoin="round">
      <g transform={'rotate('+[42,-42,0,0][motionFrame]+' 52 72)'}>
        <path fill="#ff9933" d="M44 64L60 64L57 87L64 109L52 103L40 109L47 87Z"/>
      </g>
      <path fill="#ff9933" d="M47 42L25 64L43 60L61 60L79 64L57 42Z"/>
      <ellipse cx="52" cy="51" rx="15" ry="29" fill="#ff6600"/>
      <ellipse cx="52" cy="35" rx="14" ry="11" fill="#ff9900"/>
      <circle cx="41" cy="36" r="3"/><circle cx="63" cy="36" r="3"/>
      <path d="M52 48V62" stroke="#ffb547" strokeWidth="5"/>
    </g>
  </svg>
  if(id==='goldfish')return <svg aria-hidden data-goldfish viewBox="0 0 116 104" style={{height:'96%',maxWidth:'56%',flex:1}}>
    <path stroke="#b33b09" strokeWidth="2" strokeLinejoin="round" fill="#ff9933" d="M37 48L47 31L71 34L65 47ZM67 52L101 39L97 56L102 74L66 65Z"/>
    <ellipse cx="48" cy="58" rx="31" ry="19" fill="#ff6600" stroke="#b33b09" strokeWidth="2"/>
    <ellipse cx="31" cy="56" rx="14" ry="12" fill="#ff9900"/>
    <circle cx="28" cy="54" r="5"/><circle cx="29" cy="52" r="1.9" fill="#fff"/>
    <path fill="#ff9933" d="M42 59L60 65L61 73L43 67Z"/>
    {[0,1,2].map(i=><circle key={i} cx={14+13*i} cy={i===1?19:29} r={3+i} stroke="#e0fdff" strokeWidth="1.3" fill="#66ccff"/>)}
  </svg>
  if(id==='stray')return <svg aria-hidden data-stray viewBox="0 0 116 104" style={{height:'96%',maxWidth:'56%',flex:1}}>
    <ellipse cx="57" cy="86" rx="41" ry="6" fill="#533537" opacity=".24"/>
    <g stroke="#482713" strokeWidth="2.2" strokeLinejoin="round">
      <path d="M32 52L13 65L21 48L34 44Z M37 56V81H48V57 M70 50V81H81V53" fill="#553311"/>
      <path d="M26 46L33 37H66L79 31L85 55L70 65H27Z" fill="#886633"/>
      <path d="M25 56V85H37V60 M57 56V85H70V60" fill="#664422"/>
      <path d="M67 34L62 16L78 28H87L99 16V36" fill="#553311"/>
      <path d="M65 31L61 48L72 55H97L102 26H72Z" fill="#9a6e35"/>
      <path d="M78 43H104V55H78Z" fill="#c78e4e"/>
      <path stroke="#440000" d="M83 51H104"/><path d="M90 43H99L95 47Z" fill="#291918"/>
      <circle cx="77" cy="38" r="4" fill="#ff2115"/><circle cx="95" cy="38" r="4" fill="#ff2115"/>
    </g>
  </svg>
  if(id==='crow')return <svg aria-hidden data-crow viewBox="0 0 116 104" style={{height:'96%',maxWidth:'56%',flex:1}}>
    <ellipse cx="58" cy="84" rx="24" ry="4" fill="#24243d" opacity=".24"/>
    <g stroke="#101931" strokeLinejoin="round" strokeWidth="2">
      <path d="M52 59V77H45V80H56V59M62 59V77H70V80H59V59" fill="#e0b000"/>
      <path fill="#1b2230" d="M49 34H17L3 42L9 50H16L18 53H27L30 56H47L65 58L85 57L88 54H99L101 50H108L113 40L103 34H72Z"/>
      <path d="M40 38L48 25L70 25L78 41L73 67H44Z" fill="#222a3a"/>
      <path d="M48 39L46 22L51 17L72 17L76 36L70 45H53Z" fill="#26314b"/>
      <path d="M51 26L60 30V35L51 33ZM64 30L73 26V33L64 35Z" fill="#e6f2ff"/>
      <path d="M60 36L68 34L82 39L60 42Z" fill="#e0b000"/>
    </g>
  </svg>
  if(id==='schoolwyrm')return <svg aria-hidden data-schoolwyrm viewBox="0 0 146 108" style={{height:'96%',maxWidth:'60%',flex:1}}>
    <ellipse cx="69" cy="87" rx="60" ry="6" fill="#182041" opacity=".32"/>
    <g stroke="#1a2240" strokeWidth="2.3" strokeLinejoin="round">
      <path fill="#2f3f6a" d="M38 52L26 54L10 48L6 60L30 65L41 71M37 60V85H55V59M84 60V85H100V59"/>
      <path fill="#4f5f8f" d="M25 39H107V71H25Z"/>
      {[0,1,2,3,4,5].map(i=><path key={i} d={'M'+(23+i*14)+' 42l3-10h14l-3 10Z'} fill={i%2?'#8f3a3a':'#a04938'}/>)}
      {[0,1,2,3,4].map(i=><rect key={i} x={31+i*14} width="10" y="47" height="11" fill="#e8f4ff"/>)}
      <path fill="#394c7e" d="M100 61L96 42L103 34H128L132 47H140V63H116L109 69Z"/>
      <path fill="#f8e9bd" d="M102 37L99 20L112 36ZM116 35L114 17L125 34Z"/>
      <path strokeWidth="3" d="M126 57H140" stroke="#7a2a2a"/>
      <circle cx="118" cy="46" r="5" fill="#ce1118"/><circle cx="119" cy="44" r="1.7" stroke="none" fill="#fff"/>
    </g>
  </svg>
  if(id==='crab'||id==='pincer'||id==='bulwark')return <svg aria-hidden viewBox="0 0 108 108" style={{height:'94%',maxWidth:'48%',flex:1}}>
    <ellipse cx="54" cy="89" rx="41" ry="5" fill="#234447" opacity=".29"/>
    <g stroke="#19274e" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {[0,1].map(i=><g key={i} transform={i?'translate(108 0) scale(-1 1)':undefined}>
        <path fill="#4d63ae" d="M31 58Q12 63 8 81L25 72L17 87L35 75L30 89L43 78L43 65Z"/>
        <path fill="none" strokeWidth="8" d="M34 65Q13 69 16 52"/>
        {(i===0||id!=='pincer')&&<path fill="#ffc675" d="M19 58Q-1 52 9 33L16 45L23 32Q35 45 19 58Z"/>}
      </g>)}
      <path fill="#4454a3" d="M26 64Q21 36 54 34Q87 36 82 64Q80 81 54 81Q28 81 26 64Z"/>
      <path fill="#fff4cd" d="M32 69Q54 62 76 69Q54 88 32 69Z"/>
      {id==='pincer'&&<g>
        <path fill="#d4313d" d="M87 58Q65 48 79 27L86 40Q99 30 81 9Q121 32 94 57Z"/>
        <path fill="none" stroke="#ffbb49" d="M94 49Q106 39 94 24"/>
      </g>}
      {id==='bulwark'?<g>
        <path fill="#149695" d="M14 37Q54-6 94 37L90 44H18Z"/>
        <path fill="none" stroke="#ffffea" strokeWidth="4" d="M23 35Q28 26 35 32T47 29T59 29T71 32T85 35"/>
        <path stroke="#ffd35e" d="M20 40H88"/>
      </g>:<path fill="none" stroke="#fff5dc" strokeWidth="4" d="M39 44Q54 32 69 44"/>}
      <circle cx="54" cy="45" r="5.9" fill="#46dbff" stroke="#fff4cc"/>
      {[42,66].map(x=><g key={x}>
        <ellipse cx={x} cy="56" rx="5.4" ry="7" fill="#20213d" stroke="#fff8d8" strokeWidth="2"/>
        <circle cx={x-1} cy="54" r="1.8" fill="#fff" stroke="none"/>
      </g>)}
      <path d="M49 65Q54 70 59 65" fill="none"/>
    </g>
  </svg>
  if(id==='oak')return <svg aria-hidden viewBox="0 0 108 108" style={{height:'92%',maxWidth:'48%',flex:1}}>
    <ellipse cx="54" cy="100" rx="33" ry="4" fill="#102e35" opacity=".37"/>
    <g stroke="#402525" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path fill="#935339" d="M34 55Q14 65 23 80L21 97H30L36 81H69L71 98H79L78 75L84 67L70 47Z"/>
      <path fill="#b77a47" d="M37 66V98H44L49 78L58 82L57 98H65L72 70L70 47L48 45Z"/>
      <path fill="none" strokeWidth="5" d="M53 41L31 26L28 8M34 28L16 20L10 12M39 30L45 16M69 40L83 24L83 9M81 26L95 18L97 11M74 28L68 17"/>
      <path fill="#3d9966" stroke="#155048" d="M31 20Q21 15 24 3Q36 5 31 20M19 20Q9 10 3 17Q6 27 19 20M39 27Q32 15 49 9Q54 22 39 27M75 27Q81 12 64 9Q61 24 75 27M83 21Q75 9 86 3Q95 16 83 21M92 21Q95 10 104 16Q104 27 92 21"/>
      <path fill="#ffbf45" d="M16 25L20 31L16 36L12 31ZM95 23L99 29L95 34L91 29Z"/>
      <path fill="#145c4b" d="M53 47L40 49L43 55L34 61L45 64L39 75L53 71L61 84L71 70L82 74L77 64L86 58L74 54V46Z"/>
      <path fill="#eda162" d="M50 40Q28 31 33 42Q36 50 46 48Q47 62 63 62Q76 59 77 47Q91 50 93 34L75 40Q68 27 50 40Z"/>
      <path fill="#fff1c8" stroke="none" d="M47 46Q61 58 76 46Q74 59 62 61Q48 60 47 46Z"/>
      <path fill="#ffb72b" d="M61 60Q46 76 62 79Q78 76 61 60Z"/>
      <path fill="#ffea8d" stroke="none" d="M62 65L57 72L62 76L67 72ZM62 35L58 41L62 45L66 41Z"/>
      <path d="M51 45L52 47M72 45L71 47M59 54H64" strokeWidth="4"/>
    </g>
  </svg>
  if(id==='chalk'||id==='golem'){
    const large=id==='golem'
    return <svg aria-hidden viewBox="0 0 100 100" style={{height:'90%',maxWidth:'48%',flex:1}}>
      <ellipse cx="50" cy="92" rx="31" ry="5" fill="#234447" opacity=".27"/>
      <g stroke="#253c50" strokeWidth="3" fill="#d6e1ed" strokeLinejoin="round">
        {large?<><path d="M28 71V91H46V71M54 71V91H72V71M23 40H6V69H23M77 40H94V69H77"/>
          <rect x="21" width="58" y="36" height="39" rx="5" fill="#eef1f2"/>
          <path d="M33 58H46M61 51V67" stroke="#8293a3"/></>:
          <><rect x="35" width="30" y="64" height="15" rx="4"/>
            <path d="M48 85H52" stroke="#b7fff3" strokeWidth="5"/></>}
        <g transform={large?'translate(30 10) scale(1 .73)':'translate(23 13) scale(1.35)'}>
          <rect x="0" y="0" width="40" height="40" rx="4" fill="#f9f8f5"/>
          <path d={large?'M15 9V20':'M17 4V21H6'} fill="none" stroke="#9cabbb"/>
          <path d="M13 29H27" strokeWidth="2.4"/>
          <path d="M7 14H13V21H7ZM27 14H33V21H27Z" fill="#66ffcc" strokeWidth="2"/>
        </g>
      </g>
    </svg>
  }
  const [color,d]=(Object.hasOwn(silhouettes,id)?silhouettes[id]:null)??['#d9ece5','M20 30Q50 0 80 30V68Q50 98 20 68Z']
  return <svg aria-hidden viewBox="0 0 100 100" style={{height:'90%',maxWidth:'48%',flex:1}}>
    <ellipse cx="50" cy="93" rx="26" ry="4" fill="#234447" opacity=".28"/>
    {(id==='ripple'||id==='chime')&&<ellipse cx="50" cy="89" rx="34" ry="8" fill="none" stroke="#efffff" strokeWidth="2"/>}
    {(id==='reed'||id==='crane')&&<path d="M18 82L31 89L10 87M82 82L69 89L90 87" fill="none" stroke="#fff" strokeWidth="3"/>}
    <path d={d} fill={variant&&(id==='wing'||id==='silk')?'#7184e9':variant&&(id==='ripple'||id==='chime')?'#ed9cce':color} stroke="#26374b" strokeWidth="3.5" strokeLinejoin="round"/>
    {id!=='ripple'&&id!=='chime'&&id!=='veil'&&id!=='eclipse'&&id!=='wisp'&&id!=='bloom'&&<ellipse cx="50" cy="65" rx="15" ry="9" fill="#fff6d3"/>}
    {(id==='ripple'||id==='chime')&&<g stroke="#273964" strokeWidth="3" strokeLinecap="round">
      <circle cx="50" cy="14" r="6" fill="#ffcc57"/>
      <path stroke="#f4faff" d="M29 33Q35 24 41 25" fill="none"/>
      <path d="M50 67V79M23 67Q11 78 26 87M77 67Q89 78 74 87" fill="none"/>
      <circle cx="50" cy="81" r="7" fill="#ffcf56"/>
      {[26,74].map(x=><circle key={x} fill="#82e9ff" cx={x} cy={87} r={4}/>)}
      {id==='chime'&&<path d="M34 69L38 89M66 69L62 89" fill="none"/>}
    </g>}
    {(id==='reed'||id==='crane')&&<g stroke="#294a4b" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M41 30L30 15M58 29L66 12" fill="none"/>
      <path d="M32 16L27 9M65 14L69 7" stroke="#ad672b" strokeWidth="6"/>
      <path d="M26 41Q36 30 50 38Q64 30 74 41Q75 60 50 62Q25 60 26 41Z" fill="#fffadb" stroke="none"/>
      <path d="M42 52L50 48L58 52L50 59Z" fill="#ffb133"/>
      <path d="M43 78V91H38M57 78V91H62" fill="none"/>
    </g>}
    {(id==='glint'||id==='lantern')&&<g stroke="#174960" strokeWidth="2.8">
      <path fill="none" d="M39 32Q30 24 35 13M62 32Q71 24 65 13"/>
      <circle cx={35} cy={13} r={5} fill="#ffe17c"/><circle cx={65} cy={13} r={5} fill="#ffe17c"/>
      <path fill="#ffdc51" d="M34 62Q50 53 66 62Q65 78 50 86Q35 77 34 62Z"/>
      <path stroke="#fff8b1" strokeWidth="6" strokeLinecap="round" d="M43 67H57"/>
      {id==='lantern'&&[17,83].map(x=><circle key={x} fill="#f7e790" cx={x} cy={30} r={5}/>)}
    </g>}
    {(id==='spore'||id==='cap')&&<g stroke="#67323d" strokeWidth="3" strokeLinejoin="round">
      <path fill={id==='spore'?'#e5483a':'#ef962a'} d={id==='spore'?'M18 35Q49-23 82 35Q55 40 18 35Z':'M10 36L31 22L23 13H41L37 5H63L59 13H77L70 23L91 36Q48 41 10 36Z'}/>
      {[31,50,69].map((x,i)=><circle key={x} fill="#ffefad" cx={x} cy={i===1?17:29} r={4} stroke="none"/>)}
      {[0,1].map(v=><path key={v} transform={v?'translate(100 0) scale(-1 1)':''} fill="#ff795a" d="M11 41L18 52L25 44Q34 62 18 67Q2 66 11 41Z"/>)}
    </g>}
    {(id==='geode'||id==='basalt')&&<g>
      <path d="M23 34L50 25L76 33L76 49L60 57L35 58L23 49Z" fill="#ffe4a7"/>
      <path d="M28 36L51 32L72 35L66 29L49 26L29 30Z" fill="#df893e"/>
      <path d="M28 29L23 13L37 15L43 23L45 11L54 3L62 14L61 22L73 12L77 23L68 33L47 30Z" fill="#ff9227" stroke="#6e4029" strokeWidth="2.5"/>
      <path d="M45 11L54 3L62 14L53 16ZM27 17L34 20L34 28ZM51 17L47 28L52 30Z" fill="#fff992"/>
      {id==='basalt'&&<path d="M7 63L15 34L26 54L16 69ZM93 63L85 34L74 54L84 69ZM48 82L40 66L50 58L60 66Z" stroke="#d86c34" strokeWidth="3" fill="#ffbd42"/>}
    </g>}
    {(id==='mole'||id==='miner')&&<g>
      <ellipse cx="50" cy="56" rx="14" ry="8" fill="#ffe6bd"/>
      <path fill="#ff8097" d="M42 48L47 49L49 46L52 49L57 47L56 51L59 54L52 54L49 57L47 53L41 54L45 51Z"/>
      {[0,1].map(v=><g key={v} transform={v?'translate(100 0) scale(-1 1)':''}>
        <path d="M41 53L17 52M40 55L21 58" stroke="#fff7cf" strokeWidth="2"/>
        <path d={id==='mole'?'M10 70L16 61L30 64L35 72L29 84L26 73L20 86L18 73L9 79Z':'M6 70L12 53L33 67L28 81L4 91Z'} fill="#278ce1" stroke="#26374b" strokeWidth="3" strokeLinejoin="round"/>
        {id==='miner'&&<path d="M10 64L28 79M7 72L19 83" stroke="#aaffff" strokeWidth="4"/>}
      </g>)}
    </g>}
    {(id==='spark'||id==='volt')&&<g>
      <path fill="#5ad6f5" d="M31 55L5 48L12 70L30 78ZM69 55L95 48L88 70L70 78Z"/>
      <path fill="#fff0ce" d="M31 43Q50 28 69 43L63 56L50 60L34 54Z"/>
      {[27,73].map(x=><g key={x}>
        <circle cx={x} cy="24" r="7" fill="#e79c81"/>
        <circle cx={x} cy="51" r="7" fill={id==='volt'?'#51d9ff':'#ffda49'}/>
      </g>)}
      <path fill={id==='volt'?'#51d9ff':'#ffda49'} d="M73 44L90 29L77 30L88 17L82 20L72 34L82 33Z"/>
      {id==='volt'&&<path stroke="#9df5ff" strokeWidth="2" fill="none" d="M10 27L17 27L11 35L21 32M42 14L48 18L45 23L53 22"/>}
      <path fill="#241c41" d="M47 50H53L50 54Z"/>
    </g>}
    {(id==='coil'||id==='dynamo')&&<g>
      <path fill="#fff5cc" d="M30 36Q45 23 61 31L70 47L61 59L27 55Z"/>
      <path fill="#15576a" stroke="#934132" strokeWidth="2" d="M47 71Q43 54 64 48Q89 47 94 69L86 83L50 83Z"/>
      <path d="M55 78C39 54 92 41 88 75C85 88 59 82 62 69Q64 60 75 64L75 70" fill="none" stroke="#ffaf5e" strokeWidth="4"/>
      <path d="M34 34L25 16M58 32L66 15" stroke="#134a61" strokeWidth="4"/>
      {[25,66].map(x=><circle key={x} cx={x} cy="15" r="6" stroke="#924f3d" strokeWidth="2" fill="#ffda66"/>)}
      {id==='dynamo'&&<path fill="none" stroke="#ff9558" strokeWidth="4" d="M70 26L64 38M78 29L71 42M84 37L79 46M89 46L85 51"/>}
    </g>}
    {(id==='scale'||id==='shell')&&<g>
      <path d="M16 35L22 16L48 8L74 17L86 37L73 32L48 22L31 29Z" fill={id==='shell'?'#477878':'#97523b'} stroke="#553952" strokeWidth="3"/>
      {id==='shell'&&<path d="M30 19L40 6L46 11L51 1L56 12L61 7L72 18Z" fill="#94d982"/>}
      <circle cx="75" cy="57" r="16" fill="#965135"/>
      <path d="M62 57Q63 40 78 45Q95 51 84 65Q74 75 67 61Q65 53 74 51Q82 51 80 59Q77 64 73 58" fill="none" stroke="#ffe496" strokeWidth="3.5"/>
      <circle cx="50" cy="55" r="4" fill="#7c3b35"/>
    </g>}
    {(id==='fang'||id==='wyrm')&&<g>
      <path d="M25 31L14 11L34 25ZM75 31L86 11L66 25Z" fill={id==='wyrm'?'#ffbd3b':'#8ddcff'}/>
      <path d="M49 7L54 18L66 19L57 27L59 37L49 32L39 37L41 27L32 19L44 18Z" fill={id==='wyrm'?'#ffe268':'#ff9741'}/>
      <path d="M38 52L41 60L43 53ZM62 52L59 60L57 53Z" fill="#fff"/>
      <path d="M24 58Q50 76 76 58" fill="none" stroke={id==='wyrm'?'#ffd74f':'#c0fffa'} strokeWidth="5"/>
      <circle cx="50" cy="68" r="6" fill={awakened?'#ffcf42':'#fff'}/>
      {awakened&&<g fill="none" stroke="#fff091" strokeWidth="3.5">
        <path d="M26 64L6 30L29 40M74 64L94 30L71 40"/>
        <circle cx="50" cy="47" r="43"/>
      </g>}
    </g>}
    {(id==='wisp'||id==='bloom')&&<g>
      <path d="M50 27V15" stroke="#226776" strokeWidth="3"/>
      <path d="M50 1L54 9L63 10L56 16L58 25L50 20L42 25L44 16L37 10L46 9Z" fill="#ffec85" stroke="#725485" strokeWidth="2"/>
      <path d="M30 37Q14 22 22 21L38 29M70 37Q86 22 78 21L62 29" fill="#59b8a1"/>
      <path d="M23 44L9 36L20 51L5 63L24 60L16 74L32 63M77 44L91 36L80 51L95 63L76 60L84 74L68 63" fill={id==='bloom'?'#fad7ff':'#c2fff5'}/>
      {id==='bloom'&&<path d="M30 58L15 83L37 70L32 87L50 71L68 87L63 70L85 83L70 58Q50 72 30 58" fill="#f0b4ed" stroke="#504887" strokeWidth="2"/>}
      <path fill="#fffaab" d="M50 59L58 67L50 78L42 67Z"/>
    </g>}
    {(id==='veil'||id==='eclipse')&&<g>
      <path d="M26 40Q26 28 50 34Q74 28 74 40Q77 53 50 59Q23 53 26 40Z" fill="#dabdff"/>
      <path d="M46 50L50 57L54 50ZM36 62Q50 74 64 62Q50 87 36 62Z" fill="#ffe69e"/>
      <path d="M17 51L11 67L23 60ZM83 51L89 67L77 60Z" fill="#c6a9f4"/>
      {id==='eclipse'&&<path d="M29 1Q50 22 71 1Q63 33 29 1ZM51 1L55 7L51 11L47 7ZM9 68L13 75L17 68L13 61ZM91 68L87 75L83 68L87 61Z" fill="#fff29c"/>}
    </g>}
    {(id==='fluff'||id==='drift')&&<g>
      <path d="M30 32Q2 0 24 7L42 34ZM70 32Q98 0 76 7L58 34Z" fill={color} stroke="#28476d" strokeWidth="3"/>
      <path d="M32 31L19 11L37 28ZM68 31L81 11L63 28Z" fill="#6fc6ec"/>
      {id==='drift'&&<path d="M17 53L3 50L10 64L5 69L24 73H76L95 69L90 64L97 50L83 53Q50 66 17 53" fill="#abfaff" stroke="#355080" strokeWidth="2"/>}
      <path d="M44 64L50 57L56 64L50 71Z" fill="#0a9dce"/>
      {[30,70].map(x=><g key={x} transform={'translate('+x+' 80)'}>
        <ellipse rx="12" ry="15" fill="#3595d5" stroke="#defcff" strokeWidth="3"/>
        <path d="M0 -10V10M-8 -5L8 5M-8 5L8 -5" stroke="white" strokeWidth="2.3"/>
      </g>)}
    </g>}
    {(id==='floe'||id==='berg')&&<g>
      {[28,72].map(x=><circle key={x} cx={x} cy={28} r="6" fill="#23375c"/>)}
      <path d="M23 50Q29 25 50 43Q71 25 77 50Q75 62 50 60Q25 62 23 50Z" fill="#ffefce"/>
      <path d="M37 51L18 49M36 53L16 57M63 51L82 49M64 53L84 57" stroke="#fff" strokeWidth="2"/>
      <ellipse cx="50" cy="51" rx="4" ry="2.5" fill="#1d3559"/>
      <g transform={id==='berg'?'translate(50 73) scale(1.5)':'translate(50 73)'}>
        <path d="M-12 -4L-4 -11L8 -9L12 0L5 10L-7 9Z" fill="#18bfce" stroke="#1c4469" strokeWidth="2"/>
        <path d="M-11 -4L-4 -10L7 -8L-4 -5L-6 5Z" fill="#9dffff"/>
        {id==='berg'&&<path d="M0 -8V8M-7 -4L7 4M-7 4L7 -4" stroke="white" strokeWidth="2"/>}
      </g>
    </g>}
    {(id==='spring'||id==='geyser')&&<g>
      <path fill="#fff6d9" d="M44 27Q26 27 31 15Q41 15 46 21Q45 4 53 4Q60 11 54 21L70 14Q72 24 58 27Z"/>
      <path fill="#ffae35" d="M45 20Q42 15 53 6Q65 15 55 22Z"/>
      <ellipse cx="50" cy="54" rx="10" ry="7" fill="#fff4d6"/>
      <path fill="#d33453" d="M45 51Q44 47 50 49Q57 46 55 51L50 54Z"/>
      <path stroke="#fffafa" strokeWidth="1.5" d="M32 53L14 52M33 55L18 59M68 53L86 52M67 55L82 59"/>
      {id==='geyser'&&<g fill="#f5f3ff">{[20,30,40,50,60,70,80].map(x=>
        <circle key={x} cx={x} cy={64-(x-50)**2*.009} r="7.5"/>)}
        <path d="M15 52Q23 46 10 42Q1 23 21 31Q15 35 24 38Q34 49 15 58ZM85 52Q77 46 90 42Q99 23 79 31Q85 35 76 38Q66 49 85 58Z"/>
      </g>}
    </g>}
    {(id==='cinder'||id==='caldera')&&<g>
      <path fill="#ff9637" d="M21 49Q51 58 78 48L68 64L33 64Z"/>
      <path fill="#fff3ba" d="M25 47Q36 31 50 40Q66 31 75 47Q50 55 25 47Z"/>
      <circle cx="85" cy="28" r="9" fill="#ffa62c" stroke="#332c43" strokeWidth="3"/>
      <path fill="#342c47" d="M73 24L81 31L83 25L87 33L95 26L89 41H79Z"/>
      {[35,50,65].map(x=><circle key={x} cx={x} cy={x===50?33:35} r="3" fill="#ff8a30"/>)}
      {id==='caldera'&&<path fill="#ff602a" d="M29 28L36 19L34 12L45 16L39 3L50 11L58 4L56 15L68 11L64 19L73 28L63 25L50 19L36 25Z"/>}
    </g>}
    {variant&&(id==='silk'||id==='wing')&&<g strokeLinejoin="round">
      <path d="M54 30a6 6 0 1 0 2 8q-8 1-2-8" fill="#ffe462" stroke="#4b3359" strokeWidth="1"/>
      {id==='wing'?<g fill="#ffe762" stroke="#573761" strokeWidth="1.5">
        <path d="M23 21a10 10 0 1 0 9 17Q15 38 23 21M77 21a10 10 0 1 1-9 17Q85 38 77 21"/>
        <path d="M18 58Q6 75 18 76Q30 75 18 58M82 58Q70 75 82 76Q94 75 82 58"/>
      </g>:<g fill="#ffda52" stroke="#4b3359" strokeWidth="1.4">
        <path d="M50 56Q35 73 50 74Q65 73 50 56ZM39 65Q29 77 39 77Q46 77 39 65ZM61 65Q54 77 61 77Q71 77 61 65Z"/>
        <path fill="none" stroke="#ffe07a" strokeWidth="3" d="M34 81Q50 88 66 81"/>
      </g>}
    </g>}
    {variant&&(id==='ripple'||id==='chime')&&<g>
      {['#f95059','#ffde59','#68ffb5','#5dd2ff'].map((c,i)=><path key={c} stroke={c} strokeWidth="4" fill="none"
        d={'M'+(30-2*i)+' '+(23+3*i)+'Q50 '+(29+4*i)+' '+(70+2*i)+' '+(23+3*i)}/>)}
      <g fill="#fffdea">{[23,30,70,77].map(x=><circle key={x} cx={x} cy={x%2?50:55} r={x%2?3.6:2.6}/>)}</g>
      {['#5dd2ff','#68ffb5','#ffde59','#ff6481','#5dd2ff','#68ffb5','#ffde59'].map((c,i)=>
        <circle key={i} cx={20+i*10} cy={62} r="4.3" fill={c} stroke="#4c3166" strokeWidth="1.5"/>)}
    </g>}
    {[39,61].map(x=><g key={x}><ellipse cx={x} cy="45" rx="4.2" ry="6.4" fill="#2e2644"/><circle cx={x-1} cy="43" r="1.5" fill="white"/></g>)}
    {id==='miner'&&<path fill="#8ceaff" stroke="#283459" strokeWidth="1.6" d="M27 29L47 37L39 37ZM73 29L53 37L61 37Z"/>}
    {id!=='reed'&&id!=='crane'&&id!=='veil'&&id!=='eclipse'&&<path d="M46 53Q50 58 54 53" fill="none" stroke="#34213c" strokeWidth="2"/>}
  </svg>
}

// Battle chips describe resolved changes, never the card's printed base value.
// They occupy opposing corners of the stage, not the hand or action row.
function BattleCue({tournament,action,actualDeltas:d,allyName,english,cardName,cardEffect}:StageProps) {
  const swap=action==='swap'
  if(!swap&&(!d||!action||!['attack','hit','guard','special'].includes(action)))return null
  const en=english??false
  const labels=en?['Swap','Weak','Poison','Strong','Blocked']:
    ['交代','弱体','毒','相性抜群','防いだ']
  const sourceLeft=action!=='hit'
  const source:[string,string][]=[],target:[string,string][]=[]
  if(swap)source.push(['↻ '+labels[0],'#275465'],[allyName||'','#166859'])
  else if(d) {
    const burst=cardEffect==='burst'||action==='special'
    if(cardName)source.push([(burst?'✦ ':'')+cardName,burst?'#613788':'#173d54'])
    if(d.block||d.counter)source.push([[d.block?'◆ +'+d.block:'',d.counter?'↩ '+d.counter:''].filter(Boolean).join('  '),'#1e578b'])
    if(d.retaliation)source.push([(en?'Counter ':'反撃 ')+'−'+d.retaliation,'#a1373b'])
    if(d.seed)source.push([(en?'Seed +':'種 +')+d.seed,'#216349'])
    if(d.fruit)source.push([(en?'Bloom ×':'発芽 ×')+d.fruit,'#875210'])
    if(d.awakened)source.push([en?'★ Awakened':'★ 共鳴覚醒','#7d4d12'])
    if(d.breath)source.push([en?'Resonance ends':'覚醒終了','#774622'])
    if(d.summon)source.push([en?'✦ Next ATK +5':'✦ 次の攻撃+5','#03635f'])
    if(d.combo)source.push([(en?'✦ Spirit +':'✦ 精霊 +')+d.combo,'#096864'])
    if(d.mirage)source.push([en?'◐ Veil ×1':'◐ 幻影 1回','#633f89'])
    if(d.dodged)target.push([(en?'◐ Absorb ':'◐ 幻影 ')+'−'+d.dodged,'#553783'])
    if(d.freeze)target.push([sourceLeft?(en?'❄ 1T ATK −3':'❄1T 攻撃−3'):(en?'❄ 1T Cost +1':'❄1T 攻撃費+1'),'#074c77'])
    if(d.frostCost)source.push([(en?'❄ Cost +':'❄ 消費 +')+d.frostCost,'#17497b'])
    if(d.frostLoss)source.push([(en?'❄ ATK −':'❄ 攻撃 −')+d.frostLoss,'#17497b'])
    if(d.recoil)source.push([(en?'Recoil ':'反動 ')+'−'+d.recoil,'#9f303c'])
    if(d.heal)source.push(['HP +'+d.heal,'#16704c'])
    const pulse=[d.discharge?(en?'Used ':'放電 ')+d.discharge:d.charge?(en?'⚡':'充電 ')+d.charge+'/3':'',
      d.generated?(en?'Orb +':'粒 +')+d.generated:''].filter(Boolean)
    if(pulse.length)source.push([pulse.join('  '),'#5b438a'])
    if(d.chain)target.push([(en?'Chain ':'連鎖 ')+d.chain,'#135875'])
    if(d.effective)target.push([labels[3],'#a04513'])
    else if(d.ratio===0)target.push([en?'No effect':'無効','#4f5366'])
    else if(d.ratio!==undefined&&d.ratio<1)target.push([en?'Resist':'耐性','#314e77'])
    if(d.damage)target.push(['HP −'+d.damage,'#922e44'])
    else if(d.damaging)target.push(['◆ '+labels[4],'#1e578b'])
    const status=[d.burn?(en?'Burn +':'火傷 +')+d.burn+(en?'T':'ターン'):'',d.poison?labels[2]+' '+d.poison:'',d.weak?labels[1]+' '+d.weak:''].filter(Boolean)
    if(status.length)target.push([status.join(' · '),'#663977'])
  }
  const frostHint=en?(sourceLeft?'Frozen for one turn: next strike loses up to 3 damage.':'Frozen for one turn: the first attack costs 1 extra energy.'):
    (sourceLeft?'凍結。次の1ターン、相手の攻撃を最大3減らす。':'凍結。次の1ターン、最初の攻撃の消費エネルギーが1増える。')
  function cueLabel(label:string){
    if(label.startsWith('❄1T')||label.startsWith('❄ 1T'))return frostHint
    if(label.startsWith('★'))return en?'Awakened. Fire breath is ready.':'共鳴覚醒。炎のブレスを使える。'
    if(label.startsWith('◐'))return label.includes('−')?
      (en?'Mirage absorbed '+d?.dodged+' damage and vanished.':'幻影がダメージを'+d?.dodged+'軽減して消えた。'):
      (en?'Mirage reduces damage by up to 6 once.':'幻影で次の攻撃を1回だけ最大6軽減。')
    if(label.startsWith('✦ ')&&label!=='✦ '+cardName)return d?.combo?
      (en?'Spirit spent. Attack power +'+d.combo:'精霊が手伝い、攻撃の威力が'+d.combo+'上がった。'):
      (en?'Summoned a spirit. The next attack gets 5 extra power.':'精霊を召喚。次の攻撃の威力が5上がる。')
  }
  function chips(rows:[string,string][],left:boolean){
    if(!rows.length)return null
    return <div data-cues={left?'ally':'foe'} style={{display:'flex',flexDirection:'column',alignItems:left?'flex-start':'flex-end',gap:2,
      position:'absolute',maxWidth:'33%',...(left?{top:5,left:6}:{bottom:5,right:6})}}>
      {rows.map(([label,bg],i)=>label&&<span key={i} aria-label={cueLabel(label)} style={{background:bg,color:'#fff',fontWeight:800,letterSpacing:0,whiteSpace:'nowrap',
        borderRadius:'6px',boxShadow:'inset 0 0 0 1px #fff5,0 1px 3px #0a343b40',padding:'.22em .5em',
        fontVariantNumeric:'tabular-nums',lineHeight:1.16,fontSize:tournament?'clamp(9px,min(3.1cqw,9.2cqh),16px)':'clamp(10px,min(3.9cqw,9.2cqh),16px)'}}>{label}</span>)}
    </div>
  }
  return <div role="status" aria-atomic="true" style={{...fill,pointerEvents:'none',containerType:'size'}}>
    {chips(source,sourceLeft)}{chips(target,!sourceLeft)}
  </div>
}
type Engine=typeof import('three')
function fieldNet(T:Engine) {
  const holder=new T.Group()
  const brass=new T.MeshStandardMaterial({color:'#ffc65b',metalness:.32})
  holder.add(new T.Mesh(new T.TorusGeometry(.91,.031,6,42),brass))
  const handle=new T.Mesh(new T.CylinderGeometry(.024,.042,1.52,8),brass)
  handle.position.y=-1.656; holder.add(handle)
  const grip=new T.Mesh(new T.CylinderGeometry(.055,.052,.46,8),new T.MeshStandardMaterial({color:'#194653'}))
  grip.position.y=-2.19;holder.add(grip)
  const points:Three.Vector3[]=[]
  for(let k=0;k<18;k++)for(const side of [-1,1])for(let n=0;n<7;n++)for(const i of [n,n+1]){
    const a=Math.PI*(k+side*i*.5)/9, r=.906*Math.cos(i*.209)
    points.push(new T.Vector3(r*Math.cos(a),r*Math.sin(a),-.13*i))
  }
  const net=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:'#fffddd',transparent:true,opacity:.69}))
  holder.add(net)
  return holder
}

type ModelEngine=typeof import('./monsterModels')
function makeStage(T:Engine, models:ModelEngine, canvas:HTMLCanvasElement, props:StageProps,
    controls:{current:{zoom:number; yaw:number; foe:boolean; ally:boolean; frame:number|undefined}}, fail:()=>void, show:(value:boolean)=>void) {
  const {monsterId,mode}=props
  let allyId=props.allyId, allyVariant=props.allyVariant
  if(!models.isSpecies(monsterId))throw Error('No model')
  const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!ctx)throw Error('No WebGL2')
  const renderer=new T.WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true})
  const scene=new T.Scene()
  const tower=props.tower?installTower(T,scene,props.tower):undefined
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,24)
  camera.position.set(0,props.mode==='battle'&&props.allyId?2.23:1.66,7.8);camera.lookAt(0,0,0)
  const light=new T.DirectionalLight(0xfff2d9,2.2), rim=new T.DirectionalLight(0xb9ffff,2.65)
  light.position.set(-3,5,4);rim.position.set(2,3,-3)
  scene.add(light,rim,new T.HemisphereLight(0xf5ffff,0xffe5d4,1.94))
  let pending=0
  function request(){
    pending++
    show(false)
    let done=false
    return ()=>{
      if(done)return
      done=true
      if(--pending===0&&alive){since=tick;show(true);wake()}
    }
  }
  const foe=models.sculptMonster(monsterId,request,fail,props.variant)
  let ally=allyId&&models.isSpecies(allyId)?models.sculptMonster(allyId,request,fail,allyVariant):null
  const origin=mode==='evolution'?models.sculptMonster(models.previousMonsterForm(monsterId),request,fail,props.variant):null
  function install(m:typeof foe) {
    const shadow=new T.Group()
    for(let i=0;i<6;i++){
      const disk=new T.Mesh(new T.CircleGeometry(.37+i*.08,26),
        new T.MeshBasicMaterial({color:'#123343',transparent:true,opacity:.072,depthWrite:false}))
      disk.rotation.x=-Math.PI/2;shadow.add(disk)
    }
    scene.add(shadow,m.parent)
    return shadow
  }
  const foeShadow=install(foe),allyShadow=ally?install(ally):null
  const habitatEvidence=props.legendHabitat&&isLegendVisual(monsterId)?legendEvidenceMeshes(T):undefined
  if(habitatEvidence&&isLegendVisual(monsterId)){
    habitatEvidence.show(monsterId);habitatEvidence.root.scale.setScalar(1.12)
    habitatEvidence.root.position.set(props.legendClueOnly?0:1.07,-.50,props.legendClueOnly?.35:-.36)
    scene.add(habitatEvidence.root)
  }
  if(props.legendClueOnly){foe.parent.visible=false;foeShadow.visible=false}
  if(origin)scene.add(origin.parent)
  const net=fieldNet(T);scene.add(net)
  const sparks=Array.from({length:14},()=>{
    const mesh=new T.Mesh(new T.OctahedronGeometry(.045),new T.MeshBasicMaterial({color:foe.color}))
    scene.add(mesh);return mesh
  })
  const ripples=props.water?Array.from({length:ally?4:2},()=>{
    const ring=new T.Mesh(new T.RingGeometry(.913,1,40),
      new T.MeshBasicMaterial({color:'#d6ffff',transparent:true,opacity:.5,depthWrite:false}))
    ring.rotation.x=-Math.PI/2;scene.add(ring);return ring
  }):[]
  const barrier=new T.Mesh(new T.IcosahedronGeometry(.69,1),
    new T.MeshBasicMaterial({color:'#82fff6',transparent:true,opacity:.34,wireframe:true}))
  scene.add(barrier)
  // Three buttresses grow from the quarry floor. Shared shape and materials.
  const walls=new T.Group()
  if(props.mine){
    const wall=new T.CylinderGeometry(.059,.127,.653,6)
    const vein=new T.CylinderGeometry(.127,.138,.096,6)
    const rock=new T.MeshStandardMaterial({color:'#69536c',flatShading:true})
    const crystal=new T.MeshStandardMaterial({color:'#ffe692',emissive:'#a7451b'})
    for(const i of [-1,0,1]){
      const beam=new T.Group()
      const stone=new T.Mesh(wall,rock), seam=new T.Mesh(vein,crystal)
      beam.position.set(-.091*Math.abs(i),0,i*.253)
      stone.position.y=.323;seam.position.y=.346
      beam.add(stone,seam);walls.add(beam)
    }
    scene.add(walls)
  }
  function release(node:Three.Object3D){
    const rigs:(()=>void)[]=[]
    node.traverse(obj=>{if(obj.userData.releaseChalk)rigs.push(obj.userData.releaseChalk)})
    rigs.forEach(dispose=>dispose())
    const mats=new Set<Three.Material>()
    node.traverse(obj=>{
      if(obj instanceof T.Mesh||obj instanceof T.LineSegments){
        obj.geometry.dispose()
        for(const m of [obj.material].flat())mats.add(m)
      }
    })
    mats.forEach(m=>m.dispose())
  }
  // A party change is local to this model; keep the context, foe and camera.
  let previous:typeof ally=null
  function retire(){
    if(!previous)return
    scene.remove(previous.parent)
    release(previous.parent)
    previous=null
  }
  function selectAlly(next?:string,pattern?:boolean){
    if((next===allyId&&!!allyVariant===!!pattern)||!next||!models.isSpecies(next)||!ally)return
    retire()
    previous=ally
    allyVariant=pattern
    ally=models.sculptMonster(next,request,fail,pattern)
    allyId=next
    scene.add(ally.parent)
  }
  const crest=new T.Group()
  const gold=new T.MeshBasicMaterial({transparent:true,opacity:.84,color:'#ffef87',depthWrite:false})
  crest.add(new T.Mesh(new T.RingGeometry(.781,.821,36),gold))
  for(let i=0;i<8;i++){
    const tooth=new T.Mesh(new T.OctahedronGeometry(.094),gold)
    const angle=i*Math.PI/4
    tooth.position.set(.87*Math.cos(angle),.87*Math.sin(angle),0)
    tooth.rotation.z=angle;tooth.scale.set(1.56,.646,.54)
    crest.add(tooth)
  }
  scene.add(crest)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let ratio=1, width=0, height=0, raf=0, last=-100, tick=0, since=0, alive=true, onScreen=true
  function watcher(id:string,left:boolean){
    const root=new T.Group(), proxy=new T.Group()
    const seed=Array.from(id).reduce((n,c)=>n+c.charCodeAt(0),0)
    const coat=new T.MeshStandardMaterial({color:left?0x315f59:new T.Color().setHSL(seed*.382%1,.49,.36)})
    const dark=new T.MeshStandardMaterial({color:0x243047}),skin=new T.MeshStandardMaterial({color:0xe0aa87})
    function part(w:number,h:number,d:number,x:number,y:number,z:number,mat:Three.Material){
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);proxy.add(mesh)
    }
    part(.34,.44,.22,0,.53,0,coat);part(.23,.25,.22,0,.89,0,skin)
    part(.25,.16+seed%3*.028,.25,0,1,0,dark)
    for(const side of [-1,1]){
      part(.115,.3,.14,.088*side,.17,0,dark)
      part(.091,.31,.13,.205*side,.52,.035,coat)
    }
    part(.23,.042,.239,0,.65,.006,dark)
    root.add(proxy);scene.add(root)
    let onDispose:(()=>void)|undefined
    const replace=(model:Three.Object3D, dispose:()=>void)=>{
      if(!alive){dispose();return}
      proxy.removeFromParent();release(proxy);root.add(model);onDispose=dispose;wake()
    }
    if(left){
      void import('./forestSenior').then(({loadForestSenior})=>alive?loadForestSenior():undefined).then(hero=>{
        if(hero){hero.pose(0,'idle');hero.root.scale.setScalar(.73);replace(hero.root,hero.dispose)}
      }).catch(()=>{})
    }else if(['mio','saku','ritsu'].includes(id)){
      void import('three/addons/loaders/GLTFLoader.js').then(async({GLTFLoader})=>{
        if(!alive)return
        const {scene:model}=await new GLTFLoader().loadAsync(assetUrl('models/gakuro-monsters/rival-'+id+'.glb'))
        const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),centre=box.getCenter(new T.Vector3())
        if(!(size.y>0)){release(model);return}
        const k=1.15/size.y
        model.scale.multiplyScalar(k);model.position.set(-centre.x*k,-box.min.y*k,-centre.z*k)
        replace(model,()=>{model.removeFromParent();release(model)})
      }).catch(()=>{})
    }
    root.rotation.y=left?.91:-.91
    return {root,dispose:()=>onDispose?.()}
  }
  const playerWatch=mode==='battle'&&ally?watcher('senior',true):undefined
  const otherWatch=mode==='battle'&&ally&&props.opponentWatch?watcher(props.opponentWatch.id,false):undefined
  let action:Motion='idle',card='',previousZoom=1,effect:StageProps['cardEffect']
  let deltas:StageProps['actualDeltas']
  const start=new T.Vector3(),end=new T.Vector3()
  function paint(){
    const pair=!!ally, t=reduce.matches?0:tick, p=reduce.matches?1:Math.min(1,(tick-since)/(origin?1.43:action==='capture'?1.18:action==='swap'?.717:.794))
    const gap=pair?Math.min(.94,ratio*.251):0
    const opponent=action==='hit'
    const defended=opponent&&deltas?.damaging===false
    const attack=action==='attack'||action==='special', retaliate=opponent&&!defended
    const blocked=!!deltas?.damaging&&!deltas.damage
    const strike=Math.sin(Math.PI*Math.min(1,p*1.5)), rebound=Math.sin(Math.PI*Math.max(0,(p-.48)/.52))
    function place(m:typeof foe,shadow:Three.Group|null,left:boolean){
      const active=(left?attack:retaliate)||(attack&&!pair), hurt=left?retaliate:attack&&pair
      const face=left?1:-1
      const hall=pair&&monsterId==='schoolwyrm'
      const base=pair?(left?-.711:hall?-.51:-.455):-.769
      const lane=pair&&(monsterId==='crow'||monsterId==='stray'||monsterId==='goldfish'||monsterId==='hornet')?Math.min(1.17,ratio*.382):hall?Math.min(left?1.29:1.19,ratio*(left?.411:.353)):gap
      const distance=lane*(1-.25*(active?strike:0)+(hall?.043:.095)*(hurt?rebound:0))
      const size=(m.mature?1:.88)*(pair?(left?1.31:hall?1.263:monsterId==='chime'?1.048:monsterId==='wyrm'?1.054:1.17):(m===foe&&['wing','glint','lantern','ripple','chime','bloom','wisp'].includes(monsterId)?1.336:1.548))
      const school=m.parent.userData.schoolHall===true
      const widthLimit=school?(left?.85:1.086):m.coilBody?.751:.86
      const factor=Math.min(size/Math.max(m.size.y,1.35), (pair?Math.min(ratio*widthLimit,school?(left?2.09:2.345):1.53):ratio*1.66)/(pair?Math.max(m.size.x,m.size.z):m.spinWidth))
      const floor=school&&!pair?Math.max(base,-1.22*factor):m.parent.userData.schoolBird&&!pair?Math.max(base,-.807*factor):base
      m.parent.position.set(-face*distance,floor,left?.42:pair?-.472:0)
      m.parent.rotation.y=(!pair&&(monsterId==='caddis'||monsterId==='weaver')?-.89:!pair&&monsterId==='goldfish'?-1.134:!pair&&monsterId==='hornet'?-.159:m.parent.userData.schoolBird?(pair?face*.483:-.236):!pair&&monsterId==='stray'?-.637:school?(pair?face*1.035:1.112):(pair?face*(left?1.164:.769):-.359))+controls.current.yaw
      m.parent.scale.setScalar(factor*(pair?1:controls.current.zoom))
      // Freeze the exact bones of the study clip. Keep the same canvas and
      // mixer for all four steps. Nose points up so screen left is fish left.
      const frame=controls.current.frame
      if(!pair&&(monsterId==='sledbug'||monsterId==='fanfoot')){
        // Look down slightly into the boat and show the six shoes, especially
        // in the guide. Their radial layout fits a tighter orbit than a box.
        if(frame===undefined){
          const adult=monsterId==='fanfoot'
          const fit=Math.min(adult?.71:.643,(adult?1.78:1.66)*ratio/m.size.x)
          m.parent.position.y=-.436*fit
          m.parent.rotation.x=adult?.337:.228
          m.parent.scale.setScalar(fit*controls.current.zoom)
        }
        m.parent.userData.studyFrame=frame
        if(frame!==undefined){
          // A fixed, higher vantage makes all six feet visible; do not zoom
          // when the footprint changes, so their width stays comparable.
          const fit=Math.min(.71,ratio*.615)
          m.parent.position.set(0,-.395*fit,0)
          m.parent.rotation.set(.555,0,0)
          m.parent.scale.setScalar(fit)
        }
        if(shadow)shadow.visible=frame===undefined
      }
      if(!pair&&isSensor(monsterId)){
        m.parent.userData.studyFrame=frame
        if(frame!==undefined){
          // Fit all positions, including raised fins and the extended weights.
          const h=monsterId==='twinfin'?1.59:monsterId==='layerbee'?2.31:monsterId==='pendhorn'?2.04:1.43
          const w=monsterId==='tiltguard'?3.28:monsterId==='pendhorn'?2.65:m.size.x
          const fit=Math.min(1.72/h,1.86*ratio/w)
          m.parent.position.set(0,-.5*h*fit,0)
          m.parent.rotation.set(0,0,0)
          m.parent.scale.setScalar(fit)
        }
        if(shadow)shadow.visible=frame===undefined
      }
      if(!pair&&(monsterId==='goldfish'||monsterId==='hornet')){
        m.parent.userData.studyFrame=frame
        if(frame!==undefined){
          if(monsterId==='goldfish'){
            m.parent.rotation.set(Math.PI/2+Math.atan(1.66/7.8),0,Math.PI,'ZXY')
            m.parent.position.set(0,0,0)
            m.parent.scale.setScalar(Math.min(.789,ratio*1.135))
          }else{
            const mag=Math.min(.855,ratio*.69)
            m.parent.position.set(0,-1.003*mag,0)
            m.parent.rotation.set(0,0,0)
            m.parent.scale.setScalar(mag)
          }
        }else m.parent.rotation.set(0,m.parent.rotation.y,0,'XYZ')
        if(shadow)shadow.visible=frame===undefined
      }
      // The nursery is observational only. Keep walks inside the frame,
      // never move the game avatar or consume a turn for the animation.
      if(props.nursery&&action==='walk'&&!pair&&!reduce.matches) {
        const travel=Math.max(0,ratio-m.spinWidth*factor*.52)
        m.parent.position.x=Math.min(.72,travel*.92)*Math.sin(t*.825)
        m.parent.rotation.y=.81*Math.tanh(Math.cos(t*.825)*2.8)
      }
      if(shadow){
        shadow.position.copy(m.parent.position);shadow.scale.set(school?factor*2.19:factor,1,school?factor*1.09:factor*.639)
      }
      const response=active?(action==='special'?'special':'attack'):hurt?(blocked?'guard':'hit'):
        defended?(left?'idle':'guard'):left||!pair?action:'idle'
      const firing=!!deltas?.breath&&p<.669&&(left?!opponent:opponent)
      m.awaken(m!==previous&&(firing||(left?controls.current.ally:controls.current.foe)))
      m.pose(t,response,active?Math.min(1,p*1.5):hurt?Math.max(0,(p-.48)/.52):p)
    }
    const switching=pair&&action==='swap'
    if(previous){
      if(!switching||p>=.247)retire()
      else{
        const q=p/.247
        place(previous,null,true)
        previous.parent.scale.multiplyScalar(1-q*.98)
        previous.parent.rotation.y-=q*1.74
        previous.parent.position.y+=.254*q
      }
    }
    if(ally){
      place(ally,allyShadow,true)
      if(switching&&p<1){
        const step=Math.max(0,Math.min(1,(p-.225)/.547))
        const enter=1-(1-step)**3
        ally.parent.rotation.y-=1.82*(1-enter)
        ally.parent.position.y+=.106*Math.sin(step*Math.PI)
        ally.parent.scale.multiplyScalar(.001+.999*enter)
        allyShadow?.scale.multiplyScalar(.01+.99*Math.abs(2*enter-1))
      }
    }
    place(foe,foeShadow,false)
    if(mode==='battle'&&ally){
      const at=ally.parent.position, to=foe.parent.position
      const dx=to.x-at.x,dz=to.z-at.z,length=Math.max(.01,Math.hypot(dx,dz))
      const heading=Math.atan2(dx,dz)
      const arrival=switching&&p<1?(1-Math.max(0,Math.min(1,(p-.225)/.547)))**3:0
      ally.parent.rotation.y=heading-1.82*arrival
      foe.parent.rotation.y=heading+Math.PI
      const setback=Math.min(1.07,Math.max(.64,ratio*.43))
      const shoulder=Math.min(.24,ratio*.12)
      if(playerWatch){
        playerWatch.root.position.set(at.x-dx*setback/length,-.60,at.z-dz*setback/length-shoulder)
        playerWatch.root.rotation.y=heading
        playerWatch.root.scale.setScalar(Math.min(.94,ratio*.51))
      }
      if(otherWatch){
        otherWatch.root.position.set(to.x+dx*setback/length,-.58,to.z+dz*setback/length-shoulder)
        otherWatch.root.rotation.y=heading+Math.PI
        otherWatch.root.scale.setScalar(Math.min(.94,ratio*.51))
      }
    }
    ripples.forEach((ring,i)=>{
      const who=i<2?foe:ally!
      const rippleId=i<2?monsterId:allyId
      const quick=rippleId==='reed'||rippleId==='crane'
      const phase=(t*(quick?.995:.531)+(i%2)*.5+.194)%1
      ring.position.copy(who.parent.position)
      ring.position.y+=.013
      const r=who.parent.scale.x*(.434+.571*phase)
      ring.scale.set(r*(quick?1.42:1),r,1)
      ring.material.opacity=.836*(1-phase)
    })
    if(origin){
      place(origin,null,false)
      origin.parent.visible=p<.5;foe.parent.visible=!origin.parent.visible
      const subject=origin.parent.visible?origin:foe
      subject.parent.rotation.y+=2*Math.PI*p
      subject.parent.scale.multiplyScalar(.25+.75*Math.abs(Math.cos(p*Math.PI)))
    }
    const capture=action==='capture'
    net.visible=capture&&p<.9
    if(net.visible){
      const arc=Math.min(1,p/.599)
      net.scale.setScalar((pair?.654:.859)*Math.min(1,ratio))
      net.position.set(gap-(1-arc)*1.78,.12+1.587*(1-arc),.91)
      net.rotation.set(-.39+.255*Math.sin(Math.PI*p),.281*Math.sin(6*p),-1.19+.422*arc)
    }
    const cast=pair&&(attack||retaliate)
    const source=opponent?foe:ally??foe, target=opponent?ally??foe:foe
    const family=opponent?monsterId:allyId??monsterId
    const fire=family==='ember'||family==='blaze',water=family==='aqua'||family==='tide'
    const grass=family==='leaf'||family==='grove',bug=family==='silk'||family==='wing'
    const glow=family==='glint'||family==='lantern'
    const bell=family==='ripple'||family==='chime', reed=family==='reed'||family==='crane'
    const finisher=action==='special'||effect==='burst'||(!effect&&/爆ぜる|炎の翼|大潮|樹冠|虹色|星明かり|大樹の傘/.test(card))
    const healing=deltas?!!deltas.heal:effect==='heal'||effect==='absorb'||(!effect&&action==='guard'&&/葉の傘|光合成|湧き水/.test(card))
    const sourcePoint=source.source.getWorldPosition(start)
    const goal=target.target.getWorldPosition(end)
    if(cast&&p<1){
      const travel=Math.min(1,Math.max(0,(p-.19)/.46))
      const pulse=Math.sin(Math.PI*p)*(monsterId==='wyrm'?.029:finisher?.088:.046)
      camera.zoom=1+pulse
      camera.position.x=(sourcePoint.x*(1-travel)+goal.x*travel)*pulse
    }else{
      camera.zoom=1
      camera.position.x=0
    }
    if(camera.zoom!==previousZoom){camera.updateProjectionMatrix();previousZoom=camera.zoom}
    const impact=cast&&p>.476&&p<.914
    crest.visible=(switching&&p<.934)||impact
    if(crest.visible){
      const q=switching?p/.934:(p-.476)/.438
      const scale=switching?.63+.173*Math.sin(q*Math.PI):(.1+.459*q)*(finisher?1.095:.749)
      gold.color.set(switching?'#fffbb1':blocked?'#b6fcff':deltas?.effective?'#ffdf44':source.color)
      gold.opacity=Math.sin(q*Math.PI)*(switching?.95:.82)
      crest.scale.setScalar(scale*Math.min(1,ratio))
      if(switching){
        crest.position.set(-gap,-.546,.446)
        crest.rotation.set(-1.39,0,q*1.745)
      }else{
        crest.position.copy(goal)
        crest.position.z+=.165
        crest.rotation.set(0,.28,-.46+q*1.208)
      }
    }
    barrier.visible=(blocked||((action==='guard'||defended)&&(!deltas||!!deltas.block)))&&p<1
    const coverLeft=blocked?opponent:!opponent
    const braces=!!(props.mine&&pair&&p<1&&(blocked||deltas?.block))
    walls.visible=braces
    if(braces){
      const facing=coverLeft?1:-1
      walls.position.set(facing*(-gap+Math.min(.64,gap*.731)),coverLeft?-.714:-.451,coverLeft?.552:-.336)
      walls.rotation.y=coverLeft?-.536:Math.PI-.536
      walls.children.forEach((beam,i)=>{
        const h=Math.max(0,Math.min(1,(p-.081*i)*3.69,(1-p)*6.24))
        beam.scale.y=(i===1?1.307:.972)*(1-(1-h)**2)
        beam.rotation.z=-.097-.073*Math.sin(Math.PI*p)
      })
    }
    if(barrier.visible){
      barrier.position.set(coverLeft?-gap:gap,.019,coverLeft?.466:-.446)
      barrier.rotation.y=t
      barrier.material.color.set(blocked?'#96f4ff':healing?'#c9ff95':source.color)
      barrier.material.opacity=(braces?.185:healing?.187:.56)*Math.sin(p*Math.PI)
    }
    const energy=(deltas?.charge||deltas?.generated||deltas?.discharge||deltas?.chain||0)
    const electric=pair&&(family==='spark'||family==='volt'||family==='coil'||family==='dynamo'||energy>0)
    const powering=electric&&!cast&&energy>0
    const bolts=1+Math.min(2,deltas?.chain??0)
    const released=deltas?.discharge??0
    const burning=pair&&!!deltas?.burn,backlash=pair&&!!deltas?.recoil
    const frosting=pair&&!!deltas?.freeze
    const spell=pair&&(deltas?.summon||deltas?.mirage||deltas?.combo||deltas?.dodged||0)>0
    const dragonSkill=pair&&(!!deltas?.awakened||!!deltas?.breath)
    const seeds=pair&&!!(deltas?.seed||deltas?.fruit)
    const show=(seeds||dragonSkill||spell||frosting||burning||backlash||powering||!!origin||capture||switching||braces||attack||retaliate||healing||action==='win')&&p<1
    sparks.forEach((s,i)=>{
      s.visible=show
      if(!show)return
      const k=i*Math.PI/7+t, r=(.17+.881*p)*(1-i%3*.16)
      const scale=Math.sin(p*Math.PI)
      if(switching){
        const theta=k+p*2.91
        const radius=(.541+.067*Math.sin(7*p))*Math.min(1,ratio)
        s.position.set(-gap+radius*Math.cos(theta),-.627+((p*1.284+i*.113)%1.293),.423+radius*Math.sin(theta))
        s.rotation.z=theta
        s.scale.set(.78,1.71,.63).multiplyScalar(scale)
        s.material.color.set(i%2?'#fffabc':source.color)
      }else if(seeds){
        const side=opponent?1:-1
        if(cast&&deltas?.fruit){
          const travel=Math.max(0,Math.min(1,(p-i*.022)/.572))
          s.position.lerpVectors(sourcePoint,goal,travel)
          s.position.y+=.075*Math.sin(k+travel*2.215)
          s.rotation.z=-side*1.34
          s.scale.set(.837,2.73,.94).multiplyScalar(scale)
        }else{
          const ring=Math.min(.521,gap*.644)
          const rise=deltas?.fruit?p:1-p
          s.position.set(side*gap+ring*Math.cos(k),-.54+.821*rise+.112*Math.sin(k*2),.523+.48*Math.sin(k))
          s.rotation.z=Math.cos(k)*.814
          s.scale.set(1.047,1.719,.871).multiplyScalar(scale)
        }
        s.material.color.set(i%2?'#ffdc6d':'#baff91')
      }else if(braces&&(!cast||i<5)){
        const x=walls.position.x+(i%3-1)*.083+Math.cos(k)*(.035+p*.241)
        const y=walls.position.y+.057+Math.sin(p*Math.PI)*(.161+(i%5)*.062)
        s.position.set(x,y,walls.position.z+.093+.169*Math.sin(k))
        s.rotation.z=k+p*3
        s.scale.set(1.43,1.11,.831).multiplyScalar(scale)
        s.material.color.set(i%2?'#fff7cd':'#aa633d')
      }else if(dragonSkill&&deltas?.breath){
        // Traveling cores follow the actual caster's mouth and stop at the target.
        const phase=Math.max(0,Math.min(1,(p-.082-i*.013)/.48))
        const angle=i*.922+p*3.166
        const rad=(.032+.195*phase)*Math.min(1,ratio)
        s.position.lerpVectors(sourcePoint,goal,phase)
        s.position.y+=rad*Math.cos(angle)
        s.position.x+=rad*Math.sin(angle)
        s.position.z+=.054+.14*Math.sin(angle)
        s.rotation.z=Math.atan2(goal.y-sourcePoint.y,goal.x-sourcePoint.x)+(phase===1?angle:0)
        s.scale.set(phase===1?2.82:4.792,.955,.899).multiplyScalar(scale)
        s.material.color.set(i%3===0?'#fff9ca':i%3===1?'#ff8011':'#ffdb4f')
      }else if(dragonSkill&&deltas?.awakened&&(!cast||i<8)){
        const a=i*Math.PI/4+p
        const r=Math.min(gap*.653,.627)
        s.position.set((opponent?gap:-gap)+r*Math.sin(a),-.674+p*1.12+.115*Math.cos(a),opponent?.118:.967)
        s.scale.set(.736,2.071,.889).multiplyScalar(scale)
        s.rotation.z=Math.cos(a)*.23
        s.material.color.set(i%2?'#fffceb':'#ffe467')
      }else if(spell&&(!cast||p>.49&&i<10)){
        // The five-point familiar rises from the caster. A mirage closes in
        // around the protected side and shatters when its one use is spent.
        const absorbing=!!deltas?.dodged
        const sign=absorbing!==opponent?1:-1
        const q=cast?Math.max(0,(p-.49)/.51):p
        const step=i%10,a=step*Math.PI/5
        const r=Math.min(gap*.618,.492)*(absorbing?.48+q:deltas?.mirage?1-.188*q:step%2?.447:1)
        const lunar=absorbing||deltas?.mirage
        s.position.set(sign*gap+r*Math.sin(a), (sign<0?-.106:.057)+r*Math.cos(a)+(lunar?0:q*.222),sign<0?.946:.162)
        s.rotation.z=lunar?Math.PI*.5-a:-a
        s.scale.set(.876,lunar?2.684:2.146,.795).multiplyScalar(Math.sin(q*Math.PI))
        s.material.color.set(lunar?i%2?'#aa63fe':'#d6b9ff':i%2?'#fff6a4':'#57f2de')
      }else if(frosting&&(!cast||p>.513&&i<12)){
        // Six pairs lock into a hexagonal frost rosette around the target.
        const q=cast?Math.max(0,(p-.513)/.487):p
        const a=i%6*Math.PI/3+.624*(1-q)
        const radius=Math.min(gap*.584,.57)*(1-.387*q)*(i<6?.8:1.11)
        s.position.set((opponent?-gap:gap)+radius*Math.sin(a),
          (opponent?-.079:.115)+radius*Math.cos(a),opponent?.951:.153)
        s.rotation.z=-a+(i<6?0:.704)
        s.scale.set(.84,i<6?2.428:1.345,.755).multiplyScalar(Math.sin(q*Math.PI))
        s.material.color.set(i<6?'#c7ffff':'#3184d8')
      }else if((burning&&(!cast||p>.543&&i<6))||(backlash&&i>=10&&p>.512)){
        // Stacks arrive on the target. Recoil travels back as short red tracers.
        const reverse=backlash&&i>=10&&p>.512
        const side=opponent!==reverse?-1:1
        const q=cast?Math.max(0,(p-.512)/.488):p
        const theta=k+q*1.423
        const base=side===-1?-.622:-.392
        s.position.set(side*gap+Math.cos(theta)*Math.min(.481,gap*.617),
          base+q*.456+.226*(i%3),side===-1?.929:.123)
        s.rotation.z=reverse?theta:.32*Math.cos(theta)
        s.scale.set(reverse?2.083:.846,reverse?.476:2.148,.612).multiplyScalar(Math.sin(q*Math.PI))
        s.material.color.set(reverse?'#cd2735':i%2?'#ff7926':'#fff5a0')
      }else if(powering){
        // Opposing charges orbit a cell; let one steady ring settle with no strobe.
        const centre=opponent?gap:-gap
        const angle=(i%7)*Math.PI*2/7+(i>=7?-p:p)*2.161
        const orbit=(.639-.216*p)*(i>=7?1:.79)*Math.min(1,ratio)
        s.position.set(centre+Math.cos(angle)*orbit,.013+Math.sin(angle)*orbit*.826,opponent?.135:.913)
        s.rotation.z=angle
        s.scale.set(i%4===0?1.651:.98,.945,1).multiplyScalar(scale)
        s.material.color.set(i>=7?'#ffbe25':'#edffff')
      }else if(cast){
        const a=Math.min(1,Math.max(0,(p-.128-i*.014)/.411))
        const restore=healing&&p>.611
        if(restore){
          const back=(p-.611)/.389
          s.position.lerpVectors(goal,sourcePoint,back)
          s.position.y+=.278*Math.sin(back*Math.PI)+.13*Math.cos(k)
          s.position.x+=.187*Math.sin(k)
          s.position.z+=.28
          s.material.color.set(i%3===0?'#fffca4':'#72ffb8')
          s.scale.set(.9,1.54,.81).multiplyScalar(scale)
          s.rotation.z=k
          return
        }
        const impact=Math.max(0,(p-.619)/.381)
        const spread=(.052+Math.sin(a*Math.PI)*(water?.121:bug?.046:.086)+impact*.416)*Math.min(1,ratio)
        const arc=Math.sin(Math.PI*a)
        s.position.lerpVectors(sourcePoint,goal,a)
        s.position.x+=spread*Math.cos(k)
        s.position.y+=spread*Math.sin(k)+(grass?.36:fire?.088:water?.141:glow?.292:bug?0:.24)*arc
        s.position.z+=.184+i*.011
        s.rotation.z=k
        s.scale.set(.85,1.451,.691)
        if(electric){
          const segment=i%7
          const offset=segment/6
          const wave=Math.max(0,Math.min(1,(p-.12)/.49))
          const along=Math.min(wave,offset)
          s.position.lerpVectors(sourcePoint,goal,along)
          const releasedWave=Math.sin(Math.PI*along)
          s.position.y+=releasedWave*((segment%2===0?-.069:.069)+.067*Math.cos(2*Math.PI*bolts*p+offset))+.015*(i>=7?1:-1)
          s.position.z+=.237
          s.rotation.z=Math.atan2(goal.y-sourcePoint.y,goal.x-sourcePoint.x)+(segment%2===0?.416:-.416)
          s.scale.set(Math.min(3.56,.87+sourcePoint.distanceTo(goal)*1.566),i>=7?.41:.793+.081*released,.694)
          if(impact>0){
            s.position.lerp(goal,Math.min(1,impact*3))
            s.position.x+=impact*.382*Math.cos(k)
            s.position.y+=impact*.382*Math.sin(k)
            s.position.z+=.194
            s.rotation.z=k
            s.scale.x=1.288
          }
        }else if(bell){
          // A ring rolls out from the clapper before the impact disperses.
          const wave=Math.min(1,Math.max(0,(p-.092)/.524))
          const radius=(.047+.154*wave+.414*impact)*Math.min(1,ratio)
          s.position.lerpVectors(sourcePoint,goal,wave)
          s.position.x+=radius*Math.cos(k)
          s.position.y+=.122*Math.sin(wave*Math.PI)+radius*Math.sin(k)
          s.position.z+=.287
          s.rotation.z=k
          s.scale.set(.72,1.352,.76)
        }else if(reed){
          s.scale.set(2.971,.491,.74)
          s.rotation.z=Math.atan2(goal.y-sourcePoint.y,goal.x-sourcePoint.x)+.146*Math.sin(k)
          s.position.y-=arc*.188
        }else if(family==='wisp'||family==='bloom'||family==='veil'||family==='eclipse'){
          s.scale.set(.737,1.613,.813)
          s.rotation.z=k+a*3.116
          s.position.y+=arc*(i%2?.177:-.144)
        }else if(family==='fluff'||family==='drift'||family==='floe'||family==='berg'){
          s.scale.set(.742,1.79,.88)
          s.rotation.z=Math.PI*.25+i*.73+.728*p
          s.position.y+=arc*.235
        }else if(family==='cinder'||family==='caldera'){
          s.scale.set(.941,1.938,.726)
          s.position.y+=arc*.221
          s.rotation.z=k+.429*a
        }else if(family==='spring'||family==='geyser'){
          s.scale.setScalar(.75+.49*(i%3))
          s.position.y+=arc*.148
        }else if(family==='mole'||family==='miner'){
          s.scale.set(2.698,.68,.553)
          s.position.y+=.112*Math.cos(k+a*5.663)
          s.rotation.z=Math.atan2(goal.y-sourcePoint.y,goal.x-sourcePoint.x)+.381*Math.sin(k)
        }else if(family==='basalt'||family==='geode'){
          s.scale.set(1.362,2.126,.894)
          s.rotation.z=k+Math.PI*p
          s.position.y+=.223*arc
        }else if(fire){
          s.scale.set(2.81,1.029,.86)
          s.rotation.z=.317*Math.sin(k)
        }else if(water){
          s.scale.setScalar(.947+(i%3)*.377)
        }else if(grass){
          s.scale.set(.86,2.226,.36)
          s.rotation.z=k+3.6*p
        }else if(bug){
          s.scale.set(3.542,.234,.494)
          s.rotation.z=Math.atan2(goal.y-sourcePoint.y,goal.x-sourcePoint.x)
        }else if(glow){
          s.scale.set(i%2?2:.43,i%2?.43:2,.653)
          s.rotation.z=.541
        }else{
          s.scale.setScalar((1+i%3)*.629)
          s.position.y+=.086*Math.sin(i+a*9)
        }
        s.scale.multiplyScalar(scale*(finisher?1.55:1))
        s.material.color.set(electric?(i>=7?'#fffdda':released?'#ffae12':'#3272de'):i%3===0?'#fffee4':reed?(i%2?'#5dcdf4':'#ccffff'):bug?'#f4ccff':source.color)
      }else{
        const dx=healing&&!opponent?-gap:gap
        s.position.set(dx+r*Math.cos(k),healing?-.466+p+i%4*.123:.11+r*Math.sin(k),.694+.152*Math.cos(3*k))
        s.rotation.z=k;s.scale.set(.781,1.924,.7).multiplyScalar(scale)
        s.material.color.set(i%3===0?'#fff5b9':healing?'#66e692':foe.color)
      }
    })
    renderer.render(scene,camera)
  }
  function loop(now:number){
    raf=0
    if(!alive||!onScreen||document.hidden||!width||!height)return
    if(pending)return
    if(now-last>32||reduce.matches||controls.current.frame!==undefined){
      tick+=Math.min(.083,(now-last)/1000)
      last=now
      try{paint()}catch{fail();return}
    }
    if(!reduce.matches&&controls.current.frame===undefined)wake()
  }
  function wake(){if(alive&&!raf)raf=requestAnimationFrame(loop)}
  const resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(w===width&&h===height)return
    width=w;height=h
    if(!w||!h)return
    const density=Math.min(devicePixelRatio||1,1.75,1280/w,960/h)
    renderer.setSize(Math.round(w*density),Math.round(h*density),false)
    ratio=w/h
    tower?.(Math.min(.94,ratio*.251))
    const side=ratio*(mode==='battle'&&allyId&&ratio<2.4?1.10:1)
    camera.left=-side;camera.right=side;camera.updateProjectionMatrix()
    wake()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  const visibility=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{
    onScreen=entries.some(e=>e.isIntersecting)
    if(onScreen)wake()
  }):null
  visibility?.observe(canvas)
  document.addEventListener('visibilitychange',wake)
  reduce.addEventListener('change',wake)
  canvas.addEventListener('webglcontextlost',fail)
  resize()
  return {
    wake,
    selectAlly,
    get ready(){return !pending},
    play(a:Motion,name='',kind?:StageProps['cardEffect'],changes?:StageProps['actualDeltas']){
      if(a!=='swap')retire()
      action=a;card=name;effect=kind;deltas=changes;since=tick;wake()
    },
    dispose(){
      alive=false;cancelAnimationFrame(raf)
      observer.disconnect();visibility?.disconnect()
      document.removeEventListener('visibilitychange',wake)
      reduce.removeEventListener('change',wake)
      canvas.removeEventListener('webglcontextlost',fail)
      playerWatch?.dispose();otherWatch?.dispose()
      habitatEvidence?.dispose()
      release(scene)
      renderer.dispose()
      if(!ctx.isContextLost())renderer.forceContextLoss()
    }
  }
}

export default function MonstersStage3D(props:StageProps){
  const {monsterId,name,allyId,allyName,action,actionKey,mode='partner',className,lowPower,english}=props
  const host=useRef<HTMLDivElement>(null)
  const engine=useRef<ReturnType<typeof makeStage>|null>(null)
  const frame=mode==='partner'&&!allyId&&(monsterId==='hornet'||monsterId==='goldfish'||monsterId==='sledbug'||isSensor(monsterId))&&Number.isInteger(props.motionFrame)
    ? Math.max(0,Math.min(3,props.motionFrame!)) : undefined
  const controls=useRef({zoom:1,yaw:0,foe:false,ally:false,frame})
  const inspect=mode==='dex'
  const nursery=mode==='partner'?props.nursery:undefined
  const floor=mode==='battle'&&props.tower&&Number.isInteger(props.tower)&&props.tower>0&&props.tower<=5?props.tower:0
  const tournamentView=!!floor||!!props.tournament&&mode==='battle'
  // Give the score ribbon its own fixed strip on both renderers. A wingtip
  // or charge halo must never cross the text in a short landscape view.
  const arenaInset='clamp(17px,15%,30px)'
  const stageBox=tournamentView?{...fill,inset:arenaInset+' 0 0',height:'calc(100% - '+arenaInset+')'}:fill
  const workshop=props.workshop&&mode==='partner'&&monsterId==='gremlin'&&!tournamentView
  const habitat=workshop?undefined:!tournamentView&&!inspect?props.habitat:undefined
  const yard=!habitat&&!tournamentView&&!inspect&&!!props.yard
  const cellar=!habitat&&!yard&&!tournamentView&&!inspect&&!!props.cellar
  const coast=!habitat&&!yard&&!cellar&&!tournamentView&&!inspect&&!!props.coast
  const groveView=!tournamentView&&!coast&&!habitat&&!yard&&!cellar&&!!props.grove
  const classroomView=!tournamentView&&!groveView&&!coast&&!habitat&&!yard&&!cellar&&!!props.classroom
  const dragonView=!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!inspect&&mode!=='evolution'&&(props.dragon??['scale','shell','fang','wyrm'].includes(monsterId))
  const magicView=!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!dragonView&&!inspect&&mode!=='evolution'&&(props.stars??['wisp','bloom','veil','eclipse'].includes(monsterId))
  const snowView=!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!dragonView&&!magicView&&!inspect&&mode!=='evolution'&&(props.snow??['fluff','drift','floe','berg','sledbug','fanfoot'].includes(monsterId))
  const volcanoView=!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!dragonView&&!magicView&&!snowView&&!inspect&&mode!=='evolution'&&(props.volcano??['spring','geyser','cinder','caldera','conelet','skycone'].includes(monsterId))
  const cityView=!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!dragonView&&!magicView&&!snowView&&!volcanoView&&!inspect&&mode!=='evolution'&&(props.city??['spark','volt','coil','dynamo','twinfin','layerbee','pendhorn','tiltguard'].includes(monsterId))
  const mineView=!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!dragonView&&!magicView&&!snowView&&!volcanoView&&!cityView&&!inspect&&mode!=='evolution'&&(props.mine??['geode','basalt','mole','miner','earbat','sonarwing'].includes(monsterId))
  const waterView=!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!dragonView&&!magicView&&!snowView&&!volcanoView&&!cityView&&!mineView&&!inspect&&mode!=='evolution'&&(nursery?nursery==='water':props.water??['ripple','chime','reed','crane','caddis','weaver','rootlet','reedveil'].includes(monsterId))
  const legendSite=props.legendHabitat&&isLegendVisual(monsterId)?monsterId:undefined
  const initial=action??(mode==='capture'?'capture':mode==='evolution'?'evolve':'idle')
  const current=useRef({motion:initial,card:props.cardName,effect:props.cardEffect,allyId,allyVariant:props.allyVariant,changes:props.actualDeltas})
  const hasAlly=!!allyId
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    const target=host.current
    setReady(false)
    controls.current.zoom=1;controls.current.yaw=0
    if(lowPower||!target||(!Object.hasOwn(silhouettes,monsterId)&&!expansionTraits(monsterId)&&!isLegendVisual(monsterId)&&!isStarterEvolution(monsterId)))return
    let active=true
    const canvas=document.createElement('canvas')
    Object.assign(canvas.style,fill)
    const stop=()=>{
      active=false
      engine.current?.dispose();engine.current=null
      canvas.remove()
    }
    const fail=()=>{if(active){stop();setReady(false)}}
    void Promise.all([import('three'), import('./monsterModels')]).then(([T,models])=>{
      if(!active)return
      target.appendChild(canvas)
      const stage=makeStage(T,models,canvas,{monsterId,name,allyId:current.current.allyId,variant:props.variant,allyVariant:current.current.allyVariant,nursery,mode,water:waterView,mine:mineView,tower:floor,opponentWatch:props.opponentWatch,legendHabitat:!!legendSite,legendClueOnly:props.legendClueOnly},controls,fail,visible=>{if(active)setReady(visible)})
      engine.current=stage
      stage.play(current.current.motion,current.current.card,current.current.effect,current.current.changes)
      setReady(stage.ready)
    }).catch(fail)
    return stop
  },[monsterId,hasAlly,mode,lowPower,waterView,mineView,floor,props.variant,nursery,props.opponentWatch?.id,legendSite,props.legendClueOnly])
  useEffect(()=>{
    current.current={motion:initial,card:props.cardName,effect:props.cardEffect,allyId,allyVariant:props.allyVariant,changes:props.actualDeltas}
    engine.current?.selectAlly(allyId,props.allyVariant)
    engine.current?.play(initial,props.cardName,props.cardEffect,props.actualDeltas)
  },[initial,actionKey,monsterId,allyId,props.allyVariant,mode,props.cardName,props.cardEffect])
  useEffect(()=>{
    controls.current.frame=frame
    controls.current.foe=!!props.awakened
    controls.current.ally=!!props.allyAwakened
    engine.current?.wake()
  },[props.awakened,props.allyAwakened,frame])
  const pointer=useRef<{x:number,id:number}|null>(null)
  const activeLabel=english?' · Awakened':'・共鳴覚醒'
  const observation=frame===undefined?'':monsterId==='sledbug'
    ? (english?'Footprint: '+[2,3,6,4][frame]+' squares':'足の広さ：'+[2,3,6,4][frame]+'マス')
    :isSensor(monsterId)
    ? (isFan(monsterId)
      ? (frame===3?(english?'Fins overlap':'羽が重なる'):(english?'Fins apart':'羽は離れたまま'))
      : (frame===1?(english?'Left opens':'左が開く'):frame===2?(english?'Right opens':'右が開く'):(english?'Both at rest':'左右とも動かない')))
    : monsterId==='hornet'
    ? (english?['Wings up','Wings down','Turn','Forward']:['羽を上げる','羽を下げる','横へ旋回','前進'])[frame]
    : (english?['Tail left','Tail right','Straight tail','Glide']:['尾を左に振る','尾を右に振る','尾をのばす','そのまま進む'])[frame]
  const label=(allyName?allyName+variantLabel(allyId,props.allyVariant,english)+(props.allyAwakened?activeLabel:'')+' / ':'')+name+variantLabel(monsterId,props.variant,english)+(props.awakened?activeLabel:'')+(floor?' · '+(english?'Tower ':'研究塔 ')+floor+'F':'')+(tournamentView&&props.intentLabel?' · '+props.intentLabel:'')+(observation?' · '+observation:'')
  const text=english?['Rotate','Zoom in','Zoom out',monsterId==='crow'||monsterId==='hornet'||monsterId==='weaver'||isFan(monsterId)?'Fly':monsterId==='goldfish'?'Swim':'Move','Strike','Reset']:['回す','拡大','縮小',monsterId==='crow'||monsterId==='hornet'||monsterId==='weaver'||isFan(monsterId)?'飛ぶ':monsterId==='goldfish'?'泳ぐ':'歩く','攻撃','正面']
  const zoom=(delta:number)=>{
    controls.current.zoom=Math.max(.65,Math.min(1.75,controls.current.zoom+delta))
    engine.current?.wake()
  }
  const forestView=!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!dragonView&&!magicView&&!snowView&&!volcanoView&&!cityView&&!mineView&&!waterView&&!inspect&&mode!=='evolution'&&(nursery?nursery==='forest':props.forest??['glint','lantern','spore','cap'].includes(monsterId))
  const bg=groveView?'linear-gradient(#112b48,#528f93 46%,#183d36 57%)':mode==='evolution'?'radial-gradient(ellipse at 50% 74%, #fffbca 0%, #b8f6db 28%, #528dbe 64%, #29356c 100%)':
    inspect?'radial-gradient(ellipse at 49% 66%, #fff8d3 0%, #c3e9d0 50%, #78bcbb 100%)':
    tournamentView?'linear-gradient(#5193c5,#c3fbfa 33%,#73cab3 66%)':
    dragonView?'linear-gradient(#7696cf,#ffc892 31%,#c6debd 62%)':
    magicView?'linear-gradient(#272049, #7154a1 23%, #efaaa9 48%, #5d557e 51%)':
    snowView?'linear-gradient(#467ed5,#abeaf6 32%,#9effe1 51%)':
    volcanoView?'linear-gradient(#ff967c, #ffda89 38%, #7ec9c7 56%)':
    cityView?'linear-gradient(#48afd0, #fffae7 46%, #437995 56%)':
    mineView?'radial-gradient(circle closest-side at 55% 19%, #fffac8 72%, transparent 75%), linear-gradient(#5eafc7, #fff3ba 38%, #d89271 46%, #dda75b)':
    waterView?'linear-gradient(#7ad7eb,#fff4bb 39%,#9ce5d7 40%,#55c6c7 71%,#3785b6)':
    forestView?'radial-gradient(ellipse at 48% 54%, #fff7b8 0%, #cfe2a5 42%, #68b59c 78%)':
    'linear-gradient(#75cbe8, #fff8c3 48%, #a5db74 50%, #deee8f 70%, #83c476)'
  return <div className={className} data-stage={ready?'3d':'2d'} data-legend-habitat={legendSite} data-legend-clue-only={props.legendClueOnly?'true':undefined} style={{width:'100%',height:'100%',minHeight:0,position:'relative',overflow:'hidden',isolation:'isolate',background:bg,borderRadius:'inherit'}}>
    {legendSite&&<LegendLandscape id={legendSite}/>} 
    {legendSite&&<span style={{position:'absolute',top:5,left:6,zIndex:3,padding:'2px 7px',borderRadius:9,background:'#142438d9',color:'#fff',fontSize:'clamp(10px,2.5vw,13px)',pointerEvents:'none'}}>{legendSiteName(legendSite,!!english)}</span>}
    {!legendSite&&workshop&&<svg aria-hidden data-workshop viewBox="0 0 500 200" preserveAspectRatio="none"
      style={{...fill,background:'radial-gradient(ellipse at 50% 63%,#75b2c0,#24455c 64%,#1d2d44)'}}>
      <path d="M0 137H500V200H0Z" fill="#996043"/>
      <path d="M0 140H500M0 166H500M0 196H500" stroke="#633c37" strokeWidth="3"/>
      <path d="M0 143H500M0 169H500M0 199H500" stroke="#e5a162" strokeWidth="3"/>
      <path d="M113 148H387L422 195H78Z" fill="#163f51" stroke="#75b8bd" strokeWidth="2"/>
      <ellipse cx="250" cy="173" rx="106" ry="15" fill="#255f6d" stroke="#9cd2c9" strokeWidth="2"/>
      {[0,1].map(i=><g key={i} transform={i?'translate(500) scale(-1 1)':undefined}>
        <path d="M13 0V111Q13 122 27 122H101Q112 122 112 110V0" stroke="#c48653" strokeWidth="7" fill="none"/>
        <rect x="25" y="24" width="75" height="88" rx="8" fill="#1e394e" stroke="#528998" strokeWidth="4"/>
        <path d="M36 75V62A27 27 0 0 1 89 62V75Z" fill="#f5dfaf"/>
        <path d="M44 63A19 19 0 0 1 81 62" stroke="#96624b" strokeWidth="5" strokeDasharray="2 5" fill="none"/>
        <path d="M60 71L74 49L66 71Z" fill="#aa4332"/>
        <path d="M35 93H60M35 100H60" stroke="#72a4ad" strokeWidth="3"/>
        <circle cx="79" cy="95" r="8" fill={action==='win'?'#c2ff90':'#f3b14c'} stroke="#142839" strokeWidth="3"/>
        <path d="M120 15H177L184 24M120 43H147L164 60H178" fill="none" stroke="#9ce7db" strokeWidth="2" opacity=".5"/>
      </g>)}
    </svg>}
    {habitat&&<svg aria-hidden data-habitat={habitat} viewBox="0 0 500 200" preserveAspectRatio="none" style={{...fill,background:habitat==='tank'?'linear-gradient(#92e5e3,#338ba9 84%,#5c9f91 86%)':'linear-gradient(#c3e9fd,#ecffc5 71%,#9ac474 76%)'}}>
      {habitat==='tank'?<>
        <path fill="#bcfefd" opacity=".54" d="M-21 31Q50 11 131 27T303 28T520 24V0H-21Z"/>
        <path fill="#ccfdfd" opacity=".15" d="M111 0L31 167H88L205 0M303 0L216 166H322L381 0"/>
        {[34,66,449,472].map((x,i)=><g key={x} transform={'translate('+x+' 181) scale('+(i%2===0?1:.66)+')'}>
          <path d="M0 0Q-24-23 -9-48T-7 -122Q16-89 4-57T6 0" fill="#187973"/>
          <path d="M2 0Q21-32 12-50T23-89Q19-72 28-42T2 0" fill="#67be81"/>
          {[0,1,2].map(j=><circle key={j} cx={i%2?22:-3} cy={-90-j*27} r={j+2} fill="none" stroke="#c6fbff" strokeWidth="2"/>)}
        </g>)}
        {[53,98,154,314,370,429].map((x,i)=><ellipse key={x} cx={x} cy={182+i%3*6} rx={12+i} ry={7} fill={i%2?'#44778b':'#5a8794'}/>)}
        <path d="M22 142Q58 148 87 137M417 135Q441 138 478 127" fill="none" stroke="#a0e0e5" strokeWidth="2"/>
      </>:<>
        <path d="M0 92Q39 57 106 82T245 87T370 58T500 68V152H0Z" fill="#a3d581"/>
        {[1,-1].map(a=><g key={a} transform={a===1?undefined:'translate(500) scale(-1 1)'}>
          <path fill="#438c5d" d="M0 0L14 13Q91 11 112 52Q59 62 23 39L70 108Q48 128 13 88L46 165H0Z"/>
          <path fill="#f2e4b6" stroke="#b28045" strokeWidth="3" d="M0 135L29 114L50 129V151L29 166L0 151ZM51 130L71 116L93 130V154L71 166L51 154Z"/>
        </g>)}
      </>}
      <path fill="#f0ffff" opacity=".31" d="M40 0L5 68V25L19 0M71 0L6 131V108L59 0M490 137L453 200H462L490 153"/>
      <path fill="none" stroke="#337477" strokeWidth="8" d="M0 0H500V200H0Z"/>
    </svg>}
    {yard&&<svg aria-hidden data-yard viewBox="0 0 500 200" preserveAspectRatio="none" style={{...fill,background:'linear-gradient(#68beda,#dff1ef 46%,#dcc291 48%,#efd8a7)'}}>
      <path d="M0 74Q62 28 118 61Q212 27 278 74Q364 37 500 62V108H0Z" fill="#65a971"/>
      <path d="M114 81V21H360V82" fill="#f5ebcd"/>
      <path d="M107 21H369 M116 48H361" strokeWidth="5" stroke="#6d8899"/>
      {[0,1,2,3,4,5,6,7,8,9].map(i=><path key={i} fill="#80b3be" d={'M'+(124+i*23)+' 30h17v12h-17ZM'+(124+i*23)+' 55h17v12h-17Z'}/>)}
      <path d="M211 82V12H266V80" fill="#fffbde"/><circle cx="238" cy="31" r="13" stroke="#4d6786" strokeWidth="2.5" fill="white"/><path stroke="#4d6786" strokeWidth="2" d="M238 21V31L246 36"/>
      {[14,55,88,383,424,469,502].map((x,i)=><g key={x} transform={'translate('+x+' '+(65-7*(i%3))+')'}>
        <path d="M-3 39V-12H4V39Z" fill="#9a663d"/><circle r="26" fill="#39976c"/><circle r="23" cx="-4" cy="-9" fill="#76b867"/>
      </g>)}
      <path fill="#a3927e" d="M0 79H500V102H0Z"/><path d="M0 79H500M0 91H500" stroke="#e6d9c2" strokeWidth="2"/>
      <path d="M0 132Q154 110 500 114M0 148Q161 124 500 127M0 166Q161 137 500 143" stroke="white" strokeWidth="2" opacity=".55" fill="none"/>
      {[0,1,2,3].map((i)=><g key={i} transform={'translate('+(31+i*30)+' '+(191-i*9-6*(i%2))+') rotate(53)'} fill="#92613d" opacity=".63">
        <ellipse rx="5.4" ry="4"/><circle cx="-5" cy="-5" r="1.8"/><circle cx="0" cy="-7" r="1.9"/><circle cx="5" cy="-5" r="1.8"/>
      </g>)}
      <path d="M387 184Q404 151 463 157Q440 176 387 184" fill="#364055"/><path d="M378 190L446 161M416 175L419 166M435 167L444 170" stroke="#9b9aac" fill="none" strokeWidth="2"/>
    </svg>}
    {cellar&&<svg aria-hidden data-cellar viewBox="0 0 500 200" preserveAspectRatio="none" style={{...fill,background:'linear-gradient(#18233e,#4c6585 61%,#ac967b 62%,#dbba91 99%)'}}>
      <path fill="#253656" d="M0 0H500V115H451V40H49V115H0Z"/>
      <path fill="#6a4850" d="M0 0H500V12H0ZM0 20H500V27H0ZM22 0H47V135H22ZM453 0H478V135H453Z"/>
      <path fill="#2a1d3e" d="M0 11H500V16H0ZM22 27H125L47 78V54L92 33H22ZM478 27H375L453 78V54L408 33H478Z"/>
      <g fill="#59738e" stroke="#81969f">
        {[0,1,2,3,4].map(k=><g key={k} transform={'translate('+(101+k*66)+' 30)'}>
          <path d="M0 80V19Q17-6 34 19V80Z" strokeWidth="4" fill="#253451"/>
          <path fill="#ffe9b1" stroke="none" d="M5 40V21Q17 4 29 21V40Z"/>
          <path fill="#fff3cb" stroke="none" opacity=".18" d="M5 40H29L-4 108H-46Z"/>
          <path d="M17 14V43M5 28H29" stroke="#263452" strokeWidth="3"/>
        </g>)}
      </g>
      <path fill="none" stroke="#60485c" strokeWidth="3" d="M0 122H500M0 140H500M0 168H500M172 122L34 200M216 122L175 200M284 122L325 200M328 122L466 200"/>
      {[0,1].map(i=><g key={i} transform={i?'translate(500 0) scale(-1 1)':undefined}>
        <path fill="#64424b" d="M0 92H58V109H81V143H0Z"/>
        <path fill="none" stroke="#b68356" strokeWidth="5" d="M0 93H58V110H81V141H0M15 110H58L20 141V110L58 141M1 93L20 110L38 93"/>
        <path fill="#f4d18a" d="M74 14V43L84 54H63L73 43V14Z"/>
        <ellipse cx="73" cy="54" rx="6" ry="4" fill="#fff8cf"/>
        <path fill="#ffe4a3" opacity=".14" d="M65 54H82L146 161H4Z"/>
      </g>)}
    </svg>}
    {coast&&<svg aria-hidden data-coast viewBox="0 0 500 200" preserveAspectRatio="none" style={{...fill,background:'linear-gradient(#3a86bf,#ffdeb7 42%,#379ea9 43%,#86d9ce 70%)'}}>
      <path d="M0 31Q14 15 50 25Q73 0 97 27Q128 16 146 36M319 54Q340 34 360 42Q365 16 394 32Q415 2 434 28L500 30V54Z" fill="#ffeecf"/>
      <circle cx="273" cy="62" r="22" fill="#fff9ba"/>
      <path fill="#326477" d="M0 16L39 31L54 53L88 58L100 72L140 81H0ZM500 31L488 41L473 45L449 64L420 71L366 86H500Z"/>
      <path fill="#265766" d="M0 67H44L63 76L97 77L117 95H0ZM500 54L455 68L438 82L399 101H500Z"/>
      <path fill="#fffbcd" d="M222 88L327 86L253 91ZM247 95L302 94L318 98H262ZM229 102L310 103L272 109Z"/>
      <path fill="#fff8db" d="M0 128L76 120L131 128Q218 93 282 117L377 103L465 117L500 110V200H0Z"/>
      <path fill="#e3ac74" d="M0 133L74 124L126 133Q213 99 280 122L374 107L465 121L500 116V200H0Z"/>
      <path fill="#ffe1ac" d="M0 149L93 137L122 146L212 118L276 130L370 116L500 135V200H0Z"/>
      <path fill="#42a4a6" stroke="#fffde0" strokeWidth="3" d="M-8 154Q34 139 83 153T196 151Q148 167 70 165Q27 164-8 181ZM503 147Q455 141 414 155Q385 164 312 178Q440 170 503 183Z"/>
      {/* The playable tide puzzle lives in the map. This is a fixed
          low-tide setting, with exposed steps and a notched gauge. */}
      <path fill="#756060" d="M30 129L42 109H108L118 123L156 134H69ZM406 124L419 110H490L506 125Z"/>
      <path fill="#b48362" d="M38 116L42 109H108L115 116ZM88 122H118L148 130H113Z"/>
      <path fill="#d17b44" stroke="#784f43" strokeWidth="3" d="M65 110V46H82V110ZM433 114V37H445V114Z"/>
      <path fill="none" stroke="#fff4d9" strokeWidth="4" d="M434 51H444M434 65H441M434 79H444M434 93H441M434 107H444"/>
      <g transform="translate(73 51)" stroke="#55374d" strokeWidth="3">
        <circle r="28" fill="#ffcc73"/>
        <circle r="22" fill="#fff9c8"/>
        <path fill="#1fadd1" d="M-21 2Q-17-5-6 2T8 1T21 2Q17 22 0 22Q-17 22-21 2Z"/>
        <path d="M0 0L12 12M-15-5H-12M0-18V-13M15-5H12" fill="none" strokeLinecap="round"/>
      </g>
      {[27,78,185,329,386,458].map((x,i)=><g key={x} transform={'translate('+x+' '+(184-i%3*16)+')'}>
        <path fill="#d88466" d="M-9 0Q-2-10 8-4L14 1L9 4Z"/>
        <path fill="#fffbdb" d="M-8 0Q-3-12 6-5L9 1Z"/>
      </g>)}
    </svg>}
    {groveView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path fill="#123840" d="M0 0H93L75 56L100 91L117 0H135L129 61L156 80L176 0H188L171 82H329L312 0H324L344 80L371 61L365 0H383L400 91L425 56L407 0H500V200H0Z"/>
      <circle cx="250" cy="28" r="24" fill="#ace9c2" opacity=".53"/>
      <circle cx="250" cy="28" r="18" fill="#e0fff0"/>
      <path d="M143 57L224 36L261 66L316 27L372 84H120Z" fill="#378783" opacity=".74"/>
      <path d="M0 95Q96 64 156 84Q225 59 306 76Q352 55 500 90V200H0Z" fill="#154843"/>
      <path d="M0 146Q250 100 500 146V200H0Z" fill="#27615a"/>
      <ellipse cx="250" cy="153" rx="197" ry="45" fill="#627e6f" stroke="#123d3b" strokeWidth="5"/>
      <ellipse cx="250" cy="153" rx="184" ry="39" fill="#356459" stroke="#8ce4ad" strokeWidth="1.6"/>
      <path d="M250 114L277 152L250 192L223 152ZM68 153H432" stroke="#74b59b" strokeWidth="2" fill="none"/>
      <path d="M250 124L266 152L250 180L234 152Z" fill="#99dec0" opacity=".71"/>
      <g fill="#23774f">
        <path d="M0 87L37 57L75 88L117 68L150 92L57 118H0ZM500 87L463 57L425 88L383 68L350 92L443 118H500Z"/>
      </g>
      {[-1,1].map(side=><g key={side} transform={side<0?'translate(500 0) scale(-1 1)':''}>
        <path d="M0 0H42L81 37L108 0H148L91 55L68 116L149 140L40 135L75 167L0 146Z" fill="#142c36"/>
        <path d="M37 0Q35 57 73 71Q67 117 117 130M3 118L29 103L53 129L99 142M121 0L80 48" fill="none" stroke="#345344" strokeWidth="8"/>
        <path d="M51 122Q72 70 33 27M11 138Q52 135 55 95" fill="none" stroke="#587049" strokeWidth="3"/>
        <path d="M0 0H190L176 13L137 10L107 32L63 23L19 41L0 35Z" fill="#145644"/>
        <path d="M0 0H157L112 17L89 8L47 20L0 28Z" fill="#0c3936"/>
        <path d="M20 184L25 164L32 177L46 152L43 175L74 170L48 189L91 192L84 200H0V151Z" fill="#0f3936"/>
        <path d="M86 130L88 77L106 62L122 72L118 126Z" fill="#6d9686" stroke="#153939" strokeWidth="3"/>
        <path d="M88 78L105 65L112 67L102 79V126L87 129Z" fill="#385956"/>
        <path d="M107 83L114 94L107 105L100 94Z" fill="#f4c360" stroke="#faef9d" strokeWidth="1"/>
        <path d="M86 84Q100 81 105 64L128 70L115 71L96 82Z" fill="#6aab54"/>
        <path d="M167 106L168 53L183 42L199 51L201 105Z" fill="#557872" stroke="#1c4341" strokeWidth="3"/>
        <path d="M183 53V92M176 60L182 76L190 60" fill="none" stroke="#bce4a5" strokeWidth="2"/>
        <path d="M149 111Q203 103 225 71M202 92L211 64L226 76L241 50" fill="none" stroke="#273f32" strokeWidth="6"/>
      </g>)}
      {Array.from({length:25},(_,i)=><circle key={i} cx={17+i*73%471} cy={9+i*67%150} r={.86+i%4*.36} fill={i%2?'#fcf998':'#a1eeaf'}/>)}
    </svg>}
    {classroomView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path d="M0 0H500V115H0Z" fill="#ecd1a0"/>
      <path d="M0 0H500V8H0ZM0 99H500V114H0Z" fill="#9c6649"/>
      <path d="M60 5H440V96H60Z" stroke="#90573f" strokeWidth="6" fill="#214f46"/>
      <path d="M65 10H435V88H65Z" fill="#266359"/>
      <path d="M52 89H448V95H52Z" fill="#d9a56a"/>
      <path d="M96 85H113M124 86H132" stroke="#ffe8d8" strokeWidth="5"/>
      <path d="M117 86H123" stroke="#ff91a2" strokeWidth="4"/>
      <path d="M181 85H214" stroke="#3e4b87" strokeWidth="9"/>
      <path d="M181 88H214" stroke="#e3a85f" strokeWidth="4"/>
      <g fill="none" stroke="#c1f5d8" strokeWidth="1.4" opacity=".67">
        <path d="M225 29Q250 46 273 28M224 63Q251 43 274 65M225 29C227 45 222 55 224 63M273 28L274 65M249 37V57"/>
        <path d="M232 38L244 41M231 44L244 46M231 50H241M256 40L268 37M256 47L268 43M256 52L268 49"/>
        <path d="M326 32Q347 6 371 23Q340 39 326 32ZM325 33Q356 32 369 52Q336 56 325 33ZM321 26L331 41"/>
        <path d="M123 38L143 17L160 38ZM123 38L123 62L160 62L160 38M135 62V48H146V62"/>
      </g>
      <path d="M0 19H50V79H0M450 19H500V79H450Z" fill="#263364" stroke="#8499c8" strokeWidth="4"/>
      <path d="M14 26a8 8 0 1 0 6 12a9 9 0 0 1-6-12M466 25l1.6 5L472 32l-4.4 1.4-1.6 5.6-1.8-5.6-4.2-1.4 4.2-2Z" fill="#fff1b8"/>
      <circle cx="37" cy="39" r="1.6" fill="#fff"/><circle cx="489" cy="32" r="1.4" fill="#fff"/>
      <path d="M25 18V80M475 18V80M0 48H50M450 48H500" stroke="#b1b8db" strokeWidth="3"/>
      <path d="M0 112H500V200H0Z" fill="#dca879"/>
      <path d="M0 131H500M0 155H500M0 186H500M54 112L0 160M134 112L67 200M206 112L185 200M294 112L315 200M366 112L433 200M446 112L500 160" stroke="#b9805a" strokeWidth="1.6" fill="none"/>
      <ellipse cx="250" cy="157" rx="179" ry="37" stroke="#fae1b4" strokeWidth="3" fill="#e7b387"/>
      <path d="M246 120L241 193" stroke="#fae1b4" strokeWidth="3"/>
      <rect width="500" height="200" fill="#142550" opacity=".28"/>
    </svg>}
    {floor?<TowerArena floor={floor} lite={!ready}/>:tournamentView&&<TournamentArena/>}
    {dragonView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path d="M0 45Q35 26 63 34Q91 8 128 34L206 44ZM292 37Q362 33 383 16Q392 11 404 16Q420 9 431 21L500 34Z" fill="#ffefc7"/>
      <path d="M0 81L73 44L178 65L218 46L267 66L363 29L441 58L500 48V106H0Z" fill="#9185a7"/>
      <path d="M0 86L190 66L253 79L336 62L500 85V200H0Z" fill="#6ac7cc"/>
      <path d="M0 94L131 83L90 95L3 119ZM500 97L419 90L455 111L500 116Z" fill="#a8edf0"/>
      <path d="M0 164L78 104L161 88L339 88L422 104L500 164V200H0Z" fill="#906469"/>
      <path d="M0 150L94 101L165 82H335L406 101L500 150V182L369 200H134L0 182Z" fill="#edbb85"/>
      <path d="M18 155L500 155M114 98L392 98M190 84L147 200M307 84L352 200M85 109L0 176M415 109L500 176" fill="none" stroke="#c68e73" strokeWidth="2"/>
      <ellipse cx="250" cy="131" rx="159" ry="39" fill="#ffdb99" stroke="#b68053" strokeWidth="3"/>
      <ellipse cx="250" cy="131" rx="132" ry="31" fill="none" stroke="#d49e66" strokeWidth="4"/>
      <path d="M250 98L279 124L373 129L283 140L322 159L250 145L174 159L217 140L127 129L222 124Z" fill="#eab375"/>
      {[0,1].map(i=><g key={i} transform={i?'translate(500 0) scale(-1 1)':undefined}>
        <path d="M0 98V11L50 29L66 71L41 123Z" fill="#4f5674"/>
        <path d="M8 23L43 33L51 60L26 54Z" fill="#7383a4"/>
        <path d="M53 90L131 77L161 83V98H71Z" fill="#446b6c"/>
        <path d="M73 104L84 35H115L119 90Z" fill="#48445e"/>
        <path d="M84 101L92 39H112L110 94Z" fill="#916761"/>
        <path d="M80 50L117 47M79 79L117 72" stroke="#e5ba77" strokeWidth="4"/>
        <path d="M177 83L198 42H212V86Z" fill="#735668"/>
        <path d="M190 75L203 49H208V83Z" fill="#dda870"/>
        <path d="M64 12L86 0L142 26L127 41L85 38Z" fill="#634764"/>
        <path d="M66 13L86 1L110 11L124 35L87 34Z" fill="#a07875"/>
        <path d="M79 11L88 4L104 13L94 22Z" fill="#9ff5f3" stroke="#f6d188" strokeWidth="3"/>
        <path d="M0 131L43 147L71 200H0Z" fill="#3a3e5b"/>
        <path d="M0 128L43 143L28 161L0 149ZM19 194L57 176L45 197Z" fill="#8d6662"/>
        <path d="M222 64L228 51H237L246 70V83H227Z" fill="#99736b"/>
      </g>)}
      <path d="M197 46Q249 -2 303 46L308 54Q252 16 192 54Z" fill="#825869"/>
      <path d="M197 44Q249 0 303 44" fill="none" stroke="#ffcf7b" strokeWidth="5"/>
      <path d="M250 4L256 18L270 20L259 31L262 46L250 38L238 46L241 31L230 20L244 18Z" fill="#ffd264" stroke="#866364" strokeWidth="2"/>
    </svg>}
    {magicView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path d="M22 55Q104 11 262 34T476 26Q375 52 244 43T22 59" fill="#d7b5ff" opacity=".23"/>
      <path d="M58 47L136 26L180 29L222 8L267 19L310 11L344 28L427 19" fill="none" stroke="#ffe2ba" opacity=".68"/>
      {[[58,47,2],[136,26,4],[180,29,2],[222,8,4],[267,19,2],[310,11,3],[344,28,3],[427,19,3],
        [118,52,3],[395,37,5],[242,52,3],[339,52,2],[166,7,2],[197,49,1],[153,33,1],[381,11,1],
        [268,39,1],[216,31,2],[289,7,1],[404,8,1],[122,6,1],[190,24,1],[373,28,1]].map(([x,y,r])=>
        <path key={x} transform={'translate('+x+' '+y+') scale('+r+')'} d="M0 -1.8L.29 -.28L1.34 0L.29 .28L0 1.8L-.29 .28L-1.34 0L-.29 -.28Z" fill="#ffeec0"/>)}
      <path d="M0 66Q69 24 121 61Q163 38 194 77Q263 53 311 71Q367 29 410 57Q466 29 500 60V111H0Z" fill="#6653a0"/>
      <path d="M0 95Q120 64 190 89T332 82Q417 66 500 96V200H0Z" fill="#343878"/>
      {[0,1].map(i=><g key={i} transform={i?'translate(500 0) scale(-1 1)':undefined}>
        <path d="M0 0H136Q114 16 88 19Q92 40 62 45Q74 81 117 105L0 145Z" fill="#2d2a61"/>
        <path d="M0 0H107Q97 12 57 16L84 18Q49 25 30 43L15 94L51 111L0 146Z" fill="#151d4c"/>
        <path d="M0 98L30 65L22 86L72 57L58 89L105 81L87 111L0 131Z" fill="#31668c"/>
        <path d="M51 114V54L90 34L161 29L173 37L104 46L82 66V97L106 116Z" fill="#403674"/>
        <path d="M60 104V57L92 40L140 33L100 45L74 62V97Z" fill="#8478b8"/>
        <path d="M65 90V60L96 43L134 36" fill="none" stroke="#f2cd99" strokeWidth="1.5"/>
        <path d="M92 42L101 34L109 40L102 48Z" fill="#f7d599"/>
        <path d="M178 89V67L193 57L206 58V93Z" fill="#55437c"/>
        <path d="M183 92V68L192 62V91Z" fill="#987fc8"/>
        <path d="M142 92L162 73V96L215 88V100Z" fill="#463676"/>
      </g>)}
      <ellipse cx="250" cy="134" rx="219" ry="58" fill="#2e195c"/>
      <ellipse cx="250" cy="128" rx="219" ry="56" fill="#655ca0" stroke="#c9a6c4" strokeWidth="2"/>
      <g transform="translate(250 128) scale(1 .25)" fill="none" stroke="#ffd891" strokeWidth="3">
        <circle r="197"/><circle r="167" stroke="#cbb6df"/>
        <path d="M0 -166L158 51L-97 134L-97 -134L158 -51L0 166L-158 -51L97 -134L97 134L-158 51Z" opacity=".44"/>
        {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+i*30+')'} d="M0 -204L12 -183L0 -160L-12 -183Z" fill="#403472"/>)}
      </g>
      <path d="M0 123L40 164L31 127L63 165L69 147L83 176L152 200H0ZM500 122L471 165L465 131L439 167L426 152L414 177L348 200H500Z" fill="#1a284f"/>
      <path d="M0 130L30 176L60 190L11 182L18 198L0 200ZM500 130L470 176L440 190L489 182L482 198L500 200Z" fill="#336990"/>
    </svg>}
    {snowView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path d="M0 103L97 57L141 67L196 38L234 56L271 44L334 68L391 45L500 89V116H0Z" fill="#91afdf"/>
      <path d="M174 50L196 38L220 50L202 48L196 52L187 45ZM253 52L271 44L304 57L280 52L273 55ZM344 63L391 45L420 57L387 52L371 61Z" fill="#f1fcff"/>
      <path d="M0 73Q85 51 185 80T364 80Q469 55 500 76V125H0Z" fill="#d7ffff"/>
      <path d="M0 89L250 79L500 86V200H0Z" fill="#82d0ed"/>
      <path d="M0 140L208 108L454 109L500 91L500 100L261 125L0 150ZM106 179L263 149L499 137V152Z" fill="#96f3fa"/>
      <path d="M26 139L105 103L288 89L418 99L483 136L382 164L153 175L41 157Z" fill="#5280c2"/>
      <path d="M26 135L105 98L288 84L418 94L483 131L382 158L153 169L41 151Z" fill="#ecfaff"/>
      <path d="M40 137L120 103L283 89L403 96L471 130L367 151L158 162Z" fill="#bfdff5"/>
      <path d="M39 137L166 116L114 141ZM188 159L334 114L279 147ZM338 152L465 129L368 151Z" fill="#d6f5ff"/>
      {[0,1].map(i=><g key={i} transform={i?'translate(500 0) scale(-1 1)':undefined}>
        <path d="M0 0H234L197 14L155 11L123 29L85 27L49 61L25 134L0 144Z" fill="#365495"/>
        <path d="M0 0H236L199 8L151 4L124 24L91 17L44 48L25 109L0 137Z" fill="#426daf"/>
        <path d="M0 125L52 29L113 11L64 15L0 53Z" fill="#74b8ef"/>
        {[52,84,138,174].map((x,j)=>{
          const y=[24,13,0,0][j]+i*3,h=[38,17,26,15][j]+i*6
          return <g key={x} transform={'translate('+x+' '+y+')'}>
            <path d={'M0 0L8 '+h+'L21 0Z'} fill="#73e5fa"/>
            <path d={'M0 0L8 '+h+'L10 0Z'} fill="#e1ffff"/>
          </g>
        })}
        <path d="M0 200V145L13 130L32 167L55 141L47 183L92 200Z" fill="#3886cb"/>
        <path d="M0 146L13 130L15 164ZM34 166L55 141L44 173L58 179L35 191Z" fill="#b6f9ff"/>
      </g>)}
      <path d="M258 22L260 28L266 30L260 32L258 38L256 32L250 30L256 28ZM104 40L105 44L109 45L105 46L104 50L103 46L99 45L103 44ZM41 106L43 113L51 115L43 117L41 124L39 117L31 115L39 113Z" fill="#fff"/>
    </svg>}
    {volcanoView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path d="M0 29Q40 12 77 21Q84 10 102 20L132 26ZM352 30Q372 16 388 20Q406 5 432 8Q474 4 500 23L500 31Z" fill="#ffe9c2"/>
      <path fill="#ba7286" d="M0 27L38 43L93 35L179 68L215 56L282 80L317 39L340 43L390 29L500 54V104H0Z"/>
      <path fill="#875677" d="M18 89L83 65L147 59L209 14L232 15L253 13L302 53L359 66L413 95H0Z"/>
      <path fill="#694263" d="M253 14L304 53L369 65L352 73L275 67L237 31Z"/>
      <path fill="#f57243" d="M163 54L209 14L232 15L253 13L286 48L252 26L245 34L229 18L202 45L199 32Z"/>
      <path fill="#ffe892" d="M202 20L209 14L233 15L253 13L259 21L236 18L229 24L224 18Z"/>
      <path fill="#f5d1ce" d="M218 15Q208 10 219 4Q226-2 217-8H291Q274 1 259 3Q241 5 240 15Z"/>
      <path fill="#4c435e" d="M0 30L51 39L72 64L99 70L143 92H0ZM500 50L477 43L451 61L424 64L388 82L352 91H500Z"/>
      <path fill="#387478" d="M0 81L143 73L263 88L383 77L500 82V200H0Z"/>
      <path fill="#78d5c8" d="M0 101Q111 65 241 90Q404 64 500 97V200H0Z"/>
      <path stroke="#cdf4d9" strokeWidth="3" fill="none" d="M0 97L95 91L73 98L142 96M386 94H468L421 100H500M25 136H103M349 166H463M13 167H134"/>
      <ellipse cx="253" cy="137" rx="206" ry="49" fill="#347b78" opacity=".7"/>
      <path d="M33 144L74 125L97 116L155 104L218 102L311 100L373 108L412 118L455 135L436 153L385 171L307 181L199 188L85 169Z" fill="#735069"/>
      <path d="M42 140L96 114L153 100L217 96L311 94L373 104L412 115L453 130L423 147L359 165L287 171L184 175L88 160Z" fill="#e2a183"/>
      <path d="M66 139L124 116L194 105L273 103L364 115L420 133L377 147L288 162H189L122 154Z" fill="#ffd399"/>
      {[0,1].map(i=><g key={i} transform={i?'translate(500 2) scale(-1 1)':''}>
        <path fill="#614e6c" d="M-2 128L9 114L26 111L47 124L39 132H0ZM0 179L35 165L67 169L88 183L127 191L138 200H0Z"/>
        <path fill="#f8fff2" opacity=".77" d="M34 118Q15 105 29 88Q42 76 22 54Q47 67 43 83Q35 100 34 118ZM71 172Q48 146 61 135Q71 123 61 111Q84 124 76 140Q63 149 71 172Z"/>
        <path stroke="#b99a94" strokeWidth="4" d="M9 117L22 115L38 121M18 179L38 171L63 175" fill="none"/>
      </g>)}
    </svg>}
    {cityView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path fill="#fef6c6" d="M0 41Q9 27 22 36Q51 4 78 33Q92 30 103 42Q123 42 133 53H0ZM316 49Q329 36 358 38Q369 21 394 24Q411 4 432 18Q459 8 470 36Q480 33 500 25V56Z"/>
      <path fill="#74abbd" d="M0 86V36H41V52H56V62H98V45H125V57H148V76H170V61H198V52H219V73H239V62H261V71H307V55H329V61H337V51H350V66H389V57H412V63H436V50H465V62H481V38H500V96H0Z"/>
      <path fill="#447798" d="M0 81L55 60L73 64L75 94H98V61H114V89H179V79H204V94H273V85H294V93H346V71H375V58H387V73H425V81H442L500 70V113H0Z"/>
      <path fill="#c4f4e4" d="M0 56Q227 90 500 35V39Q230 95 0 60Z"/>
      <path fill="#2f556c" d="M0 60Q230 95 500 39V42Q230 98 0 63ZM132 70H136V102H132ZM340 65H344V96H340Z"/>
      <g transform="translate(276 58) rotate(-6)">
        <path fill="#ff9e46" d="M0 0H40Q47 0 51 8H0Z"/>
        <path stroke="#253855" strokeWidth="3" strokeDasharray="6 2" d="M3 4H44"/>
      </g>
      {[0,1].map(i=><g key={i} transform={i?'translate(500 5) scale(-1 1)':''}>
        <path fill="#254457" d="M17 104V67H44V37H48V16H54V37H58V68H85V102Z"/>
        <path fill="#25596c" stroke="#172f4b" strokeWidth="2" d="M33 79L41 56H61L69 79ZM26 102L34 79H68L76 102Z"/>
        <path stroke="#ffae4e" strokeWidth="5" d="M37 35H65M33 42H69M37 49H65"/>
        <path stroke="#8af4ff" strokeWidth="3" d="M51 61V72M42 83V94M60 83V94"/>
        <circle cx="51" cy="16" r="10" fill="#294566"/>
        <circle cx="51" cy="16" r="7" fill="#ffce56"/>
        <circle cx="48" cy="13" r="3" fill="#fffee7"/>
      </g>)}
      <path fill="#1f445e" d="M0 101L500 98V200H0Z"/>
      <path stroke="#79f4ed" fill="none" strokeWidth="3" d="M0 118H99L166 140H324L373 114H500M41 200L111 167H391L464 200M0 170H61L146 139M500 165H455L373 130"/>
      <ellipse cx="249" cy="148" rx="206" ry="48" fill="#133654" stroke="#5bd2cb" strokeWidth="3"/>
      <ellipse cx="249" cy="139" rx="211" ry="49" fill="#557f92" stroke="#397381" strokeWidth="2"/>
      <ellipse cx="249" cy="138" rx="192" ry="44" fill="#b0ded2" stroke="#fff9bf" strokeWidth="2"/>
      <path d="M198 153L241 139H224L281 117L260 135H278L235 153L249 141H237Z" fill="#effed6" opacity=".67"/>
    </svg>}
    {mineView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path d="M95 27Q100 21 114 22Q126 4 136 16Q143 9 155 23Q169 22 177 27ZM327 14Q338 7 355 11L381 14Z" fill="#fff4d5"/>
      <path fill="#b68e91" d="M0 0H63L94 41H150L159 53H179L188 72L225 57L295 65L337 43H378L387 25L445 19L451 0H500V112H0Z"/>
      <path fill="#d2a28c" d="M66 60H147L163 69L212 75L271 64H321L327 57H375L419 36H500V123H0Z"/>
      <path fill="#785a69" d="M0 10H51L61 35H91L101 53H127L137 75H163L170 99L0 126ZM500 0H467L450 33L419 36L414 54L379 59L373 74L348 77L343 98L500 119Z"/>
      <path fill="#bd6c50" d="M0 16L52 21L58 41L92 40L97 57L125 58L139 76H0ZM500 22L459 29L455 39L422 44L410 61L386 62L387 70L500 61Z"/>
      <path fill="#fdb863" d="M0 25L52 28L57 33L0 32ZM0 48L93 46L95 50L0 53ZM41 65L125 61L132 68ZM187 99L301 92L406 85L500 71V80ZM500 30L460 35L500 38Z"/>
      <g stroke="#594c60" fill="none" strokeWidth="2.3">
        <path d="M367 57L376 10H390L399 54M367 53L392 23H374L398 52M375 13H391M373 17H393"/>
        <path strokeWidth="1.4" d="M382 12L312 50M389 12L318 50"/>
        <circle cx="383" cy="10" r="6" fill="#d18857"/>
      </g>
      <path fill="#ffce79" d="M0 98L122 91L201 95L327 90L448 95L500 89V200H0Z"/>
      <path fill="#d28858" d="M0 96L72 99L99 108L162 112L126 122L6 132ZM500 99L392 105L384 112L422 122L500 125ZM0 149L66 153L107 164L158 190L0 200ZM500 140L360 162L322 183L420 200L500 195Z"/>
      <path fill="#ffe5a0" d="M74 135L174 109L282 99L398 117L417 147L321 171L230 181L109 165Z"/>
      <path fill="#a96a50" d="M0 178L33 171L68 183L156 197L269 188L426 184L500 173V200H0Z"/>
      <path fill="#f4b764" d="M29 184L88 182L139 190L105 193ZM299 197L413 179L436 186L344 199Z"/>
      {[6,54,82,419,453,479].map((x,i)=><g key={x} transform={'translate('+x+' '+(120+37*(i%2))+') scale('+(i%3===2?.57:1)+')'}>
        <path fill="#614452" d="M-19 0L-18-12L-5-7L-4-23L4-31L9-20L10-8L21-10L17 2Z"/>
        <path fill="#fff0a5" d="M-3-22L4-29L8-19L1-10Z"/>
        <path fill="#f9923f" d="M-3-22L2-19L4-3L-4-5ZM-14-10L-7-6L-5-2L-11-3Z"/>
      </g>)}
      {[38,74,120,185,291,367,425,466].map((x,i)=><path key={x} d={'M'+x+' '+(141+(i*17)%53)+'l4-4 6 3 2 3h-12z'} fill="#9c5e58"/>)}
    </svg>}
    {waterView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <ellipse cx="286" cy="52" rx="29" ry="29" fill="#fffcc9"/>
      <path fill="#fffdea" d="M3 34Q17 24 50 30Q70 3 94 27Q120 22 127 34ZM337 26Q356 13 383 22Q405 7 428 25Z" opacity=".87"/>
      <path fill="#7bb9b2" d="M0 40L39 29L80 42L141 19L193 45L216 38L278 67L345 43L374 49L432 23L500 52V83H0Z"/>
      <path fill="#4b9992" d="M0 43L40 60L87 54L119 67L142 63L201 78H362L425 52L468 59L500 42V87H0Z"/>
      <path fill="#a4d274" d="M0 61Q55 53 109 74L203 80L157 91L0 102ZM500 64Q447 65 401 79L321 87L500 97Z"/>
      <path fill="#268ba2" d="M0 96L126 83L31 89L0 86ZM500 96L370 88L500 106ZM0 141L155 128L17 149L0 164ZM500 178L356 169L430 186L500 189Z" opacity=".62"/>
      {[0,1,2,3,4,5,6,7].map((n)=><path key={n} stroke="#fffece" strokeWidth={1+n*.35} strokeLinecap="round" opacity={.92-n*.104} d={'M'+(258+Math.sin(n*3)*14-n*4)+' '+(82+n*n*.91)+'h'+(51+n*6+Math.sin(n*2)*15)}/>)}
      {[11,59,136,212,344,432,465].map((x,i)=><g key={x} transform={'translate('+x+' '+(i===1||i===5?182:114+i%4*26)+')'}>
        <path d="M-19 1Q-14-11 11-6Q26 0 12 5L0 0L2 6Q-18 8-19 1" fill="#218574"/>
        <path d="M-16-2L-5-5L7-4L-4-2Z" fill="#8fd497"/>
        {i%2===1&&<path d="M0-1Q-11-1-11-11L-4-8L0-17L4-8L12-11Q11 0 0-1Z" fill="#ffdfed"/>}
      </g>)}
      {[0,1].map(i=><g key={i} transform={i?'translate(500 0) scale(-1 1)':''}>
        <path fill="#246b68" d="M0 200V112L12 181L17 130L21 176L37 159L27 197L59 186L54 200Z"/>
        <path d="M10 193L8 118M19 199L34 144" stroke="#478347" strokeWidth="3"/>
        <path d="M8 120L7 104M34 145L38 128" stroke="#94542a" strokeWidth="6" strokeLinecap="round"/>
      </g>)}
    </svg>}
    {forestView&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path fill="#6db8a2" opacity=".58" d="M0 0H500L465 41L467 98H416L399 0H371L344 112H320L324 29L303 0H180L166 20L189 97H148L151 0L68 0L77 105H0Z"/>
      <path fill="#327d71" d="M0 2L91 0Q148 31 113 42L93 40L85 88L51 111L47 36L6 39ZM371 9Q416 6 425 27L450 0L500 2V78L495 100L461 104L434 51L414 38L398 56L393 101L367 104L391 42L373 39Z"/>
      <path fill="#69ad7a" d="M0 1H500V14Q431 64 381 18Q319 40 291 9Q247 19 214 7Q172 26 156 21Q138 39 114 30Q67 53 0 49Z"/>
      <path fill="#a4cc74" d="M0 0H500Q461 36 436 19Q394 32 358 10Q330 29 315 12L288 0H192Q164 28 114 16Q88 32 63 21Q36 40 0 35Z"/>
      <path fill="#3e9871" d="M0 115V87Q32 61 53 83Q81 56 102 88Q114 82 134 89Q171 72 198 93L296 102Q327 85 357 95Q373 67 402 91Q449 59 500 82V120Z"/>
      <path fill="#a5ce6b" d="M0 104Q233 89 500 110V204H0Z"/>
      <path fill="#e3e994" d="M0 150Q117 120 198 123Q301 105 488 128L500 161Q280 139 205 168L40 184Z"/>
      <path fill="#4e6f49" d="M0 0H55Q13 91 72 105L51 107L101 138L19 117L0 145ZM500 0H461Q479 80 409 101L442 101L419 122L500 104Z"/>
      <path fill="#2d6755" d="M0 0H23Q4 76 33 110L0 98ZM500 0H487Q457 81 431 94L474 96L455 103L500 93Z"/>
      <path fill="#489455" d="M0 168Q62 173 124 199H0ZM500 161Q463 197 362 200H500Z"/>
      {[12,29,45,82,129,201,352,383,401,459,478,490].map((x,i)=>
        <g key={x} transform={'translate('+x+' '+(157+i%4*12)+')'}>
          <path fill="#368157" d="M0 6L-10-5L-1 2L-3-13L4-3L13-7L8 5Z"/>
          <circle r={i%3+1.4} fill="#ffe487" cy={-3}/>
          <circle r={1.5} fill="#fffbac" cx={3} cy={-71+i%4*10}/>
        </g>)}
      <path fill="#ffffc3" opacity=".19" d="M224 0L99 146L172 119L252 0ZM266 0L195 141L230 117L283 0Z"/>
    </svg>}
    {!workshop&&!tournamentView&&!groveView&&!classroomView&&!coast&&!habitat&&!yard&&!cellar&&!dragonView&&!magicView&&!snowView&&!volcanoView&&!cityView&&!mineView&&!waterView&&!forestView&&!inspect&&mode!=='evolution'&&<svg aria-hidden viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <path fill="#fff9e6" d="M-20 42Q3 42 11 32Q43 0 65 30Q82 23 105 39L160 44H-20ZM343 22Q382 20 394 15Q420 2 430 20Q445 14 467 29H340Z"/>
      <path fill="#85c7bc" d="M0 58L45 62L103 40L141 49L169 70L208 60L258 92L314 68L337 73L420 38L490 59L512 50V113H0Z"/>
      <path fill="#63ae87" d="M0 93Q35 66 114 77T226 93Q303 78 369 75T500 44V112H0Z"/>
      <path fill="#b2dc78" d="M0 101Q200 89 492 97L510 114L0 117Z"/>
      <path fill="#e2ee98" d="M0 142Q178 96 500 134V156L0 169Z"/>
      {[8,34,66,145,198,319,413,465,482].map((x,i)=><g key={x} transform={'translate('+x+' '+(96+i%4*2)+') scale('+(i===0||i===8?1.26:i%3*.17+.264)+')'}>
        <path d="M-4 3L-2-38L2-38L5 3Z" fill="#6a7754"/>
        <path d="M0-79Q37-29 23-19Q-4-3-21-20Q-31-29 0-79" fill="#378e70"/>
        <path d="M0-79Q25-46 16-37Q-3-22-16-38Q-19-48 0-79" fill="#62b65e"/>
      </g>)}
      {[8,23,42,67,176,215,312,352,425,486,493].map((x,i)=><g key={x} transform={'translate('+x+' '+(164+i%4*10)+')'}><path fill="#69ad58" d="M0 5L-11-5L0 1L5-8L4 1L13-3L5 6Z"/><circle r="3" fill={i%2?'#fff6db':'#ffc748'}/></g>)}
    </svg>}
    {nursery&&<svg aria-hidden data-nursery={nursery} viewBox="0 0 500 200" preserveAspectRatio="none" style={fill}>
      <g stroke="#80574a" strokeWidth="3" strokeLinejoin="round">
        <path fill="#eec285" d="M28 117V72H115V117H101V87H42V117Z"/>
        <path fill="#be7747" d="M16 104H126V112H16Z"/>
        <path fill={nursery==='water'?'#23b5bf':'#dd623e'} d="M13 77L71 39L130 77L118 82L71 55L25 82Z"/>
        <path fill="#ffefb7" d="M45 102L38 91H105L97 102Z"/>
        <path fill="#f8dd7d" d="M53 90Q36 84 57 74Q70 69 67 91L80 91Q72 74 87 79Q101 82 93 91Z"/>
        <path fill="#eeae75" d="M415 112V52H426V112ZM399 62H455L467 76L455 90H399Z"/>
      </g>
      <path fill="#fff3cb" d={nursery==='water'?'M414 69Q426 79 441 69L452 66L449 76L452 85L441 82Q426 89 414 79L420 75Z':'M425 85Q406 67 450 67Q449 88 428 84L442 72Z'}/>
      {nursery==='water'?<path fill="none" stroke="#defcff" strokeWidth="2.4" d="M4 120H78M64 127H133M370 117H473M425 126H490"/>:
        <path fill="#82bb73" d="M0 113L26 122L18 105L42 118L49 109L62 116H120L142 107L138 119L151 115L149 128H0ZM388 124L377 107L401 116L414 104L418 113L447 104L445 118L481 106L500 114V123Z"/>}
    </svg>}
    <div role="img" aria-label={label} ref={host}
      style={{...stageBox,opacity:ready?1:0,height:inspect&&ready?'calc(100% - 44px)':stageBox.height,touchAction:inspect?'pan-y':'auto',cursor:inspect&&ready?'grab':'default'}}
      onPointerDown={e=>{if(inspect&&ready){pointer.current={x:e.clientX,id:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId)}}}
      onLostPointerCapture={()=>{pointer.current=null}}
      onPointerMove={e=>{
        const p=pointer.current
        if(!p||p.id!==e.pointerId)return
        controls.current.yaw+=(e.clientX-p.x)*.021;p.x=e.clientX;engine.current?.wake()
      }}/>
    {mode==='battle'&&allyId&&([['ally',english?'Biology Club Senior':'生物部の先輩'], ...(props.opponentWatch?[['foe',props.opponentWatch.label]]:[])]).map(([side,label])=><div key={side} data-battle-watcher={side} style={{position:'absolute',top:tournamentView?arenaInset:'5%',[side==='ally'?'left':'right']:'3%',zIndex:2,pointerEvents:'none',fontSize:'clamp(9px,2vmin,13px)',textAlign:'center',color:'#fff8dc',textShadow:'0 1px 2px #143338,0 0 3px #143338',maxWidth:'23%'}}>
      {!ready&&<svg aria-hidden="true" viewBox="0 0 36 48" style={{display:'block',margin:'0 auto',width:'clamp(16px,6vmin,38px)',transform:side==='foe'?'scaleX(-1)':undefined}}>
        <path d={side==='ally'?'M9 22Q4 23 2 34l7-1 3-11M12 16h12l5 20h-6l1 10h-6l-1-10h-2l-1 10H8l2-17z':'M10 18h17l6 19H5z M10 34h16l-1 12h-5l-2-9-2 9h-6z'} fill={side==='ally'?'#378c78':'#765d98'} stroke="#203854" strokeWidth="1.4"/>
        <path d="M10 12q0-8 8-8t8 8l4 2-4 3-2 5H13l-3-5z" fill="#e7b493" stroke="#203854" strokeWidth="1.4"/>
        <path d="M9 13V9q1-8 10-8l7 4 1 7-5-3-3 3z" fill="#25354a"/>
      </svg>}
      <span>{label}</span>
    </div>)}
    {!ready&&!props.legendClueOnly&&<div style={{...stageBox,paddingInline:allyId&&mode==='battle'?'14%':0,boxSizing:'border-box',display:'flex',alignItems:'center',justifyContent:'center',pointerEvents:'none'}}>
      {allyId&&<Badge id={allyId} variant={props.allyVariant} awakened={props.allyAwakened}/>}<Badge id={monsterId} motionFrame={frame} variant={props.variant} awakened={props.awakened}/>
    </div>}
    {floor?<TowerIntent floor={floor} intentLabel={props.intentLabel} english={english}/>:tournamentView&&<TournamentIntent intentLabel={props.intentLabel} english={english}/>}
    {mode==='battle'&&(action==='attack'||action==='special'||action==='hit'||action==='guard')&&<BattleMarks key={'marks:'+actionKey} outcome={props.actualDeltas} kind={props.cardEffect} enemy={action==='hit'} ally={!!allyId} inset={tournamentView?arenaInset:undefined}/>}
    {floor?<div style={{...stageBox,pointerEvents:'none'}}><BattleCue key={actionKey} {...props} tournament/></div>:mode==='battle'&&<BattleCue key={actionKey} {...props}/>}
    {inspect&&ready&&<div style={{position:'absolute',display:'flex',bottom:0,left:0,right:0,justifyContent:'center',alignItems:'center',gap:3,background:'#244957b0',height:44}}>
      {['↻','+','−',text[3],text[4],'⌖'].map((s,i)=>
        <button key={s} type="button" title={text[i]} aria-label={text[i]}
          style={{height:44,minHeight:44,boxShadow:'none',width:'15%',maxWidth:58,minWidth:0,padding:0,color:'#fff',background:'transparent',border:'none',fontSize:12,cursor:'pointer'}}
          onClick={()=>{
            const c=controls.current
            if(i===0)c.yaw+=Math.PI/2
            else if(i<=2)zoom(i===1?.18:-.18)
            else if(i<=4)engine.current?.play(i===3?'walk':'attack')
            else {c.yaw=monsterId==='caddis'||monsterId==='weaver'?.89:monsterId==='schoolwyrm'?-1.112:monsterId==='crow'?.236:monsterId==='stray'?.637:.359;c.zoom=1;engine.current?.play('idle')}
            engine.current?.wake()
          }}>{s}</button>)}
    </div>}
  </div>
}
