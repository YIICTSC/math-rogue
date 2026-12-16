import React,{useRef,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Friend,Slots,Move,Style} from './biology'

type Tr=(ja:string,en:string)=>string
const legend:Record<number,[string,string]>={
 1.25:['抜群','Strong'],1:['通常','Normal'],.8:['軽減','Weak'],0:['無効','Immune']
}
export const effectText=(ratio:number,t:Tr)=>t(...legend[ratio])
export function Affinities({t,attacker,defender}:{t:Tr;attacker?:bio.Id;defender?:bio.Id}){
 const sheet=useRef<HTMLDialogElement>(null)
 const [open,show]=useState(false)
 const a=attacker&&bio.species[attacker][1],b=defender&&bio.species[defender][1]
 return <>
 <button onClick={()=>{show(true);sheet.current?.showModal()}}>{t('相性表','Types')}</button>
 <dialog ref={sheet} className="gm-chart" aria-label={t('属性の相性','Type chart')} onClose={()=>show(false)}>
 {open&&<>
 <header><strong>{t('属性の相性','Type chart')}</strong><button onClick={()=>sheet.current?.close()}>{t('閉じる','Close')}</button></header>
 <img alt={t('水は炎に、炎は草に、草は水に強い。','Water beats fire, fire beats grass, and grass beats water.')} src={assetUrl('sprites/gakuro-monsters/deck-study.webp')}/>
 {a&&b&&<p>{a} → {b} · {effectText(bio.affinity(a,b),t)} ×{bio.affinity(a,b)}</p>}
 <table><caption>{t('左が攻撃する側、上が受ける側','Rows attack · Columns defend')}</caption>
 <thead><tr><th>↘</th>{bio.elements.map(e=><th key={e} scope="col">{e}</th>)}</tr></thead>
 <tbody>{bio.elements.map(from=><tr key={from}><th scope="row">{from}</th>
 {bio.elements.map(to=>{
  const x=bio.affinity(from,to)
  return <td key={to} data-factor={x} aria-current={a===from&&b===to?'true':undefined}>{x}</td>
 })}</tr>)}</tbody></table>
 <p>{[1.25,1,.8,0].map(x=>effectText(x,t)+' ×'+x).join(' · ')}</p>
 <p>{t('倍率が変わるのは直接攻撃だけ。無属性はいつも等倍で、毒や弱体は相性に左右されないよ。','Only direct damage changes. Neutral hits, poison and weakness ignore matchups.')}</p>
 <p>{t('手札の「HP−」は、相性と守りを計算した後に相手が失うHP。「↩」は反撃で自分が失うHP。','HP− is damage after guard and type. ↩ is how much a counter would cost you.')}</p>
 </>}
 </dialog></>
}

const labels:Record<Style,[string,string]>={
 balanced:['バランス','Balanced'],rush:['速攻','Rush'],defense:['守り','Guard'],element:['属性','Type'],combo:['コンボ','Combo']
}
type Props={p:Friend;study:number;t:Tr;stat:(m:Move)=>string;close:()=>void;apply:(slots:Slots)=>void}
export default function DeckLab({p,study,t,stat,close,apply}:Props){
 const [list,change]=useState<Slots>(()=>bio.slots(p))
 const [active,focus]=useState(0)
 const [plan,mode]=useState<Style|null>(null)
 const cards=bio.catalog(p),pile=bio.deck({...p,slots:list})
 const unlocked=(n:number)=>bio.editable(p,study,n)
 function select(n:number){
  if(!unlocked(n))return
  const next:Slots=[...list]
  next[active]=n
  change(next);mode(null);focus((active+1)%3)
 }
 function condition(n:number){
  if(p.id==='crab'&&(n===4||n===5))return n===4?t('はさみに進化','Pincer branch'):t('盾に進化','Shield branch')
  if(n===bio.trainingTechnique)return t('Lv.'+bio.trainingTechniqueLevel+'・バトル'+bio.trainingTechniqueWins+'勝で習得','Lv. '+bio.trainingTechniqueLevel+' · '+bio.trainingTechniqueWins+' wins')
  if(n===6)return t('なつき度 ♥2','Bond ♥2')
  if(n===7)return t('経験値10で習得','Learn at 10 XP')
  if(n===5)return !bio.hasFinisher(p.id)?t('進化で習得','Evolve'):t('必殺技 · 固定','Fixed finisher')
  return t('Lv.2で習得','Level 2')
 }
 return <section className="gm-page gm-deck">
 <header className="gm-strip"><button onClick={close}>{t('取消','Cancel')}</button><strong>{bio.name(p.id)} · {pile.length}{t('枚',' cards')}</strong><Affinities t={t} attacker={p.id}/></header>
 <div className="gm-deck-top">
 <div className="gm-deck-row">
 <span>{t('自動編成','Auto-build')}</span>
 <button onClick={()=>{mode(null);change(bio.defaults(p));focus(0)}}>{t('初期に戻す','Original')}</button></div>
 <div className="gm-builds">{bio.styles.map(id=><button key={id} aria-pressed={plan===id} onClick={()=>{change(bio.build(p,study,id));mode(id);focus(0)}}>{t(...labels[id])}</button>)}</div>
 </div>
 <p>{t('① 変えたい枠 → ② 下から技を選ぼう','1. Pick a slot → 2. Choose a technique')}</p>
 <div className="gm-slots" aria-live="polite">{list.map((n,i)=><button key={i} aria-pressed={active===i} onClick={()=>focus(i)}>
 <small>0{i+1} · ⚡{cards[n].cost}</small>{cards[n].name}</button>)}</div>
 <div className="gm-techniques">{cards.map((m,n)=>{
  if(n===bio.particle||(n===bio.trainingTechnique&&(bio.isChalk(p.id)||bio.isCrab(p.id))))return null
  const count=pile.filter(i=>i===n).length
  return <button key={n} disabled={!unlocked(n)} onClick={()=>select(n)}>
   <strong>⚡{m.cost} {m.name} ×{count}</strong>
   <small>{unlocked(n)?(bio.neutral(n)?t('無','N'):m.element??bio.species[p.id][1])+' · '+stat(m):condition(n)}</small>
  </button>
 })}</div>
 <p>{t('基本の技と進化後の必殺技は残るよ。×は山札の合計枚数。','Core moves and finishers stay. × counts copies in the whole deck.')}</p>
 <button className="gm-cta" onClick={()=>apply(list)}>{t('このデッキを使う','Use this deck')}</button>
 </section>
}
