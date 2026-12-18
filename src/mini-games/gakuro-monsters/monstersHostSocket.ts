import Peer,{type DataConnection,type PeerOptions} from 'peerjs'
import {applyMove,createMatch,normalizeTeam,viewMatch,type Seat,type TeamMember,type OnlineBattle} from './onlineBattleEngine'

const prefix='gakuro-monsters-v1-'
const maxPacket=32768
const lobbyMs=8*60_000,turnMs=120_000,finishedMs=90_000
const pulseMs=4_000,linkLostMs=16_000
type LevelRule='trained'|'equalized'
type Member={team:TeamMember[];ready:boolean}
type Packet=Record<string,unknown>
const decode=(value:unknown,limit=maxPacket):Packet|undefined=>{
 if(typeof value!=='string'||value.length>limit)return
 try{const result=JSON.parse(value);return result&&typeof result==='object'&&!Array.isArray(result)?result:undefined}catch{return}
}
function peerOptions():PeerOptions{
 const env=import.meta.env
 const options:PeerOptions=env.VITE_RPG_PEER_HOST?{host:env.VITE_RPG_PEER_HOST,port:Number(env.VITE_RPG_PEER_PORT||443),path:env.VITE_RPG_PEER_PATH||'/',secure:env.VITE_RPG_PEER_SECURE!=='false'}:{}
 const ice=env.VITE_TENNIS_ICE_SERVERS||env.VITE_GOLF_ICE_SERVERS||env.VITE_KART_ICE_SERVERS
 if(ice)try{const iceServers=JSON.parse(ice);if(Array.isArray(iceServers))options.config={iceServers}}catch{/* use PeerJS defaults */}
 return options
}

/** A WebSocket-shaped PeerJS data transport; only the host can mutate a match. */
export class MonstersHostSocket{
 readyState=0
 get bufferedAmount(){return this.channel?.dataChannel?.bufferedAmount??0}
 onopen:((event:Event)=>void)|null=null
 onclose:((event:Event)=>void)|null=null
 onmessage:((event:MessageEvent)=>void)|null=null
 onerror:((event:Event)=>void)|null=null
 private readonly members:[Member|null,Member|null]=[null,null]
 private peer?:Peer
 private channel?:DataConnection
 private admitted=false
 private expiry?:number
 private helloExpiry?:number
 private heartbeat?:number
 private lastHeard=0
 private pendingPing:number|undefined
 private match?:OnlineBattle
 private levelRule:LevelRule='trained'
 constructor(private readonly host:boolean,private readonly code:string){
  window.addEventListener('pagehide',this.pageHide)
  queueMicrotask(()=>this.openPeer())
 }
 private readonly pageHide=()=>this.close()
 private openPeer(){
  if(this.readyState!==0)return
  try{
   const opts=peerOptions(),peer=this.host?new Peer(prefix+this.code,opts):new Peer(opts)
   this.peer=peer
   peer.on('open',()=>{
    if(this.readyState!==0)return
    if(this.host)this.opened()
    else this.attach(peer.connect(prefix+this.code,{reliable:true,serialization:'raw'}))
   })
   if(this.host)peer.on('connection',c=>this.attach(c))
   peer.on('disconnected',()=>{if(this.readyState!==3&&!peer.destroyed)try{peer.reconnect()}catch{/* an active channel can still work */}})
   peer.on('error',()=>{if(this.readyState===0)this.drop(true)})
   peer.on('close',()=>this.drop(false))
  }catch{this.drop(true)}
 }
 private opened(){
  this.readyState=1
  this.onopen?.(new Event('open'))
 }
 private attach(c:DataConnection){
  if(this.readyState===3||this.channel){c.close();return}
  this.channel=c;this.admitted=false
  if(this.host)this.helloExpiry=window.setTimeout(()=>this.dropGuest(c),20_000)
  let budget=18,sample=performance.now(),violations=0
  c.on('open',()=>{
   if(this.channel!==c||this.readyState===3)return
   this.lastHeard=performance.now()
   this.heartbeat=window.setInterval(()=>{
    if(this.channel!==c)return
    if(performance.now()-this.lastHeard>linkLostMs){this.host?this.dropGuest(c):this.drop(false);return}
    const nonce=crypto.getRandomValues(new Uint32Array(1))[0]
    this.pendingPing=nonce;this.forward({type:'ping',nonce})
   },pulseMs)
   if(!this.host&&this.readyState===0)this.opened()
  })
  c.on('data',raw=>{
   if(this.channel!==c||this.readyState!==1)return
   const message=decode(raw,this.host?2048:maxPacket)
   if(!message){if(this.host&&++violations>=5)this.dropGuest(c);return}
   const now=performance.now();budget=Math.min(18,budget+(now-sample)*.009);sample=now
   if(budget<1){if(++violations>=5&&this.host)this.dropGuest(c);return}
   budget--
   if(message.type==='ping'||message.type==='pong'){
    const nonce=message.nonce
    if(Object.keys(message).length!==2||typeof nonce!=='number'||!Number.isInteger(nonce)||nonce<0||nonce>0xffffffff)return
    if(message.type==='ping')this.forward({type:'pong',nonce})
    else if(nonce===this.pendingPing){this.pendingPing=undefined;this.lastHeard=now}
    return
   }
   if(!this.host){this.emit(message);return}
   this.receive(1,message)
  })
  const lost=()=>{if(this.channel===c)this.host?this.dropGuest(c):this.drop(false)}
  c.on('close',lost);c.on('error',lost)
 }
 private emit(packet:unknown){
  queueMicrotask(()=>{if(this.readyState===1)this.onmessage?.(new MessageEvent('message',{data:JSON.stringify(packet)}))})
 }
 private forward(packet:unknown){
  const c=this.channel
  if(!c?.open)return false
  if((c.dataChannel?.bufferedAmount??0)>32_768){this.host?this.dropGuest(c):this.drop(false);return false}
  try{c.send(JSON.stringify(packet));return true}catch{this.host?this.dropGuest(c):this.drop(false);return false}
 }
 send(raw:string){
  if(this.readyState!==1)throw Error('Closed transport')
  if(this.host){const p=decode(raw,2048);if(p)queueMicrotask(()=>{if(this.readyState===1)this.receive(0,p)})}
  else {
   const p=decode(raw,2048)
   if(!p||!this.forward(p))throw Error('Closed data channel')
  }
 }
 private respond(seat:Seat,packet:unknown){seat===0?this.emit(packet):this.forward(packet)}
 private fail(seat:Seat,message:string){this.respond(seat,{type:'error',message})}
 private publishRoom(onlySeat?:Seat){
  const players=this.members.map((member,seat)=>member?{seat,team:member.team,ready:member.ready}:null)
  for(const seat of [0,1] as const)if(this.members[seat]&&(onlySeat===undefined||seat===onlySeat))this.respond(seat,{type:'room',code:this.code,seat,levelRule:this.levelRule,players,stateSync:1})
 }
 private publishState(){
  const match=this.match
  if(match)for(const seat of [0,1] as const)if(this.members[seat])this.respond(seat,{type:'state',state:viewMatch(match,seat)})
 }
 private arm(ms:number){
  window.clearTimeout(this.expiry)
  this.expiry=window.setTimeout(()=>{
   if(this.match?.phase==='playing'){
    applyMove(this.match,this.match.turn,{kind:'forfeit'},this.match.revision)
    this.publishState();this.arm(finishedMs)
   }else{
    if(this.admitted)this.respond(1,{type:'closed',reason:'timeout'})
    this.respond(0,{type:'closed',reason:'timeout'})
    // Both parties receive the explanation; the UI closes the local transport.
   }
  },ms)
 }
 private receive(seat:Seat,p:Packet){
  const member=this.members[seat]
  if(!member){
   if(p.protocol!==1||p.type!==(seat===0?'create':'join'))return this.fail(seat,'通信データを確認できませんでした。')
   const team=normalizeTeam(p.team)
   if(!team)return this.fail(seat,'手持ちを確認できませんでした。')
   if(seat===0){
    if(p.levelRule!=='trained'&&p.levelRule!=='equalized')return this.fail(seat,'対戦のレベル設定を確認できませんでした。')
    this.levelRule=p.levelRule
   }else{
    if(p.code!==this.code||!this.members[0]||this.match)return this.fail(seat,'招待コードと空席を確認してください。')
    this.admitted=true;window.clearTimeout(this.helloExpiry);this.members[0].ready=false
   }
   this.members[seat]={team,ready:false};this.publishRoom();this.arm(lobbyMs);return
  }
  if(p.type==='state-request'&&typeof p.requestId==='number'&&Number.isSafeInteger(p.requestId)&&p.requestId>0){
   if(this.match)this.respond(seat,{type:'state',state:viewMatch(this.match,seat),requestId:p.requestId})
   else this.publishRoom(seat)
   return
  }
  if(p.type==='leave'){if(seat===1&&this.channel)this.dropGuest(this.channel);return}
  if(p.type==='ready'&&!this.match&&typeof p.ready==='boolean'){
   member.ready=p.ready;this.publishRoom();return
  }
  if(p.type==='start'){
   const [host,guest]=this.members
   if(seat!==0||!host?.ready||!guest?.ready||this.match)return this.fail(seat,'ホストが、2人の準備完了後に開始できます。')
   const inBattle=(team:TeamMember[])=>this.levelRule==='equalized'?team.map(({id})=>({id,level:10})):team
   this.match=createMatch([inBattle(host.team),inBattle(guest.team)],crypto.getRandomValues(new Uint32Array(1))[0]||1)
   this.arm(turnMs);this.publishState();return
  }
  if(p.type==='move'&&this.match&&typeof p.revision==='number'&&applyMove(this.match,seat,p.move,p.revision)){
   this.arm(this.match.phase==='finished'?finishedMs:turnMs);this.publishState();return
  }
  this.fail(seat,'今はその操作ができません。')
 }
 private dropGuest(c:DataConnection){
  if(c!==this.channel)return
  this.channel=undefined;this.admitted=false;this.pendingPing=undefined;window.clearTimeout(this.helloExpiry);window.clearInterval(this.heartbeat)
  const hadGuest=!!this.members[1];this.members[1]=null;c.close()
  if(this.readyState!==1||!hadGuest)return
  if(this.match){
   if(this.match.phase==='playing'){
    applyMove(this.match,1,{kind:'forfeit'},this.match.revision)
    this.arm(finishedMs);this.publishState()
    this.emit({type:'guest-left'})
   }
  }else if(this.members[0]){
   this.members[0].ready=false;this.arm(lobbyMs);this.publishRoom();this.emit({type:'guest-left'})
  }
 }
 private drop(error:boolean){
  if(this.readyState===3)return
  const c=this.channel,peer=this.peer
  this.channel=undefined;this.peer=undefined;this.pendingPing=undefined;this.readyState=3
  window.clearTimeout(this.expiry);window.clearTimeout(this.helloExpiry);window.clearInterval(this.heartbeat)
  window.removeEventListener('pagehide',this.pageHide)
  c?.close();peer?.destroy()
  if(error)this.onerror?.(new Event('error'))
  this.onclose?.(new Event('close'))
 }
 close(){
  if(this.host&&this.admitted)this.respond(1,{type:'closed',reason:'host-left'})
  this.drop(false)
 }
}
