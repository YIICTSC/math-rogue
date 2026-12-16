// node scripts/test-star-depth.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'

const bundle=await build({
  stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'
})
const {depart,launch,fly,projectAim,projectOrb,engage,shoot,question,decode,equip,offer}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const run=depart(launch(77,'add',5,'calm'),'add',5,['add','sub'],'storm')
const ship={x:.5,y:.76,held:false}
const {orbit}=run
const drone=orbit.objects[0]
const shieldless={...orbit,shield:0}
const step=(objects,helm=ship)=>fly({...shieldless,objects},run,helm)

// On the same sight line but far apart: neither contact nor a free hit.
for(const kind of ['drone','rock','star','pulse']){
  const other={...drone,kind,x:ship.x,y:ship.y,z:.8,vx:0,vy:0,vz:0}
  const far=step([other])
  assert.equal(far.hits+far.stars+far.down,0)
  const near=step([{...other,z:0}])
  assert.equal(near.hits+near.stars,1)
  assert.ok(projectOrb(other).scale<.4)
  assert.ok(projectOrb({...other,z:.1}).rx>projectOrb(other).rx)
}
const storm=fly(shieldless,run,{...ship,held:true})
const bolt=storm.objects.find(x=>x.kind==='bolt')
const anchor={...drone,x:.5,y:.5,vx:0,vy:0,vz:0}
const hit={...bolt,x:.5,y:.5,vx:0,vy:0,vz:0,z:.4}
assert.equal(step([anchor,hit]).down,0)
assert.equal(step([{...anchor,z:.4},hit]).down,1)
assert.equal(step([{...anchor,z:.4,y:.78},hit]).down,0)

// The forward bolt and the reticle share the entire projected ray, not
// just its endpoint. A side shot physically diverges from it.
for(const x of [.13,.5,.87])for(const y of [.18,.76,.84]){
  const helm={x,y,held:true}
  let rack=step([],helm)
  const central=rack.objects.find(i=>i.kind==='bolt'&&!i.vx)
  for(let i=0;i<30;i++){
    const shot=rack.objects.find(i=>i.id===central.id)
    const image=projectOrb(shot),aim=projectAim(x,y,image.z)
    assert.ok(Math.hypot(image.x-aim.x,image.y-aim.y)<1e-10)
    rack=fly(rack,run,{...helm,held:false})
  }
}
for(const patch of [{z:null},{vz:null},{z:1.09},{z:'0'},{z:1,vz:3},{vz:undefined}]){
  const invalid={...orbit,objects:[{...drone,...patch}]}
  assert.equal(decode(JSON.stringify({...run,orbit:invalid})),null)
}

// No simulation tick is available during a question. Wrong answers never
// reopen the flight, change the seed, consume a shield or increase difficulty.
for(let seed=1;seed<=64;seed++){
  let state=launch(seed,'add',9,'calm')
  for(let n=0;n<12;n++){
    if(state.phase==='brief')state=depart(state,'add',9,['add','sub'],'calm')
    state=engage(state)
    const q=question(seed,n,'add',9)
    assert.equal(shoot(state,q.answer+1),state)
    assert.equal(state.orbit,null)
    state=shoot(state,q.answer)
    if(state.phase==='gear'){
      const cards=offer(state)
      assert.equal(new Set(cards).size,3)
      assert.ok(cards.every(k=>!state.kit.includes(k)))
      const restored=decode(JSON.stringify(state))
      assert.deepEqual(offer(restored),cards)
      const next=equip(state,cards[0])
      assert.equal(equip(next,cards[1]),next)
      assert.equal(next.kit.length,state.kit.length+1)
      state=next
    }
  }
  assert.equal(state.phase,'clear')
}
console.log('PASS: depth separation, approach, 270 projected ray points, valid checkpoints, 192 drafts, math isolation')
