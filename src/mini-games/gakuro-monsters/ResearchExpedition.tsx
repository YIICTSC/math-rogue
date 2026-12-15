import React,{useId,useMemo,useRef,useState} from 'react'
import type {Region,Save} from './biology'
import {researchExpeditionDestinations} from './researchExpedition'
type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr;onTravel:(region:Region)=>void}
const names:Record<Region,readonly [string,string]>={school:['若葉学園','Wakaba Academy'],forest:['翠緑の森','Jade Forest'],water:['水鏡学園','Mikagami Academy'],mine:['岩峰工科学園','Iwamine Academy'],city:['雷明科学学園','Raimei Academy'],volcano:['紅蓮学園','Guren Academy'],snow:['白銀学園','Shirogane Academy'],stars:['星詠み魔法学園','Hoshiyomi Academy'],dragon:['竜星総合学園','Ryusei Academy']}
const study:Record<Region,readonly [string,string]>={school:['校庭の足あとと羽音','Tracks and wings'],forest:['森の光を追う','Forest signals'],water:['水門 · 川底の小さな建築家','Water gates · Little river architects'],mine:['ひびきの洞窟','Echo Cave'],city:['回路室 · ふたつの感覚器','Circuit lab · Two senses'],volcano:['松かさの飛行調査','Pinecone flight study'],snow:['雪の上の荷運び','Snow delivery'],stars:['星空の道しるべ','Sky trail study'],dragon:['風をつかむ前あし','Forelegs in flight']}
export default function ResearchExpedition({s,t,onTravel}:Props){
 const places=useMemo(()=>researchExpeditionDestinations(s),[s])
 const [open,setOpen]=useState(false),[selected,choose]=useState<Region>()
 const opener=useRef<HTMLButtonElement>(null),id=useId(),ready=selected!==undefined&&places.includes(selected)
 if(!places.length)return null
 const cancel=()=>{choose(undefined);setOpen(false);opener.current?.focus()}
 return <section data-research-expedition="" onKeyDown={e=>{if(open&&e.key==='Escape'){e.stopPropagation();cancel()}}}>
  <button ref={opener} type="button" data-expedition-open="" aria-controls={id} aria-expanded={open} onClick={()=>open?cancel():setOpen(true)}>{t('調査遠征','Research expedition')}</button>
  <div id={id} hidden={!open}>
   <p>{t('調査した地域に戻れます。行き先を選んでください。','Revisit a surveyed region. Choose your destination.')}</p>
   <label htmlFor={id+'-place'}>{t('行き先','Destination')}</label>
   <select style={{display:'block',width:'min(100%, 26rem)',minHeight:44,font:'inherit',boxSizing:'border-box',padding:'.45rem .6rem',color:ready?'#163933':'#426257',background:'#e1f6ec',border:'2px solid #639183',borderRadius:8}}
    onFocus={e=>{e.currentTarget.style.outline='3px solid #14775f';e.currentTarget.style.outlineOffset='2px'}}
    onBlur={e=>{e.currentTarget.style.outline='';e.currentTarget.style.outlineOffset=''}}
    id={id+'-place'} data-expedition-select="" value={ready?selected:''} onChange={e=>choose(places.find(p=>p===e.target.value))}>
    <option value="" disabled style={{color:'#426257',background:'#e1f6ec'}}>{t('地域を選ぶ','Choose a region')}</option>
    {places.map(p=><option value={p} key={p} style={{color:'#163933',background:'#e1f6ec'}}>{t(...names[p])}</option>)}
   </select>
   <p aria-live="polite">{ready&&selected?t('現地の調査：','Local study: ')+t(...study[selected]):null}</p>
   <div className="gm-actions">
    <button type="button" data-expedition-go="" disabled={!ready} onClick={()=>{if(ready&&selected){cancel();onTravel(selected)}}}>{t('出発する','Depart')}</button>
    <button type="button" data-expedition-cancel="" onClick={cancel}>{t('キャンセル','Cancel')}</button>
   </div>
  </div>
 </section>
}
