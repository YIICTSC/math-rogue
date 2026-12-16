import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=n=>server.ssrLoadModule('/src/mini-games/gakuro-monsters/'+n)
const bio=await load('biology.ts')
const {observationPairs}=await load('observationLabData.ts')
const {observationNote}=await load('Survey.tsx')
const all={...bio.start('ember'),seen:[...bio.ids],observed:[...bio.wildlife]}
const pairs=observationPairs(all)

test('ten studies compare actual field notes without duplicating species',()=>{
 assert.equal(pairs.length,10)
 assert.deepEqual(pairs.flatMap(p=>[p.a,p.b]).sort(),[...bio.wildlife].sort())
 assert.deepEqual([...new Set(pairs.map(p=>p.evidence))].sort(),['A','AB','B'])
 for(const p of pairs){
  for(const id of [p.a,p.b])assert.ok(observationNote(all,id))
  for(const key of ['title','clue','finding','leap','reason'])assert.ok(p[key].every(text=>text.trim()))
  assert.notDeepEqual(p.finding,p.leap)
 }
})
test('locked notes never appear, even with inconsistent seen/observed lists',()=>{
 assert.deepEqual(observationPairs(bio.start('ember')),[])
 for(const p of pairs){
  for(const id of [p.a,p.b]){
   assert.deepEqual(observationPairs({...all,seen:[id]}),[])
   assert.deepEqual(observationPairs({...all,observed:[id]}),[])
  }
  const s={...all,seen:[p.b,p.a],observed:[p.a,p.b]}
  const before=JSON.stringify(s)
  assert.deepEqual(observationPairs(s),[p])
  assert.equal(JSON.stringify(s),before)
 }
})
