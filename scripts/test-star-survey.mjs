// Deterministic flight tests. Clocks are simulated only in this pure suite.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const out=await build({stdin:{contents:"export * from './flight';export * from './orbitPhysics';export * from './skyCourse'",resolveDir:'src/mini-games/star-rescue'},bundle:true,write:false,platform:'node',format:'esm'})
const {charts,projectAim,projectOrb,visited,hull,retryStage,nextStage,checkHull,allDestinations,expedition,voyage,launch,decode,fly,depart,offer,engage,shoot,equip,replay,question,validOrbit}=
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
// A legacy mission keeps its exact wave duration, questions, count and gear.
for(const make of [launch,voyage]){
  let v=make(7,'add',9,'calm','magic-shizuku')
  const stride=make===launch?3:6
  for(let i=0;i<4*stride;i++){
    if(v.phase==='brief')v=embark(v)
    assert.equal(v.step,i)
    if(v.phase==='flight'){
      assert.ok(v.orbit.total===360||v.orbit.total===420)
      v=engage(save(v))
    }
    if(i%stride>=3)assert.equal(v.phase,'play')
    v=save(answer(save(v)))
    if(v.phase==='result')v=nextStage(v)
    if(v.phase==='gear')v=save(equip(v,offer(v)[0]))
  }
  assert.equal(v.phase,'clear')
  assert.equal(replay(v,'practice',5).voyage,undefined)
  assert.equal(replay(v,'again',5).voyage,6)
}
let frames=0,checkpointCount=0
for(const route of allDestinations(boot.book)){
  const {gap,alt,side}=charts[route]
  for(const pace of ['calm','cruise'])for(const step of [0,1,2,3,4,5]){
    const r={...embark({...boot,pace,step},route),stars:step}
    const flip=n=>step>=3?1-n:n, x=flip(gap), y=step%3===1?1-alt:alt
    let o=r.orbit
    assert.equal(o.total,1200)
    assert.equal(o.objects.some(a=>a.kind==='boss'),step>=3)
    for(let t=1;t<=1200;t++){
      const helm=t<=540?{x,y}:t<810?{x:flip(side),y:.49}:{x:.5,y:y<.5?.72:.29}
      o=fly(o,r,{...helm,held:true});frames++
      if(t===300)assert.equal(o.objects.filter(a=>a.kind==='tower'&&a.style==='gate'&&a.z>.98).length,2)
      if(t===500)assert.ok(o.surveyed)
      if(t===880)assert.ok(o.objects.some(a=>a.kind==='tower'&&a.style===charts[route].type))
      if(t===1100)assert.ok(!o.objects.some(a=>a.kind==='tower'))
      if(t%13===0){
        assert.ok(validOrbit(o),route+' tick '+t)
        if(hull({...r,orbit:o})>0){save({...r,orbit:o});checkpointCount++}
      }
    }
    const e=engage({...r,orbit:o})
    assert.equal(e.phase,'play')
    assert.ok(e.book.finds.includes(route))
    assert.equal(e.orbit,null)
    assert.equal(shoot(e,-1),e)
    assert.equal(answer(e).phase,step===5?'result':'flight')
  }
}
// Each shot travels through its own reticle. Move vertically and the old
// target now misses. All coordinates are in sky space (not CSS pixels).
const r=embark(boot)
for(const y of [.29,.76]){
  const o=fly(r.orbit,r,{...pilot,y,held:true})
  const bolt=o.objects.find(a=>a.kind==='bolt')
  for(const depth of [.04,.25,.5,.72]){
    const point=projectOrb({...bolt,y:bolt.y+(depth-bolt.z)*bolt.vy/bolt.vz,z:depth})
    assert.ok(Math.abs(projectAim(.5,y,depth).y-point.y)<1e-10)
  }
  const target={...r.orbit.objects[0],z:.72,vz:0,y:y-.055-.2*.72}
  for(const dy of [0,.14]){
    let a={...r.orbit,objects:[target]}
    for(let i=0;i<25;i++)a=fly(a,r,{...pilot,y:y-dy,held:i===0})
    assert.equal(a.down,Number(dy===0))
  }
}
const gate={id:1,kind:'tower',style:'gate',x:.5,y:.5,z:.07,rx:.1,ry:.2,vx:0,vy:0,hp:1,vz:-.28}
for(const [dx,dy,z,hit] of [[.141,.239,.07,1],[.143,0,.07,0],[0,.241,.07,0],[0,0,.08,0]]){
  const o=fly({...r.orbit,shield:0,objects:[{...gate,z}]},r,{x:.5+dx,y:.5+dy,held:false})
  assert.equal(o.hits,hit)
}
assert.equal(fly({...r.orbit,tick:280,objects:[]},r,{x:.26,y:.72,held:false}).signal,undefined)
for(const [difficulty,max] of [['safe',10],['hard',5],['extreme',2]]){
  const f=embark({...boot,difficulty},'ruins')
  const bump={...gate,y:.76}
  const o=fly({...f.orbit,shield:0,objects:[bump]},f,pilot)
  assert.equal(hull(save({...f,orbit:o})),max-1)
  if(max===10)assert.ok(o.shield>=260)
  assert.equal(fly({...o,objects:[bump]},f,pilot).hits,1)
  const crashed=save(checkHull({...f,orbit:o,stats:{...f.stats,damage:max-1}}))
  assert.equal(crashed.phase,'crash')
  assert.equal(hull(crashed),0)
  const retry=save(retryStage(crashed))
  assert.equal(retry.route,f.route)
  assert.equal(hull(embark(retry)),max)
}
let v=save(boot)
for(let i=0;i<24;i++){
  if(i%6===0){
    for(const {route} of v.book.path){
      assert.ok(visited(v,route))
      assert.equal(embark(v,route),v)
    }
    assert.ok(!visited(v,v.route))
    v=save(embark(v))
  }
  assert.equal(v.phase,'flight')
  assert.equal(v.orbit.total,1200)
  v=save(answer(save(engage(v))))
  if(i%6===5)v=save(nextStage(v))
  if(v.phase==='gear')v=save(equip(v,offer(v)[0]))
}
assert.equal(v.phase,'clear')
assert.equal(new Set(v.book.path.map(p=>p.route)).size,4)
for(const k of ['again','practice','surprise'])assert.equal(save(replay(v,k,88)).book.path.length,0)
console.log('PASS',frames,'ticks /',checkpointCount,'checkpoints / 10 routes, six legs, two speeds, legacy V4+V5, aim, 3 HP modes and retry.')
