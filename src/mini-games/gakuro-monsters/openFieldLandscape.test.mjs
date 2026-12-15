import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import * as Three from 'three'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {openFieldHeight,installOpenFieldLandscape}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/openFieldLandscape.ts')
test('open field scenery never rises into the playable board; distinct outer ridges',()=>{
 for(const region of ['campus','forest']){
  let peak=0
  for(let x=-55;x<=55;x+=.5)for(let z=-55;z<=55;z+=.5){
   const y=openFieldHeight(x,z,region)
   assert.ok(Number.isFinite(y))
   if(Math.abs(x)<=7.8&&Math.abs(z)<=6.3)assert.equal(y,-.27)
   peak=Math.max(peak,y)
  }
  assert.ok(peak>7&&peak<12)
 }
 assert.notEqual(openFieldHeight(17,-26,'campus'),openFieldHeight(17,-26,'forest'))
})
test('original distant hills, trees and grass use six bounded meshes and no texture requests',()=>{
 const scenes=['campus','forest'].map(kind=>{const scene=new Three.Scene();installOpenFieldLandscape(Three,scene,kind);return scene})
 const counts=[]
 for(const scene of scenes){
  const layer=scene.getObjectByName('open-field-landscape')
  assert.equal(layer.children.length,6)
  assert.equal(layer.children[0].geometry.attributes.position.count,4225)
  assert.equal(layer.children[0].geometry.attributes.color.count,4225)
  counts.push(layer.children.map(m=>m.count??0))
  for(const m of layer.children){assert.equal(m.material.map,null);assert.ok(m.count===undefined||m.count<=260)}
  layer.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
 }
 assert.ok(counts.every(c=>c.at(-2)>148&&c.at(-2)<=260))
})

test('campus and forest have visible basin surfaces outside playable tiles',()=>{
 for(const [kind,cx,cz] of [['campus',2.4,-11.4],['forest',-.75,-12.5]]){
  const scene=new Three.Scene()
  installOpenFieldLandscape(Three,scene,kind)
  const water=scene.getObjectByName('open-field-wetland-water')
  assert.ok(water?.isMesh)
  const positions=water.geometry.attributes.position
  let near=0
  for(let i=0;i<positions.count;i++){
   assert.ok(Math.abs(positions.getZ(i))>6.3)
   if(positions.getZ(i)>-7.4&&positions.getZ(i)<-6.3)near++
  }
  assert.ok(near>0,'the north shore comes within two tiles of the north row')
  assert.ok(openFieldHeight(cx,cz,kind)<positions.getY(0)-.15)
  assert.ok(openFieldHeight(cx,-6.3,kind)>positions.getY(0))
 }
 const scene=new Three.Scene()
 installOpenFieldLandscape(Three,scene,'water')
 assert.equal(scene.getObjectByName('open-field-wetland-water'),undefined)
})
