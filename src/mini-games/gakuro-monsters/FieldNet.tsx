import React,{useEffect,useRef,useState} from 'react'
import * as bio from './biology'
import type {Save,NetKind,NetId,Battle} from './biology'
import FieldNetStage from './FieldNetStage'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;id:NetId;t:Tr;low:boolean;close:()=>void;accept:(result:Battle)=>boolean;reveal:()=>void;result:()=>void}
const nets=['basic','bug','water'] as const

// The animal only changes position on a deliberate step or wait. A swing is
// resolved once, before animation. The clock below reveals, never awards.
export default function FieldNet({s,id,t,low,close,accept,reveal,result}:Props){
 const [steps,move]=useState(0),[tick,watch]=useState(0),[aim,point]=useState(0)
 const [net,equip]=useState<NetKind>('basic')
 const [shot,resolve]=useState<'catch'|'dodge'|null>(null),[playing,play]=useState(false)
 const latch=useRef(false)
 const frame=bio.sweepFrame(id,steps,tick,aim)
 const next=bio.sweepFrame(id,steps,(tick+1)%4,aim)
 const phase=playing?'swing':shot||'watch'
 const planes=[t('低め','Low'),t('中ほど','Mid'),t('高め','High')]
 const names={basic:t('基本網','Basic'),bug:t('昆虫網','Bug'),water:t('水生網','Water')}
 const rates=nets.map(k=>bio.sweepRate(s,id,k))
 const now=frame.range+t('歩',' steps')+' / '+planes[frame.height]
 const target=frame.reach+t('歩',' steps')+' / '+planes[aim]
 const mood=id==='silk'?frame.height?t('糸をのぼる','Climbing'):t('葉で休む','Resting'):
  id==='glint'?frame.range===next.range?t('光る','Glowing'):t('空を旋回','Circling'):
  frame.height?t('浮かぶ','Rising'):t('水にもぐる','Dipping')
 const cue=frame.matched?t('◎ 今なら網が届くよ。','◎ In reach!'):frame.range>frame.reach?
  t('遠いね。静かに近づこう。','Too far. Step closer.'):frame.range<frame.reach?
  t('近すぎるよ。一歩下がろう。','Too close. Step back.'):t('距離はぴったり。高さを合わせよう。','In range. Match the height.')
 React.useLayoutEffect(()=>{
  if(phase==='catch')reveal()
 },[phase,reveal])
 useEffect(()=>{
  if(!playing)return
  const timer=window.setTimeout(()=>play(false),700)
  return ()=>window.clearTimeout(timer)
 },[playing])
 function step(n:number){
  if(latch.current||steps+n<0||steps+n>2)return
  move(steps+n);watch((tick+1)%4)
 }
 function swing(){
  if(latch.current)return
  latch.current=true
  const b=bio.swingNet(s,id,steps,tick,aim,net)
  const caught=!!b&&b.outcome==='caught'&&accept(b)
  resolve(caught?'catch':'dodge')
  play(!low&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
 }
 function reset(){latch.current=false;resolve(null);move(0);point(0);watch(0)}
 const joined=shot==='catch'
 return <section className="gm-page gm-sweep" data-net-phase={phase} data-matched={frame.matched}>
  <header className="gm-strip"><button disabled={playing} onClick={joined?result:close}>{joined?t('次へ','Next'):t('‹ 戻る','‹ Back')}</button>
   <strong>{bio.name(id)}</strong><span>{mood+' · '+(tick+1)+'/4'}</span></header>
  <div className="gm-net-grid">
   <div className="gm-net-picture">
    <div className="gm-view"><FieldNetStage id={id} {...frame} net={net} lowPower={low} phase={phase}/></div>
    <div className="gm-net-info" role="status">
     <span>{t('相手 ','Target ')+now}</span><span>{t('網 ','Net ')+target}</span>
     <small style={{visibility:shot?'hidden':undefined}}>{t('待つと ','Wait → ')+next.range+t('歩',' steps')+' / '+planes[next.height]+t('　·　一歩でも１コマ進む',' · Steps also advance time')}</small>
    </div>
   </div>
   <div className="gm-net-tools">
    {shot?<><h2 role="status">{playing?t('網を振った！','Swing!'):joined?t('やった！ 仲間になった！','You made a friend!'):frame.matched?t('網から抜け出した！','It slipped free!'):t('網が届かなかった','Out of reach')}</h2>
     {!playing&&(joined?<><p>{s.squad.includes(s.roster.length-1)?t('手持ちに加わったよ。','Joined the team.'):t('保護センターにいるよ。','Now in the reserve.')}</p><button className="gm-cta" onClick={result}>{t('仲間を見る','Meet your friend')}</button></>:
      <><p>{frame.matched?t('距離と高さは合っていたよ。網の種類も比べてみてね。','Good aim. Compare the net types.'):cue}</p>
      <button className="gm-cta" onClick={reset}>{t('やり直す','Retry')}</button><small>{t('何度試しても網はなくならないよ。','Nets are reusable.')}</small></>)}
    </>:<>
     <div className="gm-net-row">{nets.map((k,i)=><button key={k} disabled={!rates[i]} aria-label={names[k]} aria-describedby={'gm-net-rate-'+k} aria-pressed={net===k} onClick={()=>equip(k)}>
      {names[k]}<small id={'gm-net-rate-'+k}>{rates[i]?rates[i]+'%':k==='bug'?t('虫を観察','Study bug'):t('水辺で観察','Study water')}</small></button>)}</div>
     <div className="gm-net-row">
      <button disabled={!steps} onClick={()=>step(-1)}>{t('一歩下がる','Back')}</button>
      <button onClick={()=>step(0)}>{t('待つ','Wait')}</button>
      <button disabled={steps>=2} onClick={()=>step(1)}>{t('静かに一歩','Step closer')}</button>
     </div>
     <div className="gm-net-row">{planes.map((label,n)=><button key={n} aria-pressed={aim===n} onClick={()=>point(n)}>{label}</button>)}</div>
     <p role="status">{cue}{bio.dielBoost(s)>0&&t(' · 研究＋5',' · Study +5')}</p>
     <button className="gm-cta" aria-label={t('網を振る','Swing')} aria-describedby="gm-net-odds" onClick={swing}>{t('網を振る','Swing')+' · '}<span id="gm-net-odds">{(frame.matched?bio.sweepRate(s,id,net):0)+'%'}</span></button>
    </>}
   </div>
  </div>
 </section>
}
