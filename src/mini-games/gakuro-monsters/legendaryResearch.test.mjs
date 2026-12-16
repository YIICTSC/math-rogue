import assert from 'node:assert/strict'
import {after,test} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const folder='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(folder+'biology.ts')
const research=await server.ssrLoadModule(folder+'legendaryResearch.ts')
const maps=await server.ssrLoadModule(folder+'regionalAnnex.ts')
const guide=await server.ssrLoadModule(folder+'guide.ts')
test('five independent legendary investigations use traversable native habitats and genuine unlock clues',()=>{
 assert.equal(research.legendIds.length,5)
 assert.equal(new Set(research.legendIds).size,5)
 assert.equal(new Set(research.legendIds.map(id=>research.legendResearch(id).region)).size,5)
 for(const id of research.legendIds){
  const legend=research.legendResearch(id)
  const annex=maps.regionalAnnexAt(legend.region,legend.annex)
  assert.ok(maps.regionalAnnexWalkable(annex,annex.habitatSlots[legend.site]))
  assert.deepEqual(research.legendsHere(legend.region,[]),[id])
  assert.deepEqual(research.legendsHere(legend.region,[id]),[])
  assert.deepEqual(legend.answers.map((_,index)=>research.answerLegend(id,index)).filter(Boolean),[true])
  assert.equal(bio.nextForm(id),undefined)
  assert.equal(guide.family(id).zone,legend.region)
  assert.deepEqual(guide.family(id).forms,[id])
  assert.equal(bio.formMoves(id).length,6)
 }
})
test('each legend uses ordinary battle, captured roster and old-save validation; no duplicate legendary reward',()=>{
 const previous=JSON.parse(JSON.stringify(bio.start('ember')))
 assert.equal(bio.valid(previous),true)
 const decks=new Set()
 for(const id of research.legendIds){
  const s=JSON.parse(JSON.stringify(previous))
  const battle=bio.encounter(s,id)
  assert.equal(battle.id,id)
  assert.ok(battle.foe.hp>=75)
  assert.equal(bio.captureRate(s,battle),12)
  battle.foe.hp=1
  assert.ok(bio.captureRate(s,battle)>75)
  bio.castNet(s,battle,0)
  assert.equal(battle.outcome,'caught')
  bio.settle(s,battle)
  assert.ok(s.caught.includes(id)&&s.roster.some(friend=>friend.id===id))
  assert.equal(bio.valid(JSON.parse(JSON.stringify(s))),true)
  bio.settle(s,battle)
  assert.equal(s.roster.filter(friend=>friend.id===id).length,1)
  decks.add(bio.formMoves(id).map(move=>move.name).join(','))
 }
 assert.equal(decks.size,5)
})
