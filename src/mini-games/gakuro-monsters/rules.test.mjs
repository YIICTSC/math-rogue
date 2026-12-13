import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
test('capture, six-member limit, reserves, study, learn, evolve, integrity guard',()=>{
 const save=game.start('ember')
 for(let i=0;i<7;i++){
  const b=game.encounter(save,'silk')
  const before=game.captureRate(save,b);b.foe.hp=1
  assert.ok(game.captureRate(save,b)>before)
  game.castNet(save,b,0);assert.equal(b.outcome,'caught')
  game.settle(save,b)
 }
 assert.equal(save.roster.length,8);assert.equal(save.squad.length,6)
 assert.equal(save.roster[1].id,'silk')
 assert.equal(game.valid(JSON.parse(JSON.stringify(save))),true)
 const leader=save.roster[0]
 assert.equal(game.moves(leader).length,5)
 game.evolve(leader,save);assert.equal(leader.id,'blaze')
 assert.equal(game.moves(leader).length,6)
 assert.deepEqual(save.seen,['ember','silk','blaze'])
 game.learn(save);assert.equal(leader.xp,73)
 for(const invalid of [{version:7},{x:-1},{squad:[0,0]},{squad:[0,30]},{roster:[{id:'__proto__'}]}])assert.equal(game.valid({...save,...invalid}),false)
})
test('duel cannot capture, swapping preserves decks, energy and per-turn locks',()=>{
 const save=game.start('aqua')
 save.roster.push(game.friend('leaf'));save.squad.push(1)
 const b=game.encounter(save,'wing','captain')
 game.castNet(save,b,0)
 assert.equal(b.outcome,null);assert.equal(b.energy,3)
 const hand=b.allies[0].hand.slice()
 game.swap(b,1);game.swap(b,0)
 assert.equal(b.energy,2);assert.equal(b.active,1)
 assert.deepEqual(b.allies[0].hand,hand)
 game.endTurn(save,b)
 assert.equal(b.energy,3);assert.equal(b.turn,2)
 game.swap(b,0);assert.deepEqual(game.ally(b).hand,hand)
})
test('host block-based and cost calculations, debuff, defeat and victory',()=>{
 const s=game.start('aqua'),b=game.encounter(s,'ember','member')
 b.allies[0].hand=[1,3,1]
 game.playCard(s,b,0)
 assert.equal(game.ally(b).guard>=8,true)
 game.playCard(s,b,0)
 assert.equal(b.energy,1);assert.ok(b.foe.hp<=b.foe.max-13)
 b.energy=0;game.playCard(s,b,0);assert.equal(game.ally(b).hand.length,1)
 b.foe.venom=b.foe.hp
 game.endTurn(s,b);assert.equal(b.outcome,'victory')
 game.settle(s,b);assert.deepEqual(s.wins,['member'])
 const b2=game.encounter(s,'silk','captain')
 b2.foe.hand=[0];game.ally(b2).hp=1
 game.endTurn(s,b2);assert.equal(b2.outcome,'defeat')
})
test('all species run through many deck cycles, with no damage or energy underflow',()=>{
 for(const id of game.ids){
  const save=game.start(id),b=game.encounter(save,id,'captain')
  for(let i=0;i<80;i++){
   for(let j=0;j<5;j++)game.playCard(save,b,0)
   game.endTurn(save,b)
   assert.ok(game.intent(b));assert.ok(b.energy>=0&&b.foe.hp>=0&&game.ally(b).hp>=0)
   if(b.outcome)break
  }
  assert.ok(b.outcome)
 }
})
