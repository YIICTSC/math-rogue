import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const Coach=(await server.ssrLoadModule('/src/mini-games/gakuro-monsters/CounterCoach.tsx')).default
const {renderToStaticMarkup}=await import('react-dom/server')
const {createElement}=await import('react')
const show=(s,b,en=false)=>renderToStaticMarkup(createElement(Coach,{s,b,t:(ja,english)=>en?english:ja}))
test('native counter timing: guard and dive before returning the wave',t=>{
 let seed=13*104729
 t.mock.method(Math,'random',()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296))
 const s=game.start('tide')
 Object.assign(s.roster[0],{xp:60,bond:5})
 const b=game.encounter(s,'basalt','mineCaptain')
 assert.equal(show(s,b),'')
 for(let i=0;i<3;i++)game.endTurn(s,b)
 assert.equal(b.foe.counter,10)
 const snapshot=structuredClone({s,b}),prior=seed
 assert.match(show(s,b),/↩10 → [0-9]/)
 assert.equal(seed,prior)
 assert.deepEqual({s,b},snapshot)
 const me=game.ally(b),hp=me.hp
 game.playCard(s,b,me.hand.indexOf(1))
 assert.match(show(s,b,true),/↩2 → 0/)
 game.playCard(s,b,me.hand.indexOf(2))
 assert.equal(show(s,b),'')
 game.playCard(s,b,me.hand.indexOf(3))
 assert.equal(hp,me.hp)
})
test('synthetic hands: cost, attack with late block, wrong match, settled battle',()=>{
 const s=game.start('tide')
 s.roster[0].nature=0 // The defense nature adds +1 guard and changes the expected counter.
 const b=game.encounter(s,'basalt','mineCaptain')
 const a=game.ally(b)
 b.foe.counter=10
 a.hand=[3,1];b.energy=1
 assert.match(show(s,b),/攻撃は見送ろう/)
 assert.match(show(s,b,true),/skip attacking/)
 b.energy=0
 assert.equal(show(s,b),'')
 b.energy=3
 for(const hand of [[3],[1],[0,3]]){
  a.hand=hand
  assert.equal(show(s,b),'')
 }
 a.hand=[3,1]
 assert.match(show(s,b),/泡の鎧 → 波返し.*↩10 → 2/)
 assert.equal(show(s,{...b,school:'mineMember'}),'')
 assert.equal(show(s,{...b,id:'miner'}),'')
 assert.equal(show(s,{...b,outcome:'victory'}),'')
 a.guard=10
 assert.equal(show(s,b),'')
})
