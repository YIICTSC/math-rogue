import React,{useEffect,useRef,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import CaptainStage from './CaptainStage'

type Tr=(ja:string,en:string)=>string
type Common={t:Tr;low:boolean;field:()=>void}
type Phase='meet'|'vs'|'summon'

// A curved freshwater tank behind the captain. The two banks leave
// the actor and her reaction animation readable at narrow aspect ratios.
function Aquarium(){
 return <svg aria-hidden="true" className="gm-reef" viewBox="0 0 400 350" preserveAspectRatio="none">
  <g fill="#bdffff" opacity=".16">
   <path d="M12 6L80 8 227 340 174 340Z M90 14L101 15 248 342 230 342Z M282 18L323 6 207 340 187 340Z"/>
  </g>
  <path d="M-2 12Q200 44 402 12M-2 297Q200 271 402 297" stroke="#84e8fc" opacity=".65" strokeWidth="6" fill="none"/>
  <path d="M0 278Q200 249 400 278V350H0Z" fill="#17536b"/>
  <path d="M0 302Q200 272 400 302V350H0Z" fill="#30849b"/>
  <ellipse cx="200" cy="319" rx="159" ry="23" fill="#2c7088" stroke="#8ac7d5" strokeWidth="2"/>
  {[false,true].map((right,k)=><g key={k} transform={right?'translate(400 0) scale(-1 1)':undefined}>
   <path d="M0 276V142Q27 182 23 231Q19 173 59 151Q48 174 47 207Q43 231 31 256Q48 215 83 214Q60 242 45 273Z" fill={right?'#217c80':'#176476'}/>
   <path d="M0 278V204Q19 228 20 250Q14 222 38 190Q38 234 22 270Q38 246 67 249L44 275Z" fill={right?'#42c0ad':'#5bb6b4'}/>
   <g fill="none" stroke="#c4ffff" strokeWidth="1.8" opacity=".65">
    <circle cx={right?27:44} cy={right?82:126} r="7"/><circle cx="22" cy="108" r="4"/><circle cx="48" cy="64" r="3"/><circle cx="61" cy="97" r="2"/>
   </g>
  </g>)}
 </svg>
}

// The captain has a single scene. Never keep an additional WebGL viewport
// alive under the duel, and never grant anything from an animation callback.
export function MeetNagi({t,low,field,s,start,edit}:{s:bio.Save;start:()=>void;edit:()=>void}&Common){
 const [mode,phase]=useState<Phase>('meet')
 const [portrait,show]=useState(false)
 const done=useRef(false)
 const locked=!bio.canDuel(s,'waterCaptain'),again=s.wins.includes('waterCaptain')
 const enter=()=>{
  if(done.current||locked)return
  done.current=true;start()
 }
 const open=()=>{
  show(false)
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)enter()
  else phase('vs')
 }
 useEffect(()=>{
  if(mode==='meet')return
  const timer=window.setTimeout(()=>{
   if(done.current)return
   if(mode==='vs')phase('summon')
   else enter()
  },low?620:mode==='vs'?1100:1350)
  return ()=>window.clearTimeout(timer)
 },[mode,low])
 const leave=()=>{done.current=true;field()}
 const greeting=!s.gates?t('ふたつの水そうを見て。水門を開いたら、部員と勝負よ。','Try the sluice gates, then challenge my club member.'):
   locked?t('水の音が変わったね。先に水鏡部員と勝負しておいで。','Hear that change? Face our club member first.'):
   again?t('また来てくれたのね。今度は最初から鐘を鳴らすわ。','Welcome back. This time I’ll sound the bell first.'):
   t('この一滴にも、小さな波がある。あなたなら、次の波を読める？','Even a drop has ripples. Can you read the next one?')
 return <section className="gm-page gm-tank" data-mikagami={mode}>
  <header className="gm-strip"><button onClick={leave}>{t('‹ 戻る','‹ Back')}</button><strong>{t('水鏡学園生物部','Mikagami Biology Club')}</strong><small>{again?t('再戦','Rematch'):t('認定戦','Qualifier')}</small></header>
  <div className="gm-pool">
   <div className="gm-nagi"><Aquarium/><CaptainStage mode={mode} lowPower={low}/>
    {!low&&mode==='meet'&&<>
     {portrait&&<img className="gm-nagi-art" alt={t('汐見 凪とミナモベルの肖像','Nagi Shiomi and Chime')} src={assetUrl('sprites/gakuro-monsters/mikagami.webp')}/>}
     <button className="gm-look" aria-pressed={portrait} onClick={()=>show(!portrait)}>{portrait?t('戻す','Close'):t('原画','Art')}</button>
    </>}
   </div>
   <div className="gm-tank-note" aria-live="polite">
    <small>{t('水生生物・魚類研究','Aquatic life & fish')}</small>
    <h2>{t('部長　汐見 凪','Captain Nagi Shiomi')}</h2>
    {mode==='meet'?<>
     <p>{greeting}</p>
     {!locked&&<div className="gm-tactic">{again?t('水鏡の鐘 · 回復＋防御＋反撃６。まずは予告のダメージを守ろう。','Mirror Bell heals, shields and sets Counter 6. Block the forecast hit first.'):t('水鏡の構え · 反撃４。↩ が出たら、防御を４以上にしてから攻撃しよう。','Mirror stance: Counter 4. When ↩ appears, build 4 guard before attacking.')}</div>}
     <div className="gm-actions">
      {!locked&&<button onClick={edit}>{t('先頭のデッキ編集','Edit lead deck')}</button>}
      <button className="gm-cta" disabled={locked} onClick={open}>{t('交流戦を始める','Start duel')}</button>
     </div>
    </>:<>
     <strong className="gm-splash">{mode==='vs'?'VS '+bio.name(s.roster[s.squad[0]].id):t('ミナモベル！','Chime!')}</strong>
     <p>{mode==='vs'?t('この一滴から、波紋を広げよう。','One drop. A thousand ripples.'):again?t('今よ。水面に鐘を響かせて！','Ring out across the water!'):t('水面よ、鏡になって！','Let the water be our mirror!')}</p>
     <button onClick={enter}>{t('スキップ','Skip')}</button>
    </>}
   </div>
  </div>
 </section>
}

export function NagiResult({b,t,low,field,retry}:{b:bio.Battle;retry:()=>void}&Common){
 const match=b.mikagami!,win=b.outcome==='victory'
 const mode=win?'win':'lose'
 const verdict=win?(match.rematch?t('再戦に勝利！','Rematch won!'):t('水鏡の研究認定証を獲得！','Mikagami certificate!')):t('ひと休みしよう','Take a break')
 const clue=match.returned?t('反撃が来るのは、構えた後の最初の攻撃だけ。↩ の数だけ守りを先に。','Only your first hit triggers a stance. Guard the ↩ amount first.'):
   match.blocked?t('反撃を防いだね。あの静かな一手、私もまねしてみたいな。','You blocked my counter. I’ll remember that calm move.'):
   match.cleared?t('状態の変化を消したよ。浄化の後をねらってみて。','Chime cleansed a condition. Try after the cleanse.'):
   win?t('私の波より速かったね。次は、初めから鐘を鳴らすわ。','You beat my wave. Next time I’ll open with the bell.'):
   t('鐘が鳴る前に、予告を見て守りを重ねよう。','Watch the forecast. Build guard before the bell.')
 return <section className="gm-page gm-tank" data-mikagami={mode}>
  <div className="gm-pool">
   <div className="gm-nagi"><Aquarium/><CaptainStage mode={mode} lowPower={low}/></div>
   <div className="gm-tank-note" role="status">
    <small>{t('水鏡部長 · 汐見 凪','Mikagami · Nagi Shiomi')}</small>
    <h2>{verdict}</h2>
    <p>{clue}</p>
    <div className="gm-tactic">{t('反撃を防いだ量 ','Counter blocked ')+match.blocked+t(' · 受けた量 ',' · taken ')+match.returned}<br/>{t('ミナモベルの回復 ','Chime restored ')+match.restored+' HP'}</div>
    {win&&<strong>{t('研究費＋30 · 経験値＋15 · 絆＋１','Funds +30 · XP +15 · Bond +1')}</strong>}
    <div className="gm-actions"><button onClick={retry}>{win?t('再戦する','Rematch'):t('もう一度挑戦','Try again')}</button><button className="gm-cta" onClick={field}>{t('フィールドへ','Back to field')}</button></div>
   </div>
  </div>
 </section>
}

// Call out the current stance, not just the upcoming one. A counter
// already set is consumed by the very next damaging hit or the turn tick.
export function nagiTip(b:bio.Battle,t:Tr){
 if(b.foe.counter)return bio.ally(b).guard>=b.foe.counter?t('反撃に備えた','Guard ready'):t('先に防御','Guard first')+b.foe.counter
 const m=bio.intent(b)
 if(m.counter)return t('次に反撃','Next ↩')+m.counter
 if(m.cleanse)return t('次は浄化','Cleanse')
 if(b.foe.hp*4<=b.foe.max)return t('凪「まだよ！」','Not yet!')
 return t('凪「波を読んで」','Read the wave')
}
