import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {WebSocket} from 'ws'

const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function waitFor(sample,label){
 for(let n=0;n<400;n++){const v=await sample();if(v)return v;await delay(25)}
 throw new Error('Timed out waiting for '+label)
}
const reserved=createServer()
reserved.listen(0,'127.0.0.1')
await once(reserved,'listening')
const port=reserved.address().port
await new Promise(resolve=>reserved.close(resolve))
const origin='http://127.0.0.1:4197'
const child=spawn(process.execPath,['server/dist/index.mjs'],{env:{...process.env,PORT:String(port),ALLOWED_ORIGINS:origin},stdio:['ignore','inherit','inherit']})
const clients=new Set()
const endpoint='ws://127.0.0.1:'+port+'/gakuro-monsters-battle'
async function open(source=origin){
 const socket=new WebSocket(endpoint,{origin:source})
 clients.add(socket)
 const events=[]
 socket.on('message',raw=>events.push(JSON.parse(raw.toString())))
 socket.on('error',()=>{})
 await waitFor(()=>socket.readyState===WebSocket.OPEN||socket.readyState===WebSocket.CLOSED,'socket handshake')
 return {
  socket,events,
  send:v=>socket.send(JSON.stringify(v)),
  wait:(predicate,from=0)=>waitFor(()=>events.slice(from).find(predicate),'room packet'),
 }
}
try{
 const info=await waitFor(()=>fetch('http://127.0.0.1:'+port+'/health').then(r=>r.json()).then(info=>info.ok?info:false).catch(()=>false),'server health')
 assert.equal(info.features.monstersBattle,1)
 const denied=await open('http://127.0.0.1:4198')
 assert.equal(denied.socket.readyState,WebSocket.CLOSED,'server honors configured origin policy')
 const host=await open(),guest=await open(),extra=await open()
 const hostTeam=[{id:'ember',level:3},{id:'aqua',level:2}],guestTeam=[{id:'leaf',level:4}]
 host.send({type:'create',protocol:1,team:[{id:'missing',level:99}]})
 await host.wait(x=>x.type==='error')
 host.send({type:'create',protocol:1,team:hostTeam})
 const hostRoom=await host.wait(x=>x.type==='room')
 assert.match(hostRoom.code,/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/)
 assert.equal(hostRoom.seat,0)
 assert.equal(hostRoom.stateSync,1)
 assert.equal(hostRoom.levelRule,'trained')
 assert.equal(hostRoom.players[1],null)
 assert.deepEqual(hostRoom.players[0].team,hostTeam)
 guest.send({type:'join',protocol:1,code:hostRoom.code,team:guestTeam})
 const guestRoom=await guest.wait(x=>x.type==='room')
 assert.equal(guestRoom.seat,1)
 assert.equal(guestRoom.levelRule,'trained')
 assert.deepEqual(guestRoom.players.map(x=>x.team),[hostTeam,guestTeam])
 extra.send({type:'join',protocol:1,code:hostRoom.code,team:guestTeam})
 await extra.wait(x=>x.type==='error')
 assert.equal(extra.events.some(x=>x.type==='room'||x.type==='state'),false)
 let n=guest.events.length
 guest.send({type:'start'})
 await guest.wait(x=>x.type==='error',n)
 host.send({type:'ready',ready:true})
 guest.send({type:'ready',ready:true})
 await host.wait(x=>x.type==='room'&&x.players.every(p=>p?.ready))
 host.send({type:'start'})
 const views=(await Promise.all([host,guest].map(c=>c.wait(x=>x.type==='state')))).map(x=>x.state)
 assert.equal(views[0].phase,'playing')
 assert.equal(views[0].revision,views[1].revision)
 assert.deepEqual(views.map(s=>s.seat),[0,1])
 assert.equal(views[0].players[0].team[0].level,3)
 assert.equal(views[1].players[1].team[0].level,4)
 assert(views.every(v=>Array.isArray(v.hand)&&v.players.every(p=>!('hand' in p)&&!('deck' in p)&&!('nickname' in p))))
 const peers=[host,guest],turn=views[0].turn,revision=views[0].revision
 const waiting=peers[1-turn],active=peers[turn]
 n=waiting.events.length
 waiting.send({type:'move',revision,move:{kind:'pass'}})
 await waiting.wait(x=>x.type==='error',n)
 n=active.events.length
 active.send({type:'move',revision:revision+100,move:{kind:'pass'}})
 await active.wait(x=>x.type==='error',n)
 active.send({type:'move',revision,move:{kind:'pass'}})
 const next=(await Promise.all(peers.map(c=>c.wait(x=>x.type==='state'&&x.state.revision>revision)))).map(x=>x.state)
 assert(next.every(x=>x.turn===1-turn&&x.phase==='playing'))
 // Treat the unsolicited turn broadcast as lost: request it from the same seat.
 n=waiting.events.length
 const otherStart=active.events.length
 waiting.send({type:'state-request',requestId:73})
 const caughtUp=await waiting.wait(x=>x.type==='state'&&x.requestId===73,n)
 assert.deepEqual(caughtUp.state,next[1-turn])
 assert.equal(active.events.slice(otherStart).some(x=>x.requestId===73),false,'snapshot only goes to its requesting seat')
 waiting.send({type:'state-request',requestId:74})
 const unchanged=await waiting.wait(x=>x.type==='state'&&x.requestId===74,n)
 assert.equal(unchanged.state.revision,revision+1,'reading twice cannot replay a move')
 guest.socket.terminate()
 const result=(await host.wait(x=>x.type==='state'&&x.state.phase==='finished')).state
 assert.equal(result.winner,0,'disconnect during active match is a loss for departing guest')
 assert.equal(extra.events.some(x=>x.type==='state'),false)
 // Leaving before play reopens only the invited slot and resets the remaining seat.
 const lobbyHost=await open(),lobbyGuest=await open(),replacement=await open()
 lobbyHost.send({type:'create',protocol:1,team:hostTeam})
 const lobby=(await lobbyHost.wait(x=>x.type==='room')).code
 lobbyGuest.send({type:'join',protocol:1,code:lobby,team:guestTeam})
 await lobbyGuest.wait(x=>x.type==='room')
 lobbyHost.send({type:'ready',ready:true})
 await lobbyHost.wait(x=>x.type==='room'&&x.players[0]?.ready)
 n=lobbyHost.events.length
 lobbyGuest.send({type:'leave'})
 await lobbyHost.wait(x=>x.type==='room'&&!x.players[0]?.ready&&!x.players[1],n)
 replacement.send({type:'join',protocol:1,code:lobby,team:guestTeam})
 await replacement.wait(x=>x.type==='room'&&x.seat===1)
 lobbyHost.send({type:'leave'})
 await replacement.wait(x=>x.type==='closed'&&x.reason==='opponent-left')
 // Equalization is frozen on the host's room, and the guest cannot override it.
 const balancedHost=await open(),balancedGuest=await open()
 balancedHost.send({type:'create',protocol:1,team:hostTeam,levelRule:'invalid'})
 await balancedHost.wait(x=>x.type==='error')
 assert.equal(balancedHost.events.some(x=>x.type==='room'),false)
 const grownTeam=[{id:'leaf',level:20}]
 balancedHost.send({type:'create',protocol:1,team:hostTeam,levelRule:'equalized'})
 const balancedRoom=await balancedHost.wait(x=>x.type==='room'&&x.levelRule==='equalized')
 balancedGuest.send({type:'join',protocol:1,code:balancedRoom.code,team:grownTeam,levelRule:'trained'})
 const balancedJoined=await balancedGuest.wait(x=>x.type==='room'&&x.levelRule==='equalized')
 assert.deepEqual(balancedJoined.players.map(x=>x.team),[hostTeam,grownTeam],'room team keeps original trained levels')
 balancedHost.send({type:'ready',ready:true})
 balancedGuest.send({type:'ready',ready:true})
 await balancedHost.wait(x=>x.type==='room'&&x.players.every(p=>p?.ready))
 balancedHost.send({type:'start'})
 const equalizedViews=await Promise.all([balancedHost,balancedGuest].map(c=>c.wait(x=>x.type==='state')))
 for(const {state} of equalizedViews)assert.deepEqual(state.players.map(p=>p.team.map(m=>m.level)),[[10,10],[10]],'both players see authoritative Lv.10')
 console.log('PASS Monsters level rules: trained default, frozen host-selected equalization, original lobby levels unchanged')
 console.log('PASS Monsters real WebSocket: create/join/ready/start, allowlisted Origin, 2 seats, private hand, stale/wrong turns, synchronized next turn, disconnect and lobby cleanup')
}finally{
 for(const socket of clients)socket.terminate()
 if(child.exitCode===null){child.kill('SIGTERM');await Promise.race([once(child,'exit'),delay(6000)]);if(child.exitCode===null)child.kill('SIGKILL')}
}
