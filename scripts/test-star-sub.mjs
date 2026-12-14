// Deterministic flight tests. Clocks are simulated only in this pure suite.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const out=await build({stdin:{contents:"export * from './auxiliary';export * from './flight';export * from './orbitPhysics';export * from './skyCourse'",resolveDir:'src/mini-games/star-rescue'},bundle:true,write:false,platform:'node',format:'esm'})
const {subs,charge,setSub,seconds,charts,projectAim,projectOrb,visited,hull,retryStage,nextStage,checkHull,allDestinations,expedition,voyage,launch,decode,fly,depart,offer,engage,shoot,equip,replay,question,validOrbit}=
  await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
const embark=(r,route=r.route)=>depart(r,r.op,r.limit,r.mix,route)
const pilot={x:.5,y:.76,held:false}
const boot=expedition(99,'add',9,'calm','magic-shizuku',true)
boot.book.secrets=['mist','flare']
function save(r){
  const loaded=decode(JSON.stringify(r))
  assert.deepEqual(loaded,r,'Failed '+[r.route,r.phase,r.step,r.orbit?.tick])
  return loaded
}
const answer=r=>shoot(r,question(r.seed,r.step,r.op,r.limit,r.mix).answer)
const advance=(r,cmd={})=>({...r,orbit:fly(r.orbit,r,{...pilot,...cmd})})
const starting=(seed,route='calm')=>embark(expedition(seed,'add',9,'calm','high-school-warrior',true),route)
const collect=r=>{
  const old=r.orbit.aux?.owned.length??0
  while((r.orbit.aux?.owned.length??0)===old&&r.orbit.tick<1199)r=advance(r,{held:true})
  if(old<6)assert.equal(r.orbit.aux?.owned.length,old+1)
  return save(r)
}
for(const origin of [voyage,launch]){
  let v=embark(origin(2,'add',9,'calm','magic-shizuku'))
  for(let i=0;i<300;i++){
    v=advance(v,{held:true,sub:i%10===0})
    assert.equal(v.orbit.aux,undefined)
  }
  save(v)
}
for(const [i,k] of subs.entries()){
  const before=starting(i+6)
  assert.deepEqual(advance(before),advance(before,{sub:true}))
  const r=collect(before)
  const previous=structuredClone(r)
  assert.deepEqual(r.orbit.aux.owned,[k])
  assert.equal(setSub(r,subs[(i+1)%6]),r)
  const used=save(advance(r,{sub:true}))
  assert.deepEqual(r,previous)
  assert.equal(used.orbit.fx.kind,k)
  const full=k==='novaBomb'?-1:seconds[k]*60
  assert.equal(charge(used.orbit.aux,0),full)
  let v=used
  for(let t=1;t<=Math.max(120,full);t++){
    v=advance(v,{sub:t%3===0&&t<full})
    assert.equal(charge(v.orbit.aux,0),full<0?-1:full-t)
    assert.equal(v.step,0)
    assert.equal(v.orbit.tick,used.orbit.tick+t)
    assert.equal(v.orbit.aux.owned.length,1)
    if(t%13===0)save(v)
  }
  if(k!=='novaBomb')assert.equal(advance(v,{sub:true}).orbit.fx.kind,k)
  const q=save(engage(used))
  assert.equal(q.phase,'play')
  assert.equal(q.orbit,null)
  assert.equal(charge(q.aux,0),full)
  assert.equal(shoot(q,-1),q)
  const flight=save(answer(q))
  assert.equal(charge(flight.orbit.aux,1),full)
  const crashed=save(checkHull({...used,orbit:{...used.orbit,hits:10,next:used.orbit.next+30}}))
  const retry=save(embark(save(retryStage(crashed))))
  assert.deepEqual(retry.orbit.aux,used.orbit.aux)
  let same=retry
  for(let i=0;i<320;i++)same=advance(same,{held:true})
  assert.equal(same.orbit.aux.owned.length,1)
  assert.equal(charge(same.orbit.aux,0),full<0?-1:Math.max(0,full-320))
  const bad=patch=>assert.equal(decode(JSON.stringify({...q,aux:{...q.aux,...patch}})),null)
  bad({active:'bogus'});bad({owned:[k,k]});bad({legs:[23]});bad({wait:{pulse:65535}})
}
let run=starting(6)
for(let i=0;i<6;i++){
  run=collect(run)
  if(!i)run=advance(run,{sub:true})
  run=save(answer(save(engage(run))))
  assert.equal(run.step,i+1)
  assert.equal(run.aux.owned.length,i+1)
}
assert.equal(run.phase,'result')
assert.equal(charge(run.aux,5),-1)
run=save(nextStage(run))
run=save(embark(save(equip(run,offer(run)[0]))))
assert.equal(charge(run.orbit.aux,6),0)
assert.deepEqual(run.orbit.aux.owned,subs)
assert.equal(advance(run,{sub:true}).orbit.aux.bombStage,1)
for(const k of subs)assert.equal(save(setSub(run,k)).orbit.aux.active,k)
const target=(kind,id,x,z=.32)=>({...run.orbit.objects[0],kind,id,x,y:.58,z,vx:0,vy:0,vz:0,hp:1})
const effect=k=>{
  const flight=structuredClone(setSub(run,k))
  flight.orbit={...flight.orbit,tick:1,next:6,shield:0,objects:[target('drone',1,.5),target('drone',2,.72),
    target('drone',3,.83),{...target('pulse',4,.5),rx:.02,ry:.02,y:.68,vz:-.5},
    {...target('boss',5,.5),rx:.15,ry:.105,hp:12}]}
  return save(advance(flight,{sub:true}))
}
const nova=effect('novaBomb')
assert.equal(nova.orbit.down,3)
assert.equal(nova.step,6)
assert.equal(nova.phase,'flight')
assert.equal(nova.orbit.objects.some(a=>['drone','pulse','boss'].includes(a.kind)),false)
assert.equal(effect('waveRay').orbit.down,1)
assert.equal(effect('chain').orbit.down,3)
assert.equal(effect('pulse').orbit.shield,180)
assert.equal(effect('pulse').orbit.objects.some(i=>i.kind==='pulse'),false)
let seekers=effect('seekers')
assert.equal(seekers.orbit.down,0)
for(let i=0;i<26;i++)seekers=advance(seekers)
assert.equal(seekers.orbit.down,2)
const slow=effect('stasis')
assert.equal(slow.orbit.slow,300)
assert.equal(slow.orbit.total,1200)
for(const wing of ['porter','kite'])for(const left of [1,2,3,50]){
  const z=(wing==='porter'?.59:.51)+.0005
  let v={...slow,orbit:{...slow.orbit,tick:14,slow:left,objects:[{...target('drone',1,.3,z),wing,vz:-.30}]}}
  for(let i=0;i<7;i++)v=advance(v)
  const n=v.orbit.objects.filter(q=>q.kind===(wing==='porter'?'star':'pulse')).length
  assert.equal(n,wing==='porter'?2:1)
}
console.log('PASS six earned modules, unique stage bomb, five timed effects, crossing once, 24-step and legacy saves, no math skip')
