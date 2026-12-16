import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const root='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(root+'biology.ts')
const wild=await server.ssrLoadModule(root+'fieldSpawns.ts')
const annex=await server.ssrLoadModule(root+'forestAnnex.ts')
function baseForest(){
 const s=bio.start('leaf')
 for(const k of ['silk','leaf'])bio.observe(s,k,true)
 s.dew=true;s.wins.push('member','captain')
 bio.travel(s,'forest')
 assert.ok(bio.valid(s))
 return s
}
test('opening an old forest save leaves the original map and roster unchanged',()=>{
 const s=baseForest()
 assert.deepEqual(bio.migrate(JSON.parse(JSON.stringify(s))),s)
 assert.ok(!Object.hasOwn(s,'forestArea'))
 assert.ok(wild.fieldSpawn(s,'glint',Date.now()))
})
test('annex saves preserve the trail position and field notes, and a trip home clears only the area',()=>{
 const s=baseForest()
 s.forestArea='ridge';Object.assign(s,annex.ridgeObservations[0].cell)
 s.ridgeNotes=annex.ridgeObservations.map(o=>o.id)
 const resumed=bio.migrate(JSON.parse(JSON.stringify(s)))
 assert.deepEqual(resumed,s)
 assert.equal(wild.fieldSpawn(resumed,'glint',Date.now()),undefined)
 assert.equal(wild.nextFieldRespawn(resumed,Date.now()),undefined)
 bio.travel(resumed,'forest')
 assert.equal(resumed.forestArea,'ridge','ordinary same-region request is not a teleport')
 bio.travel(resumed,'school')
 assert.equal(resumed.forestArea,undefined)
 assert.equal(resumed.region,'school')
 assert.deepEqual(resumed.ridgeNotes,s.ridgeNotes)
 assert.equal(bio.valid(resumed),true)
})
test('only corrupt annex metadata is discarded, not the player roster or valid notes',()=>{
 const s=baseForest(),one=annex.ridgeObservations[0].id
 s.forestArea='ridge';s.ridgeNotes=[one]
 const wrongCell={...s,x:0,y:0}
 assert.equal(bio.valid(wrongCell),false)
 const recovered=bio.migrate(wrongCell)
 assert.equal(recovered.forestArea,undefined)
 assert.deepEqual([recovered.x,recovered.y],[2,5])
 assert.deepEqual(recovered.ridgeNotes,[one])
 assert.deepEqual(recovered.roster,s.roster)
 const wrongNotes={...s,ridgeNotes:[one,one]}
 assert.equal(bio.valid(wrongNotes),false)
 const {ridgeNotes,...withoutNotes}=s
 assert.deepEqual(bio.migrate(wrongNotes),withoutNotes)
})
