import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const base='/src/mini-games/gakuro-monsters/'
const {habitatSites,nearestHabitatClue,habitatClue}=await server.ssrLoadModule(base+'habitats.ts')
const {sweepSpots}=await server.ssrLoadModule(base+'biology.ts')
test('each sign belongs to a local ecology and is localized',()=>{
 const expected={silk:sweepSpots.silk,leaf:[5,8],glint:sweepSpots.glint,spore:[11,6],ripple:sweepSpots.ripple,reed:[10,7],geode:[3,2],mole:[5,7],spark:[4,2],coil:[11,7],spring:[4,3],cinder:[10,4],fluff:[3,2],floe:[8,7],wisp:[4,2],veil:[9,7],scale:[3,7],fang:[7,1]}
 for(const region of ['school','forest','water','mine','city','volcano','snow','stars','dragon']){
  const sites=habitatSites(region)
  assert.equal(sites.length,2)
  for(const site of sites){
   const {x,y}=site.site
   assert.deepEqual([x,y],expected[site.id])
   assert.deepEqual(nearestHabitatClue({region,x,y},0),site)
   assert.equal(nearestHabitatClue({region,x:-5,y:-5}),undefined)
   const ja=habitatClue(site.id,j=>j),en=habitatClue(site.id,(_,e)=>e)
   for(const key of ['label','notice','hint'])assert.notEqual(ja[key],en[key])
  }
 }
 assert.deepEqual(habitatSites(undefined),[])
 assert.equal(habitatClue('ember',j=>j),undefined)
 assert.match(habitatClue('ripple',j=>j).hint,/ゆるい流れ/)
 assert.match(habitatClue('reed',j=>j).hint,/速い流れ/)
 assert.match(habitatClue('spark',j=>j).notice,/電球をよけて/)
 assert.match(habitatClue('coil',j=>j).notice,/電池の反対側まで/)
 assert.match(habitatClue('spring',j=>j).notice,/日陰のひんやりした岩/)
 assert.match(habitatClue('cinder',j=>j).notice,/熱の残る岩/)
 assert.match(habitatClue('fluff',j=>j).notice,/雪だまりと岩の手前/)
 assert.match(habitatClue('floe',j=>j).hint,/ゲームの洞窟/)
 assert.match(habitatClue('veil',j=>j).notice,/下を向いて/)
 assert.match(habitatClue('scale',j=>j).notice,/水が引いた部分/)
 assert.match(habitatClue('fang',j=>j).notice,/水車/)
})
test('range and region prevent remote discovery; snapshots are never mutated',()=>{
 const actor=Object.freeze({region:'school',x:5,y:6.9})
 assert.equal(nearestHabitatClue(actor).id,'leaf')
 assert.equal(nearestHabitatClue(actor,1),undefined)
 assert.equal(nearestHabitatClue(actor,-1),undefined)
 assert.equal(nearestHabitatClue(actor,Infinity),undefined)
 assert.equal(nearestHabitatClue({...actor,region:undefined},30),undefined)
})
