import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const folder='/src/mini-games/gakuro-monsters/'
const {expansionPuppet}=await server.ssrLoadModule(folder+'expansionPuppet.ts')
const {sculptExpansion}=await server.ssrLoadModule(folder+'expansionModel.ts')
const {expansionFamilies,expansionTraits}=await server.ssrLoadModule(folder+'expansionSpecies.ts')
const {isSpecies,sculptMonster,previousMonsterForm}=await server.ssrLoadModule(folder+'monsterModels.ts')
const all=expansionFamilies.flatMap(f=>f.forms.map(s=>expansionTraits(s.id)))
test('all expansion silhouettes are structurally distinct, not palette swaps',()=>{
 const identities=new Set(), archetypes=new Set()
 for(const t of all){
  const scene=expansionPuppet(t)
  const sig=JSON.stringify(scene.parts.map(({c,...physical})=>physical))
  assert(!identities.has(sig),t.id+' has duplicated physical features')
  assert.equal(sig,JSON.stringify(expansionPuppet(t,true).parts.map(({c,...physical})=>physical)),t.id+' variants only affect the palette')
  assert(scene.parts.length>=14&&scene.parts.length<75,t.id+' must have detail but bounded part complexity')
  assert(isSpecies(t.id),t.id+' reachable by shared model dispatcher')
  if(t.stage>1)assert.equal(previousMonsterForm(t.id),('ex-'+t.family+'-'+(t.stage-1)),t.id+' previews the actual previous form')
  identities.add(sig);archetypes.add(t.body)
 }
 assert.equal(all.length,135);assert.equal(identities.size,135);assert.equal(archetypes.size,13)
 assert(isSpecies('ember'));assert(!isSpecies('ex-unknown-1'))
})
test('every new actor has finite discovery, combat and evolution bounds and a small draw budget',()=>{
 for(const t of all){
  const actor=t.stage===1?sculptMonster(t.id):sculptExpansion(t)
  const d=actor.size
  assert([d.x,d.y,d.z].every(x=>Number.isFinite(x)&&x>.26&&x<3.05),t.id+': '+JSON.stringify(d))
  let meshes=0,vertices=0
  const materials=new Set()
  actor.parent.traverse(object=>{
   if(!object.isMesh)return
   meshes++
   const positions=object.geometry.getAttribute('position')
   assert(positions.count>0)
   vertices+=positions.count
   const attr=object.geometry.getAttribute('color')
   assert.equal(attr.count,positions.count)
   assert(attr.array.every(Number.isFinite))
   assert(positions.array.every(Number.isFinite))
   object.geometry.dispose()
   materials.add(object.material)
  })
  assert(meshes<=5,t.id+' ships only merged animation groups')
  assert(vertices<=28000,t.id+' vertex bound: '+vertices)
  actor.pose(0,'idle',0);actor.pose(.52,'attack',.53);actor.pose(1.1,'guard',.6);actor.pose(1.7,'hit',.52)
  for(const material of materials)material.dispose()
 }
})
