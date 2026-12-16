import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const reload=s=>game.migrate(JSON.parse(JSON.stringify(s)))
function stars(){
 // Synthetic save starts before the stone tablet. No post-observation flags.
 const s=game.start('aqua')
 for(const id of game.wildlife)game.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,region:'stars',
  x:game.runePoint[0],y:game.runePoint[1],wins:['member','captain','waterMember','waterCaptain',
  'mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain']})
 assert.deepEqual(reload(s),s)
 return s
}
const samples=['masked','band']
function discover(){
 const s=stars()
 assert.ok(game.finishRunes(s,[1,3,5,2,4,1]))
 assert.ok(game.markSkyTrace(s,samples,'band'))
 return s
}
test('two observations after the tablet, no new save keys or direct adult catch',()=>{
 const s=stars()
 assert.deepEqual(game.ids.slice(64,68),['earbat','sonarwing','starroller','skybeetle'])
 assert.equal(game.markSkyTrace(s,samples,'band'),false)
 assert.equal(game.valid({...s,seen:[...s.seen,'starroller']}),false)
 assert.ok(game.finishRunes(s,[1,3,5,2,4,1]))
 const before=structuredClone(s)
 for(const bad of [[],['band'],['band','band'],['masked','masked'],[...samples,'band'],null]){
  assert.equal(game.markSkyTrace(s,bad,'band'),false)
 }
 assert.equal(game.markSkyTrace(s,samples,'masked'),false)
 const early=game.encounter(s,'starroller')
 assert.equal(game.captureRate(s,early),0)
 game.castNet(s,early,0)
 assert.equal(early.outcome,null)
 game.settle(s,early)
 assert.deepEqual(s,before)
 assert.equal(game.markSkyTrace({...s,x:0},samples,'band'),false)
 assert.equal(game.markSkyTrace({...s,region:'snow'},samples,'band'),false)
 assert.equal(game.markSkyTrace(s,['band','masked'],'band'),true)
 assert.equal(game.markSkyTrace(s,samples,'band'),false)
 assert.deepEqual(s,{...before,seen:[...before.seen,'starroller']})
 assert.equal(game.captureRate(s,game.encounter(s,'skybeetle')),0)
 assert.equal(game.valid({...s,seen:[...s.seen,'skybeetle']}),false)
 assert.deepEqual(reload(s),s)
})
test('discovery survives travel; stale encounters do not settle; normal progression persists',()=>{
 let s=discover()
 const off=game.encounter(s,'starroller')
 game.castNet(s,off,0)
 assert.equal(off.outcome,'caught')
 game.travel(s,'snow')
 const away=structuredClone(s)
 game.settle(s,off)
 assert.deepEqual(s,away)
 assert.equal(game.captureRate(s,off),0)
 s=reload(s)
 game.travel(s,'stars')
 ;[s.x,s.y]=game.runePoint
 assert.ok(game.atSkyTrace(s))
 const b=game.encounter(s,'starroller')
 game.castNet(s,b,0);game.settle(s,b)
 s=reload(s)
 assert.equal(s.roster[1].id,'starroller')
 assert.equal(game.moves(s.roster[1]).length,4)
 for(let i=0;i<2;i++){
  const trial=game.encounter(s,'starroller')
  game.swap(trial,1);game.castNet(s,trial,0);game.settle(s,trial)
 }
 assert.equal(game.moves(s.roster[1]).length,5)
 assert.equal(game.canEvolve(s.roster[1]),false,'net XP cannot replace wins')
 for(let i=0;i<6;i++){const b=game.encounter(s,'starroller');game.swap(b,1);b.foe.hp=0;b.outcome='victory';game.settle(s,b)}
 assert.ok(game.canEvolve(s.roster[1]))
 game.evolve(s.roster[1],s)
 s=reload(s)
 assert.equal(s.roster[1].id,'skybeetle')
 assert.equal(game.moves(s.roster[1]).length,6)
 assert.equal(game.captureRate(s,game.encounter(s,'skybeetle')),0)
})
test('synthetic ordered hands: momentum grows without spending guard and counters do not stack',()=>{
 const s=discover()
 s.roster.push(game.friend('skybeetle'));s.squad=[1]
 const b=game.encounter(s,'wisp','starsMember'),a=game.ally(b)
 a.hand=[1,4,2,3]
 const before=game.preview(s,b,3).raw
 game.playCard(s,b,0)
 assert.equal(a.counter,4)
 game.playCard(s,b,0)
 assert.equal(a.counter,7)
 game.playCard(s,b,0)
 const guard=a.guard
 assert.equal(game.preview(s,b,0).raw,before+2)
 game.playCard(s,b,0)
 assert.equal(a.guard,guard)
})
