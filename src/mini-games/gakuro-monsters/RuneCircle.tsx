import React,{useEffect,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save} from './biology'
type Tr=(ja:string,en:string)=>string
const slots=[[50,15],[86,42],[73,83],[27,83],[14,42]]
const hints=[5,1,2,4,3].map(n=>bio.runeKey[n-1])
const tablet=bio.tablet.map(symbol=>bio.runeKey.find(entry=>entry[0]===symbol)!)
export default function RuneCircle({s,t,submit}:{s:Save;t:Tr;submit?:(path:number[])=>void}){
 const [reading,start]=useState(false)
 const [path,setPath]=useState<number[]>([])
 const [incorrect,setIncorrect]=useState(false)
 const available=bio.starsNotes(s)
 const playing=reading&&!!submit&&!s.runes
 const traces=s.runes?tablet.map(entry=>bio.runeKey.indexOf(entry)+1):path
 const clue=tablet[path.length]
 function change(next:number[]){setPath(next);setIncorrect(false)}
 function step(n:number){
  if(!playing||!submit)return
  const next=bio.traceRune(path,n)
  if(next===path){setIncorrect(true);return}
  if(next.length===tablet.length)submit(next)
  else change(next)
 }
 useEffect(()=>{
  if(!playing)return
  const key=(e:KeyboardEvent)=>{
   if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing||!(/^[1-5]$/.test(e.key)))return
   e.preventDefault()
   if(!e.repeat)step(Number(e.key))
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 const legend=<div className="gm-runekey">
  {hints.map(([glyph,jp,en,word,label,id])=><span key={glyph} role="img" aria-label={t(jp,en)+' · '+(s.observed.includes(id)?t(word,label):'?')}>{glyph} {s.observed.includes(id)?t(word,label):'?'}</span>)}
 </div>
 if(!reading||!submit)return <section className="gm-survey gm-mine">
  <img src={assetUrl('sprites/gakuro-monsters/star-runes.webp')} alt={t('魔法の森の石板。精霊が芽、フクロウが水のしるしを教えている。','A forest tablet. A sprite shows Sprout and an owl shows Water.')}/>
  <div><h2>{t('森の石板と星のことば','The forest tablet')}</h2>
   <p>{s.runes?t('星の魔法陣が輝いた！ 星詠み魔法学園に挑もう。','The star circle shines! Meet the club.'):
    !available?t('ホタルメとカゲフクを観察して、古代文字の意味を集めよう。','Observe Wisp and Veil to learn the glyphs.'):
    t('石板を左から読んで、同じ意味の星を順番にタップ。最後は最初の星に戻ろう。','Read left to right. Tap the matching stars in order. Return to the first star to finish.')}</p>
   {legend}
   {s.runes&&<p>{t('幻影は１度だけダメージを６まで防ぐ。精霊召喚は次の攻撃の威力＋５。','A mirage absorbs up to 6 once. A spirit adds 5 power to the next attack.')}</p>}
   {submit&&!s.runes&&<button className="gm-cta" disabled={!available} onClick={()=>start(true)}>{t('魔法陣を読む','Read the circle')}</button>}
  </div>
 </section>
 return <section className="gm-sky">
  <div className="gm-orrery">
   <svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="52" r="37.5" fill="none" stroke="#a68dff" strokeWidth=".7"/>
    <circle cx="50" cy="52" r="34" fill="#24165155" stroke="#e4cfa8" strokeDasharray="1 3" strokeWidth="1"/>
    <polyline points={traces.map(n=>slots[n-1].join(',')).join(' ')} stroke="#f6d276" strokeWidth="3" fill="none" strokeLinejoin="round"/>
    <polyline points={traces.map(n=>slots[n-1].join(',')).join(' ')} stroke="#fff7be" strokeWidth="1.2" fill="none"/>
   </svg>
   {bio.runeKey.map((entry,i)=><button key={entry[0]} data-rune={i+1}
    aria-current={traces.at(-1)===i+1?'step':undefined}
    disabled={!!s.runes} style={{left:slots[i][0]+'%',top:slots[i][1]+'%'}}
    className={traces.includes(i+1)?'gm-cta':''} onClick={()=>step(i+1)}>
    {i+1} {t(entry[3],entry[4])}
   </button>)}
  </div>
  <div className="gm-astral">
   <b>{t('古代文字の解読 · 左から右へ','Read left to right')}</b>
   <div className="gm-tablet">{tablet.map(([symbol,ja,en],i)=><span key={i} role="img" aria-label={t(ja,en)}
    aria-current={i===traces.length?'step':undefined} data-done={i<traces.length}>{symbol}</span>)}</div>
   {legend}
   <div role="status">{s.runes?t('星の魔法陣が完成！','Circle complete!'):
    <><strong>{traces.length}/6 · {t('次は','Next: ')}{t(clue[1],clue[2])}</strong><br/>
     {incorrect?t('手がかりは「'+clue[3]+'」。そこから続けよう。','Find '+clue[4]+'. Keep going.'):
      path.length===5?t('最初の星へ戻ろう！','Return to the first star!'):t('同じ意味の星をタップ · 数字１～５','Tap a match or press 1–5.')}</>}</div>
   {s.runes?<button className="gm-cta" onClick={()=>start(false)}>{t('解読記録を見る','Field notes')}</button>:
    <div className="gm-actions"><button disabled={!path.length} onClick={()=>change(path.slice(0,-1))}>{t('１手戻る','Undo')}</button><button onClick={()=>change([])}>{t('やり直す','Reset')}</button></div>}
  </div>
 </section>
}
