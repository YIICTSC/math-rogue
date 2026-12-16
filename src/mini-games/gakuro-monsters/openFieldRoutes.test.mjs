import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const base='/src/mini-games/gakuro-monsters/'
const {openFieldRoutes,openFieldRouteAt,fieldRouteOpen,followOpenFieldRoute,fieldBoundary,fieldBoundaryBlocks}=await server.ssrLoadModule(base+'openFieldRoutes.ts')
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
 for(const region of ['school','forest','water','mine','city','volcano','snow','stars','dragon'])for(const link of openFieldRoutes(region)){
  const reciprocal=openFieldRoutes(link.to).find(r=>r.to===region)
  assert.ok(reciprocal)
  for(const {x,y} of [link.exit,link.arrival])assert.ok(x>=0&&x<15&&y>=0&&y<10)
  assert.equal(Math.abs(link.arrival.x-reciprocal.exit.x)+Math.abs(link.arrival.y-reciprocal.exit.y),1)
 }
})

test('Iwamine stays hidden until the normal Mikagami captain unlock and returns without bouncing',()=>{
 const s=bio.start('leaf')
 for(const id of ['silk','leaf'])bio.observe(s,id,true)
 s.x=2;s.y=2
 assert.ok(bio.reportDew(s,'dew'))
 s.wins.push('member','captain')
 bio.travel(s,'forest')
 for(const id of ['glint','spore'])bio.observe(s,id,true)
 bio.travel(s,'water')
 for(const id of ['ripple','reed'])bio.observe(s,id,true)
 s.x=bio.gatePoint[0];s.y=bio.gatePoint[1]
 assert.ok(bio.routeWater(s,'slow','fast'))
 s.wins.push('waterMember')
 s.x=14;s.y=5
 const candidates=openFieldRoutes('water').filter(r=>fieldRouteOpen(s,r))
 assert.deepEqual(candidates.map(r=>r.id),['water-to-forest'])
 assert.equal(openFieldRouteAt(s,14,5),undefined)
 assert.equal(followOpenFieldRoute(s,'water-to-mine'),false)
 s.wins.push('waterCaptain')
 assert.equal(openFieldRouteAt(s,14,5)?.id,'water-to-mine')
 assert.equal(followOpenFieldRoute(s,'water-to-mine'),true)
 assert.deepEqual([s.region,s.x,s.y],['mine',2,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.equal(bio.valid(s),true)
 s.x=1;s.y=5
 assert.equal(followOpenFieldRoute(s,'mine-to-water'),true)
 assert.deepEqual([s.region,s.x,s.y],['water',13,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.equal(bio.valid(s),true)
})

function mineAfterCave(){
 const s=bio.start('leaf')
 for(const id of ['silk','leaf'])bio.observe(s,id,true)
 s.x=2;s.y=2
 assert.ok(bio.reportDew(s,'dew'))
 s.wins.push('member','captain')
 bio.travel(s,'forest')
 for(const id of ['glint','spore'])bio.observe(s,id,true)
 bio.travel(s,'water')
 for(const id of ['ripple','reed'])bio.observe(s,id,true)
 s.x=bio.gatePoint[0];s.y=bio.gatePoint[1]
 assert.ok(bio.routeWater(s,'slow','fast'))
 s.wins.push('waterMember','waterCaptain')
 bio.travel(s,'mine')
 for(const id of ['geode','mole'])bio.observe(s,id,true)
 s.x=bio.cavePoint[0];s.y=bio.cavePoint[1]
 const q=[{board:bio.freshCave(),steps:[]}],seen=new Set()
 let solved
 for(const {board,steps} of q){
  if(board.player===bio.caveGoal){solved=steps;break}
  for(const move of ['U','R','D','L']){
   const n=bio.caveStep(board,move)
   const key=JSON.stringify(n)
   if(n!==board&&!seen.has(key)){seen.add(key);q.push({board:n,steps:[...steps,move]})}
  }
 }
 assert.ok(solved)
 assert.ok(bio.crossCave(s,solved))
 return s
}

test('Raimei is hidden through the member battle and opens only after the Iwamine captain win',()=>{
 const s=mineAfterCave()
 s.wins.push('mineMember')
 s.x=14;s.y=5
 assert.deepEqual(openFieldRoutes('mine').filter(r=>fieldRouteOpen(s,r)).map(r=>r.id),['mine-to-water'])
 assert.equal(openFieldRouteAt(s,14,5),undefined)
 assert.equal(followOpenFieldRoute(s,'mine-to-city'),false)
 s.wins.push('mineCaptain')
 assert.equal(openFieldRouteAt(s,14,5)?.id,'mine-to-city')
 assert.equal(followOpenFieldRoute(s,'mine-to-city'),true)
 assert.deepEqual([s.region,s.x,s.y],['city',2,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
 s.x=1;s.y=5
 assert.ok(followOpenFieldRoute(s,'city-to-mine'))
 assert.deepEqual([s.region,s.x,s.y],['mine',13,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
})

function cityAfterCircuit(){
 const s=mineAfterCave()
 s.wins.push('mineMember','mineCaptain')
 bio.travel(s,'city')
 for(const id of ['spark','coil'])bio.observe(s,id,true)
 s.x=bio.circuitPoint[0];s.y=bio.circuitPoint[1]
 const turns=[1,1,0,1,0,0,0,0,0]
 assert.equal(bio.traceCircuit(turns).status,'lit')
 assert.ok(bio.connectCircuit(s,turns))
 assert.ok(bio.valid(s))
 return s
}

test('Guren opens after Raimei captain, not after repairing the circuit or defeating only the member',()=>{
 const s=cityAfterCircuit()
 s.x=14;s.y=5
 assert.equal(openFieldRouteAt(s,14,5),undefined)
 s.wins.push('cityMember')
 assert.deepEqual(openFieldRoutes('city').filter(r=>fieldRouteOpen(s,r)).map(r=>r.id),['city-to-mine'])
 assert.equal(followOpenFieldRoute(s,'city-to-volcano'),false)
 s.wins.push('cityCaptain')
 assert.equal(openFieldRouteAt(s,14,5)?.id,'city-to-volcano')
 assert.ok(followOpenFieldRoute(s,'city-to-volcano'))
 assert.deepEqual([s.region,s.x,s.y],['volcano',2,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
 s.x=1;s.y=5
 assert.ok(followOpenFieldRoute(s,'volcano-to-city'))
 assert.deepEqual([s.region,s.x,s.y],['city',13,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
})

function volcanoAfterHike(){
 const s=cityAfterCircuit()
 s.wins.push('cityMember','cityCaptain')
 bio.travel(s,'volcano')
 for(const id of ['spring','cinder'])bio.observe(s,id,true)
 s.x=bio.thermalPoint[0];s.y=bio.thermalPoint[1]
 assert.ok(bio.finishHike(s,['shade','pond','spring','rim','sun','camp']))
 assert.ok(bio.valid(s))
 return s
}

test('Shirogane stays hidden through the thermal study and member battle, then opens both directions',()=>{
 const s=volcanoAfterHike()
 s.x=14;s.y=5
 assert.equal(openFieldRouteAt(s,14,5),undefined)
 s.wins.push('volcanoMember')
 assert.deepEqual(openFieldRoutes('volcano').filter(r=>fieldRouteOpen(s,r)).map(r=>r.id),['volcano-to-city'])
 assert.equal(followOpenFieldRoute(s,'volcano-to-snow'),false)
 s.wins.push('volcanoCaptain')
 assert.equal(openFieldRouteAt(s,14,5)?.id,'volcano-to-snow')
 assert.ok(followOpenFieldRoute(s,'volcano-to-snow'))
 assert.deepEqual([s.region,s.x,s.y],['snow',2,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
 s.x=1;s.y=5
 assert.ok(followOpenFieldRoute(s,'snow-to-volcano'))
 assert.deepEqual([s.region,s.x,s.y],['volcano',13,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
})

function snowAfterIce(){
 const s=volcanoAfterHike()
 s.wins.push('volcanoMember','volcanoCaptain')
 bio.travel(s,'snow')
 for(const id of ['fluff','floe'])bio.observe(s,id,true)
 s.x=bio.icePoint[0];s.y=bio.icePoint[1]
 assert.ok(bio.finishSlide(s,['U','U','R','F','R','U','L','U','R']))
 assert.ok(bio.valid(s))
 return s
}

test('Hoshiyomi stays hidden through the ice trial and member battle, then opens in both directions',()=>{
 const s=snowAfterIce()
 s.x=14;s.y=5
 assert.equal(openFieldRouteAt(s,14,5),undefined)
 s.wins.push('snowMember')
 assert.deepEqual(openFieldRoutes('snow').filter(r=>fieldRouteOpen(s,r)).map(r=>r.id),['snow-to-volcano'])
 assert.equal(followOpenFieldRoute(s,'snow-to-stars'),false)
 s.wins.push('snowCaptain')
 assert.equal(openFieldRouteAt(s,14,5)?.id,'snow-to-stars')
 assert.ok(followOpenFieldRoute(s,'snow-to-stars'))
 assert.deepEqual([s.region,s.x,s.y],['stars',2,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
 s.x=1;s.y=5
 assert.ok(followOpenFieldRoute(s,'stars-to-snow'))
 assert.deepEqual([s.region,s.x,s.y],['snow',13,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
})

test('Ryusei travel requires the Hoshiyomi captain and does not skip relic, club challenge, or Nationals gates',()=>{
 const s=snowAfterIce()
 s.wins.push('snowMember','snowCaptain')
 bio.travel(s,'stars')
 for(const id of ['wisp','veil'])bio.observe(s,id,true)
 s.x=bio.runePoint[0];s.y=bio.runePoint[1]
 const runes=[1,3,5,2,4,1]
 assert.deepEqual(runes.reduce((path,value)=>bio.traceRune(path,value),[]),runes)
 assert.ok(bio.finishRunes(s,runes))
 assert.ok(bio.valid(s))
 s.x=14;s.y=5
 assert.equal(openFieldRouteAt(s,14,5),undefined)
 s.wins.push('starsMember')
 assert.deepEqual(openFieldRoutes('stars').filter(r=>fieldRouteOpen(s,r)).map(r=>r.id),['stars-to-snow'])
 assert.equal(followOpenFieldRoute(s,'stars-to-dragon'),false)
 s.wins.push('starsCaptain')
 assert.equal(openFieldRouteAt(s,14,5)?.id,'stars-to-dragon')
 assert.ok(followOpenFieldRoute(s,'stars-to-dragon'))
 assert.deepEqual([s.region,s.x,s.y],['dragon',2,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
 assert.equal(s.relic,undefined)
 assert.equal(bio.canDuel(s,'dragonMember'),false)
 assert.equal(bio.canDuel(s,'dragonCaptain'),false)
 assert.equal(bio.eligible(s),false)
 s.x=1;s.y=5
 assert.ok(followOpenFieldRoute(s,'dragon-to-stars'))
 assert.deepEqual([s.region,s.x,s.y],['stars',13,5])
 assert.equal(openFieldRouteAt(s,s.x,s.y),undefined)
 assert.ok(bio.valid(s))
})

test('each forward checkpoint announces and blocks its existing regional requirement',()=>{
 const stages=[
  ['school','school-to-forest',d=>{for(const id of ['silk','leaf'])bio.observe(d,id,true);d.x=2;d.y=2;bio.reportDew(d,'dew');d.wins.push('member','captain')}],
  ['forest','forest-to-water',d=>{for(const id of ['silk','leaf'])bio.observe(d,id,true);d.x=2;d.y=2;bio.reportDew(d,'dew');d.wins.push('member','captain');for(const id of ['glint','spore'])bio.observe(d,id,true)}],
  ['water','water-to-mine',d=>d.wins.push('waterCaptain')],['mine','mine-to-city',d=>d.wins.push('mineCaptain')],
  ['city','city-to-volcano',d=>d.wins.push('cityCaptain')],['volcano','volcano-to-snow',d=>d.wins.push('volcanoCaptain')],
  ['snow','snow-to-stars',d=>d.wins.push('snowCaptain')],['stars','stars-to-dragon',d=>d.wins.push('starsCaptain')],
 ]
 for(const [region,id,finish] of stages){
  const s=bio.start('leaf');s.region=region
  const gate=fieldBoundary(s)
  assert.equal(gate.route.id,id)
  assert.equal(gate.locked,true)
  assert.ok(gate.task.ja&&gate.task.en)
  assert.equal(fieldBoundaryBlocks(s,14,5),true)
  for(const [x,y] of [[13,5],[14,4],[14,6],[1,5]])assert.equal(fieldBoundaryBlocks(s,x,y),false)
  if(region==='school'||region==='forest')s.region='school'
  finish(s);s.region=region
  assert.equal(fieldBoundary(s).locked,false)
  assert.equal(fieldBoundaryBlocks(s,14,5),false)
 }
 for(const patch of [{region:'dragon'},{region:'forest',forestArea:'ridge'},{region:'volcano',volcanoArea:'crater'}]){
  assert.equal(fieldBoundary(Object.assign(bio.start('ember'),patch)),undefined)
 }
})
