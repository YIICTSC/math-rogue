import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=n=>server.ssrLoadModule('/src/mini-games/gakuro-monsters/'+n)
const bio=await load('biology.ts')
const {iwamineEvidence}=await load('iwamineEvidence.ts')
const ja=j=>j,en=(_,e)=>e
const show=s=>iwamineEvidence(s,'cityMember',ja)

function checkpoint(){
 const s=bio.start('aqua')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode'])bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,region:'mine',wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain']})
 assert.deepEqual(bio.migrate(structuredClone(s)),s)
 return s
}
function open(s){
 bio.travel(s,'city')
 assert.equal(show(s),undefined)
 for(const id of ['spark','coil'])bio.observe(s,id,true)
 assert.equal(show(s),undefined)
 ;[s.x,s.y]=bio.circuitPoint
 const solved=[5,1,0,3,5,5,5].reduce(bio.rotateWire,bio.freshCircuit())
 assert.equal(bio.connectCircuit(s,solved),true)
 assert.deepEqual(bio.migrate(structuredClone(s)),s)
}
function recruit(s,id){
 const b=bio.encounter(s,id)
 b.foe.hp=1;bio.castNet(s,b,0)
 assert.equal(b.outcome,'caught')
 bio.settle(s,b)
 return s.roster.length-1
}

test('no hint in a new game, before the circuit or for a locked captain; known notes only',()=>{
 assert.equal(show(bio.start('leaf')),undefined)
 const s=checkpoint()
 assert.equal(show(s),undefined)
 open(s)
 assert.equal(iwamineEvidence(s,'cityCaptain',ja),undefined)
 assert.equal(iwamineEvidence(s,'volcanoMember',ja),undefined)
 assert.deepEqual(show(s),{picks:[],fallback:{id:'geode',label:'岩峰の観察記録を見る'}})
 assert.match(iwamineEvidence(s,'cityMember',en).fallback.label,/Iwamine/)
 s.seen=s.seen.filter(id=>id!=='geode')
 assert.equal(show(s).fallback.id,'mole')
 s.observed=s.observed.filter(id=>id!=='mole')
 assert.equal(show(s),undefined)
})
test('actual wild recruits, team before reserve, no duplicate line, unobserved forms hidden',()=>{
 const s=checkpoint()
 const reserve=recruit(s,'geode'),a=recruit(s,'geode'),b=recruit(s,'mole')
 s.squad=[0,b,a]
 open(s)
 const before=structuredClone(s)
 const {picks,fallback}=show(s)
 assert.equal(fallback,undefined)
 assert.deepEqual(picks.map(p=>[p.index,p.name,p.card,p.slot]),[[b,'ホリヒゲ','ひげ探知',2],[a,'イシツブ','大地の力',3]])
 assert.deepEqual(s,before)
 s.squad=[0,b]
 assert.equal(show(s).picks[1].index,reserve)
 assert.equal(show(s).picks[1].partyIndex,-1)
 const p=s.roster[b];p.xp=70;p.bond=2;p.battleWins=6;bio.evolve(p,s)
 assert.equal(show(s).picks[0].id,'miner')
 s.seen=s.seen.filter(id=>id!=='miner')
 assert.equal(show(s).picks.length,1)
 assert.doesNotMatch(JSON.stringify(show(s)),/miner|ドリモグ/)
})
test('every suggested slot is in the real deck and the preview agrees; basic attacks stay neutral',()=>{
 for(const id of ['geode','mole'])for(const evolve of [false,true]){
  const s=checkpoint(),index=recruit(s,id),p=s.roster[index]
  if(evolve){p.xp=70;p.bond=2;p.battleWins=6;bio.evolve(p,s)}
  s.squad=[index,0]
  open(s)
  const pick=show(s).picks[0]
  assert.ok(bio.deck(p).includes(pick.slot))
  assert.equal(pick.incoming,0.8)
  assert.equal(pick.attack,1.25)
  const b=bio.encounter(s,'spark','cityMember')
  bio.ally(b).hand=[pick.slot,0]
  assert.equal(bio.preview(s,b,0).ratio,pick.attack)
  assert.equal(bio.preview(s,b,1).ratio,1)
  assert.deepEqual(bio.migrate(structuredClone(s)),s)
 }
})
