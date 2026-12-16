import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
try {
 const {battleMarks,marksArt}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/battleMarkData.ts')
 const distinct=new Set(Object.values(marksArt).map(x=>x.paths.join(' ')))
 test('18 effect silhouettes are distinct independent of color',()=>{
  assert.equal(distinct.size,18);assert.equal(Object.keys(marksArt).length,18)
 })
 test('single and combined resolutions use the actual affected side',()=>{
  assert.deepEqual(battleMarks(undefined),[])
  assert.deepEqual(battleMarks({ratio:0}),[{kind:'immune',anchor:'target'}])
  assert.deepEqual(battleMarks({damaging:true,damage:0}),[{kind:'barrier',anchor:'target'}])
  assert.deepEqual(battleMarks({dodged:6,damage:0}),[{kind:'mirage',anchor:'target'}])
  assert.deepEqual(battleMarks({mirage:1}),[{kind:'mirage',anchor:'source'}])
  assert.deepEqual(battleMarks({block:7,counter:4}),[{kind:'barrier',anchor:'source'},{kind:'counter',anchor:'source'}])
  assert.deepEqual(battleMarks({damaging:true,damage:5,chain:2,retaliation:3,heal:4,poison:2},'absorb'),[{kind:'chain',anchor:'target'},{kind:'counter',anchor:'return'},{kind:'drain',anchor:'source'}])
  assert.deepEqual(battleMarks({damaging:true,damage:5,burn:2,freeze:1},'burst'),[{kind:'burst',anchor:'target'},{kind:'frost',anchor:'target'},{kind:'burn',anchor:'target'}])
  assert.deepEqual(battleMarks({heal:0},'heal'),[])
 })
 test('marks never lie about native battle state or exceed the display budget',()=>{
  for(const [field,kind] of Object.entries({heal:'restore',cleanse:'cleanse',poison:'poison',weak:'weaken',seed:'bloom',summon:'spirit',generated:'charge',recoil:'recoil'})){
   assert.equal(battleMarks({[field]:1})[0].kind,kind);assert.deepEqual(battleMarks({[field]:0}),[])
  }
  assert.equal(battleMarks({damage:3,weak:1,burn:1,poison:1,heal:2,block:4,recoil:2}).length,3)
 })
} finally {await server.close()}
