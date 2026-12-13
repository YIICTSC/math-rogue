import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save,Trail} from './biology'
type Tr=(ja:string,en:string)=>string
const stops=Object.keys(bio.terrain) as Trail[]
const routes=stops.flatMap((from,i)=>bio.paths[from].filter(to=>i<stops.indexOf(to)).map(to=>[from,to]))
export default function Thermal({s,t,submit}:{s:Save;t:Tr;submit?:(route:Trail[])=>void}){
 const [started,start]=useState(false)
 const [path,setPath]=useState<Trail[]>([])
 const [rescued,rescue]=useState(false)
 const available=bio.volcanoNotes(s)
 const box=path.reduce(bio.hike,bio.newHike())
 const accessible=bio.paths[box.at]
 const name=(id:Trail)=>t(bio.terrain[id][0],bio.terrain[id][1])
 const reset=()=>{setPath([]);rescue(false)}
 function step(id:Trail){
  if(!submit||!accessible.includes(id))return
  const next=bio.hike(box,id)
  if(next.rescued){setPath([]);rescue(true);return}
  if(bio.sampled(next)){submit([...path,id]);return}
  rescue(false);setPath([...path,id])
 }
 if(!submit||!started||s.thermal)return <section className="gm-survey gm-mine">
  <img src={assetUrl('sprites/gakuro-monsters/thermal.webp')} alt={t('温泉と火山を結ぶ小道、温度計のついた保温箱。','A dial on the box and paths from the springs to a volcano.')}/>
  <div><h2>{t('火山の観測隊','Volcano expedition')}</h2>
   <p>{s.thermal?t('２か所の記録を持ち帰った！ 紅蓮学園生物部に挑もう。','Both readings are in! Meet the Guren club.'):
    !available?t('温泉のユノユラと、火山のスミイモリを観察しよう。','Watch Spring in the pool and Cinder near the volcano.'):
    t('保温箱の目盛りは４から出発。１～７を保ちながら、池で２か３、火口台で５か６を記録し、拠点へ戻ろう。','Start at 4. Stay within 1–7. Record 2 or 3 at the pool and 5 or 6 at the crater. Return to camp.')}</p>
   {!s.thermal&&<p>{s.observed.includes('spring')?'✓ ':'○ '}{bio.name('spring')} · {s.observed.includes('cinder')?'✓ ':'○ '}{bio.name('cinder')}</p>}
   {s.thermal&&<p>{t('火傷は毎ターンHP−２、最長３ターン。浄化で消せるよ。反動技は使う側のHPも減る。','Burn costs 2 HP for up to three turns. Cleanse clears it. Recoil also costs the attacker HP.')}</p>}
   {submit&&!s.thermal&&<button className="gm-cta" disabled={!available} onClick={()=>start(true)}>{t('調査に出発','Start expedition')}</button>}
  </div>
 </section>
 const msg=rescued?t('目盛りが範囲外！ 拠点で再出発。道具やHPは減らないよ。','Outside the range! Try again from camp. No cost.'):
  path.length>=128?t('一度戻るか、もう一度出発しよう。','Undo a step or reset.'):
  box.cool&&box.hot?t('２か所とも記録！ 拠点へ戻ろう。','Both done! Return to camp.'):
  box.at==='pond'&&!box.cool?t('この池では、２か３が必要。近くの道で調整しよう。','The pool needs 2 or 3. Try a nearby path.'):
  box.at==='rim'&&!box.hot?t('火口台には５か６で着こう。','Reach the crater at 5 or 6.'):
  t('行き先をタップ。目盛りを１～７に保とう。','Tap a destination. Keep the dial within 1–7.')
 return <section className="gm-hike">
  <div className="gm-trail">
   <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
    <path d="M0 0H100V100H0Z" fill="#764745"/>
    <path d="M0 0H57L37 25L51 57L27 80L0 88Z" fill="#275d69"/>
    <path d="M100 3L76 10L68 36L83 44L73 66L100 77Z" fill="#d57142"/>
    {routes.map(([from,to])=><line key={from+to} x1={bio.terrain[from][3]} y1={bio.terrain[from][4]} x2={bio.terrain[to][3]} y2={bio.terrain[to][4]} stroke={from===box.at||to===box.at?'#ffe17e':'#a8a099'} strokeWidth="2.5" strokeDasharray="4 1"/>)}
   </svg>
   {stops.map(id=>{
    const [, ,change,x,y]=bio.terrain[id]
    const can=accessible.includes(id)&&path.length<128,here=id===box.at
    const after=box.dial+change
    return <button key={id} data-trail={id} aria-current={here?'location':undefined} disabled={!can}
      className={can?'gm-cta':''} onClick={()=>step(id)} style={{left:x+'%',top:y+'%'}}>
     <strong>{name(id)}</strong>
     <small>{here?t('現在地','Here'):(change>0?'+':'')+change+(can?' → '+after+(after<1||after>7?' !':''):'')}</small>
    </button>
   })}
  </div>
  <div className="gm-pack">
   <b>{t('保温箱の目盛り','Box dial')} · {box.dial}</b>
   <div className="gm-meter">{[1,2,3,4,5,6,7].map(n=><span key={n} aria-current={box.dial===n}>{n}</span>)}</div>
   <div className="gm-checkpoints"><b>{box.cool?'✓':'○'} {name('pond')} 2–3</b><b>{box.hot?'✓':'○'} {name('rim')} 5–6</b></div>
   <p role="status">{msg}</p>
   <div className="gm-actions"><button disabled={!path.length} onClick={()=>setPath(path.slice(0,-1))}>{t('１歩戻る','Undo')}</button>
    <button onClick={reset}>{t('やり直す','Reset')}</button></div>
  </div>
 </section>
}
