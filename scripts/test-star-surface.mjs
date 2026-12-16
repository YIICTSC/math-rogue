import {build} from 'esbuild'
import assert from 'node:assert/strict'
const bundle=await build({stdin:{contents:"export * from './flight';export * from './orbitPhysics';export * from './skyCourse'",resolveDir:'src/mini-games/star-rescue'},bundle:true,platform:'node',format:'esm',write:false})
const game=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const {expedition,depart,fly,projectOrb,validOrbit,charts}=game
let contacts=0
for(const route of ['calm','ruins'])for(let step=0;step<6;step++){
  const r=depart({...expedition(72,'add',5,'calm','high-school-warrior'),step},'add',5,['add','sub'],route)
  const {alt,gap}=charts[route]
  const x=step>=3?1-gap:gap,y=step%3===1?1-alt:alt
  let orbit=r.orbit
  while(orbit.tick<300)orbit=fly(orbit,r,{x,y,held:false})
  const gate=orbit.objects.filter(o=>o.kind==='tower'&&o.z>.98)
  assert.deepEqual(gate.map(o=>o.surface),route==='calm'?['basalt','basalt']:['ivory','ivory','beam'])
  assert.equal(gate[0].y+gate[0].ry,1)
  for(const o of gate){
    const far=projectOrb(o),near=projectOrb({...o,z:.04})
    assert(near.rx>far.rx*2.8)
    for(const [tx,ty,depth,hit] of [[x,y,.055,false],[o.x,o.y,.055,true],[o.x,o.y,.08,false],[o.x+o.rx+.043,o.y,.055,false],[o.x+o.rx+.041,o.y,.055,true]]){
      const s={...orbit,shield:0,hits:0,objects:[{...o,z:depth}]}
      const next=fly(s,r,{x:tx,y:ty,held:false})
      assert.equal(next.hits,Number(hit))
      contacts++
    }
    for(const changed of [{rx:.02},{ry:.6},{surface:'invalid'}]){
      assert(!validOrbit({...orbit,objects:[{...o,...changed}]}))
    }
    const old={...o,y:.5,rx:.1,ry:.2}
    delete old.surface
    assert(validOrbit({...orbit,objects:[old]}))
  }
  for(const [kind,height,collides] of [['above',.18,route==='ruins'],['through',y,false]]){
    const s={...orbit,shield:0,hits:0,objects:gate.map(o=>({...o,z:.06}))}
    assert.equal(fly(s,r,{x,y:height,held:false}).hits,Number(collides),kind)
  }
}
console.log('PASS low-level flight: two routes, six passes each, '+contacts+' contact boundaries, surface/legacy validation')
// Each route has its own sequence of obstacle centres and arrival depths.
// The authored safe entrance is tested again in test-star-survey.mjs.
const layouts=new Set()
for(const route of Object.keys(charts)){
  const trajectory=[]
  for(const tick of [96,300,552,824]){
    const scene={tick,next:1,objects:[]}
    game.survey(scene,route,0)
    trajectory.push(scene.objects.filter(o=>o.kind==='tower').map(o=>[o.x,o.y,o.z,o.rx,o.ry]))
  }
  layouts.add(JSON.stringify(trajectory))
}
assert.equal(layouts.size,10)
console.log('PASS ten distinct approach / passage / exit courses')
