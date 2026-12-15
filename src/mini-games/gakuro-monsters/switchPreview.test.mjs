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
test('captured partner retains its real hand, earns two wins and evolves',t=>{
 const s=captured(t)
 for(let round=1;round<=2;round++){
  const b=game.encounter(s,'silk'),before=structuredClone({s,b})
  const view=switchPreview(s,b,1)
  assert.deepEqual({s,b},before)
  assert.equal(view.name,game.name('silk'))
  assert.ok(!JSON.stringify(view).includes(game.name('wing')))
  assert.ok(view.enabled&&view.first)
  assert.equal(view.reason,null)
  game.swap(b,1)
  assert.equal(b.energy,view.remaining)
  assert.equal(b.energy,2)
  assert.deepEqual(b.allies,before.b.allies)
  assert.equal(switchPreview(s,b,0).reason,'used')
  game.playCard(s,b,view.first.at)
  assert.equal(b.cardName,view.first.name)
  assert.equal(b.energy,view.remaining-view.first.cost)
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
  assert.equal(game.canEvolve(s.roster[1]),round===2)
  assert.ok(game.valid(s))
 }
 assert.ok(!s.seen.includes('wing'))
 game.evolve(s.roster[1],s)
 assert.equal(switchPreview(s,game.encounter(s,'silk'),1).name,game.name('wing'))
 assert.ok(game.valid(s))
})
test('synthetic frost and blocked states: cost uses incoming active; free cards stay playable',t=>{
 const s=captured(t),b=game.encounter(s,'leaf')
 assert.equal(switchPreview(s,b,-1),undefined)
 assert.equal(switchPreview(s,b,0).reason,'active')
 b.energy=1
 b.allies[1].hand=[0,2]
 for(const frozen of [0,1]){
  b.allies[0].freeze=1-frozen
  b.allies[1].freeze=frozen
  const before=structuredClone(b),v=switchPreview(s,b,1)
  assert.deepEqual(b,before)
  assert.equal(v.enabled,true)
  assert.equal(v.remaining,0)
  assert.deepEqual(v.hand.map(c=>c.cost),[1+frozen,frozen])
  assert.equal(v.first?.at,frozen?undefined:1)
 }
 b.energy=0
 assert.equal(switchPreview(s,b,1).reason,'energy')
 b.energy=3;b.allies[1].hp=0
 assert.equal(switchPreview(s,b,1).reason,'down')
 b.outcome='victory'
 assert.equal(switchPreview(s,b,1).reason,'ended')
 assert.equal(switchPreview(s,b,1).first,undefined)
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
