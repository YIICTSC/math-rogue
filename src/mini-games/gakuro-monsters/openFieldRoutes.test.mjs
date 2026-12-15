import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const base='/src/mini-games/gakuro-monsters/'
const {openFieldRoutes,openFieldRouteAt,fieldRouteOpen,followOpenFieldRoute}=await server.ssrLoadModule(base+'openFieldRoutes.ts')
const bio=await server.ssrLoadModule(base+'biology.ts')

test('physical entrances use the original story gates and require the exact accepted map tile',()=>{
 const s=bio.start('leaf')
 const link=openFieldRoutes('school')[0]
 assert.equal(fieldRouteOpen(s,link),false)
 s.x=link.exit.x;s.y=link.exit.y
 assert.equal(followOpenFieldRoute(s,link.id),false)
 for(const id of ['silk','leaf'])bio.observe(s,id,true)
 s.x=2;s.y=2
 assert.ok(bio.reportDew(s,'dew'))
 assert.equal(fieldRouteOpen(s,link),false)
 s.wins.push('member','captain')
 assert.ok(fieldRouteOpen(s,link))
 assert.equal(followOpenFieldRoute(s,link.id),false)
 assert.equal(openFieldRouteAt(s,14,4),undefined)
 s.x=14;s.y=5
 assert.equal(followOpenFieldRoute(s,'forest-to-school'),false)
 assert.equal(followOpenFieldRoute(s,link.id),true)
 assert.deepEqual([s.region,s.x,s.y],['forest',2,5])
 s.x=14;s.y=5
 assert.equal(followOpenFieldRoute(s,'forest-to-water'),false)
 for(const id of ['glint','spore'])bio.observe(s,id,true)
 assert.equal(followOpenFieldRoute(s,'forest-to-water'),true)
 assert.deepEqual([s.region,s.x,s.y],['water',2,5])
 assert.equal(bio.valid(s),true)
 s.x=1;s.y=5
 assert.ok(followOpenFieldRoute(s,'water-to-forest'))
 assert.deepEqual([s.region,s.x,s.y],['forest',13,5])
 s.x=1;s.y=5
 assert.ok(followOpenFieldRoute(s,'forest-to-school'))
 assert.deepEqual([s.region,s.x,s.y],['school',13,5])
 assert.equal(bio.valid(s),true)
})

test('all portals are reciprocal, within existing bounds, and have adjacent non-bouncing arrival tiles',()=>{
 assert.deepEqual(openFieldRoutes('mine'),[])
 for(const region of ['school','forest','water'])for(const link of openFieldRoutes(region)){
  const reciprocal=openFieldRoutes(link.to).find(r=>r.to===region)
  assert.ok(reciprocal)
  for(const {x,y} of [link.exit,link.arrival])assert.ok(x>=0&&x<15&&y>=0&&y<10)
  assert.equal(Math.abs(link.arrival.x-reciprocal.exit.x)+Math.abs(link.arrival.y-reciprocal.exit.y),1)
 }
})
