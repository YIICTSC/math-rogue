// node scripts/test-star-rescue.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result=await build({
  stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'
})
const {targetAt,lane,radius,launch,question,wave,shoot,depart,engage,equip,offer,decode,fly,kits,routes,modes,endings,replay} =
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

// Old checkpoints lack the journal, including on a partially played stage.
// Re-opening or practising a route cannot grant duplicate progress.
const prizes=new Set()
for(let entry=0;entry<256;entry++){
  let r=launch(1+entry,'add',5,'calm')
  for(let i=0;i<4;i++){
    const route=routes[(entry>>(i*2))&3]
    r=depart(r,['add','sub','mix','div'][i],[5,9,10,20][i],['add','sub','div'],route)
    for(let j=0;j<3;j++){
      const {book,...legacy}=r
      const old=decode(JSON.stringify(legacy))
      assert.equal(old.pilot,r.pilot)
      assert.deepEqual(old.orbit,r.orbit)
      assert.equal(old.step,r.step)
      roundtrip(old)
      if(entry%2===1)for(let t=0;t<200;t++)r={...r,orbit:fly(r.orbit,r,{x:.5,y:.76,held:true})}
      r=engage(r)
      const q=question(r.seed,r.step,r.op,r.limit,r.mix)
      r=shoot(r,q.answer)
    }
    if(i<3)r=equip(r,offer(r)[i])
  }
  assert.equal(r.phase,'clear');roundtrip(r)
  assert.ok(r.book.pages.includes('dawn'))
  assert.equal(r.book.pages.includes('trail'),new Set(r.book.path.map(p=>p.route)).size>=3)
  for(const id of r.book.pages)prizes.add(id)
  assert.deepEqual(r.book.pages,r.book.fresh)
  assert.equal(shoot(r,0),r)
  const surprise=replay(r,'surprise',r.seed)
  assert.notEqual(surprise.seed,r.seed)
  assert.deepEqual(surprise.book.pages,r.book.pages)
  assert.equal(new Set(surprise.book.guide.map(p=>p.route)).size,4)
  const loop=replay(r,'again',r.seed);assert.notEqual(loop.seed,r.seed)
  assert.deepEqual(loop.book.pages,r.book.pages)
  let practice=replay(r,'practice',999)
  assert.equal(practice.seed,r.seed)
  for(let i=0;i<4;i++){
    const plan=r.book.path[i]
    for(const key of ['op','limit','mix','route'])assert.deepEqual(practice[key],plan[key])
    practice=depart(practice,practice.op,practice.limit,practice.mix,practice.route)
    for(let j=0;j<3;j++){
      practice=engage(practice)
      const q=question(practice.seed,practice.step,practice.op,practice.limit,practice.mix)
      practice=shoot(practice,q.answer)
    }
    if(i<3){
      assert.ok(offer(practice).includes(practice.book.picks[i]))
      practice=equip(practice,practice.book.picks[i])
    }
    roundtrip(practice)
  }
  assert.equal(practice.phase,'clear')
  assert.deepEqual(practice.book.pages,r.book.pages)
  assert.deepEqual(practice.book.fresh,[])
}
assert.deepEqual(prizes,new Set(endings))
console.log('PASS: 256 itineraries, all 6 ending cards, no duplicates on practice and v1 run restoration')
