import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {build} from 'esbuild'

const {outputFiles}=await build({stdin:{
 contents:"export {createIslandVisitPeerAdapter} from './src/mini-games/gakuro-island/islandVisitPeerTransport';",
 resolveDir:process.cwd(),loader:'js',
},bundle:true,write:false,platform:'node',format:'cjs',define:{'import.meta.env':'{}'},external:['peerjs']})
// The injected factory is the transport under test; no browser/network globals are needed.
const mod={exports:{}}
new Function('require','module','exports',outputFiles[0].text)(name=>{
 if(name==='peerjs')return class UnusedPeer{}
 throw new Error('Unexpected external '+name)
},mod,mod.exports)
const {createIslandVisitPeerAdapter}=mod.exports
const nextBeat=()=>new Promise(resolve=>setImmediate(resolve))
const peers=new Map()
let serial=0
class Link extends EventEmitter{
 open=false
 dataChannel={readyState:'connecting',bufferedAmount:0}
 constructor(peer,metadata){super();this.peer=peer;this.metadata=metadata}
 send(raw){queueMicrotask(()=>{if(this.pair.open)this.pair.emit('data',raw)})}
 close(){if(!this.open)return;for(const link of [this,this.pair]){
  link.open=false;link.dataChannel.readyState='closed';link.emit('close')
 }}
}
class FakePeer extends EventEmitter{
 destroyed=false
 disconnected=false
 reconnects=0
 connects=0
 constructor(id){super();this.id=id??'guest-'+(++serial);peers.set(this.id,this);queueMicrotask(()=>this.emit('open',this.id))}
 reconnect(){this.reconnects++;this.disconnected=false;queueMicrotask(()=>this.emit('open',this.id))}
 loseSignal(){this.disconnected=true;this.emit('disconnected',this.id)}
 loseNetwork(){this.emit('error',{type:'network'});this.loseSignal()}
 connect(id,{metadata}){
  this.connects++
  const opposite=peers.get(id)
  const here=new Link(id,metadata),there=new Link(this.id,metadata)
  here.pair=there;there.pair=here;this.link=here
  queueMicrotask(()=>{
   opposite.emit('connection',there)
   for(const link of [here,there]){link.open=true;link.dataChannel.readyState='open';link.emit('open')}
  })
  return here
 }
 destroy(){if(this.destroyed)return;this.destroyed=true;this.link?.close();peers.delete(this.id);this.emit('close')}
}
const common={options:{},factory:id=>new FakePeer(id),origin:'https://example.com',
 project:()=>({version:1,access:'view-only',width:2,height:2,terrain:['grass','bridge','plaza','sea']})}
let prep=0
const host=createIslandVisitPeerAdapter({...common,prepareLiveHost:()=>{prep++;return true}})
const guest=createIslandVisitPeerAdapter(common)
try{
 host.open({confirmed:true});await nextBeat()
 assert.equal(host.getSnapshot().phase,'hosting')
 const {code}=host.getSnapshot()
 guest.request(code);await nextBeat()
 assert.equal(guest.getSnapshot().phase,'waiting')
 const seat=host.getSnapshot().guests[0].seat
 host.decide('approve',seat);await nextBeat()
 assert.equal(guest.getSnapshot().phase,'viewing')
 const hostPeer=[...peers.values()].find(p=>!p.id.startsWith('guest-'))
 const guestPeer=[...peers.values()].find(p=>p.id.startsWith('guest-'))
 hostPeer.loseNetwork();guestPeer.loseSignal();await nextBeat()
 assert.equal(hostPeer.reconnects,1);assert.equal(guestPeer.reconnects,1)
 assert.equal(host.getSnapshot().code,code)
 assert.equal(host.getSnapshot().guests[0].approved,true)
 assert.equal(guest.getSnapshot().phase,'viewing')
 assert.equal(prep,1,'signaling reconnection must not reinitialize the island')
 assert.equal(guestPeer.connects,1,'signaling reconnection must not replace the working data link')
 guestPeer.link.close();await nextBeat()
 assert.equal(guest.getSnapshot().phase,'ended','a real data-link loss still ends host-mode guest access')
 assert.equal(host.getSnapshot().phase,'hosting')
 console.log('PASS Island signaling outage preserves invite, approved visit and data link; real data loss ends access')
}finally{guest.clear();host.clear()}
