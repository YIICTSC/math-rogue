import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const dir='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(dir+'biology.ts')
const {publish}=await server.ssrLoadModule(dir+'clubReports.ts')
const {page}=await server.ssrLoadModule(dir+'reportPages.ts')
const {researchDesk,reviewSeminar}=await server.ssrLoadModule(dir+'researchDeskPlan.ts')
const ja=(a,b)=>a,en=(a,b)=>b
const row=(s,k)=>researchDesk(s,ja).rows.find(r=>r.id===k)
const correct=['motion','forest','river']

function investigate(){
 const s=bio.start('ember')
 assert.deepEqual(researchDesk(s,ja).rows.map(r=>r.action),['motion','field','field'])
 for(const id of ['hornet','goldfish']){
  assert.ok(bio.logMotion(s,id,bio.longest(id)))
  assert.ok(bio.fileMotion(s,id,id==='hornet'?'stay':'glide'))
 }
 assert.equal(row(s,'motion').action,'redPen')
 for(const id of ['silk','leaf'])bio.observe(s,id,true)
 s.x=2;s.y=2
 assert.ok(bio.reportDew(s,'dew'))
 assert.equal(row(s,'forest').action,'field')
 s.wins.push('member','captain')
 assert.equal(row(s,'forest').action,'route')
 bio.travel(s,'forest')
 assert.equal(row(s,'forest').action,'diel')
 assert.ok(bio.rest(s,'night','fog'))
 assert.equal(row(s,'forest').action,'field')
 ;[s.x,s.y]=bio.dielOrders.lantern.spot
 assert.ok(bio.noteDiel(s,'lantern',1,0))
 for(const [i,choice] of ['big-small-big','off','wait','right','left','left'].entries()){
  assert.equal(row(s,'forest').action,'echo')
  assert.ok(bio.noteEcho(s,i,choice))
 }
 assert.equal(row(s,'forest').action,'redPen')
 assert.equal(row(s,'river').action,'field')
 for(const id of ['glint','spore'])bio.observe(s,id,true)
 assert.equal(row(s,'river').action,'route')
 bio.travel(s,'water')
 assert.equal(row(s,'river').action,'field')
 for(const id of ['ripple','reed'])bio.observe(s,id,true)
 ;[s.x,s.y]=bio.gatePoint
 assert.ok(bio.routeWater(s,'slow','fast'))
 assert.equal(row(s,'river').action,'gate')
 assert.ok(bio.visitRiver(s))
 assert.ok(bio.noteRiver(s,'roots'))
 assert.equal(row(s,'river').action,'gate')
 assert.ok(bio.noteRiver(s,'nest'))
 assert.equal(row(s,'river').action,'redPen')
 return s
}
test('Only completed evidence unlocks publication; no inferred award or mandatory route',()=>{
 const s=investigate()
 assert.equal(researchDesk(s,ja).published,0)
 assert.ok(publish(s,'hornet','a','a'))
 assert.ok(publish(s,'goldfish','b','b'))
 assert.equal(researchDesk(s,ja).published,1)
 assert.ok(publish(s,'forest','a','a'))
 assert.equal(researchDesk(s,ja).finale,undefined)
 assert.equal(reviewSeminar(s,correct,ja).ok,false)
 assert.equal(researchDesk({...bio.start('leaf'),redPen:s.redPen},ja).published,0)
})
test('16 publication combinations in both languages; correct order, retry and no save changes',()=>{
 const ready=investigate()
 for(const animal of ['hornet','goldfish'])for(const a of ['a','b'])for(const b of ['a','b'])for(const c of ['a','b'])for(const t of [ja,en]){
  const s=structuredClone(ready)
  for(const [topic,id] of [[animal,a],['forest',b],['river',c]])assert.ok(publish(s,topic,id,id))
  const before=structuredClone(s)
  const result=researchDesk(s,t)
  assert.equal(result.published,3)
  assert.deepEqual(result.finale.cards.map(k=>k.text),[page('river',t).facts[c],page(animal,t).facts[a],page('forest',t).facts[b]])
  for(const wrong of [[],['motion','motion','river'],['forest','motion','river'],['motion','river','forest'],['motion','forest','bad']])
   assert.equal(reviewSeminar(s,wrong,t).ok,false)
  assert.ok(reviewSeminar(s,correct,t).ok)
  assert.ok(reviewSeminar(s,correct,t).ok)
  assert.deepEqual(s,before)
 }
})
