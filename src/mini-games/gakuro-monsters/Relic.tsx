import React,{useEffect,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save,RelicAction} from './biology'
type Tr=(ja:string,en:string)=>string
const lanes=[['stone','□','石','Stone','石を押す','Push'],['freeze','▽','水','Water','凍らせる','Freeze'],['star','◇','星','Star','門を開く','Open']] as const
const flows={fast:['急流','Fast','≫'],slow:['緩流','Slow','﹏'],dry:['水なし','Dry','–']} as const
export default function Relic({s,t,submit}:{s:Save;t:Tr;submit?:(path:RelicAction[])=>void}){
 const [started,start]=useState(false)
 const [path,setPath]=useState<RelicAction[]>([])
 const [note,say]=useState('')
 const available=bio.dragonNotes(s)
 const board=path.reduce(bio.restoreRelic,bio.newRelic())
 const playing=started&&!!submit&&!s.relic
 const full=path.length>=128
 const row=bio.relicFlows[board.turn]
 function step(action:RelicAction){
  if(full||!playing||!submit)return
  const next=bio.restoreRelic(board,action)
  if(next===board){
   say(action==='stone'?t('石の道に水があるよ。水門で水をよけよう。','Keep the stone path dry.'):
    action==='freeze'?t('浅くてゆるやかな流れなら、氷の橋を作れるよ。','Freeze a slow stream to make a bridge.'):
    row[2]!=='fast'?t('星の水車は急流で回るよ。','The star wheel needs fast water.'):
    t('石を押して氷の橋を架けると、門に手が届くよ。','Move the stone and freeze the bridge to reach the gate.'))
   return
  }
  const route=[...path,action]
  if(next.star){submit(route);return}
  say(action==='turn'&&(board.stone||board.freeze)?t('水門が動いて岩と氷が元に戻ったよ。','The changed flow reset the rock and ice.'): '')
  setPath(route)
 }
 if(!playing)return <section className="gm-survey gm-mine">
  <img src={assetUrl('sprites/gakuro-monsters/dragon-relic.webp')} alt={t('アンモナイトの渦をもつイワコロネと、星の門をのぞく小竜。','A fossil armadillo and a dragon at the star gate.')}/>
  <div><h2>{t('天空の水門','Sky sluice')}</h2>
   <p>{s.relic?t('水車が回り、星の門が開いた！ 竜星総合学園の交流戦に挑もう。','The wheel turns! Enter the Ryusei club challenge.'):
    !available?t('イワコロネとソラキバを観察しよう。','Observe Scale and Fang.'):
    t('水鏡の水門、岩峰の岩運び、白銀の氷の橋、星詠みの古代文字。４つの研究をひとつにしよう！','Combine your fieldwork: flow, rocks, ice bridges and ancient glyphs.')}</p>
   {!s.relic&&<p>{s.observed.includes('scale')?'✓ ':'○ '}{bio.name('scale')} · {s.observed.includes('fang')?'✓ ':'○ '}{bio.name('fang')}</p>}
   {s.relic&&<p>{t('進化したリュウセイリュウは魔力２で共鳴覚醒。予告が炎のときは水の仲間や防御でしのごう。','A mature Wyrm awakens at 2 mana. Switch to Water or defend against its Fire breath.')}</p>}
   {submit&&!s.relic&&<button className="gm-cta" disabled={!available} onClick={()=>start(true)}>{t('遺跡を調べる','Inspect the ruins')}</button>}
  </div>
 </section>
 const hint=full?t('１手戻るか、やり直そう。','Undo or restart.'):note||(board.stone&&board.freeze?t('二つの道がつながった！ 星の門へ。','Both paths are ready! Reach the star gate.'):
  t('岩は水のない道へ。緩流に氷の橋、急流に水車。','Dry rock path, slow ice crossing, fast wheel.'))
 return <section className="gm-aqueduct">
  <button className="gm-cta" disabled={full} data-relic="turn" onClick={()=>step('turn')}>{t('水門を回す','Turn sluice')} · {board.turn+1}/3</button>
  <div className="gm-channels">
  {lanes.map(([key,glyph,word,label,ja,en],i)=>{
   const [jp,us,mark]=flows[row[i]]
   return <div key={key} data-flow={row[i]}>
    <strong>{glyph} {t(word,label)}</strong>
    <span aria-hidden="true">{board[key]?(i===0?'◉':'❄'):i===2&&row[i]==='fast'?'⚙':mark}</span>
    <b>{t(jp,us)}</b>
    <button disabled={full||board[key]} data-relic={key} onClick={()=>step(key)}>{board[key]?'✓ ':''}{t(ja,en)}</button>
   </div>
  })}
  </div>
  <div role="status">{hint}</div>
  <small>{t('水門を回すと岩・氷は元に戻るよ。','Turning the sluice resets both paths.')}</small>
  <div className="gm-actions">
   <button disabled={!path.length} onClick={()=>{setPath(path.slice(0,-1));say('')}}>{t('１手戻る','Undo')}</button>
   <button onClick={()=>{setPath([]);say('')}}>{t('やり直す','Reset')}</button>
  </div>
 </section>
}

// A battle-only cut-in. The next intent remains visible and the player can
// immediately dismiss it or act; the artwork is not requested at game start.
export function Resonance({t,enemy}:{t:Tr;enemy:boolean}){
 const [show,visible]=useState(true)
 useEffect(()=>{
  const time=window.matchMedia('(prefers-reduced-motion: reduce)').matches?1250:2750
  const timer=window.setTimeout(()=>visible(false),time)
  return ()=>window.clearTimeout(timer)
 },[])
 return show?<button type="button" className="gm-resonance" onClick={()=>visible(false)}>
  <img src={assetUrl('sprites/gakuro-monsters/dragon-awake.webp')} alt=""/>
  <b>{enemy?t('相手の共鳴覚醒！ 炎のブレスに注意','Rival awakened! Guard against Fire'):t('共鳴覚醒！ 専用ブレスが手札に','Awakened! Breath is in your hand')}</b>
  <small>{t('閉じる','Skip')} ×</small>
 </button>:null
}
