// node scripts/test-star-rescue.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result=await build({
  stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'
})
const {targetAt,lane,radius,launch,question,wave,shoot,depart,engage,equip,offer,decode,fly,kits,routes,modes} =
  await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const roundtrip=r=>assert.deepEqual(decode(JSON.stringify(r)),r)
const combinations=new Set(),fields=new Set()
for(let seed=1;seed<=48;seed++)for(let path=0;path<27;path++){
  let r=launch(seed,'add',5,seed%2?'calm':'cruise')
  for(let stage=0;stage<4;stage++){
    roundtrip(r)
    assert.equal(r.phase,'brief');assert.equal(wave(r),stage)
    const op=[...modes,'mix'][(seed+stage)%5],limit=[5,9,10,20][stage]
    const mix=seed%2?['mul','div']:modes
    assert.equal(depart(r,'mix',limit,['add'],'calm'),r)
    r=depart(r,op,limit,mix,routes[(stage+seed)%3])
    for(let i=0;i<3;i++){
      assert.equal(r.phase,'flight')
      assert.equal(shoot(r,0),r)
      roundtrip(r)
      const initial=r.orbit
      const helm={x:.5,y:.76,held:true}
      for(let f=0;f<8;f++)r={...r,orbit:fly(r.orbit,r,helm)}
      roundtrip(r);fields.add(r.orbit.rng)
      assert.equal(initial.tick,0);assert.equal(r.orbit.tick,8)
      r=engage(r)
      assert.equal(r.phase,'play');assert.equal(r.orbit,null);roundtrip(r)
      const q=question(r.seed,r.step,r.op,r.limit,r.mix)
      assert.equal(depart(r,'sub',9,modes,'vein'),r)
      assert.equal(engage(r),r)
      assert.equal(shoot(r,q.answer+1),r)
      const before=r.stars
      r=shoot(r,q.answer)
      assert.equal(r.stars,before+1);assert.equal(r.step,stage*3+i+1)
    }
    roundtrip(r)
    if(stage===3)break
    assert.equal(r.phase,'gear')
    const options=offer(r)
    assert.equal(options.length,3)
    assert.ok(options.every(k=>!r.kit.includes(k)))
    assert.equal(equip(r,kits.find(k=>!options.includes(k))),r)
    r=equip(r,options[Math.floor(path/3**stage)%3])
  }
  combinations.add(r.kit.join(' '))
  assert.equal(r.phase,'clear')
}
assert.ok(fields.size>80);assert.ok(combinations.size>=27)
for(const count of [2,3])for(let i=0;i<=10000;i++){
  const x=i/10000
  const t=targetAt(x,count,false)
  assert.equal(t.aim,x)
  assert.equal(t.index,Array.from({length:count},(_,n)=>lane(n,count)).findIndex(v=>Math.abs(x-v)<=radius(count)))
  const assisted=targetAt(x,count,true)
  assert.equal(assisted.aim,lane(assisted.index,count))
}
const r=depart(launch(29,'sub',20,'cruise'),'sub',20,modes,'storm')
for(const patch of [{mix:[]},{mix:['add','add']},{route:'moo'},{step:10},{stars:100},{pilot:'unknown'},
  {phase:'play'},{phase:'clear'},{x:null},{orbit:null},{orbit:{...r.orbit,tick:-1}},
  {orbit:{...r.orbit,objects:[{...r.orbit.objects[0],kind:'__proto__'}]}},
  {orbit:{...r.orbit,objects:[...r.orbit.objects,r.orbit.objects[0]]}}])
  assert.equal(decode(JSON.stringify({...r,...patch})),null)
for(const seed of [1,25,2147483647,4294967295])for(const route of routes)for(const skill of ['calm','cruise']){
  const session=depart(launch(seed,'add',5,skill),'add',5,modes,route)
  for(const step of [0,9]){
    const config={...session,step}
    const simulate=(held,kit=[])=>{
      const run={...config,kit}
      let s=depart({...run,phase:'brief'},'add',5,modes,route).orbit
      if(step===9)assert.ok(s.objects.some(i=>i.kind==='boss'))
      let contacts=0
      while(s.tick<s.total){
        s=fly(s,run,{x:.5,y:.76,held})
        contacts+=s.objects.length
      }
      return [s.down,s.stars,s.hits,s.breaks,contacts]
    }
    const plain=simulate(true)
    assert.deepEqual(simulate(true),plain)
    assert.equal(simulate(false)[0],0)
    if(!step)assert.ok(plain[0]>0)
    assert.ok(simulate(true,kits)[0]>0)
  }
}
console.log('PASS 1,296 full runs / '+combinations.size+' kits; 20,002 exact targeting coordinates; collision, boss, resume and invalid-save checks')
