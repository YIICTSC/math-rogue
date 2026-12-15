import React,{useState} from 'react'
import {name,type Save} from './biology'
import {observationPairs} from './observationLabData'
import {observationNote} from './Survey'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr}
type Pair=ReturnType<typeof observationPairs>[number]

function Trial({s,t,pair,onDone}:{s:Save;t:Tr;pair:Pair;onDone:()=>void}){
 const [choice,choose]=useState<Pair['evidence']>()
 const [claim,check]=useState<'finding'|'leap'>()
 const found=choice===pair.evidence
 const labels={A:t('A だけ','A only'),B:t('B だけ','B only'),AB:t('A と B','Both A and B')}
 const order=pair.a.length%2?['leap','finding'] as const:['finding','leap'] as const
 return <div className="gm-sheet-note">
  <strong>{t(...pair.title)}</strong>
  {([pair.a,pair.b] as const).map((id,i)=><div key={id}>
   <strong>{(i?'B':'A')+' · '+name(id)}</strong>
   <p lang="ja">{observationNote(s,id)}</p>
  </div>)}
  <strong>{'① '+t(...pair.clue)}</strong>
  <div className="gm-file-tabs">{(['A','B','AB'] as const).map(v=>
   <button key={v} type="button" aria-pressed={choice===v} onClick={()=>{choose(v);check(undefined)}}>
    {choice===v?'✓ ':''}{labels[v]}
   </button>)}</div>
  <span role="status">{choice&&labels[choice]+(found?t(' · 証拠を発見！',' · Evidence found!'):t(' · 記録を読み直そう。',' · Read the notes again.'))}</span>
  {found&&<>
   <strong>{t('② 記録に合う考えはどっち？','② Which idea fits the records?')}</strong>
   {order.map(k=><button type="button" key={k} aria-pressed={claim===k} onClick={()=>{check(k);if(k==='finding')onDone()}}>
    {claim===k?'✓ ':''}{t(...pair[k])}
   </button>)}
   <div role="status">{claim&&<>
    <strong>{claim==='finding'?t('照合できた！','Verified!'):t('もう一度、証拠と比べよう。','Compare again with the evidence.')}</strong>
    <p>{t(...pair.reason)}</p>
   </>}</div>
  </>}
 </div>
}

export default function ObservationLab({s,t}:Props){
 const pairs=observationPairs(s)
 const [selected,select]=useState('')
 const [done,mark]=useState<string[]>([])
 const current=pairs.find(p=>p.a===selected)??pairs[0]
 const completed=pairs.filter(p=>done.includes(p.a)).length
 return <details className="gm-sheet-note" data-observation-lab="">
  <summary style={{cursor:'pointer',padding:'0.7em 0'}}>{t('観察くらべ室','Observation lab')+' · '+t('開ける研究 ','Available studies ')+pairs.length}</summary>
  {!current?<p>{t('野外の目印で観察しよう。組になる２種の記録がそろうと、ここで比べられるよ。','Observe field marks. When you have notes for both species in a pair, compare them here.')}</p>:<>
   <label>{t('研究を選ぶ ','Choose a study ')}
    <select value={current.a} onChange={e=>select(e.target.value)} style={{font:'inherit',maxWidth:'100%',minHeight:44,color:'#153b39',background:'#fff8df'}}>
     {pairs.map(p=><option key={p.a} value={p.a}>{(done.includes(p.a)?'✓ ':'')+t(...p.title)}</option>)}
    </select>
   </label>
   <small>{t('今回の照合（画面を離れるとリセット）','Verified this visit (resets on leaving)')+' '+completed+'/'+pairs.length}</small>
   <Trial key={current.a} s={s} pair={current} t={t} onDone={()=>mark(old=>old.includes(current.a)?old:[...old,current.a])}/>
   {pairs.length>1&&<button type="button" onClick={()=>select(pairs[(pairs.indexOf(current)+1)%pairs.length].a)}>{t('次の研究へ ›','Next study ›')}</button>}
  </>}
 </details>
}
