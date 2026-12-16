import React,{useEffect,useRef,useState} from 'react'
import {name,type Save} from './biology'
import {canopy,contextAction,destination,directions,moveTrail,spinner,startTrail,trailOpen,
 type Direction,type SilkTrail as Trail,type TrailCommand} from './silkTrail'
import MonsterHero from './MonsterHero'
import Stage from './MonstersStage3D'
import './canopyPath.css'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr;save:(edit:(copy:Save)=>boolean)=>boolean;leave:()=>void}
const dirs=Object.keys(directions) as Direction[]
const arrows={up:'↑',left:'←',right:'→',down:'↓'}
const keys:Record<string,Direction>={ArrowUp:'up',ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',w:'up',a:'left',s:'down',d:'right'}
const x=(cell:number)=>cell%7*60+30
const y=(cell:number)=>Math.floor(cell/7)*60+30
const tiles=canopy.join('')

function TreeWalk({trail}:{trail:Trail}){
 return <svg viewBox="0 0 420 300" aria-hidden="true">
  <defs>
   <linearGradient id="silk-depth" x2="0" y2="1">
    <stop stopColor="#2f7573"/><stop offset="1" stopColor="#0a2830"/>
   </linearGradient>
   <linearGradient id="silk-prism">
    {['#ff846c','#fdea90','#76edba','#96ddff','#dfb9ff'].map((c,i)=><stop key={c} offset={i/4} stopColor={c}/>)}
   </linearGradient>
  </defs>
  <rect width="420" height="300" fill="url(#silk-depth)"/>
  {[0,1,2].map(i=><path key={i} d={'M'+(435-40*i)+' 0l-110 300h-38L'+(420-40*i)+' 0Z'} fill="#bcfdb1" opacity=".08"/>)}
  {[0,8,24,30,68,84,183,200,226,291,323,397].map((p,i)=><g key={p} transform={'translate('+((p*11+17)%420)+' '+(p*7%300)+')'}>
   <circle r="31" fill="#083f43"/>
   <circle cx="8" cy="-8" r="26" fill={i%2?'#387c56':'#27645a'}/>
   <path d="M-12-16Q-10-31 8-32Q8-17-12-16M11-24Q31-32 32-11Q15-10 11-24" fill="#77ae60"/>
  </g>)}
  {Array.from({length:17},(_,i)=><g key={i} transform={'translate('+(i*91%421)+' '+(i*73%301)+') rotate('+(i*53)+')'}>
   <path d="M-27 10Q-33-23 16-19Q21 14-27 10" fill={i%2?'#19535a':'#388472'} opacity=".7"/>
   <path d="M-30 12l39 -24" stroke="#91ddab" strokeWidth="2" opacity=".3"/>
  </g>)}
  {[...tiles].map((tile,c)=>tile==='#'||tile==='='?null:<g key={c} transform={'translate('+x(c)+' '+y(c)+')'}>
   <rect x="-29" y="-27" width="58" height="58" rx="12" fill="#472f24"/>
   <rect x="-29" y="-30" width="58" height="56" rx="11" fill="#965833" stroke="#4b3023" strokeWidth="1.5"/>
   <rect x="-28" y="-29" width="56" height="50" rx="10" fill="#c58952"/>
   <path d="M-24-12q11-5 26-1t22-2M-20 13q21-6 37 1M-8-4q11-4 15 0t-15 0" stroke="#915132" strokeWidth="2" fill="none" opacity=".55"/>
   <path d="M-25-18Q-25-25-17-25H9" stroke="#ffce85" strokeWidth="3" fill="none" strokeLinecap="round"/>
   {['A','B','S'].includes(tile)&&<g>
    <circle r="18" fill={tile==='S'?'#185143':'#543823'} stroke="#ffe6a3" strokeWidth="3"/>
    <text y="7" textAnchor="middle" fontSize="21" fontWeight="900" fill="#fff6cc">{tile==='S'?'S':tile}</text>
   </g>}
   {(tile==='D'||tile==='o')&&<g transform={tile==='o'?'scale(.66)':''}>
    <path d="M-21 18Q-19-6 21 0Q20 20-21 18" fill="#287457" stroke="#b5da6d" strokeWidth="2"/>
    {tile==='D'&&<><path d="M0-23Q26 10 0 13Q-26 10 0-23" stroke="#e6ffff" strokeWidth="3" fill={trail.done?'url(#silk-prism)':'#60d1ef'}/><circle cx="-4" cy="1" r="4" fill="white"/></>}
   </g>}
  </g>)}
  {[23,19].map((cell,i)=><g key={cell} transform={'translate('+x(cell)+' '+y(cell)+')'}>
   {[-1,1].map(k=><g key={k} transform={'translate('+(32*k)+' 0)'}>
    <rect x="-4" y="-21" width="8" height="44" rx="3" fill="#4e3028" stroke="#f2c579" strokeWidth="2"/>
    <path d="M-5-11H5M-5-7H5M-5 12H5" stroke="white" strokeWidth="2"/>
   </g>)}
   {trail.bridges>i?<g data-thread={i+1} fill="none" strokeLinecap="round">
    <path d="M-31-10Q0 3 31-10L31 10Q0 26-31 10Z" fill="#507877"/>
    {[-24,-16,-8,0,8,16,24].map(j=><path key={j} d={'M'+j+' '+(-3-j*j/140)+'l0 20'} stroke="#b4e4cf" strokeWidth="5"/>)}
    {[-15,-10,9,14].map(j=><path key={j} d={'M-32 '+j+'q32 14 64 0'} stroke={trail.done?'url(#silk-prism)':'#ecffff'} strokeWidth="3"/>)}
   </g>:<path d="M-20 0H20" stroke="#d2fbf2" strokeDasharray="4 7" strokeWidth="3"/>}
  </g>)}
  {trail.done&&<g>
   <path d="M274 44Q318-1 364 27" stroke="url(#silk-prism)" strokeWidth="7" fill="none" strokeLinecap="round"/>
   <path d="M318 22Q344 54 318 56Q292 54 318 22" fill="url(#silk-prism)" stroke="#fff" strokeWidth="2"/>
   <path d="M287 4l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM354 42l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff8aa"/>
  </g>}
 </svg>
}

export default function SilkTrail({s,t,save,leave}:Props){
 const partners=s.roster.flatMap((p,i)=>spinner(p)?[i]:[])
 const [choice,select]=useState(partners[0])
 const [failed,fail]=useState(false)
 const [face,turn]=useState({dx:0,dy:1})
 const map=useRef<HTMLDivElement>(null)
 const r=s.silkTrail
 const active=r?.index??choice,partner=s.roster[active]
 const action=r&&contextAction(r)
 const label=(i:number)=>{
  const p=s.roster[i]
  return '#'+String(i+1).padStart(3,'0')+' '+(p.nickname||name(p.id))+(p.nickname?' · '+name(p.id):'')+
   (s.squad.includes(i)?'':t('（控え）',' (reserve)'))
 }
 function act(command:TrailCommand){
  if(!r||!action&&['spin','inspect'].includes(command))return
  if(command!=='spin'&&command!=='inspect'){
   if(destination(r,command)===undefined)return
   turn({dx:command==='left'?-1:command==='right'?1:0,dy:command==='up'?-1:command==='down'?1:0})
  }
  fail(!save(d=>moveTrail(d,command)))
  map.current?.focus({preventScroll:true})
 }
 useEffect(()=>{
  if(r)map.current?.focus()
 },[!!r])
 const title=t('露糸の吊り橋','Dew-silk bridges')
 if(!trailOpen(s)||!partner)return <button onClick={leave}>{t('森へ戻る','Back to forest')}</button>
 const note=!r?'':r.done?t('露の粒を通った光が分かれて、糸が虹色に見えた！','The droplets split the light. A rainbow shimmers on the silk!'):
  action==='inspect'?t('葉の先に大きな露。近くで見てみよう。','Inspect the big drop on the leaf.'):
  action==='spin'?t('杭に到着！ 仲間の糸で向こう岸につなごう。','At the post! Spin a silk bridge across.'):
  r.bridges===0?t('木の道を歩いて、最初の杭 A へ。','Walk along the branches to post A.'):
  r.bridges===1?t('橋を右に渡り、次の杭 B へ。','Cross to the right and find post B.'):
  t('２本目の橋を渡ったら、右上の露へ。','Cross again and reach the drop at the top right.')
 const words={up:t('上','Up'),left:t('左','Left'),down:t('下','Down'),right:t('右','Right')}
 return <section className="gm-canopy" data-silk-cell={r?.cell} onKeyDown={e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.nativeEvent.isComposing||e.target instanceof HTMLSelectElement)return
  if(e.key==='Escape'){e.preventDefault();leave();return}
  if(!r)return
  const d=keys[e.key]
  if(d){e.preventDefault();act(d)}
  if(e.key==='Enter'&&e.target===map.current&&action){e.preventDefault();if(!e.repeat)act(action)}
 }}>
  <header><button onClick={leave}>{t('‹ 森へ戻る','‹ Forest')}</button><h2>{title}</h2>
   {r&&<strong>{r.done?'✓ ':''}{t('橋 ','')}{r.bridges}/2</strong>}</header>
  {!r?<div className="gm-silk-pick">
   <div><Stage lowPower mode="dex" variant={partner.variant} name={name(partner.id)} monsterId={partner.id}/></div>
   <p>{t('木の道は途中で切れているよ。仲間の糸で２つの橋をかけて、葉の先の露を調べよう。','Two gaps break the treetop path. Ask a friend to spin bridges and inspect the dew.')}</p>
   <label>{t('糸を張る仲間 · 編成は変わりません','Silk partner · your team stays intact')}
    <select value={choice} onChange={e=>select(Number(e.target.value))}>
     {partners.map(i=><option key={i} value={i}>{label(i)}</option>)}
    </select>
   </label>
   <button className="gm-cta" onClick={()=>fail(!save(d=>startTrail(d,choice)))}>{t('出発','Set out')}</button>
  </div>:<div className="gm-silk-pair">
   <div className="gm-silk-board" tabIndex={0} ref={map} role="group" aria-label={title+t(' · 矢印で移動、Enterで調べる',' · Arrows to walk, Enter to interact')}>
    <TreeWalk trail={r}/>
    <div className="gm-silk-party" style={{left:x(r.cell)/4.2+'%',top:y(r.cell)/3+'%'}}>
     <MonsterHero {...face} moving={false}/>
     <span><Stage lowPower mode="dex" variant={partner.variant} name={name(partner.id)} monsterId={partner.id}/></span>
    </div>
   </div>
   <div className="gm-silk-actions">
    <strong>{label(active)}</strong>
    <p role="status" aria-live="polite"><small>{t('現在地 ','Here ')}{r.cell%7+1}, {Math.floor(r.cell/7)+1} · {dirs.filter(d=>destination(r,d)!==undefined).map(d=>arrows[d]).join(' ')}</small><br/>{note}</p>
    <div className="gm-silk-pad">
     {dirs.map(d=><button key={d} data-silk-dir={d} aria-label={words[d]} disabled={destination(r,d)===undefined}
      onClick={()=>act(d)}>{arrows[d]}</button>)}
     <button className="gm-cta" disabled={!action} onClick={()=>action&&act(action)}>
      {r.done?t('記録済み','Logged'):r.bridges===2?t('露を調べる','Inspect dew'):t('糸を張る','Spin silk')}
     </button>
    </div>
   </div>
  </div>}
  {failed&&<p className="gm-silk-failed" role="alert">{t('保存できず、進む前の状態です。再試行するか、森へ戻れます。','Not saved. Try again or return to the forest.')}</p>}
 </section>
}
