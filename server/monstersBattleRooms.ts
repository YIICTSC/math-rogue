import {randomInt} from 'node:crypto'
import type {IncomingMessage} from 'node:http'
import type {Duplex} from 'node:stream'
import {WebSocket,WebSocketServer} from 'ws'
import {applyMove,createMatch,normalizeTeam,viewMatch} from '../src/mini-games/gakuro-monsters/onlineBattleEngine'

type Seat=0|1
type Team=NonNullable<ReturnType<typeof normalizeTeam>>
type Match=ReturnType<typeof createMatch>
type LevelRule='trained'|'equalized'
const equalizedLevel=10
type Member={socket:WebSocket;seat:Seat;team:Team;ready:boolean;room:Room}
type Room={code:string;levelRule:LevelRule;players:[Member|null,Member|null];match?:Match;expires:number}
type CloseReason='opponent-left'|'server'|'timeout'

const path='/gakuro-monsters-battle'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const handshakeMs=20_000
const lobbyMs=8*60_000
const turnMs=120_000
const finishedMs=90_000
const maxSockets=96
const maxRooms=24
const codePattern=/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/
const other=(seat:Seat):Seat=>seat===0?1:0
const validRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value)
const send=(socket:WebSocket,packet:unknown)=>{
 if(socket.readyState!==WebSocket.OPEN)return
 if(socket.bufferedAmount>32_768){socket.terminate();return}
 socket.send(JSON.stringify(packet),err=>{if(err)socket.terminate()})
}
const fail=(socket:WebSocket,message:string)=>send(socket,{type:'error',message})

function createMonstersRooms(allowedOrigins:Set<string>){
 const sockets=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
 const rooms=new Map<string,Room>()
 const liveness=new Map<WebSocket,boolean>()
 let stopped=false

 function code(){
  for(let tries=0;tries<16;tries++){
   const value=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
   if(!rooms.has(value))return value
  }
  return null
 }

 function publishRoom(room:Room,onlySeat?:Seat){
  const players=room.players.map(p=>p?{seat:p.seat,ready:p.ready,team:p.team}:null)
  for(const player of room.players)if(player&&(onlySeat===undefined||player.seat===onlySeat))send(player.socket,{type:'room',code:room.code,seat:player.seat,levelRule:room.levelRule,players,stateSync:1})
 }

 function publishState(room:Room){
  const match=room.match
  if(!match)return
  for(const player of room.players)if(player)send(player.socket,{type:'state',state:viewMatch(match,player.seat)})
 }

 function closeRoom(room:Room,reason:CloseReason){
  rooms.delete(room.code)
  for(const member of room.players){
   if(!member)continue
   send(member.socket,{type:'closed',reason})
   if(member.socket.readyState===WebSocket.OPEN)member.socket.close(1000,'Room closed')
  }
 }

 function expireRoom(room:Room,now:number){
  if(room.expires>now)return false
  if(room.match?.phase==='playing'){
   applyMove(room.match,room.match.turn,{kind:'forfeit'},room.match.revision)
   room.expires=now+finishedMs
   publishState(room)
  }else closeRoom(room,'timeout')
  return true
 }

 function leave(member:Member){
  const {room,seat}=member
  if(rooms.get(room.code)!==room||room.players[seat]!==member)return
  expireRoom(room,Date.now())
  if(rooms.get(room.code)!==room)return
  room.players[seat]=null
  const peer=room.players[other(seat)]
  if(!peer){rooms.delete(room.code);return}
  if(room.match){
   if(room.match.phase==='playing'){
    applyMove(room.match,seat,{kind:'forfeit'},room.match.revision)
    room.expires=Date.now()+finishedMs
    publishState(room)
   }
  }else if(seat===0){
   closeRoom(room,'opponent-left')
  }else{
   peer.ready=false
   room.expires=Date.now()+lobbyMs
   publishRoom(room)
  }
 }

 sockets.on('connection',(socket:WebSocket,request:IncomingMessage)=>{
  if(stopped||(allowedOrigins.size&&(!request.headers.origin||!allowedOrigins.has(request.headers.origin)))){
   socket.close(1008,'Unavailable')
   return
  }
  liveness.set(socket,true)
  let member:Member|undefined
  let budget=18
  let sampled=Date.now()
  let violations=0
  const handshake=setTimeout(()=>{if(!member)socket.close(1008,'Handshake timeout')},handshakeMs)
  handshake.unref()
  socket.on('error',()=>socket.terminate())
  socket.on('pong',()=>liveness.set(socket,true))
  socket.on('close',()=>{
   clearTimeout(handshake)
   liveness.delete(socket)
   if(member){leave(member);member=undefined}
  })
  function malformed(){
   if(++violations>=5)socket.close(1008,'Invalid messages')
   else fail(socket,'通信データを確認できませんでした。')
  }
  socket.on('message',(raw,binary)=>{
   if(stopped)return
   const now=Date.now()
   budget=Math.min(18,budget+(now-sampled)*.009)
   sampled=now
   if(budget<1){if(++violations>=5)socket.close(1008,'Rate limit');return}
   budget--
   if(binary){malformed();return}
   let packet:unknown
   try{packet=JSON.parse(raw.toString())}catch{malformed();return}
   if(!validRecord(packet)||typeof packet.type!=='string'){malformed();return}
   if(!member){
    if(packet.protocol!==1||(packet.type!=='create'&&packet.type!=='join')){malformed();return}
    const team=normalizeTeam(packet.team)
    if(!team){fail(socket,'手持ちを確認できませんでした。');return}
    if(packet.type==='create'){
     const levelRule=packet.levelRule===undefined?'trained':packet.levelRule
     if(levelRule!=='trained'&&levelRule!=='equalized'){fail(socket,'対戦のレベル設定を確認できませんでした。');return}
     const invite=rooms.size<maxRooms?code():null
     if(!invite){fail(socket,'今は部屋を作れません。少し待ってからもう一度お試しください。');return}
     const room:Room={code:invite,levelRule,players:[null,null],expires:now+lobbyMs}
     member={socket,seat:0,team,ready:false,room}
     room.players[0]=member
     rooms.set(invite,room)
    }else{
     const invite=typeof packet.code==='string'&&packet.code.length<=12?packet.code.trim().toUpperCase():''
     const room=codePattern.test(invite)?rooms.get(invite):undefined
     if(!room||room.expires<=now||!room.players[0]||room.players[1]||room.match){
      fail(socket,'参加できる部屋が見つかりません。招待コードと空席を確認してください。')
      return
     }
     member={socket,seat:1,team,ready:false,room}
     room.players[0].ready=false
     room.players[1]=member
     room.expires=now+lobbyMs
    }
    clearTimeout(handshake)
    publishRoom(member.room)
    return
   }
   const {room,seat}=member
   if(rooms.get(room.code)!==room||room.players[seat]!==member)return
   if(expireRoom(room,now))return
   if(packet.type==='state-request'){
    if(typeof packet.requestId!=='number'||!Number.isSafeInteger(packet.requestId)||packet.requestId<1){malformed();return}
    if(room.match)send(socket,{type:'state',state:viewMatch(room.match,seat),requestId:packet.requestId})
    else publishRoom(room,seat)
    return
   }
   if(packet.type==='leave'){
    leave(member)
    member=undefined
    socket.close(1000,'Left room')
    return
   }
   if(packet.type==='ready'){
    if(room.match||typeof packet.ready!=='boolean'){malformed();return}
    if(member.ready!==packet.ready){member.ready=packet.ready;publishRoom(room)}
    return
   }
   if(packet.type==='start'){
    const [host,guest]=room.players
    if(seat!==0||!host?.ready||!guest?.ready||room.match){
     fail(socket,'ホストが、2人の準備完了後に開始できます。')
     return
    }
    const inBattle=(team:Team)=>room.levelRule==='equalized'?team.map(member=>({...member,level:equalizedLevel})):team
    room.match=createMatch([inBattle(host.team),inBattle(guest.team)],randomInt(1,0x100000000))
    room.expires=now+turnMs
    publishState(room)
    return
   }
   if(packet.type==='move'){
    if(!room.match||typeof packet.revision!=='number'||!applyMove(room.match,seat,packet.move,packet.revision)){
     fail(socket,'今はその操作ができません。')
     return
    }
    room.expires=now+(room.match.phase==='finished'?finishedMs:turnMs)
    publishState(room)
    return
   }
   malformed()
  })
 })

 const heartbeat=setInterval(()=>{
  for(const [socket,alive] of liveness){
   if(!alive){socket.terminate();continue}
   liveness.set(socket,false)
   if(socket.readyState===WebSocket.OPEN)socket.ping()
  }
 },25_000)
 heartbeat.unref()
 const expire=setInterval(()=>{
  const now=Date.now()
  for(const room of rooms.values())expireRoom(room,now)
 },1_000)
 expire.unref()

 return {sockets,close(){
  stopped=true
  clearInterval(heartbeat)
  clearInterval(expire)
  for(const room of rooms.values())closeRoom(room,'server')
  for(const socket of sockets.clients)if(socket.readyState===WebSocket.OPEN)socket.close(1001,'Server restarting')
  sockets.close()
 }}
}

let instance:ReturnType<typeof createMonstersRooms>|undefined
export function monstersBattleUpgrade(req:IncomingMessage,socket:Duplex,head:Buffer,allowedOrigins:Set<string>){
 if(req.url!==path)return false
 if(allowedOrigins.size&&(!req.headers.origin||!allowedOrigins.has(req.headers.origin))){socket.destroy();return true}
 const service=instance??=createMonstersRooms(allowedOrigins)
 if(service.sockets.clients.size>=maxSockets){socket.destroy();return true}
 service.sockets.handleUpgrade(req,socket,head,ws=>service.sockets.emit('connection',ws,req))
 return true
}
export function closeMonstersBattleRooms(){instance?.close();instance=undefined}
