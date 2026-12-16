import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const m=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/monsterModels.ts')
const forms={homuragale:'blaze',suncrest:'homuragale',morikozue:'grove',midorioh:'morikozue',shiosuberi:'tide',uminagi:'shiosuberi'}
test('all six IDs resolve the intended previous form and distinct usable 3D rigs',()=>{
 const footprints=new Set()
 for(const [id,prev] of Object.entries(forms)){
  assert.ok(m.isSpecies(id),id);assert.equal(m.previousMonsterForm(id),prev)
  const s=m.sculptMonster(id);assert.ok(s.parent.isGroup);assert.ok(s.size.x>1&&s.size.y>1&&s.size.z>.75,id)
  let points=0;s.parent.traverse(n=>{if(n.geometry)points+=n.geometry.attributes.position.count})
  footprints.add([s.size.x.toFixed(3),s.size.y.toFixed(3),s.size.z.toFixed(3),points].join())
  assert.ok(points>900&&points<18000,id+': '+points)
  const rig=s.parent.children[0];s.pose(.22,'attack',.5);assert.ok(rig.position.z>.19,id)
  s.pose(0,'idle');assert.ok(rig.position.z===0,id)
 }
 assert.equal(footprints.size,6)
})
