import {test,after} from 'node:test'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {advanceFieldMotion,fieldMotionPose} from './continuousFieldMovement.ts'
import {facilityPenetration,facilityWalkEdge,rivalHall} from './fieldFacilities.ts'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {schoolDoorwayOnStep}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/schoolDoorways.ts')
const fronts=[['school',2,2,-.67],['school',6,2,-.67],['school',12,2,-.67],['school',2,8,.65],
 ['water',12,2,-.64],['mine',12,2,-.6],['city',12,2,-.65],['volcano',12,1,-.5],['snow',12,1,-.55],
 ['stars',11,1,-.48],['dragon',12,2,-.51],['water',7,5,-.72],['mine',7,4,-.53],
 ['city',7,5,-.61],['volcano',7,6,.49],['snow',7,3,-.67]]
test('3D walls block at their rendered centres while door and approach cells remain free',()=>{
 for(const [r,x,y,a] of fronts){
  assert(facilityPenetration(r,x,y+a)>.1,r+' solid')
  assert.equal(facilityPenetration(r,x,y),0,r+' door')
  assert.equal(facilityPenetration(r,x,y-Math.sign(a)),0,r+' approach')
  assert(facilityWalkEdge(r,{x,y:y-Math.sign(a)},{x,y}),r+' reachable threshold')
 }
 assert.equal(facilityPenetration('stars',7,4),0,'runic floor is traversable')
 assert.equal(facilityPenetration('dragon',7,5),0,'relic entry is traversable')
 for(const r of ['school','forest','water','mine','city','volcano','snow','stars','dragon']){
  for(const x of [1,2,13,14])assert.equal(facilityPenetration(r,x,5),0,r+' region link')
 }
})
test('held movement stops at walls; existing save can leave if placed inside the hall',()=>{
 const f=(x,y)=>facilityPenetration('school',x,y,.125)
 const can=(x,y,nx,ny)=>f(nx,ny)===0||f(nx,ny)<f(x,y)
 const run=(start,dy)=>{
  let p=fieldMotionPose(start)
  for(let i=0;i<20;i++)p=advanceFieldMotion(p,{x:0,y:dy},16,false,()=>true,can)
  return p
 }
 assert.equal(f(2,8),0)
 assert(run({x:2,y:7.5},1).y<8.12)
 assert(run({x:2,y:8.6},-1).y<8)
})
test('rival hall enters only through new north-facing 3D threshold',()=>{
 const p=(x,y,active=true)=>({x,y,active,region:'school'})
 const sites={circuit:[7,5],thermal:[7,6]}
 const here=p(rivalHall.x,rivalHall.y)
 assert.equal(schoolDoorwayOnStep(p(2,7),here,sites),'rival')
 assert.equal(schoolDoorwayOnStep(undefined,here,sites),undefined)
 assert.equal(schoolDoorwayOnStep(p(2,9),here,sites),undefined)
 assert.equal(schoolDoorwayOnStep(p(2,7,false),here,sites),undefined)
})
