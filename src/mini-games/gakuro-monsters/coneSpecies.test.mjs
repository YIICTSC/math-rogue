import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const g=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')

function atHike(){
 const s=g.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder'])g.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,region:'volcano',x:7,y:6,
   wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain']})
 assert.ok(g.valid(s))
 return s
}
function clear(s){
 assert.equal(g.finishHike(s,['shade','pond','spring','rim','sun','camp']),true)
}
function net(s,id){
 const b=g.encounter(s,id)
 g.castNet(s,b,0)
 assert.equal(b.outcome,'caught')
 g.settle(s,b)
 assert.ok(g.valid(s))
}
test('Guren optional survey: old save, correct location, both samples and dry air required',()=>{
 const s=atHike(), samples=['wet','dry']
 assert.deepEqual(g.ids.slice(62,64),['conelet','skycone'])
 assert.equal(g.wildlife.length,20)
 assert.equal(g.noteCone(s,samples,'dry'),false)
 assert.equal(g.valid({...s,seen:[...s.seen,'conelet']}),false)
 clear(s)
 const before=structuredClone(s)
 assert.deepEqual(g.migrate(structuredClone(s)),before)
 for(const bad of [[],['wet'],['dry','dry'],['dry','wet','wet'],['dry','ice']])assert.equal(g.noteCone(s,bad,'dry'),false)
 assert.equal(g.noteCone(s,samples,'wet'),false)
 assert.ok(g.canDuel(s,'volcanoMember'))
 assert.deepEqual(s,before)
 for(const [save,id] of [[s,'conelet'],[{...s,x:1,seen:[...s.seen,'conelet']},'conelet'],[s,'skycone']]){
  const b=g.encounter(save,id),copy=structuredClone(save)
  assert.equal(g.captureRate(save,b),0)
  g.castNet(save,b,0)
  assert.notEqual(b.outcome,'caught')
  g.settle(save,{...b,outcome:'caught'})
  assert.deepEqual(save,copy)
 }
 assert.ok(g.noteCone(s,samples.reverse(),'dry'))
 assert.equal(g.noteCone(s,samples,'dry'),false)
 assert.deepEqual(s,{...before,seen:[...before.seen,'conelet']})
 assert.equal(g.valid({...s,seen:[...s.seen,'skycone']}),false)
 assert.deepEqual(g.migrate(structuredClone(s)),s)
})
test('Guren: normal net, level and bond gates, evolution and reload',()=>{
 const s=atHike()
 clear(s)
 assert.ok(g.noteCone(s,['dry','wet'],'dry'))
 net(s,'conelet')
 const p=s.roster.at(-1)
 assert.equal(p.id,'conelet')
 assert.equal(g.moves(p).length,4)
 s.squad=[1,0]
 net(s,'spring')
 assert.equal(g.moves(p).length,5)
 assert.equal(g.canEvolve(p),false)
 net(s,'cinder')
 assert.equal(g.canEvolve(p),false,'nets earn XP but not battle wins')
 for(let i=0;i<6;i++){const b=g.encounter(s,'spring');b.foe.hp=0;b.outcome='victory';g.settle(s,b)}
 assert.equal(g.trainingWins(p),6)
 assert.equal(g.canEvolve(p),true)
 assert.equal(g.canEvolve({...p,bond:1}),false)
 assert.equal(g.canEvolve({...p,xp:69}),false)
 g.evolve(p,s)
 assert.equal(p.id,'skycone')
 assert.equal(g.moves(p).length,6)
 assert.equal(g.canEvolve(p),false)
 assert.deepEqual(g.migrate(JSON.parse(JSON.stringify(s))),s)
 assert.equal(g.captureRate(s,g.encounter(s,'skycone')),0)
})
test('Cones: scatter consumes the same seeds once for both damage and weakness',()=>{
 for(const [id,slot,bonus] of [['conelet',3,2],['skycone',5,4]])for(let n=0;n<=3;n++){
  const s=g.start(id),b=g.encounter(s,'leaf'),a=g.ally(b)
  a.hand=[slot]
  const base=g.preview(s,b,0).raw
  a.seeds=n
  const pre=g.preview(s,b,0)
  assert.equal(pre.raw,base+bonus*n)
  assert.equal(pre.weak,n)
  g.playCard(s,b,0)
  assert.equal(a.seeds,0)
  assert.equal(b.foe.weak,n)
  assert.equal(b.foe.max-b.foe.hp,pre.raw)
 }
})
