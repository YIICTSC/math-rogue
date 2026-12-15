import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const path='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(path+'biology.ts')
const f=await server.ssrLoadModule(path+'fieldSpawns.ts')
const regions=['school','forest','water','mine','city','volcano','snow','stars','dragon']
const now=1_765_000_000_000
test('all normal wilds have three distinct native sites; other pokemon are untouched',()=>{
 assert.deepEqual(regions.flatMap(r=>f.fieldWilds(r)).sort(),[...bio.wildlife].sort())
 for(const region of regions){
  const used=new Set()
  for(const id of f.fieldWilds(region)){
   const s={region}
   for(let i=0;i<3;i++){
    const tick=now+i*f.fieldRespiteMs
    const spot=f.fieldSpawn(s,id,tick)
    assert.equal(spot.site,i)
    const key=[spot.x,spot.y].join(',')
    assert.ok(!used.has(key));used.add(key)
    assert.ok(f.markFieldCapture(s,id,tick,i))
    assert.equal(f.fieldSpawn(s,id,tick+f.fieldRespiteMs-1),undefined)
   }
   assert.equal(f.fieldSpawn(s,id,now+3*f.fieldRespiteMs).site,0)
   for(const other of regions.filter(x=>x!==region))assert.equal(f.fieldSpawn({region:other},id,now),undefined)
  }
  assert.equal(f.fieldSpawn({region},'wing',now),undefined)
 }
})
test('tracked areas expose nearby wilds, scan extends range but cannot expose captured or distant species',()=>{
 const s={region:'school',x:3,y:5}
 assert.equal(f.fieldIsVisible(s,'silk',now),false)
 assert.equal(f.fieldIsVisible(s,'silk',now,{reveal:true}),true)
 assert.equal(f.fieldIsVisible({region:'school',x:4,y:5},'silk',now),true)
 assert.equal(f.fieldIsVisible(s,'ember',now,{reveal:true}),false)
 assert.ok(f.markFieldCapture(s,'silk',now))
 assert.equal(f.fieldIsVisible(s,'silk',now+1,{reveal:true}),false)
 assert.equal(f.nextFieldRespawn(s,now+1),now+f.fieldRespiteMs)
 assert.equal(f.markFieldCapture(s,'silk',now+1),false)
 assert.equal(f.markFieldCapture(s,'silk',now+f.fieldRespiteMs,0),false)
 assert.equal(f.nextFieldRespawn(s,now+f.fieldRespiteMs),undefined)
 assert.equal(f.fieldSpawn(s,'silk',now-1000).site,1)
})
test('existing saves, resumed hiding and corrupt optional metadata migration',()=>{
 const legacy=bio.start('leaf')
 assert.deepEqual(bio.migrate(legacy),legacy)
 const s=structuredClone(legacy)
 assert.ok(f.markFieldCapture(s,'silk',now))
 assert.ok(bio.valid(s))
 assert.deepEqual(s.observed,[])
 const loaded=bio.migrate(JSON.parse(JSON.stringify(s)))
 assert.equal(f.fieldSpawn(loaded,'silk',now+100),undefined)
 assert.equal(f.fieldSpawn(loaded,'silk',now+f.fieldRespiteMs).site,1)
 for(const broken of [{wing:{at:now,site:0}},{silk:{at:now,site:8}},{silk:{at:-1,site:0}},{silk:{at:now,site:0,extra:'x'}},[]]){
  const journal={...legacy,fieldCaptures:broken}
  assert.equal(bio.valid(journal),false)
  assert.deepEqual(bio.migrate(journal),legacy)
 }
})

test('aimed nets follow all three live habitat sites and reject stale catch receipts',()=>{
 for(const [id,region,tick,aim] of [['silk','school',1,0],['glint','forest',2,2],['ripple','water',1,1]]){
  const s=bio.start('leaf')
  s.region=region // Isolate the three already-accessible habitats from story requirements.
  bio.record(s,id)
  const time=Date.now(),first=f.fieldSpawn(s,id,time)
  ;[s.x,s.y]=[first.x,first.y]
  const original=bio.swingNet(s,id,1,tick,aim,'basic',0)
  assert.equal(original?.outcome,'caught',id+' · original')
  f.markFieldCapture(s,id,time,0)
  assert.equal(bio.swingNet(s,id,1,tick,aim,'basic',0),undefined,id+' · no spawn during respite')
  bio.settle(s,original)
  assert.equal(s.roster.length,1,id+' · stale original rejected')
  for(const site of [1,2,0]){
   const former=f.fieldSpawn({region},id,time)
   s.fieldCaptures[id]={at:time-f.fieldRespiteMs*2,site:(site+2)%3}
   const current=f.fieldSpawn(s,id,time)
   assert.equal(current.site,site)
   ;[s.x,s.y]=[former.x,former.y]
   if(site!==0)assert.equal(bio.swingNet(s,id,1,tick,aim,'basic',0),undefined,id+' · empty former coordinate')
   ;[s.x,s.y]=[current.x,current.y]
   const aimed=bio.swingNet(s,id,1,tick,aim,'basic',0)
   assert.equal(aimed?.outcome,'caught',id+' · current site '+site)
   // The receipt must also become invalid if another generation shares the tile.
   const duplicate=structuredClone(s)
   duplicate.fieldCaptures[id].at-=1
   bio.settle(duplicate,aimed)
   assert.equal(duplicate.roster.length,s.roster.length)
   const n=s.roster.length
   bio.settle(s,aimed)
   assert.equal(s.roster.length,n+1)
   assert.equal(s.roster[n].id,id)
   bio.settle(s,aimed)
   assert.equal(s.roster.length,n+1,id+' · replay rejected')
  }
 }
})
