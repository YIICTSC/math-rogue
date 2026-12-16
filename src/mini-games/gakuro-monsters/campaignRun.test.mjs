import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const relay=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/towerRelayRules.ts')

// Synthetic prerequisite ONLY: fully trained squad, eight school certificates,
// no national victories, no tower fields. The hands, HP, opponent actions,
// wins, losses and checkpoints below must all come from the shipped rules.
function entrants(){
 const s=game.start('tide')
 for(const id of game.wildlife)game.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,region:'dragon',
   wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember','starsCaptain','dragonMember','dragonCaptain']})
 for(const id of ['wing','dynamo','chime','caldera','berg']){
  s.squad.push(s.roster.length);s.roster.push(game.friend(id));s.caught.push(id);game.record(s,id)
 }
 for(const p of s.roster)Object.assign(p,{xp:190,bond:10,nature:0})
 assert.ok(game.valid(s))
 return s
}
function checkpoint(s){
 game.write(s)
 const loaded=game.read()
 assert.deepEqual(loaded,JSON.parse(JSON.stringify(s)))
 return loaded
}
function pick(s,b){
 const a=game.ally(b)
 let best=-1,rank=-Infinity
 for(let i=0;i<a.hand.length;i++){
  const cost=game.cost(a.cards[a.hand[i]],b)
  if(cost>b.energy)continue
  const p=game.preview(s,b,i)
  const value=(p.loss+.25*p.block)/(cost||.5)
  if(value>rank){best=i;rank=value}
 }
 return best
}
function fight(s,b,passOnly=false){
 let actions=0
 while(!b.outcome){
  assert.ok(++actions<=400,'stalled vs '+b.id)
  const i=passOnly?-1:pick(s,b)
  if(i===-1)game.endTurn(s,b)
  else game.playCard(s,b,i)
 }
 assert.equal(b.outcome,passOnly?'defeat':'victory',b.id)
 if(!passOnly)assert.equal(b.foe.hp,0)
 game.settle(s,b)
 const once=structuredClone(s)
 game.settle(s,structuredClone(b))
 assert.deepEqual(s,once)
}
function runRelay(s){
 const saved=structuredClone(s)
 let r=relay.openRelay(s)
 for(let i=0;i<3;i++){
  r=relay.enterLeg(s,r,relay.available(s,r)[0])
  let actions=0
  while(r.stage){
   assert.ok(++actions<=40)
   const at=pick(r.stage.local,r.stage.b)
   r=relay.playRelay(r,at===-1?'pass':at)
  }
  assert.equal(r.scores.length,i+1)
 }
 assert.ok(relay.score(r)>0)
 assert.deepEqual(s,saved)
 assert.deepEqual(checkpoint(s),JSON.parse(JSON.stringify(saved)))
}
test('trained entrants play through nationals, tower and relay using real hands and saves',t=>{
 let seed=419
 t.mock.method(Math,'random',()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296))
 const store=new Map(),prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)
 }})
 t.after(()=>{if(prior)Object.defineProperty(globalThis,'localStorage',prior);else delete globalThis.localStorage})
 let s=checkpoint(entrants())
 assert.equal(relay.openRelay(s),undefined)
 fight(s,game.startCup(s),true)
 s=checkpoint(s)
 assert.equal(game.cupRound(s),0)
 let bouts=0
 for(let round=0;round<8;round++){
  assert.equal(game.towerOpen(s),false)
  let b=game.startCup(s)
  do{
   assert.equal(b.cup.round,round)
   fight(s,b);bouts++
   s=checkpoint(s)
   if(!game.nextOpponent(b))break
   assert.equal(game.cupRound(s),round)
   assert.equal(game.startCup(s).cup.leg,0)
   const next=game.relay(s,b,b.allies.findIndex(a=>a.hp>0))
   assert.deepEqual(next.allies.map(a=>a.hp),b.allies.map(a=>game.restHp(a)))
   b=next
  }while(true)
  assert.equal(s.cup,round+1)
 }
 assert.equal(bouts,10)
 assert.ok(game.towerOpen(s))
 assert.equal(game.startCup(s),undefined)
 assert.equal(s.tower,undefined)
 runRelay(s)
 assert.ok(game.openTower(s,[0,1,2],0))
 for(let floor=1;floor<=5;floor++){
  s=checkpoint(s)
  assert.equal(s.tower.run.floor,floor)
  if(floor===3){
   const trial=game.startFloor(s,0,s.tower.run.hp.findIndex(Boolean),game.towerRevision(s))
   game.endTurn(s,trial)
   assert.ok(game.pauseTower(s,trial))
   s=checkpoint(s)
   runRelay(s)
   assert.ok(game.restTower(s,game.towerRevision(s)))
   assert.equal(game.restTower(s,game.towerRevision(s)),false)
  }
  const hp=s.tower.run.hp
  const b=game.startFloor(s,0,hp.indexOf(Math.max(...hp)),game.towerRevision(s))
  assert.deepEqual(b.allies.map(a=>a.hp),hp)
  fight(s,b)
  assert.equal(s.tower.best,floor)
  if(floor<5)assert.deepEqual(s.tower.run.hp,b.allies.map(a=>a.hp))
 }
 s=checkpoint(s)
 assert.equal(s.tower.run,undefined)
 runRelay(s)
 assert.ok(game.openTower(s,[0],game.towerRevision(s)))
 fight(s,game.startFloor(s,1,0,game.towerRevision(s)),true)
 s=checkpoint(s)
 assert.equal(s.tower.best,5)
 assert.equal(s.tower.run,undefined)
 assert.ok(game.openTower(s,[0],game.towerRevision(s)))
})
