import React from 'react'
import * as bio from './biology'

type Tr=(ja:string,en:string)=>string
type Stop={
 id:bio.Region
 label:[string,string]
 open:(s:bio.Save)=>boolean
 pair:[bio.Wild,bio.Wild]
 captain?:bio.School
}
const stops:Stop[]=[
 {id:'school',label:['若葉','Wakaba'],open:()=>true,pair:['silk','leaf'],captain:'captain'},
 {id:'forest',label:['翠緑の森','Jade Forest'],open:bio.forestOpen,pair:['glint','spore']},
 {id:'water',label:['水鏡','Mikagami'],open:bio.waterOpen,pair:['ripple','reed'],captain:'waterCaptain'},
 {id:'mine',label:['岩峰','Iwamine'],open:bio.mineOpen,pair:['geode','mole'],captain:'mineCaptain'},
 {id:'city',label:['雷明','Raimei'],open:bio.cityOpen,pair:['spark','coil'],captain:'cityCaptain'},
 {id:'volcano',label:['紅蓮','Guren'],open:bio.volcanoOpen,pair:['spring','cinder'],captain:'volcanoCaptain'},
 {id:'snow',label:['白銀','Shirogane'],open:bio.snowOpen,pair:['fluff','floe'],captain:'snowCaptain'},
 {id:'stars',label:['星詠み','Hoshiyomi'],open:bio.starsOpen,pair:['wisp','veil'],captain:'starsCaptain'},
 {id:'dragon',label:['竜星','Ryusei'],open:bio.dragonOpen,pair:['scale','fang'],captain:'dragonCaptain'},
]

// "Open" describes eligibility, not a recorded visit or a fast-travel destination.
// A Wakaba win and the dew report may happen in either order.
export function routeProgress(s:bio.Save){
 const rows=stops.map(stop=>{
  const badge=!!stop.captain&&s.wins.includes(stop.captain)
  const complete=stop.id==='forest'?bio.waterOpen(s):stop.id==='school'?bio.forestOpen(s):badge
  return {...stop,badge,complete,available:stop.open(s),observed:stop.pair.filter(id=>s.observed.includes(id)).length}
 })
 const here=rows.findIndex(r=>r.id===s.region)
 const target=rows.findIndex(r=>r.available&&!r.complete)
 const step=target<0||target===here?undefined:rows[here+Math.sign(target-here)]
 return {rows,here,target,step,badges:bio.badgeCount(s),qualified:bio.eligible(s),champion:bio.towerOpen(s)}
}

export default function ProgressAtlas({s,t,quest}:{s:bio.Save;t:Tr;quest:(save:bio.Save,t:Tr)=>string}){
 const {rows,here,target,step,badges,qualified,champion}=routeProgress(s)
 const focus=rows[target]
 const title=(stop:Stop)=>t(...stop.label)
 return <details data-progress-atlas="" style={{border:'1px solid #73af9d',borderRadius:16,padding:'0 12px',background:'#103532',color:'#fff8df'}}>
  <summary style={{cursor:'pointer',padding:'12px 0',lineHeight:1.6}}>
   {t('進路マップ','Journey map')} · {t('研究認定証','Certificates')} {badges}/8
   {' · '}{champion?t('全国優勝','Champion'):qualified?t('全国大会','Nationals'):focus&&t('次の目標：','Next: ')+title(focus)}
  </summary>
  <div style={{padding:'10px 12px',borderRadius:12,background:'#fff3cd',color:'#183d39',lineHeight:1.65}}>
   <strong>{t('現在地：','Here: ')}{title(rows[here])}</strong>
   {step?.available&&<div>{t('地図でまず向かう先：','First stop on the map: ')}{title(step)}</div>}
   {focus&&<div>{title(focus)} · {quest({...s,region:focus.id},t)}</div>}
   {qualified&&<div>{champion?t('優勝の記録と研究塔・第一棟を確認できます。','Review your victory or visit Research Tower I.'):
    t('全国生物研究選手権 · 勝利 ','National championship · Wins ')+(s.cup??0)+'/8'}</div>}
  </div>
  <ol style={{listStyle:'none',margin:'12px 0',padding:0,display:'grid',gap:8,gridTemplateColumns:'repeat(auto-fit,minmax(min(132px,100%),1fr))'}}>
   {rows.map((r,i)=><li key={r.id} aria-current={i===here?'location':undefined} style={{padding:9,borderRadius:10,border:i===target?'2px solid #ffcd55':'2px solid transparent',background:i===here?'#22655b':'#183f3d'}}>
    <strong>{i+1}. {title(r)}</strong>
    {i===here&&<small style={{display:'block',color:'#fff2a3'}}>{t('現在地','Here')}</small>}
    {!r.available?<div>{t('未解禁','Locked')}</div>:<>
     <div>{t('観察','Observed')} {r.observed}/2</div>
     {r.id==='school'&&<div>{s.dew?t('✓ 露糸網','✓ Dew net'):bio.surveyComplete(s)?t('生物室で報告','Report in the lab'):t('露糸網の調査中','Dew survey')}</div>}
     {r.captain&&<div>{r.badge?t('✓ 認定証','✓ Certified'):t('認定証はこれから','Not certified')}</div>}
    </>}
   </li>)}
  </ol>
  <p>{t('森は観察のみ。移動は地図から、隣の地域へ。','The forest needs observations, not a certificate. Travel one stop at a time on the map.')}</p>
 </details>
}
