import React,{useRef,useState} from 'react'
import type {Save} from './biology'
import {judge,publish,published,slot,topics,type Topic,type Fact,type Idea} from './clubReports'
import {page,subject,type Tr} from './reportPages'
import './clubPaper.css'

type Props={s:Save;t:Tr;save:(edit:(d:Save)=>boolean)=>boolean;motion:()=>void}
const layout:Record<Topic,{facts:Fact[],ideas:Idea[]}>={
 forest:{facts:['b','wish','a'],ideas:['all','a','b']},
 river:{facts:['a','b','wish'],ideas:['b','all','a']},
 hornet:{facts:['wish','a','b'],ideas:['b','all','a']},
 goldfish:{facts:['b','a','wish'],ideas:['a','all','b']}
}
export default function RedPencil({s,t,save,motion}:Props){
 const available=topics(s)
 const [chosen,choose]=useState(()=>available.find(k=>published(s,k))??available[0])
 const [editing,edit]=useState(false)
 const [fact,observe]=useState<Fact>()
 const [idea,infer]=useState<Idea>()
 const [checked,show]=useState(false)
 const [failure,fail]=useState(false)
 const sheet=useRef<HTMLElement>(null)
 if(!available.length)return <section className="gm-red-empty">
  <strong>{t('観察が終わると、ここで２行の発表を作れるよ。','Finish an observation to write a two-line report here.')}</strong>
  <p>{t('１行目は見た事実、２行目はそこから考えたこと。','First, say what you saw. Then, what it might mean.')}</p>
  <button onClick={motion}>{t('動きラボで観察','Visit motion lab')}</button>
 </section>
 const key=available.includes(chosen)?chosen:available[0]
 const saved=published(s,key)
 const reading=!!saved&&!editing
 const source=page(key,t)
 const verdict=checked&&fact&&idea?judge(s,key,fact,idea):undefined
 const same=!!saved&&saved===fact&&fact===idea
 const simulation=slot(key)==='motion'
 const replacing=!!s.redPen?.[slot(key)]
 const first=t('見た事実','What I saw'),second=t('そこから考えたこと','What it might mean')
 function clear(){
  observe(undefined);infer(undefined);show(false);fail(false)
 }
 function switchPage(k:Topic){
  clear();edit(false);choose(k)
 }
 function commit(){
  if(verdict!=='fits'||!fact||!idea)return
  if(!same&&!save(d=>publish(d,key,fact,idea))){fail(true);return}
  switchPage(key)
  sheet.current?.focus()
 }
 const title=t('２行の研究発表','Two-line field report')
 return <div className="gm-red-desk">
  <nav aria-label={t('観察を終えた題材','Completed observations')}>
   {available.map(k=><button key={k} data-topic={k} aria-pressed={key===k} onClick={()=>switchPage(k)}>
    {published(s,k)?'✓ ':''}{subject(k,t)}
   </button>)}
  </nav>
  <article ref={sheet} tabIndex={-1} className="gm-red-sheet" data-reading={reading||undefined}>
   <header><div><small>{title}</small><h2>{subject(key,t)}</h2></div>
    {reading&&<b>{t('確認済','Read')}</b>}</header>
   <strong>{simulation?t('ゲーム内シミュレーション・同じ時間ごとの４コマ','Game simulation · four frames at equal intervals'):
    t('ゲーム内の観察記録','In-game observation')}</strong>
   <p className="gm-red-proof">{source.example}</p>
   {reading&&saved?<>
    <h3>01 · {first}</h3><p>{source.facts[saved]}</p>
    <h3>02 · {second}</h3><p>{source.ideas[saved]}</p>
    <aside>{t('先輩「事実をもとに、自分の考えをまとめられたね。」','Senior: Your idea is supported by what you observed.')}</aside>
    <button data-rewrite="" onClick={()=>{clear();edit(true)}}>{t('書き直す','Revise')}</button>
   </>:<>
    <h3>01 · {first}</h3>
    <div className="gm-red-lines">
     {layout[key].facts.filter(k=>!fact||k===fact).map(k=>
      <button key={k} data-fact={k} aria-pressed={fact===k} onClick={()=>{clear();if(!fact)observe(k)}}>
       {source.facts[k]}{fact&&<small>{t('選び直す','Change')}</small>}
      </button>)}
    </div>
    {fact&&<>
     <h3>02 · {second}</h3>
     <div className="gm-red-lines">
      {layout[key].ideas.map(k=>
       <button key={k} data-idea={k} aria-pressed={idea===k} onClick={()=>{infer(k);show(false);fail(false)}}>
        {source.ideas[k]}
       </button>)}
     </div>
     <div role="status" aria-live="polite">
      {verdict&&<aside>{t('先輩の赤ペン：','Senior: ')}
       {verdict==='fits'?t('この２行なら、考えの根拠が伝わるよ。','These lines show what supports your idea.'):source.note[verdict]}
      </aside>}
      {failure&&<aside>{t('保存できませんでした。前の記録はそのままです。','Save failed. Your previous notes are unchanged.')}</aside>}
     </div>
     {verdict==='fits'?<>
      {replacing&&!same&&<small>{simulation?t('動きラボの発表は１件です。保存すると前の発表と入れ替わります。','One motion report fits. Saving replaces the previous one.'):
       t('保存すると前の発表と入れ替わります。','Saving replaces your previous report.')}</small>}
      <button className="gm-cta" data-publish="" onClick={commit}>{failure?t('保存を再試行','Retry save'):same?t('前の発表を読む','Read saved report'):t('手帳に保存','Save to journal')}</button>
     </>:!verdict&&<button className="gm-cta" data-proofread="" disabled={!idea} onClick={()=>show(true)}>{t('先輩に見てもらう','Ask the senior')}</button>}
    </>}
    {saved&&<button onClick={()=>switchPage(key)}>{t('保存せずに前の発表へ','Discard draft')}</button>}
   </>}
  </article>
 </div>
}
