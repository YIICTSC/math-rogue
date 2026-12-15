import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {schoolDoorOffsetY,circuitDoorOffsetY,thermalDoorOffsetY,schoolDoorwaySites,schoolDoorwayOnStep}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/schoolDoorways.ts')
const p=(x,y,active=true,region='school')=>({x,y,active,region})
const points={circuit:[7,5],thermal:[7,6]}
const step=(from,to)=>schoolDoorwayOnStep(from,to,points)
test('only the touchable front tiles of the lab and store open their interiors',()=>{
 assert.ok(schoolDoorOffsetY>-.5&&schoolDoorOffsetY<0)
 for(const [id,[x,y]] of Object.entries(schoolDoorwaySites)){
  assert.equal(step(p(x,y+1),p(x,y)),id)
  assert.equal(step(p(x-1,y+1),p(x,y)),id)
  assert.equal(step(p(x,y-1),p(x,y)),undefined,'rear')
  assert.equal(step(p(x-1,y),p(x,y)),undefined,'side')
  assert.equal(step(p(x,y+2),p(x,y)),undefined,'teleport')
 }
 assert.equal(step(p(12,3),p(12,2)),undefined,'Captain marker never starts combat')
 assert.equal(step(p(2,9),p(2,8)),undefined,'rival marker never enters')
})
test('no auto-entry on reload, return, 3D toggle, or same-tile idle',()=>{
 for(const [x,y] of Object.values(schoolDoorwaySites)){
  assert.equal(step(undefined,p(x,y)),undefined,'scene mount')
  assert.equal(step(p(x,y),p(x,y)),undefined,'same tile after leaving')
  assert.equal(step(p(x,y+1,false),p(x,y)),undefined,'previous scene not active')
  assert.equal(step(p(x,y+1),p(x,y,false)),undefined,'2D, suspended or loading')
  assert.equal(step(p(x,y),p(x,y+1)),undefined,'step away')
 }
})
test('actual research rooms are entered by their own door facing, never by other paths',()=>{
 assert.ok(circuitDoorOffsetY<0)
 assert.ok(thermalDoorOffsetY>0)
 const city=(x,y)=>p(x,y,true,'city'),volcano=(x,y)=>p(x,y,true,'volcano')
 assert.equal(step(city(7,6),city(7,5)),'circuit')
 assert.equal(step(city(6,5),city(7,5)),undefined,'ordinary city thoroughfare')
 assert.equal(step(volcano(7,5),volcano(7,6)),'thermal')
 assert.equal(step(volcano(7,7),volcano(7,6)),undefined,'rear of station')
 assert.equal(step(city(7,5),volcano(7,6)),undefined,'cross-region arrival')
 assert.equal(step(p(7,5,true,'mine'),p(7,4,true,'mine')),undefined,'natural cave is not a building')
})
