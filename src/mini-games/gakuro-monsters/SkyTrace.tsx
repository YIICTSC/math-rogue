import React,{useId,useState} from 'react'
import * as bio from './biology'

type Sky='band'|'masked'
type Tr=(ja:string,en:string)=>string
interface Props {
 s:bio.Save
 t:Tr
 save:(edit:(d:bio.Save)=>boolean)=>boolean
 fight:(id:'starroller')=>void
}
const skies:Sky[]=['band','masked']
// Same origin and eight 20-unit rolls. Only the heading changes (12² + 16² = 20²).
export function tracks(sky:Sky){
 const points=[[17,59]]
 for(const y of [1,1,-1,-1,-1,1,1,-1]){
  const [x,z]=points[points.length-1]
  points.push(sky==='band'?[x+20,z]:[x+12,z+y*16])
 }
 return points
}

export function Trail({sky,visible,t}:{sky:Sky;visible:boolean;t:Tr}){
 const id=useId(),band=sky==='band'
 const points=tracks(sky),[x,y]=points[points.length-1]
 const label=band?t('星の帯が見える','Star band visible'):t('空をかくす','Sky covered')
 const note=!visible?t('未観察','Unseen'):band?t('まっすぐ進んだ','Straight trail'):t('何度も曲がった','Several turns')
 return <div style={{background:'#0e213e',borderRadius:13,padding:'6px 8px',color:'white',minWidth:0}}>
  <strong>{label}</strong>
  <svg viewBox="0 0 200 102" role="img" aria-label={label+' · '+note} style={{display:'block',width:'100%',maxHeight:145}}>
   <defs>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
     <stop stopColor="#4c4677"/><stop offset="1" stopColor="#1e3650"/>
    </linearGradient>
   </defs>
   <rect width="200" height="102" rx="9" fill={band?'#12183f':'#303748'}/>
   {band?<g transform="rotate(-4 100 10)">
    <path d="M0 12Q100 3 200 11" fill="none" stroke="#a593ff" strokeWidth="11" opacity=".48"/>
    {Array.from({length:65},(_,i)=><circle key={i} cx={3*i+2} cy={5+((i*19)%9)} r={i%4?.6:1.1} fill="#fffbe1"/>)}
   </g>:<path d="M0 10Q50 2 100 10T200 10" stroke="#515a70" strokeWidth="13" fill="none"/>}
   <rect y="19" width="200" height="83" rx="7" fill={'url(#'+id+')'}/>
   {[0,1,2,3,4].map(n=><path key={n} d={'M'+(17+40*n)+' 24v72'} stroke="#ffffff38" strokeDasharray="2 4"/>)}
   <circle cx="17" cy="59" r="5" fill="#122139" stroke="white" strokeWidth="2"/>
   {visible&&<>
    <polyline data-sky-track={sky} points={points.map(p=>p.join(',')).join(' ')} strokeWidth="3" fill="none" stroke="#ffe581" strokeLinejoin="round"/>
    {points.slice(1,-1).map(([cx,cy],i)=><circle key={i} cx={cx} cy={cy} r="2.5" fill="#fff"/>)}
    <circle cx={x} cy={y} r="8" stroke="#efffd5" strokeWidth="1.6" fill="#54bc8e"/>
    <path d={'M'+(x-4)+' '+(y+2)+'q4 -7 8 -5q-2 6 -8 5'} fill="#204f50"/>
   </>}
  </svg>
  <span>{note}</span>
 </div>
}

export default function SkyTrace({s,t,save,fight}:Props){
 const [open,setOpen]=useState(false),[samples,setSamples]=useState<Sky[]>([])
 const [result,setResult]=useState<'retry'|'failed'|'ok'>()
 const known=s.seen.includes('starroller')
 if(!bio.atSkyTrace(s))return null
 function reset(){setSamples([]);setResult(undefined)}
 function answer(sky:Sky){
  if(samples.length!==2)return
  if(sky!=='band'){setResult('retry');return}
  setResult(known||save(d=>bio.markSkyTrace(d,samples,sky))?'ok':'failed')
 }
 const label=(sky:Sky)=>sky==='band'?t('星の帯が見える','Star band visible'):t('空をかくす','Sky covered')
 const group:React.CSSProperties={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,176px),1fr))',gap:8}
 const title=t('星空の道しるべ','Stars to steer by')
 return <section aria-label={title} style={{display:'grid',gap:8}}>
  <button data-sky-open="" aria-expanded={open} onClick={()=>setOpen(!open)}>{title} · {t('任意調査','Optional')}{known?' ✓':''}</button>
  {open&&<div className="gm-note" style={{display:'grid',gap:9}}>
   <strong>{t('こけ玉を運ぶ小さな影。どちらの空で、まっすぐ進むかな？','A little shadow rolls a moss ball. Which sky helps it go straight?')}</strong>
   <div>{t('空を２通りに変えて調べよう。同じ地面で、同じ場所から、同じきょりを８歩で進むよ。','Try both skies. Same ground, starting point and distance: eight equal steps.')}</div>
   <div style={group}>{skies.map(sky=><div key={sky} style={{display:'grid',gap:5}}>
    <Trail sky={sky} visible={samples.includes(sky)} t={t}/>
    <button data-sky-sample={sky} disabled={samples.includes(sky)} onClick={()=>setSamples(old=>old.includes(sky)?old:[...old,sky])}>
     {samples.includes(sky)?'✓ ':t('観察 · ','Watch · ')}{label(sky)}
    </button>
   </div>)}</div>
   {samples.length===2&&result!=='ok'&&<>
    <strong>{t('まっすぐな足あとが残ったのは？','Which left the straight trail?')}</strong>
    <div style={group}>{skies.map(sky=><button key={sky} data-sky-answer={sky} onClick={()=>answer(sky)}>{label(sky)}</button>)}</div>
   </>}
   <div role="status">
    {result==='failed'?t('記録できなかったよ。保存先の空きを確認して、もう一度答えよう。','Could not save. Check storage and answer again.'):
     result==='retry'?t('白い丸から、こけ玉までを指でたどってみよう。曲がらなかったのはどっち？','Trace each trail from the white ring. Which one never turned?'):
     result==='ok'?t('発見！ ホシコロは星の帯を目印に、こけ玉をまっすぐ運んだよ。','Found Starroller! It used the band of light to roll moss straight.'):
     t('観察した空 ','Skies observed ')+samples.length+' / 2'}
   </div>
   {known&&<>
    <p>{t('現実の研究：アフリカの一部のフンコロガシは、天の川の光の帯を方角の手がかりにします。こけ玉とこの足あとはゲームの例です。','In nature, some African dung beetles can steer by the bright band of the Milky Way. The moss ball and these tracks are fictional examples.')}</p>
    <button className="gm-cta" data-sky-fight="" onClick={()=>fight('starroller')}>{t('ホシコロとバトル · 捕獲網も使える','Battle Starroller · net available')}</button>
   </>}
   {samples.length>0&&<button data-sky-retry="" onClick={reset}>{t('観察をやり直す','Repeat observations')}</button>}
  </div>}
 </section>
}
