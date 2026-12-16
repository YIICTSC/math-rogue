import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
try {
 const {createMatch,applyMove,viewMatch}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/onlineBattleEngine.ts')
 const {battleMarks}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/battleMarkData.ts')
 test('both players see the same public visual effects derived from real state changes',()=>{
  const match=createMatch([[{id:'ember',level:1}],[{id:'leaf',level:1}]])
  const seat=match.turn
  // This specialist test enters through the authoritative match engine, not client-enumerated move metadata.
  match.players[seat].team[0].cards[0]={...match.players[0].team[0].cards[0],name:'火の粉',poison:2,damage:5}
  match.players[seat].team[0].hand=[0]
  assert(applyMove(match,seat,{kind:'card',index:0},match.revision))
  const a=viewMatch(match,0),b=viewMatch(match,1), event=a.log.find(l=>l.visual?.revision===a.revision)
  assert(event?.visual)
  assert.deepEqual(event.visual,b.log.find(l=>l.visual?.revision===b.revision).visual)
  assert(battleMarks(event.visual.outcome,event.visual.kind).some(m=>m.kind==='poison'))
  assert(!JSON.stringify(event.visual).includes('pile'))
  event.visual.outcome.damage=123
  assert.notEqual(viewMatch(match,0).log.find(l=>l.visual).visual.outcome.damage,123,'view must not alias server state')
  assert(applyMove(match,seat,{kind:'pass'},match.revision))
  assert.equal(viewMatch(match,0).log.find(l=>l.visual?.revision===match.revision),undefined,'later moves cannot replay a stale effect')
 })
} finally {await server.close()}
