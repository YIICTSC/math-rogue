import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const {switchPreview}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/switchPreview.ts')
function captured(t){
 let seed=4104
 t.mock.method(Math,'random',()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296))
 const s=game.start('ember'),first=game.encounter(s,'silk')
 game.castNet(s,first,0)
 assert.equal(first.outcome,'caught')
 game.settle(s,first)
 assert.deepEqual(s.squad,[0,1])
 return s
}
test('captured partner retains its real hand, earns seven wins and evolves',t=>{
 const s=captured(t)
 for(let round=1;round<=7;round++){
  const b=game.encounter(s,'silk')
  b.foe.hand=[0,1,2,3,4]
  const before=structuredClone({s,b}),view=switchPreview(s,b,1)
  assert.deepEqual({s,b},before)
  assert.equal(view.name,game.name('silk'))
  assert.ok(!JSON.stringify(view).includes(game.name('wing')))
  assert.equal(view.enabled,true)
  assert.equal(view.reason,null)
  assert.equal(view.cost,1)
  assert.equal(view.forecast.attack,true)
  assert.equal(view.forecast.loss,game.enemyPreview(s,{...b,active:1}).loss)
  assert.equal(view.forecast.statusLoss,Math.min(b.allies[1].hp-view.forecast.loss,4))
  assert.equal(view.forecast.totalLoss,view.forecast.loss+view.forecast.statusLoss)
  assert.equal(game.swapAndEndTurn(s,b,1),true)
  assert.equal(b.active,1)
  assert.equal(b.turn,before.b.turn+1)
  assert.equal(b.energy,3)
  assert.equal(b.swapped,false)
  assert.deepEqual(b.allies[0],before.b.allies[0])
  assert.equal(before.b.allies[1].hp-b.allies[1].hp,view.forecast.totalLoss)
  assert.equal(switchPreview(s,b,0).enabled,true) // the next player turn has begun
  for(let action=0;action<100&&!b.outcome;action++){
   const a=game.ally(b)
   const options=a.hand.map((n,i)=>({i,cost:game.cost(a.cards[n],b),loss:game.preview(s,b,i).loss}))
   const next=options.filter(c=>c.cost<=b.energy).sort((x,y)=>y.loss-x.loss)[0]
   if(next)game.playCard(s,b,next.i)
   else game.endTurn(s,b)
  }
  assert.equal(b.outcome,'victory')
  assert.equal(b.active,1)
  game.settle(s,b)
  assert.equal(s.roster[0].xp,10)
  assert.equal(s.roster[1].xp,round*10)
  assert.equal(s.roster[1].bond,round)
  assert.equal(game.trainingWins(s.roster[1]),round)
  assert.equal(game.trainingWins(s.roster[0]),0)
  assert.equal(game.canEvolve(s.roster[1]),round===7)
  assert.ok(game.valid(s))
 }
 assert.ok(!s.seen.includes('wing'))
 game.evolve(s.roster[1],s)
 assert.equal(switchPreview(s,game.encounter(s,'silk'),1).name,game.name('wing'))
 assert.ok(game.valid(s))
})
test('preview targets the incoming ally with enemy attack/support and guards invalid swaps',t=>{
 const s=captured(t),b=game.encounter(s,'leaf')
 assert.equal(switchPreview(s,b,-1),undefined)
 assert.equal(switchPreview(s,b,0).reason,'active')
 b.energy=1
 b.allies[1].guard=5
 b.foe.hand=[0,1]
 const before=structuredClone(b),v=switchPreview(s,b,1)
 assert.deepEqual(b,before)
 assert.equal(v.enabled,true)
 assert.equal(v.cost,1)
 assert.equal(v.forecast.attack,true)
 assert.equal(v.forecast.loss,game.enemyPreview(s,{...b,active:1}).loss)
 assert.ok(v.forecast.loss<game.enemyPreview(s,b).loss)
 b.foe.hand=[1,0]
 const support=switchPreview(s,b,1)
 assert.equal(support.enabled,true)
 assert.equal(support.forecast.attack,false)
 b.energy=0
 assert.equal(switchPreview(s,b,1).reason,'energy')
 b.energy=3;b.swapped=true
 assert.equal(switchPreview(s,b,1).reason,'used')
 b.swapped=false;b.allies[1].hp=0
 assert.equal(switchPreview(s,b,1).reason,'down')
 b.outcome='victory'
 const ended=switchPreview(s,b,1)
 assert.equal(ended.reason,'ended')
 assert.equal(ended.forecast,undefined)
})
test('forced replacement preserves reserve hand without marking a manual swap',t=>{
 const s=captured(t),b=game.encounter(s,'silk')
 const hand=[...b.allies[1].hand]
 for(let i=0;i<50&&b.active===0;i++)game.endTurn(s,b)
 assert.equal(b.active,1)
 assert.equal(b.swapped,false)
 assert.equal(b.energy,3)
 assert.deepEqual(game.ally(b).hand,hand)
})
