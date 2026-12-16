import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const desk=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/strategyBoard.ts')
const {advance,finished}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/chainPractice.ts')
test('chain: seeded three-turn match, exact undo, no save writes',()=>{
 for(const id of ['ember','leaf','aqua'])for(let seed=1;seed<=24;seed++){
  const save=game.start(id),copy=structuredClone(save),opening=desk.openBoard(save,0,seed)
  let now=opening
  assert.equal(advance(now,-1),undefined)
  assert.equal(advance(now,99),undefined)
  const exhausted=structuredClone(now)
  exhausted.b.energy=-1
  assert.equal(advance(exhausted,0),undefined)
  assert.equal(game.captureRate(now.local,now.b),0)
  for(let turn=1;turn<=3&&!finished(now);turn++){
   assert.equal(now.b.turn,turn)
   for(let i=0;i<3&&!finished(now);i++){
    const me=game.ally(now.b)
    const at=me.hand.findIndex(n=>game.cost(me.cards[n],now.b)<=now.b.energy)
    if(at<0)break
    const before=structuredClone(now),move=advance(now,at)
    assert.deepEqual(now,before)
    assert.deepEqual(advance(now,at),move)
    assert.equal(move.board.b.played,now.b.played+1)
    now=move.board
   }
   if(!finished(now))now=advance(now,'pass').board
  }
  assert.ok(finished(now))
  assert.equal(advance(now,'pass'),undefined)
  assert.deepEqual(save,copy)
  assert.deepEqual(opening,desk.openBoard(save,0,seed))
 }
})
