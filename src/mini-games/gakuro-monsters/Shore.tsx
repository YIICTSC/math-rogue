import React,{useEffect,useState} from 'react'
import * as bio from './biology'
import {assetUrl} from '../../utils/assetPaths'
import Stage from './MonstersStage3D'

type Tr=(ja:string,en:string)=>string
type Props={s:bio.Save;t:Tr;english:boolean;low:boolean;update:(fn:(s:bio.Save)=>void)=>void;fight:()=>void;meet:(i:number)=>void;show:(i:number)=>void;guide:()=>void}
const steps=['L','U','W','D','R'] as const
const keys:Record<string,bio.ShoreAction>={ArrowLeft:'L',ArrowRight:'R',ArrowDown:'D',ArrowUp:'U',' ':'W'}
const image='sprites/gakuro-monsters/shore.webp'
const branches=['pincer','bulwark'] as const
const coord=(i:number,t:Tr)=>Math.floor(i/5+1)+t('行',' row ')+(i%5+1)+t('列',' col')
const title=(t:Tr)=>t('潮時計の観察者','Tidewatcher')

export default function Shore(props:Props){
 const {s,t,update,guide,meet,low,english,show}=props
 const [form,pick]=useState<null|bio.Id>(null)
 const team=bio.specimens(s),i=team.at(-1)??-1,crab=s.roster[i]
 const branch=crab?.id==='crab'
 if(!s.shore)return <div className="gm-body">
  <img className="gm-ridge" src={assetUrl(image)} alt={t('砂浜の割れた貝、潮だまりのカニと波をさえぎる甲羅','A cracked shell, a tide pool crab and a shield deflecting waves')}/>
  <div className="gm-note"><h2>{t('未知の秘境 · 月の甲羅','Hidden shores · A moonlit shell')}</h2>
  <p>{t('干潮の貝と満潮の盾を観察し、ナミコガニの進化の秘密を探ろう。','Study shells at low tide and shields at high tide to discover two forms.')}</p>
  <p>{t('移動か「待つ」で潮が変わるよ。沈む足場には進めないよ。','Move or Wait to change the tide. Flooded destinations are blocked.')}</p>
  <button className="gm-cta" onClick={()=>update(d=>bio.returnCoast(d))}>{t('調査を始める','Explore')}</button></div></div>
 if(branch&&form){
  const selected=bio.isBranch(form)?form:null
  const reco=bio.recommendedBranch(crab)
  return <div className="gm-body">
   <div className="gm-view"><Stage coast mode="partner" english={english} lowPower={low} name={bio.name(form)} monsterId={form}/></div>
   <div className="gm-note"><b>{t('潮石 ×1 · どちらの姿にする？','Tide stone ×1 · Choose a form')}</b>
   <div className="gm-signs">{branches.map(k=><button key={k} aria-pressed={form===k} disabled={s.caught.includes(k)} onClick={()=>pick(k)}>{bio.name(k)}{s.caught.includes(k)?' ✓':''}</button>)}</div>
   {selected?<><p>{bio.species[selected][2]}</p>
    <p>{selected==='pincer'?t('貝割りで弱らせ、連続攻撃で月の連刃を強化。','Weaken with Shellsplit, then chain attacks to power Moon Blades.'):t('波よけで反撃。守りを積んで大がさ返し。','Counter with Breakwater. Bank guard to fuel Shield Bash.')}</p>
    <small>{t('技ときずなは引き継ぎます。進化後は戻せません。','Keeps moves and bond. Evolution is final.')}</small>
    <button className="gm-cta" onClick={()=>{let ok=false;update(d=>{ok=bio.molt(d,i,selected)});if(ok)show(i)}}>{t('この姿に進化','Evolve now')}</button></>:<p>{team.length===1?t('今のデッキにおすすめ：','For your deck: ')+bio.name(reco):t('１匹目とちがう形に進化しよう。','Choose the other form to complete this family.')}</p>}
   <button onClick={()=>pick(null)}>{t('取消','Cancel')}</button></div></div>
 }
 if(branch||bio.shoreComplete(s)){
  const done=bio.shoreComplete(s)
  return <div className="gm-body">
   <div className="gm-view"><Stage coast mode="partner" english={english} lowPower={low} name={bio.name(crab.id)} monsterId={crab.id}/></div>
   <div className="gm-note"><b>{t('干潟の図鑑 ','Flats guide ')+(done?'3':team.length)+'/3'}</b>
    {done?<><h2>{'✦ '+title(t)}</h2><p>{t('貝を割る鋏、波を防ぐ盾。２つの姿を図鑑に記録した！','Two forms recorded: a shell-crushing claw and a wave-breaking shield.')}</p>
     <button onClick={guide}>{t('干潟の図鑑を見る','See field guide')}</button></>:<>
     <p>{t('保護したナミコガニに潮石を１つ使えるよ。先にデッキを変えても大丈夫。','This crab has a tide stone. You can edit the deck first.')}</p>
     <button className="gm-cta" onClick={()=>pick('crab')}>{t('分岐進化','Branch evolution')}</button></>}
    {team.map(j=><button key={j} onClick={()=>meet(j)}>{bio.name(s.roster[j].id)+' · '+(s.squad.includes(j)?t('手持ち','Team'):t('保護センター','Reserve'))}</button>)}
   </div></div>
 }
 return <Walk {...props}/>
}

function Walk({s,t,update,fight}:Props){
 const q=s.shore!,first=bio.specimens(s)[0],repeat=first!==undefined
 const tides=[t('干潮','Low'),t('満ち潮','Rising'),t('満潮','High'),t('引き潮','Falling')]
 const labels={U:t('上','Up'),D:t('下','Down'),L:t('左','Left'),R:t('右','Right'),W:t('待つ','Wait')}
 const next=(q.phase+1)%4,center=q.pos===12&&q.notes===3
 const watch=q.pos===0&&q.phase===0&&!(q.notes&1)||q.pos===4&&q.phase===2&&!(q.notes&2)
 function go(a:bio.ShoreAction){update(d=>{bio.stepCoast(d,a)})}
 useEffect(()=>{
  function key(e:KeyboardEvent){
   const step=keys[e.key]
   if(!step||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
   e.preventDefault()
   if(!e.repeat)go(step)
  }
  // Space means wait even after touching a direction. Cancel its matching
  // button activation on keyup; Enter still activates the focused control.
  function up(e:KeyboardEvent){
   if(e.key===' '&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing)e.preventDefault()
  }
  window.addEventListener('keydown',key)
  window.addEventListener('keyup',up)
  return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',up)}
 })
 const cue=q.notes===3?t('中央の潮だまりへ（３行３列）','Reach the pool: row 3, col 3'):
  q.pos===0&&!(q.notes&1)?t('干潮まで「待つ」','Wait for low tide'):
  q.pos===4&&!(q.notes&2)?t('満潮まで「待つ」','Wait for high tide'):t('●は自分。×は次の潮で通れないよ。','● is you. × blocks your next move.')
 return <div className="gm-coast">
  <div className="gm-coast-board" aria-hidden="true">
   {Array.from(bio.coastMap,(cell,i)=>{
    const dry=bio.coastOpen(i,q.phase),safe=bio.coastOpen(i,next)
    const mark=cell==='B'?'⚑':cell==='#'?'▲':cell==='r'?'◌':cell==='s'?'·':''
    return <div key={i} className={cell==='#'?'rock':dry?'sand':'wave'} data-here={q.pos===i}>
     {q.pos===i?<b>●</b>:cell==='A'?<svg width="72%" viewBox="0 0 64 48"><path d="M16 19L5 12l7-6m36 13 11-7-7-6M24 28 7 36m33-8 17 8M24 34 12 44m28-10 12 10" stroke="#c67c32" strokeWidth="5"/><ellipse cx="32" cy="24" rx="21" ry="16" fill="#244285"/><path d="M21 21Q31 10 43 21" stroke="white" fill="none" strokeWidth="3"/><circle cx="32" cy="23" r="4" fill="#69dfff"/><circle cx="21" cy="26" r="3" fill="white"/><circle cx="43" cy="26" r="3" fill="white"/></svg>:<span>{cell==='H'?t('盾','B'):cell==='L'?t('貝','A'):mark}</span>}
     {!safe&&cell!=='#'&&<small>×</small>}</div>
   })}
  </div>
  <div className="gm-note">
   <strong aria-live="polite">{tides[q.phase]+' → '+tides[next]+' · '+coord(q.pos,t)}</strong>
   <div className="gm-coast-log">
    <p>{q.notes&1?t('✓ 貝を割る鋏','✓ Shell crusher'):t('左上：干潮に貝を観察','A · Top left, low tide')}</p>
    <p>{q.notes&2?t('✓ 波を防ぐ盾','✓ Wave shield'):t('右上：満潮に盾を観察','B · Top right, high tide')}</p>
   </div>
   {!center&&<small role="status">{watch?t('じっと観察しよう！','Watch now!'):cue}</small>}
   <div className="gm-coast-keys">{steps.map(a=>{
    const dest=bio.shoreStep(q,a)
    return <button key={a} aria-label={labels[a]} aria-description={dest===q?t('次の潮では進めない','Blocked on next tide'):coord(dest.pos,t)} disabled={q===dest} onClick={()=>go(a)}>{a==='W'?labels.W:{U:'↑',D:'↓',L:'←',R:'→'}[a]}</button>
   })}</div>
   {center?<>{repeat&&s.squad[0]!==first?<><small>{bio.name(s.roster[first].id)+t('を先頭にしよう。',' must lead.')}</small>
     <button onClick={()=>update(d=>{d.squad=[first,...d.squad.filter(n=>n!==first)].slice(0,6)})}>{s.squad.length===6&&!s.squad.includes(first)?t('6番目と交代し先頭へ','Replace #6 and lead'):t('先頭へ','Lead')}</button></>:
    <><small>{repeat?t('最初に「','Play ')+bio.catalog(s.roster[first])[4].name+t('」を使って勝とう。交代もOK！',' then win. You may swap!'):t('反撃に注意。勝てば仲間になるよ。','Watch for counters. Win to rescue.')}</small>
     <button className="gm-cta" onClick={fight}>{t('保護に挑戦','Rescue battle')}</button></>}
   </>:<button className="gm-cta" disabled={!watch} onClick={()=>update(d=>{bio.studyCoast(d)})}>{t('観察する','Observe')}</button>}
   {!center&&<button onClick={()=>update(d=>{bio.returnCoast(d)})}>{t('記録を残して入口へ','Return to flag · keep notes')}</button>}
  </div>
 </div>
}

export function ShoreResult({s,b,t,back,low,english}:{s:bio.Save;b:bio.Battle;t:Tr;back:()=>void;low:boolean;english:boolean}){
 const team=bio.specimens(s),ok=team.length>b.shore!.round
 return <div className="gm-note">
 <h2>{ok?t('ナミコガニを保護！','Crab rescued!'):t('もう一度挑戦できるよ','You can try again')}</h2>
 {ok?<><div className="gm-view"><Stage coast english={english} mode="capture" action="capture" lowPower={low} monsterId="crab" name={bio.name('crab')}/></div>
 <p>{s.squad.includes(team.at(-1)!)?t('手持ちに加わったよ。','Joined your team.'):t('手持ちがいっぱい。保護センターにいるよ。','Your team is full. Check the reserve.')}{t(' 潮石を１つ発見！',' One tide stone found!')}</p></>:
 <p>{b.outcome==='victory'?t('進化した仲間の専用技を１回使ってから勝とう。','Play a branch move before you win.'):t('波よけの反撃に注意して、先に守りを固めよう。','Guard before attacking a counter.')}</p>}
 <button className="gm-cta" onClick={back}>{t('干潟に戻る','Return to flats')}</button></div>
}