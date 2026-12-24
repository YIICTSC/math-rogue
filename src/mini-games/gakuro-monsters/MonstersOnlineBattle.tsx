import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {OFFLINE_DISTRIBUTABLE} from '../../config/runtime'
import {onlineServerUrl} from '../../services/dedicatedConnection'
import {createHostRoomCode,normalizeRoomInput,roomAddress,type OnlineTransport} from '../../services/onlineTransport'
import {MonstersHostSocket} from './monstersHostSocket'
import {playMonsterMove,stopMonsterMoveAudio,unlockMonsterMoveAudio} from './monsterMoveAudio'
import {openMonstersAudio,type MonstersAceCue} from './monstersAudio'
import type {BattleMove,BattleView,OnlineCard,Seat,TeamMember} from './onlineBattleEngine'
import {name,species} from './biology'
import Stage from './MonstersStage3D'
import type {Outcome} from './battleMarkData'
import './monstersOnlineBattle.css'

let audioSequence=0
type T=(ja:string,en:string)=>string
type LevelRule='trained'|'equalized'
type RoomPlayer={seat:Seat;ready:boolean;team:TeamMember[]}|null
type Room={type:'room';code:string;seat:Seat;levelRule:LevelRule;players:[RoomPlayer,RoomPlayer]}
type View={kind:'entry'}|{kind:'connecting'}|{kind:'room';room:Room}|{kind:'battle';state:BattleView}
type Props={team:TeamMember[];saveError:boolean;lowPower:boolean;english:boolean;t:T;onAdventure:()=>void;onTitle:()=>void}
const codePattern=/^[A-HJ-NP-Z2-9]{6}$/
const validCode=(value:string,transport:OnlineTransport)=>transport==='host'?/^[0-4][0-9]{5}$/.test(value):codePattern.test(value)
const shownCode=(code:string,transport:OnlineTransport)=>transport==='host'?code:'S-'+code
const isSeat=(n:unknown):n is Seat=>n===0||n===1
const isSpecies=(value:unknown)=>typeof value==='string'&&Object.hasOwn(species,value)
function battleEndpoint(){
 const raw=onlineServerUrl()
 if(!raw||OFFLINE_DISTRIBUTABLE)return
 try{
  const url=new URL(raw)
  if(!['http:','https:','ws:','wss:'].includes(url.protocol)||url.username||url.password)return
  if(typeof location!=='undefined'&&location.protocol==='https:'&&['http:','ws:'].includes(url.protocol))return
  url.protocol=['http:','ws:'].includes(url.protocol)?'ws:':'wss:'
  url.pathname='/gakuro-monsters-battle'
  url.search=''
  url.hash=''
  return url
 }catch{return}
}
function readRoom(p:any,transport:OnlineTransport):Room|undefined{
 if(!isSeat(p.seat)||typeof p.code!=='string'||!validCode(p.code,transport)||!Array.isArray(p.players)||p.players.length!==2)return
 if(p.players.some((member:any,i:number)=>member!==null&&(!member||member.seat!==i||typeof member.ready!=='boolean'||!Array.isArray(member.team)||member.team.length<1||member.team.length>3||member.team.some((x:any)=>!x||!isSpecies(x.id)||!Number.isInteger(x.level)||x.level<1||x.level>20))))return
 if(!p.players[p.seat]||(p.levelRule!==undefined&&p.levelRule!=='trained'&&p.levelRule!=='equalized'))return
 return {...p,levelRule:p.levelRule??'trained'}
}
function effectText(card:OnlineCard,t:T){
 const description=card.description
 if(!description||typeof description.ja!=='string'||typeof description.en!=='string'||description.ja.length>500||description.en.length>500)return
 return t(description.ja,description.en)
}
function readState(p:any):BattleView|undefined{
 if(!p||p.version!==1||!isSeat(p.seat)||!isSeat(p.turn)||!Number.isSafeInteger(p.revision)||p.revision<0||!['playing','finished'].includes(p.phase)||!(p.winner===null||isSeat(p.winner)))return
 if(!Array.isArray(p.players)||p.players.length!==2||p.players.some((player:any)=>!player||!Number.isInteger(player.active)||!Number.isFinite(player.energy)||!Array.isArray(player.team)||player.team.length<1||player.team.length>3||!player.team[player.active]||player.team.some((x:any)=>!x||!isSpecies(x.id)||!Number.isInteger(x.level)||!Number.isFinite(x.hp)||!Number.isFinite(x.maxHp)||x.maxHp<=0||!Number.isFinite(x.guard))))return
 if(!Array.isArray(p.hand)||p.hand.length>12||p.hand.some((c:any)=>!c||typeof c.name!=='string'||!Number.isFinite(c.cost)||!Number.isFinite(c.damage)||!Number.isFinite(c.block)||!Number.isFinite(c.heal))||!Array.isArray(p.log)||p.log.length>30||p.log.some((l:any)=>!l||!isSeat(l.seat)||typeof l.text!=='string'))return
 // Old server builds omit this extension; they still support standard turns.
 if(p.pendingReplacement!=null&&!isSeat(p.pendingReplacement))return
 return {...p,pendingReplacement:p.pendingReplacement??null}
}
/** Select only the already-shipped NEW score. Online legacy music remains menu. */
export function onlineBattleAceCue(state:Pick<BattleView,'phase'|'seat'|'winner'>|undefined):MonstersAceCue|undefined{
 if(!state)return undefined
 if(state.phase==='playing')return '04-rival'
 if(state.winner===null)return '01-title'
 return state.winner===state.seat?'22-victory':'23-defeat'
}

export default function MonstersOnlineBattle({team,saveError,lowPower,english,t,onAdventure,onTitle}:Props){
 const [selected,setSelected]=useState(()=>team.slice(0,3).map((_,i)=>i))
 const chosenTeam=selected.flatMap(i=>team[i]?[team[i]]:[])
 const [view,setView]=useState<View>({kind:'entry'})
 const musicCue=onlineBattleAceCue(view.kind==='battle'?view.state:undefined)
 const musicOwner=useRef<ReturnType<typeof openMonstersAudio>|null>(null)
 useLayoutEffect(()=>{
  if(!musicCue){musicOwner.current?.close();musicOwner.current=null;return;}
  if(musicOwner.current)musicOwner.current.update('menu',musicCue)
  else musicOwner.current=openMonstersAudio('menu',musicCue)
 },[musicCue])
 useLayoutEffect(()=>()=>{musicOwner.current?.close();musicOwner.current=null;},[])
 const [hostRule,setHostRule]=useState<LevelRule>('trained')
 const [roomRule,setRoomRule]=useState<LevelRule>('trained')
 const [code,setCode]=useState(''),[notice,setNotice]=useState(''),[pending,setPending]=useState(false)
 const [confirmQuit,setConfirmQuit]=useState(false),[copied,setCopied]=useState(false)
 const conn=useRef<WebSocket|MonstersHostSocket|null>(null)
 const [transport,setTransport]=useState<OnlineTransport>('host')
 const activeTransport=useRef<OnlineTransport>('host')
 const audioScope=useRef('')
 const canHost=typeof RTCPeerConnection!=='undefined'&&!OFFLINE_DISTRIBUTABLE
 const timer=useRef<number|undefined>(undefined)
 const request=useRef<number|undefined>(undefined)
 const sync=useRef(false),syncSequence=useRef(0),recovery=useRef<number|undefined>(undefined)
 const accepted=useRef(false),lastState=useRef<BattleView|null>(null)
 const pendingRef=useRef(false),seat=useRef<Seat|null>(null)
 const endpoint=battleEndpoint()
 const invite=roomAddress(code,/[A-Z]/.test(code)&&codePattern.test(code)?'server':transport)
 const availableFor=(method:OnlineTransport)=>method==='host'?canHost:!!endpoint
 const pickTransport=(method:OnlineTransport)=>{setTransport(method);setCode('');setNotice('')}
 const transportText=(method:OnlineTransport)=>method==='host'?t('ホスト通信','Host connection'):t('サーバー通信','Server connection')
 const clearAction=()=>{
  window.clearTimeout(request.current);request.current=undefined
  recovery.current=undefined;pendingRef.current=false;setPending(false)
 }
 const closeSocket=(tell:boolean)=>{
  stopMonsterMoveAudio()
  window.clearTimeout(timer.current);timer.current=undefined
  window.clearTimeout(request.current);request.current=undefined
  recovery.current=undefined;sync.current=false;pendingRef.current=false
  const ws=conn.current;conn.current=null
  if(!ws)return
  ws.onopen=ws.onclose=ws.onmessage=ws.onerror=null
  if(tell&&ws.readyState===WebSocket.OPEN){try{ws.send(JSON.stringify({type:'leave'}))}catch{/* socket already stopped */}}
  ws.close()
 }
 useEffect(()=>()=>{closeSocket(true)},[])
 const requestState=()=>{
  const ws=conn.current
  if(!sync.current||!accepted.current||!ws||ws.readyState!==WebSocket.OPEN||ws.bufferedAmount>16384)return
  const requestId=++syncSequence.current
  try{ws.send(JSON.stringify({type:'state-request',requestId}));return requestId}catch{return}
 }
 useEffect(()=>{
  const recoverOnWake=()=>{if(document.visibilityState==='visible'&&!pendingRef.current)requestState()}
  document.addEventListener('visibilitychange',recoverOnWake)
  window.addEventListener('pageshow',recoverOnWake)
  window.addEventListener('online',recoverOnWake)
  return ()=>{
   document.removeEventListener('visibilitychange',recoverOnWake)
   window.removeEventListener('pageshow',recoverOnWake)
   window.removeEventListener('online',recoverOnWake)
  }
 },[])
 const reset=(message='')=>{
  closeSocket(true);accepted.current=false;lastState.current=null;seat.current=null
  setView({kind:'entry'});setRoomRule('trained');setNotice(message);setConfirmQuit(false);setCopied(false);setPending(false)
 }
 const begin=(mode:'create'|'join')=>{
  const method=mode==='join'?invite.transport:transport
  if(!availableFor(method)||!chosenTeam.length||conn.current||(mode==='join'&&!validCode(invite.code,method)))return
  activeTransport.current=method;setTransport(method)
  audioScope.current='monsters-online-'+(++audioSequence)
  unlockMonsterMoveAudio()
  accepted.current=false;lastState.current=null;seat.current=null
  setNotice('');setView({kind:'connecting'})
  let ws:WebSocket|MonstersHostSocket
  const address=mode==='join'?invite.code:method==='host'?createHostRoomCode():''
  try{ws=method==='host'?new MonstersHostSocket(mode==='create',address):new WebSocket(endpoint!)}catch{
   reset(t('通信を開けませんでした。','Could not open the connection.'));return
  }
  conn.current=ws
  const unavailable=()=>reset(method==='host'?t('ホスト通信につながりません。招待コードと通信環境を確認してください。','Cannot connect in host mode. Check the invite code and connection.'):t('通信対戦サーバーにつながりません。時間をおいて再試行してください。','Cannot reach the battle server. Please try again later.'))
  timer.current=window.setTimeout(()=>{if(conn.current===ws&&!accepted.current)unavailable()},40000)
  ws.onopen=()=>{
   if(conn.current!==ws)return
   // Do not send names, uploaded assets, the save, or other profile metadata.
   const chosen=chosenTeam.map(({id,level})=>({id,level}))
   try{ws.send(JSON.stringify({type:mode,protocol:1,team:chosen,...(mode==='join'?{code:address}:{levelRule:hostRule})}))}catch{unavailable()}
  }
  ws.onerror=()=>{if(conn.current===ws&&!accepted.current)unavailable()}
  ws.onclose=()=>{
   if(conn.current!==ws)return
   if(lastState.current?.phase==='finished'){closeSocket(false);clearAction();return}
   if(!accepted.current){unavailable();return}
   reset(method==='host'?t('ホスト通信が切断されました。部屋に入り直してください。','Host connection lost. Create or join a room again.'):t('通信が切断されました。部屋に入り直してください。','Connection lost. Create or join a room again.'))
  }
  ws.onmessage=event=>{
   if(conn.current!==ws||typeof event.data!=='string'||event.data.length>32768)return
   let packet:any
   try{packet=JSON.parse(event.data)}catch{return}
   if(!packet||typeof packet!=='object')return
   if(packet.type==='error'&&typeof packet.message==='string'){
    const message=packet.message.slice(0,240)
    if(!accepted.current)reset(message)
    else{clearAction();setNotice(message)}
   }else if(packet.type==='guest-left'&&method==='host'&&seat.current===0){
    clearAction();setNotice(t('参加者とのホスト通信が切断されました。','The guest disconnected from the host.'))
   }else if(packet.type==='closed'){
    const message=packet.reason==='host-left'?t('ホストが退出しました。ホスト通信を終了します。','The host left. The host connection has ended.'):packet.reason==='opponent-left'?t('相手が部屋を退出しました。','The opponent left the room.'):packet.reason==='timeout'?t('部屋の有効時間が過ぎました。','The room expired.'):t('部屋は終了しました。','This room has closed.')
    if(lastState.current?.phase==='finished'){closeSocket(false);clearAction();return}
    reset(message)
   }else if(packet.type==='room'){
    const room=readRoom(packet,method)
    if(!room||lastState.current)return
    if(seat.current!==null&&room.seat!==seat.current)return
    window.clearTimeout(timer.current);timer.current=undefined
    seat.current=room.seat;accepted.current=true;sync.current=packet.stateSync===1
    setRoomRule(room.levelRule);clearAction();setNotice('');setView({kind:'room',room})
   }else if(packet.type==='state'&&accepted.current){
    const state=readState(packet.state)
    if(!state||state.seat!==seat.current)return
    const previous=lastState.current
    if(previous&&state.revision<=previous.revision){
     if(state.revision===previous.revision&&recovery.current!==undefined&&packet.requestId===recovery.current){
      clearAction();setNotice(t('通信を確認しました。操作は反映されていません。','Connection checked. The action was not applied.'))
     }
     return
    }
    lastState.current=state
    const visual=previous&&[...state.log].reverse().find(item=>item.kind==='card'&&item.visual?.revision===state.revision)?.visual
    if(visual&&typeof visual.name==='string')playMonsterMove({name:visual.name,element:visual.element,kind:visual.kind,outcome:visual.outcome},{scope:audioScope.current,revision:state.revision},()=>conn.current===ws&&lastState.current?.revision===state.revision)
    clearAction();setNotice('');setConfirmQuit(false);setView({kind:'battle',state})
   }
  }
 }
 const send=(packet:object)=>{
  const ws=conn.current
  if(pendingRef.current||!ws||ws.readyState!==WebSocket.OPEN||ws.bufferedAmount>16384)return
  try{
   unlockMonsterMoveAudio()
   ws.send(JSON.stringify(packet))
   pendingRef.current=true;setPending(true);setNotice('')
   request.current=window.setTimeout(()=>{
    if(conn.current!==ws)return
    // An action may already have arrived. Fetch the current state, never replay the action.
    const unavailable=()=>{if(conn.current===ws)reset(t('応答がありません。もう一度部屋に入り直してください。','The server did not respond. Create or join a room again.'))}
    recovery.current=requestState()
    if(recovery.current===undefined){unavailable();return}
    request.current=window.setTimeout(unavailable,6000)
   },12000)
  }catch{reset(t('送信できませんでした。','The action could not be sent.'))}
 }
 const move=(action:BattleMove)=>{
  const state=lastState.current
  if(state?.phase==='playing')send({type:'move',revision:state.revision,move:action})
 }
 const label=t('オンラインバトル','Online battle')
 const ruleText=(rule:LevelRule)=>rule==='trained'?t('育てたレベル','Trained levels'):t('Lv. 10に統一','All Lv. 10')
 const ruleBadge=<small data-monsters-online-room-level-rule={roomRule}>{t('レベルルール','Level rule')}：{ruleText(roomRule)}</small>
 const started=view.kind==='battle'
 const finished=started&&view.state.phase==='finished'
 const leaving=()=>{closeSocket(true);onTitle()}
 const back=()=>{if(started&&!finished)setConfirmQuit(true);else leaving()}
 const header=<header className="gm-strip"><button type="button" onClick={back}>{t('‹ 戻る','‹ Back')}</button><strong>{label}</strong>{started&&<><small data-monsters-online-active-transport={activeTransport.current}>{transportText(activeTransport.current)}</small>{ruleBadge}</>}</header>
 const note=notice&&<p className="gm-pvp-feedback" role="alert">{notice}</p>
 const members=(items:TeamMember[])=><ul className="gm-pvp-members">{items.map((member,i)=><li key={i} data-monsters-online-partner=""><strong>{name(member.id)}</strong><span>Lv. {member.level}</span></li>)}</ul>
 if(view.kind==='entry')return <section className="gm-page gm-pvp" data-monsters-online-mode="entry">
  {header}{note}
  {saveError?<p role="alert">{t('セーブデータを読み込めませんでした。','The save could not be loaded.')}</p>:!team.length?
   <><p>{t('冒険を始めて、相棒を選ぶと通信対戦を遊べます。','Start an adventure and choose a partner before playing online.')}</p><button className="gm-cta" onClick={onAdventure}>{t('冒険をはじめる','Start adventure')}</button></>:
   <>
    <div className="gm-pvp-panel"><h2>{t('対戦メンバー','Battle team')}</h2>{members(chosenTeam)}{team.length>3&&<><small>{t('手持ちから1〜3体を選択。選んだ順に対戦に登録されます。','Choose 1–3 monsters from your roster. Selection order becomes battle order.')}</small><div className="gm-pvp-actions" aria-label={t('対戦メンバーを選ぶ','Choose battle team')}>{team.map((candidate,i)=>{const active=selected.includes(i);return <button type="button" key={i} aria-pressed={active} disabled={active?selected.length===1:selected.length>=3} onClick={()=>setSelected(active?selected.filter(n=>n!==i):[...selected,i])}>{name(candidate.id)} Lv. {candidate.level}{active?' ✓':''}</button>})}</div></>}<small>{t('モンスターの種類とレベルだけを共有します。対戦は冒険の記録に影響しません。','Only species and levels are shared. A match does not change your adventure save.')}</small></div>
    {OFFLINE_DISTRIBUTABLE?<p role="status">{t('このオフライン版では通信対戦を利用できません。','Online battles are unavailable in this offline edition.')}</p>:
     <><div className="gm-pvp-actions" role="group" aria-label={t('通信方式','Connection mode')}>
      {(['host','server'] as const).map(method=><button type="button" key={method} data-monsters-online-transport={method} aria-pressed={transport===method} onClick={()=>pickTransport(method)}>{transportText(method)}</button>)}
     </div>
     {!availableFor(transport)&&<p role="status">{transport==='host'?t('この環境ではホスト通信を利用できません。','Host mode is unavailable on this device.'):t('この環境では通信対戦サーバーが設定されていません。','No battle server is configured in this edition.')}</p>}
     <div className="gm-pvp-entry-actions">
      <div className="gm-pvp-host-controls"><label>{t('レベルルール','Level rule')}<select data-monsters-online-level-rule value={hostRule} onChange={e=>setHostRule(e.target.value==='equalized'?'equalized':'trained')}><option value="trained">{ruleText('trained')}</option><option value="equalized">{ruleText('equalized')}</option></select></label><button className="gm-cta" data-monsters-online-host disabled={!availableFor(transport)} onClick={()=>begin('create')}>{t('部屋を作る','Create room')}</button></div>
      <form onSubmit={e=>{e.preventDefault();begin('join')}}><label>{t('招待コード','Invite code')}<input type="text" dir="ltr" aria-label={t('招待コード','Invite code')} placeholder={transport==='host'?'123456':'S-ABC234'} data-monsters-online-code-input value={code} onChange={e=>setCode(normalizeRoomInput(e.target.value).replace(/[^A-Z0-9 -]/g,'').slice(0,8))} autoComplete="off" autoCapitalize="characters" spellCheck={false}/></label><button type="submit" data-monsters-online-join disabled={!availableFor(invite.transport)||!validCode(invite.code,invite.transport)} >{t('参加する','Join room')}</button></form>
     </div></>}
    <button type="button" onClick={onAdventure}>{t('冒険の続きへ','Continue adventure')}</button>
   </>}
 </section>
 if(view.kind==='connecting')return <section className="gm-page gm-pvp" data-monsters-online-mode="connecting">
  {header}<p role="status">{activeTransport.current==='host'?t('ホスト通信で接続しています…','Connecting in host mode…'):t('通信サーバーに接続しています…','Connecting to the battle server…')}</p>
  <button type="button" data-monsters-online-leave onClick={()=>reset()}>{t('キャンセル','Cancel')}</button>
 </section>
 if(view.kind==='room'){
  const room=view.room
  const self=room.players[room.seat]
  const fullAndReady=room.players.every(p=>p&&p.ready)
  return <section className="gm-page gm-pvp" data-monsters-online-mode="room">{header}{note}
   <div className="gm-pvp-invite gm-pvp-panel"><div><small>{t('招待コード','Invite code')}</small><code data-monsters-online-code>{shownCode(room.code,activeTransport.current)}</code><small data-monsters-online-active-transport={activeTransport.current}>{transportText(activeTransport.current)}</small>{ruleBadge}</div><button type="button" onClick={()=>{void navigator.clipboard?.writeText(shownCode(room.code,activeTransport.current)).then(()=>setCopied(true)).catch(()=>setCopied(false))}}>{copied?t('コピー済み','Copied'):t('コードをコピー','Copy code')}</button></div>
   <div className="gm-pvp-room-players">{room.players.map((p,i)=><section className="gm-pvp-panel" key={i}>
    <h2>{i===room.seat?t('あなた','You'):t('相手','Opponent')}{p?.ready&&<small>{t('準備OK','Ready')}</small>}</h2>
    {p?members(p.team):<p>{t('参加を待っています…','Waiting for the opponent…')}</p>}
   </section>)}</div>
   <div className="gm-pvp-actions"><button type="button" data-monsters-online-ready aria-pressed={!!self?.ready} disabled={pending} onClick={()=>send({type:'ready',ready:!self?.ready})}>{self?.ready?t('準備を取り消す','Unready'):t('準備OK','Ready')}</button>
    {room.seat===0?<button type="button" className="gm-cta" data-monsters-online-start disabled={!fullAndReady||pending} onClick={()=>send({type:'start'})}>{t('対戦開始','Start battle')}</button>:<small role="status">{t('ホストが開始するのを待ちます。','The host starts the match.')}</small>}
    <button type="button" data-monsters-online-leave onClick={()=>reset()}>{t('部屋を出る','Leave room')}</button></div>
  </section>
 }
 const s=view.state,my=s.players[s.seat],enemy=s.players[s.seat===0?1:0],own=my.team[my.active],foe=enemy.team[enemy.active]
 const replacement=finished?null:s.pendingReplacement
 const chooseReplacement=replacement===s.seat
 const yourTurn=s.turn===s.seat,ready=yourTurn&&replacement===null&&!pending&&!confirmQuit
 const last=s.log.at(-1)
 // A faint/turn message can follow a single hit; the server-issued revision identifies the original card.
 const current=[...s.log].reverse().find(l=>l.kind==='card'&&l.visual?.revision===s.revision)
 const vfx=current?.visual,actor=current??last
 const stageAction=actor?.kind==='card'?(actor.seat===s.seat?vfx&&!vfx.outcome?.damaging?'guard':'attack':'hit'):last?.kind==='switch'?'swap':undefined
 const cleanOutcome=(o:Outcome|undefined)=>{
  if(!o||typeof o!=='object')return
  const result:Outcome={damaging:o.damaging===true}
  for(const key of ['damage','heal','block','poison','burn','weak','cleanse','ratio'] as const){
   const n=o[key];if(typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=500)result[key]=n
  }
  return result
 }
 const kind=vfx?(['burst','heal','absorb','guard','normal'] as const).find(k=>k===vfx.kind):undefined
 const verdict=s.winner===null?t('引き分け','Draw'):s.winner===s.seat?t('勝利！','Victory!'):t('敗北','Defeat')
 const forfeitButton=<button type="button" data-monsters-online-forfeit disabled={pending||confirmQuit} onClick={()=>setConfirmQuit(true)}>{t('降参','Forfeit')}</button>
 const activeRow=(side:'self'|'foe',mon:typeof own)=><div className="gm-pvp-active" data-monsters-online-team={side}>
  <small>{side==='self'?t('あなた','You'):t('相手','Opponent')}</small>
  <strong data-monsters-online-active={mon.id} aria-label={name(mon.id)+' Lv. '+mon.level+' HP '+mon.hp+'/'+mon.maxHp}>{name(mon.id)} Lv. {mon.level} <span>HP {mon.hp}/{mon.maxHp}</span></strong>
  <progress aria-label={side==='self'?t('あなたのHP','Your HP'):t('相手のHP','Opponent HP')} max={mon.maxHp} value={mon.hp}/>
  {mon.guard>0&&<small>{t('ガード','Guard')} {mon.guard}</small>}
 </div>
 return <section className="gm-page gm-pvp gm-pvp-battle" data-monsters-online-mode={finished?'result':'battle'} data-monsters-online-revision={s.revision}>{header}{note}
  {finished&&<h2 data-monsters-online-result role="status">{verdict}</h2>}
  <div className="gm-pvp-combatants">{activeRow('self',own)}{activeRow('foe',foe)}</div>
  <div className="gm-view gm-pvp-arena"><Stage english={english} lowPower={lowPower} mode="battle" allyId={own.id} allyName={name(own.id)} monsterId={foe.id} name={name(foe.id)} action={stageAction} actionKey={s.revision} cardEffect={kind} cardName={typeof vfx?.name==='string'?vfx.name.slice(0,80):undefined} actualDeltas={cleanOutcome(vfx?.outcome)}/></div>
  {last&&<p className="gm-pvp-log" aria-live="polite">{last.text}</p>}
  {finished?<div className="gm-pvp-actions"><button className="gm-cta" onClick={()=>reset()}>{t('もう一度対戦する','Play again')}</button><button onClick={leaving}>{t('タイトルへ','Back to title')}</button></div>:
   <>
    {replacement!==null?<div className="gm-pvp-panel gm-pvp-replacement" data-monsters-online-replacement={chooseReplacement?'self':'foe'}>
     <h2 role="status">{chooseReplacement?t('次に出すモンスターを選んでください','Choose your next monster'):t('相手が次のモンスターを選んでいます…','The opponent is choosing their next monster…')}</h2>
     <div className="gm-pvp-actions" aria-label={chooseReplacement?t('次に出すモンスター','Available reserve monsters'):undefined}>
      {chooseReplacement&&my.team.map((mon,i)=>i!==my.active&&mon.hp>0&&<button type="button" className="gm-pvp-reserve" data-monsters-online-replace={i} key={i} disabled={pending||confirmQuit} onClick={()=>move({kind:'replace',index:i})}>
       <strong>{name(mon.id)} Lv. {mon.level}</strong><small>HP {mon.hp}/{mon.maxHp}</small>
      </button>)}
      {forfeitButton}
     </div>
    </div>:<>
    <div className="gm-pvp-turn" data-monsters-online-turn role="status">{yourTurn?t('あなたの番','Your turn'):t('相手の番','Opponent’s turn')} <span>{t('エネルギー','Energy')} {my.energy}</span></div>
    <div className="gm-pvp-hand" aria-label={t('技カード','Move cards')}>{s.hand.map((card,i)=>{const detail=effectText(card,t);return <button type="button" data-monsters-online-card key={i} disabled={!ready||card.cost>my.energy} onClick={()=>move({kind:'card',index:i})}>
     <strong>{card.name}</strong><small>{t('コスト','Cost')} {card.cost}{card.damage>0&&' · '+t('攻撃','Attack')+' '+card.damage}{card.block>0&&' · '+t('ガード','Guard')+' '+card.block}{card.heal>0&&' · '+t('回復','Heal')+' '+card.heal}</small>
     {detail&&<small data-monsters-online-card-effect>{detail}</small>}
    </button>})}</div>
    <div className="gm-pvp-actions">{my.team.map((mon,i)=>i!==my.active&&<button type="button" data-monsters-online-switch={i} key={i} disabled={!ready||mon.hp<=0} onClick={()=>move({kind:'switch',index:i})}>{t('交代','Switch')}：{name(mon.id)}</button>)}
     <button type="button" data-monsters-online-pass className="gm-cta" disabled={!ready} onClick={()=>move({kind:'pass'})}>{t('ターン終了','End turn')}</button>
     {forfeitButton}
    </div>
    </>}
    {confirmQuit&&<div className="gm-pvp-panel gm-pvp-actions" role="group" aria-label={t('降参の確認','Confirm forfeit')}><p>{t('降参すると対戦が終了します。','Forfeiting ends this battle.')}</p><button type="button" onClick={()=>setConfirmQuit(false)}>{t('やめる','Cancel')}</button><button type="button" data-monsters-online-confirm-forfeit disabled={pending} onClick={()=>move({kind:'forfeit'})}>{t('降参する','Confirm forfeit')}</button></div>}
   </>}
 </section>
}
