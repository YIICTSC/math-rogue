import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const relay=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/towerRelayRules.ts')
function team(n){
 const s=game.start('ember')
 for(const id of ['leaf','aqua','silk','wing','miner'].slice(0,n-1)){
  s.squad.push(s.roster.length);s.roster.push(game.friend(id));s.caught.push(id)
 }
 s.cup=8;s.wins=[...game.certificates]
 return s
}
test('the relay needs a national win and every school certificate',()=>{
 const s=team(1)
 s.cup=7
 assert.equal(relay.openRelay(s),undefined)
 s.cup=8;s.wins.pop()
 assert.equal(relay.openRelay(s),undefined)
})
test('1–6 partners, three legs, no effect on a paused first tower',()=>{
 for(let n=1;n<=6;n++)for(const mode of ['pass','attack','defeat']){
  const s=team(n)
  assert.ok(game.openTower(s,[0],0))
  s.tower.run.hp[0]=1
  const copy=structuredClone(s)
  let r=relay.openRelay(s)
  for(let i=0;i<3;i++){
   assert.equal(relay.enterLeg(s,r,-1),undefined)
   const runner=relay.available(s,r)[0]
   assert.equal(runner,i%n)
   r=relay.enterLeg(s,r,runner)
   assert.ok(r.stage.b.demo)
   assert.equal(r.stage.b.id,relay.rival(i))
   assert.equal(game.captureRate(r.stage.local,r.stage.b),0)
   assert.equal(relay.enterLeg(s,r,runner),undefined)
   assert.equal(relay.playRelay(r,99),undefined)
   assert.equal(relay.playRelay(r,-1),undefined)
   const me=game.ally(r.stage.b)
   assert.equal(me.hp,game.life(s.roster[runner]))
   if(mode==='defeat'){me.hp=1;me.venom=2}
   for(let turn=1;turn<=2&&r.stage;turn++){
    assert.equal(r.stage.b.turn,turn)
    if(mode==='attack'){
     const b=r.stage.b,a=game.ally(b)
     const at=a.hand.findIndex(n=>game.cost(a.cards[n],b)<=b.energy)
     if(at>=0){
      const prior=structuredClone(r),moved=relay.playRelay(r,at)
      assert.deepEqual(r,prior);r=moved
     }
    }
    if(r.stage)r=relay.playRelay(r,'pass')
   }
   assert.equal(r.stage,undefined)
   assert.equal(r.scores.length,i+1)
   const {bonus,damage}=r.scores[i]
   assert.ok(bonus>=0&&bonus<=20&&damage>=0)
   if(mode==='defeat')assert.equal(bonus,0)
   assert.deepEqual(s,copy)
  }
  assert.deepEqual(relay.available(s,r),[])
  assert.equal(relay.playRelay(r,'pass'),undefined)
  assert.equal(relay.enterLeg(s,r,0),undefined)
  assert.equal(relay.score(r),r.scores.reduce((total,line)=>total+line.damage+line.bonus,0))
 }
})
