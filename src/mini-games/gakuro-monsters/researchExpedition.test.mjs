import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const dir='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(dir+'biology.ts')
const {expeditionRegions,planResearchExpedition,researchExpeditionDestinations}=await server.ssrLoadModule(dir+'researchExpedition.ts')
const fixture=region=>{
 const s=bio.start('ember'), observed=[...bio.wildlife];
 return {...s,region,x:8,y:4,cup:8,seen:[...s.seen,...observed.filter(id=>!s.seen.includes(id))],
  wins:['member',...bio.certificates,...bio.certificates.slice(1).map(c=>c.replace('Captain','Member'))],
  dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,observed}
}
const freeze=value=>{
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  for(const v of Object.values(value))freeze(v)
  Object.freeze(value)
 }
 return value
}
test('all 72 directed routes follow only canonical adjacent travel, with correct spawn and no mutations',()=>{
 let count=0
 for(const from of expeditionRegions){
  const s=fixture(from);assert.ok(bio.valid(s));freeze(s)
  const before=structuredClone(s)
  assert.deepEqual(researchExpeditionDestinations(s),expeditionRegions.filter(r=>r!==from))
  assert.equal(planResearchExpedition(s,from),null)
  for(const destination of expeditionRegions.filter(r=>r!==from)){
   const plan=planResearchExpedition(s,destination);assert.ok(plan);assert.equal(plan.from,from);assert.equal(plan.destination,destination)
   const i=expeditionRegions.indexOf(from),j=expeditionRegions.indexOf(destination)
   const expected=i<j?expeditionRegions.slice(i+1,j+1):expeditionRegions.slice(j,i).reverse()
   assert.deepEqual(plan.hops,expected)
   const actual={...s}
   for(const hop of expected){bio.travel(actual,hop);assert.equal(actual.region,hop)}
   assert.deepEqual(plan.arrival,{region:destination,x:destination==='school'?4:2,y:5})
   assert.deepEqual({...s,...plan.arrival},actual);assert.ok(bio.valid(actual))
   count++
  }
  assert.deepEqual(s,before)
 }
 assert.equal(count,72)
})
test('does not require optional records and preserves existing run, HP, rest and tower revision',()=>{
 const s=fixture('dragon');s.tower={best:2,revision:7,run:{floor:3,rested:true,team:[{...s.roster[0]}],hp:[3]}}
 assert.ok(bio.valid(s));freeze(s)
 const plan=planResearchExpedition(s,'school');assert.ok(plan)
 const after={...s,...plan.arrival};assert.ok(bio.valid(after))
 assert.equal(after.tower,s.tower);assert.deepEqual(after.tower.run.hp,[3]);assert.equal(after.tower.run.rested,true)
 assert.equal(after.tower.revision,7);assert.equal(after.tower.best,2)
})
test('invalid destination, corrupt save, early progress all fail closed',()=>{
 const s=fixture('school')
 for(const malformed of [null,{},[],{...s,region:'bonus'},{...s,x:-1},{...s,tower:{best:0,revision:0}}, {...s,seen:null}]){
  assert.equal(planResearchExpedition(malformed,'dragon'),null)
  assert.deepEqual(researchExpeditionDestinations(malformed),[])
 }
 for(const dest of [undefined,'__proto__',42,'tower',null])assert.equal(planResearchExpedition(s,dest),null)
 assert.equal(planResearchExpedition(bio.start('ember'),'forest'),null)
 assert.equal(planResearchExpedition({...s,cup:7},'dragon'),null)
 assert.equal(planResearchExpedition({...s,wins:s.wins.filter(id=>id!=='dragonCaptain')},'dragon'),null)
})
