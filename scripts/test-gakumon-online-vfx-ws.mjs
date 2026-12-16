import assert from 'node:assert/strict'
import {WebSocket} from 'ws'
import {once} from 'node:events'
const url='ws://127.0.0.1:4618/gakuro-monsters-battle'
function listen(){
 const socket=new WebSocket(url,{origin:'http://localhost:4618'})
 let frames=[]
 socket.on('message',raw=>frames.push(JSON.parse(String(raw))))
 const get=async pred=>{
  for(let i=0;i<100;i++){
   const j=frames.findIndex(pred)
   if(j>=0){const v=frames[j];frames=frames.slice(j+1);return v}
   const error=frames.find(x=>x.type==='error')
   if(error)throw Error(error.message)
   await new Promise(r=>setTimeout(r,35))
  }
  throw Error('Timed out with '+JSON.stringify(frames))
 }
 return {socket,opened:once(socket,'open'),get,send:p=>socket.send(JSON.stringify(p))}
}
const host=listen(), guest=listen()
await Promise.all([host.opened,guest.opened])
const team=[{id:'ember',level:1}]
try{
 host.send({type:'create',protocol:1,team})
 const {code}=await host.get(p=>p.type==='room')
 guest.send({type:'join',protocol:1,code,team})
 await Promise.all([host.get(p=>p.type==='room'&&p.players.every(Boolean)),guest.get(p=>p.type==='room'&&p.players.every(Boolean))])
 host.send({type:'ready',ready:true});guest.send({type:'ready',ready:true})
 await Promise.all([host.get(p=>p.type==='room'&&p.players.every(x=>x?.ready)),guest.get(p=>p.type==='room'&&p.players.every(x=>x?.ready))])
 host.send({type:'start'})
 const first=await Promise.all([host.get(p=>p.type==='state'),guest.get(p=>p.type==='state')])
 const actor=first[0].state.turn, sender=actor===0?host:guest
 const initial=first[actor].state, card=initial.hand.findIndex(x=>x.name==='火の粉')
 assert(card>=0)
 sender.send({type:'move',revision:initial.revision,move:{kind:'card',index:card}})
 const states=(await Promise.all([host.get(p=>p.type==='state'&&p.state.revision>initial.revision),guest.get(p=>p.type==='state'&&p.state.revision>initial.revision)])).map(x=>x.state)
 assert.equal(states[0].revision,states[1].revision)
 const log=states.map(p=>p.log.find(l=>l.visual?.revision===p.revision))
 assert.deepEqual(log[0],log[1])
 assert.equal(log[0].seat,actor)
 assert.equal(log[0].visual.name,'火の粉')
 assert.equal(log[0].visual.outcome.poison,2)
 assert.equal(log[0].visual.outcome.damage,initial.players[1-actor].team[0].hp-states[actor].players[1-actor].team[0].hp)
 assert(!JSON.stringify(log).includes('pile'))
 sender.send({type:'move',revision:states[actor].revision,move:{kind:'pass'}})
 const after=await Promise.all([host.get(p=>p.type==='state'&&p.state.revision>states[0].revision),guest.get(p=>p.type==='state'&&p.state.revision>states[1].revision)])
 assert(after.every(({state})=>!state.log.some(l=>l.visual?.revision===state.revision)))
 console.log('PASS distinct WebSocket host + guest receive identical resolved fire/poison event; passing does not replay VFX')
}finally{host.socket.close();guest.socket.close()}
