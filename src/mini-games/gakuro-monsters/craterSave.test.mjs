import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const base='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(base+'biology.ts')
const crater=await server.ssrLoadModule(base+'craterAnnex.ts')
const [a,b]=crater.craterObservations.map(o=>o.id)

function guren(){
 const s=bio.start('leaf')
 for(const id of ['silk','leaf','glint','spore','ripple','reed','geode','mole','spark','coil'])bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,region:'volcano',x:11,y:4,
   wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain']})
 assert.ok(bio.valid(s))
 return s
}

test('adds only optional v3 annex location/notes, keeping legacy saves unchanged',()=>{
 const legacy=bio.start('leaf')
 assert.deepEqual(bio.migrate(legacy),legacy)
 const s={...guren(),volcanoArea:'crater',craterNotes:[a,b],x:8,y:2}
 assert.ok(bio.valid(s))
 assert.deepEqual(bio.migrate(JSON.parse(JSON.stringify(s))),s)
 assert.equal(s.thermal,undefined)
 assert.equal(bio.canDuel(s,'volcanoMember'),false)
})

test('invalid crater tiles or area codes repair to the canonical base return; malformed notes are filtered',()=>{
 for(const [volcanoArea,x,y] of [['crater',0,0],['crater',5,4],['crater',200,5],['bad',12,6]]){
  const raw={...guren(),volcanoArea,craterNotes:[b,'fake',a,b,null],x,y}
  assert.equal(bio.valid(raw),false)
  const s=bio.migrate(raw)
  assert.deepEqual([s.region,s.x,s.y,s.volcanoArea],['volcano',11,4,undefined])
  assert.deepEqual(s.craterNotes,[b,a])
  assert.ok(bio.valid(s))
 }
 const intro={...bio.start('leaf'),volcanoArea:'crater',craterNotes:[a]}
 assert.equal(bio.valid(intro),false)
 const {volcanoArea,craterNotes,...original}=intro
 assert.deepEqual(bio.migrate(intro),original)
})

test('legitimate trail notes survive visits elsewhere; only current crater flag clears on a successful region change',()=>{
 const s={...guren(),volcanoArea:'crater',craterNotes:[a],x:8,y:7}
 const before=structuredClone(s)
 bio.travel(s,'dragon')
 assert.deepEqual(s,before)
 bio.travel(s,'city')
 assert.deepEqual([s.region,s.volcanoArea,s.craterNotes],['city',undefined,[a]])
 assert.deepEqual(bio.migrate(s),s)
 const stray={...s,volcanoArea:'crater'}
 assert.equal(bio.valid(stray),false)
 assert.deepEqual(bio.migrate(stray),s)
})
