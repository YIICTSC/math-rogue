import React,{useEffect,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Save,Glide} from './biology'
type Tr=(ja:string,en:string)=>string
const directions={U:['↑','上','Up'],L:['←','左','Left'],D:['↓','下','Down'],R:['→','右','Right']} as const
const keys:Record<string,Glide>={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R',w:'U',s:'D',a:'L',d:'R',f:'F'}
const symbols:Record<string,string>={'#':'▲','.':'','*':'❄','G':'旗','S':'入','~':'≈'}
export default function IceCave({s,t,submit}:{s:Save;t:Tr;submit?:(path:Glide[])=>void}){
 const [started,start]=useState(false)
 const [path,setPath]=useState<Glide[]>([])
 const available=bio.snowNotes(s)
 const h=path.reduce(bio.slide,bio.newSlide())
 const atBank=h.at===bio.bridgeCell-1&&!h.frozen
 const full=path.length>=128
 const playing=started&&!!submit&&!s.ice
 function step(d:Glide){
  if(!playing||full||!submit)return
  const next=bio.slide(h,d)
  if(next===h)return
  const route=[...path,d]
  if(next.at===bio.iceGoal)submit(route)
  else setPath(route)
 }
 useEffect(()=>{
  if(!playing)return
  const key=(e:KeyboardEvent)=>{
   if(e.metaKey||e.altKey||e.ctrlKey||!Object.hasOwn(keys,e.key))return
   e.preventDefault()
   if(!e.repeat)step(keys[e.key])
  }
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 })
 if(!playing)return <section className="gm-survey gm-mine">
  <img src={assetUrl('sprites/gakuro-monsters/ice-cave.webp')} alt={t('雪だまりで止まるユキマリと、小川を凍らせるコオラッコ。','A snowshoe hare stops in snow and an otter freezes a brook.')}/>
  <div><h2>{t('雪山の小さな橋','Bridge of ice')}</h2>
   <p>{s.ice?t('旗に到着！ 氷の洞窟を抜けたよ。白銀学園生物部に挑もう。','You reached the flag and cleared the ice cave! Meet the Shirogane club.'):
    !available?t('雪山のユキマリと、川辺のコオラッコを観察しよう。','Watch Fluff on the mountain and Floe at the river.'):
    t('「凍らせる」を習得！ 雪だまりで止まり、小川の浅瀬を凍らせて奥の旗へ。仲間やデッキはそのままでOK。','Freeze learned! Stop in snow, freeze the shallows and reach the flag. No team or deck changes needed.')}</p>
   {!s.ice&&<p>{s.observed.includes('fluff')?'✓ ':'○ '}{bio.name('fluff')} · {s.observed.includes('floe')?'✓ ':'○ '}{bio.name('floe')}</p>}
   {s.ice&&<p>{t('凍結は次の１ターンだけ。最初の攻撃に⚡が１つ余計に必要。相手を凍らせると攻撃の威力が３下がるよ。','Frost lasts one turn. Your first attack costs one extra. A frozen opponent deals 3 less damage.')}</p>}
   {submit&&!s.ice&&<button className="gm-cta" disabled={!available} onClick={()=>start(true)}>{t('雪洞に入る','Enter cave')}</button>}
  </div>
 </section>
 const msg=full?t('１手戻るか、やり直そう。','Undo or restart.'):atBank?t('「凍らせる」で橋を作ろう。','Press Freeze to make a bridge.'):
  h.frozen?t('橋ができた！ 右上の旗がゴールだよ。','Bridge ready! Reach the top-right flag.'):t('浅瀬の左へ滑っていこう。','Slide to the left bank of the shallows.')
 const position=(at:number)=>{
  const row=Math.floor(at/7)+1,col=at%7+1
  return t(`${row}行${col}列`,`row ${row}, column ${col}`)
 }
 const crossing=h.frozen?t('氷の橋','Ice bridge'):t('浅瀬','Shallows')
 const guide=t(
  `上から6行、左から7列。現在地は${position(h.at)}。${crossing}は${position(bio.bridgeCell)}、旗は${position(bio.iceGoal)}。`,
  `6 rows from top, 7 columns from left. Position: ${position(h.at)}. ${crossing}: ${position(bio.bridgeCell)}. Flag: ${position(bio.iceGoal)}.`
 )
 return <section className="gm-skate">
  <div className="gm-rink" role="img" aria-label={guide}>
   {Array.from(bio.iceCells,(cell,i)=>{
    const kind=i===bio.bridgeCell?h.frozen?'bridge':'brook':cell
    return <span key={i} data-cell={kind}>{kind==='bridge'?'═':kind==='brook'?t('浅','≈'):cell==='G'?'⚑':cell==='S'?t('入','S'):symbols[cell]}</span>
   })}
   <i data-skater={h.at} style={{left:(h.at%7+.5)*100/7+'%',top:(Math.floor(h.at/7)+.5)*100/6+'%'}}>◆</i>
  </div>
  <div className="gm-ice-tools">
   <b>{t('❄ 雪で止まる · ▲ 岩の前で止まる','❄ Stop on snow · ▲ Stop before rocks')}</b>
   <p role="status"><small>{t('現在地','Position')} {Math.floor(h.at/7)+1}–{h.at%7+1} · {path.length}/128</small><br/>{msg}</p>
   <div className="gm-skate-keys">{(Object.keys(directions) as (keyof typeof directions)[]).map(d=>{
    const next=bio.slide(h,d),[arrow,ja,en]=directions[d]
    return <button data-slide={d} key={d} aria-label={t(ja,en)}
     aria-description={full||next===h?undefined:t('移動先は','Slide to ')+position(next.at)}
     disabled={full||next===h} onClick={()=>step(d)}>{arrow}
     <small>{next===h?'·':Math.floor(next.at/7)+1+'–'+(next.at%7+1)}</small>
    </button>
   })}</div>
   <button className="gm-cta" data-slide="F" disabled={full||!atBank} onClick={()=>step('F')}>
    {h.frozen?t('凍らせたよ','Frozen'):t('浅瀬を凍らせる · F','Freeze · F')}</button>
   <div className="gm-actions"><button disabled={!path.length} onClick={()=>setPath(path.slice(0,-1))}>{t('１手戻る','Undo')}</button><button onClick={()=>setPath([])}>{t('やり直す','Reset')}</button></div>
  </div>
 </section>
}
