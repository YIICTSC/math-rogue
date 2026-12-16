import React,{useRef,useState} from 'react'
import * as bio from './biology'

type Moment='glide'|'land'
type View='above'|'side'
type Choice='grip'|'reach'
type Tr=(ja:string,en:string)=>string
interface Props{
 s:bio.Save
 t:Tr
 save:(edit:(d:bio.Save)=>boolean)=>boolean
 fight:(id:'glidlet')=>void
}
const stages:Moment[]=['glide','land']
const row:React.CSSProperties={display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6}
const label=(phase:Moment,t:Tr)=>phase==='glide'?t('滑空中','Gliding'):t('木に着く直前','Just before contact')
const clue=(phase:Moment,t:Tr)=>phase==='glide'
 ?t('ろっ骨が広げた膜の前のふちに、前あしをつけている。','The forefeet hold the front edge of the membrane spread by the ribs.')
 :t('木に着く直前、膜から前あしをはなして木の方にのばす。','Just before contact, the forefeet leave the membrane and reach for the tree.')

// Dehling 2017, Fig. 3, https://doi.org/10.1371/journal.pone.0189573.
// Static schematic, not sampled footage. The late reach is NOT the entire landing.
export function GlideFrame({phase,view,question,t}:{phase:Moment;view:View;question:boolean;t:Tr}){
 const near=phase==='land',top=view==='above'
 const title=question?(near?t('別の崖。もうすぐ木に着く。','Another cliff. About to touch the trunk.'):t('別の崖。谷の真ん中を滑空中。','Another cliff. Gliding over the valley.')):clue(phase,t)
 const tip=near?[77,top?18:7]:top?[7,52]:[10,19]
 return <figure style={{margin:0,minWidth:0}}>
  <svg viewBox="0 0 320 152" role="img" aria-label={title} data-glide-frame={phase} data-angle={view}
   style={{display:'block',width:'100%',maxHeight:205,borderRadius:12,background:question?'#583861':'#123053'}}>
   <circle cx={question?67:241} cy="35" r="23" fill={question?'#ffbd7a':'#c3eeff'}/>
   <path d="M0 96L32 73 70 110 116 70 163 114 230 69 275 100 320 73V152H0" fill={question?'#895771':'#2e5570'}/>
   <path d="M0 111L42 102 90 121 141 116 206 135 320 94V152H0" fill="#172843"/>
   <path d="M0 0H24L42 38 25 53 37 122 16 152H0" fill="#21354d"/>
   <g transform={'translate('+(near?239:298)+' 0)'}>
    <path d="M0 0H84V152H4L0 98 3 60Z" fill="#885649" stroke="#ffcb8b" strokeWidth="3"/>
    <path d="M15 7L24 39 18 83 26 151M45 16L39 91 44 127" stroke="#523943" strokeWidth="6" fill="none"/>
    <path d="M-20 0L-16 10 14 26 47 14 78 30 88 0" fill="#429581"/>
   </g>
   <g transform={'translate('+(near?159:137)+' 76) rotate('+(near&&!top?-14:0)+')'} stroke="#10223b" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-31 0Q-65 16 -103 -7Q-66 6 -36 -10Z" fill="#efc787" strokeWidth="2"/>
    {(top?[1,-1]:[1]).map(sign=><g key={sign} transform={'scale(1 '+sign+')'}>
     <path d="M-22 6L-40 24 -53 23" fill="none" stroke="#7ee3c4" strokeWidth="6"/>
     <g transform={top?'':'scale(1 .38)'}>
      <path d="M15 4L8 54Q-25 58 -40 25L-23 5Z" fill="#84d5c4" strokeWidth="2"/>
      <path d="M9 7L8 53M2 8L-10 51M-7 7L-24 43M-16 8L-37 27" stroke="#21685d" fill="none" strokeWidth="2"/>
      <path d="M16 4L8 53" stroke="#fff4cd" strokeWidth="4"/>
     </g>
    </g>)}
    <path d="M-40 0Q-17 -21 25 -9Q41 -20 54 -2Q49 14 28 9Q-21 18 -40 0Z" fill="#efc787" strokeWidth="3"/>
    <circle cx="40" cy="-4" r="4" fill="#122334" stroke="#fff4cd" strokeWidth="2"/>
    {question?<g><circle cx="17" cy="0" r="18" fill="#10223b" stroke="#fff4cd" strokeDasharray="4 3"/>
     <text x="17" y="8" textAnchor="middle" fill="white" stroke="none" fontSize="23">?</text></g>:
     (top?[1,-1]:[1]).map(sign=><g data-forefoot={phase} key={sign} transform={'scale(1 '+sign+')'}>
      <path d={'M20 5L'+(near?'46 12':top?'22 29':'28 19')+' '+tip.join(' ')} fill="none" stroke="#0b3046" strokeWidth="11"/>
      <path d={'M20 5L'+(near?'46 12':top?'22 29':'28 19')+' '+tip.join(' ')} fill="none" stroke="#ffd795" strokeWidth="6"/>
      <g transform={'translate('+tip.join(' ')+')'}>
       <circle r="10" fill="none" stroke="#fff" strokeWidth="2"/>
       <circle r="4" fill="#feeb89"/>
      </g>
     </g>)}
   </g>
  </svg>
  <figcaption style={{paddingTop:5}}>{title}</figcaption>
 </figure>
}

export default function GlideStudy({s,t,save,fight}:Props){
 const [opened,open]=useState(false),[view,angle]=useState<View>('above')
 const [samples,record]=useState<Moment[]>([]),[moment,watch]=useState<Moment>()
 const [quiz,setQuiz]=useState<Moment>(),[result,say]=useState<'wrong'|'failed'|'ok'>()
 const panel=useRef<HTMLDivElement>(null)
 const known=s.seen.includes('glidlet')
 if(!bio.atGlideStudy(s))return null
 const title=t('風をつかむ前あし','Forefeet on the wind')
 function reset(){
  record([]);watch(undefined);setQuiz(undefined);say(undefined);angle('above')
  panel.current?.focus()
 }
 function choose(choice:Choice){
  if(!quiz||samples.length!==2)return
  if(choice!==(quiz==='glide'?'grip':'reach')){say('wrong');return}
  if(quiz==='glide'){say(undefined);setQuiz('land');panel.current?.focus();return}
  if(!known&&!save(d=>bio.markGlideStudy(d,samples,['grip',choice]))){say('failed');return}
  say('ok');setQuiz(undefined);panel.current?.focus()
 }
 return <section aria-label={title} style={{display:'grid',gap:8}}>
  <button data-glide-open="" aria-expanded={opened} onClick={()=>open(!opened)}>{title} · {t('任意調査','Optional')}{known?' ✓':''}</button>
  {opened&&<div ref={panel} tabIndex={-1} className="gm-note" style={{display:'grid',gap:9}}>
   {quiz?<div role="status">{t('となりの崖で予想','Predict at the next cliff')} · {quiz==='glide'?'1':'2'} / 2</div>:
    <strong>{t('２つの場面で、白い丸の前あしを見比べよう。','Compare the circled forefeet in two moments.')}</strong>}
   {!quiz&&<>
    <div style={row}>{stages.map(p=><button key={p} data-glide-sample={p} aria-pressed={moment===p}
     onClick={()=>{watch(p);if(!samples.includes(p))record([...samples,p])}}>{samples.includes(p)?'✓ ':''}{label(p,t)}</button>)}</div>
    <div style={row}>{(['above','side'] as const).map(v=><button key={v} data-glide-view={v} aria-pressed={view===v}
     onClick={()=>angle(v)}>{view===v?'● ':''}{v==='above'?t('上から','Above'):t('横から','Side')}</button>)}</div>
   </>}
   {quiz?<GlideFrame phase={quiz} view="side" question t={t}/>:moment&&<GlideFrame phase={moment} view={view} question={false} t={t}/>}
   {quiz?<div style={row}>{(['grip','reach'] as const).map(c=><button key={c} data-glide-answer={c} onClick={()=>choose(c)}>
    {c==='grip'?t('膜のふちを持つ','Hold the edge'):t('木へのばす','Reach for tree')}</button>)}</div>:
    samples.length===2&&result!=='ok'&&<button className="gm-cta" data-glide-quiz="" onClick={()=>{setQuiz('glide');panel.current?.focus()}}>{t('となりの崖で試す','Try the next cliff')}</button>}
   <div role="status">
    {result==='wrong'&&quiz?<><strong>{t('お手本と比べてもう一度。','Compare and retry.')}</strong>
     <GlideFrame phase={quiz} view="above" question={false} t={t}/></>:
     result==='failed'?t('記録できなかったよ。保存先の空きを確認して再挑戦しよう。','Could not save. Check storage and try again.'):
     result==='ok'?t('発見！ マクヒラは前あしを使い分けていた。','Found Glidlet! Its forefeet change jobs.'):
     quiz?t('？の前あしはどうする？','What do the hidden forefeet do?'):t('観察 ','Observed ')+samples.length+' / 2'}
   </div>
   {known&&!quiz&&<>
    <p>{t('実際の研究：トビトカゲの一種は、ろっ骨で広げた膜に前あしをつけて滑空し、着地の直前に前へ出します。マクヒラとその技は創作です。','In nature, one species of flying lizard holds its rib-supported membrane while gliding, then reaches forward just before contact. Glidlet and its moves are fictional.')}</p>
    <button data-glide-fight="" className="gm-cta" onClick={()=>fight('glidlet')}>{t('マクヒラとバトル · 捕獲網も使える','Battle Glidlet · net available')}</button>
   </>}
   {samples.length>0&&<button data-glide-retry="" onClick={reset}>{t('観察をやり直す','Replay observations')}</button>}
  </div>}
 </section>
}
