import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const g=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')

function atCave(){
 const s=g.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','geode','mole'])g.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,region:'mine',x:7,y:4,wins:['member','captain','waterMember','waterCaptain']})
 assert.ok(g.valid(s))
 return s
}
function clear(s){assert.ok(g.crossCave(s,[...'RUUDRDRUUULU']))}
function net(s,id){
 const b=g.encounter(s,id)
 g.castNet(s,b,0)
 assert.equal(b.outcome,'caught')
 g.settle(s,b)
 assert.ok(g.valid(s))
}
test('Iwamine: preserve the stone gate, three echoes, nearest wall and one-way distance',()=>{
 const s=atCave()
 assert.deepEqual(g.ids.slice(64,66),['earbat','sonarwing'])
 assert.equal(g.wildlife.length,20)
 assert.equal(g.noteBat(s,[0,1,2],1,2),false)
 assert.equal(g.valid({...s,seen:[...s.seen,'earbat']}),false)
 clear(s)
 const before=structuredClone(s)
 assert.deepEqual(g.migrate(structuredClone(s)),before)
 for(const bad of [[],[0],[0,1,0],[0,1,2,3],[1,2,3]])assert.equal(g.noteBat(s,bad,1,2),false)
 for(const wall of [-1,0,1,2,3])for(const spaces of [1,2,3,4,8,NaN]){
  if(wall===1&&spaces===2)continue
  assert.equal(g.noteBat(s,[0,1,2],wall,spaces),false)
 }
 assert.ok(g.canDuel(s,'mineMember'))
 assert.deepEqual(s,before)
 for(const [save,id] of [[s,'earbat'],[{...s,x:1,seen:[...s.seen,'earbat']},'earbat'],[s,'sonarwing']]){
  const b=g.encounter(save,id),copy=structuredClone(save)
  assert.equal(g.captureRate(save,b),0)
  g.castNet(save,b,0)
  assert.notEqual(b.outcome,'caught')
  g.settle(save,{...b,outcome:'caught'})
  assert.deepEqual(save,copy)
 }
 assert.ok(g.noteBat(s,[2,0,1],1,2))
 assert.equal(g.noteBat(s,[0,1,2],1,2),false)
 assert.deepEqual(s,{...before,seen:[...before.seen,'earbat']})
 assert.equal(g.valid({...s,seen:[...s.seen,'sonarwing']}),false)
 assert.deepEqual(g.migrate(structuredClone(s)),s)
})
test('Iwamine: normal net, level and bond gates, evolution and reload',()=>{
 const s=atCave()
 clear(s)
 assert.ok(g.noteBat(s,[1,0,2],1,2))
 net(s,'earbat')
 const p=s.roster.at(-1)
 assert.equal(p.id,'earbat')
 assert.equal(g.moves(p).length,4)
 s.squad=[1,0]
 net(s,'mole')
 assert.equal(g.moves(p).length,5)
 assert.equal(g.canEvolve(p),false)
 net(s,'geode')
 assert.equal(g.canEvolve(p),false,'nets earn XP but not battle wins')
 for(let i=0;i<6;i++){const b=g.encounter(s,'mole');b.foe.hp=0;b.outcome='victory';g.settle(s,b)}
 assert.equal(g.trainingWins(p),6)
 assert.equal(g.canEvolve(p),true)
 assert.equal(g.canEvolve({...p,bond:1}),false)
 assert.equal(g.canEvolve({...p,xp:69}),false)
 g.evolve(p,s)
 assert.equal(p.id,'sonarwing')
 assert.equal(g.moves(p).length,6)
 assert.equal(g.canEvolve(p),false)
 assert.deepEqual(g.migrate(JSON.parse(JSON.stringify(s))),s)
 assert.equal(g.captureRate(s,g.encounter(s,'sonarwing')),0)
})
test('Echo: reflected light rewards a preceding attack and an already weakened foe',()=>{
 for(const [id,slot,bonus] of [['earbat',3,2],['sonarwing',5,4]]){
  const s=g.start(id),b=g.encounter(s,'leaf'),a=g.ally(b)
  a.hand=[0,slot]
  const base=g.preview(s,b,1).raw
  g.playCard(s,b,0)
  assert.equal(b.foe.weak,1)
  const hp=b.foe.hp,pre=g.preview(s,b,0)
  assert.equal(pre.raw,base+bonus+4)
  g.playCard(s,b,0)
  assert.equal(hp-b.foe.hp,pre.raw)
 }
})
