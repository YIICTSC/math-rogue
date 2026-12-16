import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')

function battle(){
 const s=bio.start('leaf')
 s.roster.push(bio.friend('aqua'))
 s.squad=[0,1]
 const b=bio.encounter(s,'basalt','mineCaptain')
 b.foe.hand=[0,1,4,3,2]
 b.allies[1].pile=[0,1,2,3,4]
 return [s,b]
}

test('a voluntary swap targets the incoming member with exactly one enemy move and renews input',()=>{
 const [s,b]=battle()
 const initialSave=structuredClone(s)
 const expected=structuredClone(b)
 const foeDiscard=b.foe.discard.length
 assert.equal(bio.swap(expected,1),true)
 bio.endTurn(s,expected)
 assert.equal(bio.swapAndEndTurn(s,b,1),true)
 assert.deepEqual(b,expected)
 assert.equal(b.active,1)
 assert.equal(b.allies[0].hp,b.allies[0].max)
 assert.ok(b.allies[1].hp<b.allies[1].max)
 assert.equal(b.foe.discard.length,foeDiscard+1)
 assert.equal(b.turn,2)
 assert.equal(b.energy,3)
 assert.deepEqual(s,initialSave)
})

test('the switch still follows the forecast when the foe defends',()=>{
 const [s,b]=battle()
 b.foe.hand=[1,0,4,3,2]
 assert.equal(bio.enemyPreview(s,b).attack,false)
 const hp=b.allies[1].hp
 assert.equal(bio.swapAndEndTurn(s,b,1),true)
 assert.equal(b.allies[1].hp,hp)
 assert.ok(b.foe.guard>0)
 assert.equal(b.turn,2)
})

test('venom can decide a victory before the opponent plays',()=>{
 const [s,b]=battle()
 b.foe.hp=1;b.foe.venom=1
 const hand=[...b.foe.hand], incoming=b.allies[1].hp
 assert.equal(bio.swapAndEndTurn(s,b,1),true)
 assert.equal(b.active,1)
 assert.equal(b.outcome,'victory')
 assert.equal(b.allies[1].hp,incoming)
 assert.deepEqual(b.foe.hand,hand)
 assert.equal(b.turn,1)
})

test('invalid swaps are no-ops and forced replacement after a KO gets no additional enemy action',()=>{
 for(const [index,patch] of [[0,()=>{}],[-1,()=>{}],[1.5,()=>{}],[2,()=>{}],[1,b=>{b.allies[1].hp=0}],[1,b=>{b.energy=0}],[1,b=>{b.swapped=true}],[1,b=>{b.outcome='victory'}]]){
  const [s,b]=battle()
  patch(b)
  const before=structuredClone(b)
  assert.equal(bio.swapAndEndTurn(s,b,index),false)
  assert.deepEqual(b,before)
 }
 const [s,b]=battle()
 b.allies[1].hp=1
 const discard=b.foe.discard.length
 assert.ok(bio.swapAndEndTurn(s,b,1))
 assert.equal(b.allies[1].hp,0)
 assert.equal(b.active,0)
 assert.equal(b.allies[0].hp,b.allies[0].max)
 assert.equal(b.foe.discard.length,discard+1)
 assert.equal(b.turn,2)
})
