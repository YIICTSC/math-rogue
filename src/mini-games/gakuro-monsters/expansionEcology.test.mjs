import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const path='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(path+'biology.ts')
const eco=await server.ssrLoadModule(path+'expansionEcology.ts')
const meadow=await server.ssrLoadModule(path+'Meadow.tsx')
const annex=await server.ssrLoadModule(path+'regionalAnnex.ts')
const guide=await server.ssrLoadModule(path+'guide.ts')
const {expansionFamilies}=await server.ssrLoadModule(path+'expansionSpecies.ts')
const regions=['school','forest','water','mine','city','volcano','snow','stars','dragon']

test('45 base species have multiple reachable trails on the nine real fields and three catalog forms each',()=>{
 assert.equal(expansionFamilies.length,45)
 assert.ok(bio.ids.length>200)
 for(const region of regions){
  const cases=eco.regionExpeditionFamilies(region)
  assert.equal(cases.length,5)
  assert.deepEqual(cases.map(row=>eco.expeditionAnnex(region,row.forms[0].id)).filter(i=>i!==undefined).sort(),[0,1,2])
  for(const row of cases){
   const area=eco.expeditionAnnex(region,row.forms[0].id)
   const s={...bio.start('ember'),region,regionalAnnex:area}
   if(area!==undefined)assert.equal(meadow.meadowExpeditionSite({...s,regionalAnnex:undefined},row.forms[0].id,0),undefined)
   const ids=row.forms.map(form=>form.id)
   const first=meadow.meadowExpeditionSite(s,ids[0],0),second=meadow.meadowExpeditionSite(s,ids[0],1)
   assert.ok(first&&second,region+':'+row.family)
   assert.notDeepEqual(first,second,region+':'+row.family)
   if(area!==undefined)for(const site of [first,second])assert.ok(annex.regionalAnnexWalkable(annex.regionalAnnexAt(region,area),site))
   assert.equal(meadow.meadowExpeditionSite(s,ids[1],0),undefined)
   for(const id of ids){
    const g=guide.family(id)
    assert.equal(g.zone,region)
    assert.equal(g.root,ids[0])
    assert.deepEqual(g.forms,ids)
   }
  }
 }
})

test('every regional base species can enter the real battle and be persisted by capture settlement',()=>{
 for(const row of expansionFamilies){
  const s={...bio.start('ember'),region:row.region}
  const id=row.forms[0].id
  const b=bio.encounter(s,id)
  assert.equal(b.id,id)
  assert.ok(b.foe.hp>0)
  assert.equal(eco.expeditionPopulation(s,id),0)
  bio.castNet(s,b,0)
  assert.equal(b.outcome,'caught',id)
  bio.settle(s,b)
  assert.ok(s.caught.includes(id),id)
  assert.ok(s.roster.some(friend=>friend.id===id),id)
  assert.equal(eco.expeditionPopulation(s,id),1)
 }
})
