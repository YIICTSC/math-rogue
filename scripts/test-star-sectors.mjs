// Run from the repository root: node scripts/test-star-sectors.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
const out=await build({stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},bundle:true,write:false,platform:'node',format:'esm'})
const {tried,hull,retryStage,nextStage,checkHull,allDestinations,outer,kits,wings,voyage,launch,decode,fly,depart,offer,engage,shoot,equip,replay,question,startOrbit,validOrbit}=
  await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
const save=r=>decode(JSON.stringify(r))
const helm={x:.5,y:.76,held:false}
const press={...helm,held:true}
const boot=launch(890,'add',5,'calm')
const embark=(r,w)=>depart(r,r.op,r.limit,r.mix,w)
const solve=r=>shoot(r,question(r.seed,r.step,r.op,r.limit,r.mix).answer)
assert.equal(kits.length,20)
assert.equal(new Set(kits).size,20)
const files=kits.map(x=>'gear/'+x).concat(outer.map(x=>'world/'+x))
assert.equal(new Set(files.map(n=>{
  const data=readFileSync('public/images/star-rescue/'+n+'.webp')
  assert.equal(data.subarray(8,12).toString(),'WEBP')
  return data.toString('base64')
})).size,files.length)
assert.equal(allDestinations(boot.book).length,8)
assert.equal(allDestinations({...boot.book,secrets:['mist','flare']}).length,10)
const offered=new Set()
for(let seed=1;seed<=400;seed++){
  let a={...boot,seed},b=voyage(seed,'add',5,'calm')
  delete a.pool
  for(let q=0;q<12;q++){
    if(q%3===0){a=embark(a,'vein');b=embark(b,outer[q/3])}
    assert.equal(b.step,6*Math.floor(q/3)+q%3)
    for(const run of [a,b]){
      const before=engage(run)
      assert.equal(shoot(before,-1),before)
      assert.equal(before.orbit,null)
      assert.deepEqual(save(before),before)
    }
    a=solve(engage(a));b=solve(engage(b))
    if(a.phase==='gear'){
      assert.equal(b.phase,'play')
      assert.equal(b.step%6,3)
      for(let i=0;i<3;i++){
        assert.equal(b.orbit,null)
        assert.equal(shoot(b,-1),b)
        assert.deepEqual(save(b),b)
        b=solve(b)
        assert.equal(b.phase,i===2?'result':'play')
        if(i===2){
          assert.deepEqual(save(b),b)
          b=nextStage(b)
          assert.equal(b.phase,'gear')
          assert.equal(nextStage(b),b)
        }
      }
      assert.deepEqual(save(a),a)
      const older=offer(a)
      if(q===2&&seed===1)assert.deepEqual(older,['pierce','frost','scout'])
      assert.ok(older.every(k=>kits.slice(0,8).includes(k)))
      a=equip(a,older[seed%3])
      const cards=offer(b)
      assert.equal(cards.length,3);assert.equal(new Set(cards).size,3)
      assert.ok(cards.every(k=>!b.kit.includes(k)))
      cards.forEach(k=>offered.add(k))
      assert.deepEqual(offer(save(b)),cards)
      b=equip(b,cards[seed%3]);assert.equal(equip(b,cards[0]),b)
      assert.deepEqual(save(b),b)
    }
  }
  for(let i=0;i<3;i++){
    assert.equal(b.phase,'play');assert.equal(b.step,21+i)
    assert.equal(b.orbit,null);assert.deepEqual(save(b),b)
    b=solve(b)
  }
  assert.equal(b.phase,'result')
  assert.deepEqual(save(b),b)
  b=nextStage(b)
  assert.equal(nextStage(b),b)
  assert.equal(b.step,24);assert.deepEqual(b.book.path.map(p=>p.route),[...outer])
  assert.equal(a.phase,'clear');assert.equal(b.phase,'clear')
  const retry=replay(a,'practice',992)
  assert.equal(retry.pool,undefined);assert.deepEqual(save(retry).book.picks,a.kit)
  assert.equal(replay(a,'again',992).pool,5)
  assert.deepEqual(save(replay(b,'practice',992)).book.picks,b.kit)
}
assert.equal(offered.size,20)
const unique=new Set()
let checkpoints=0
for(const route of outer)for(const pace of ['cruise','calm'])for(const k of kits){
  let r=embark({...boot,pace},route)
  for(const step of [0,9]){
    const c={...r,step,kit:[k],pool:step?undefined:5},h=startOrbit(c)
    let o=h
    const seen=new Set()
    while(o.tick<h.total){
      if(o.tick%32===0){
        assert.ok(validOrbit(o))
        assert.deepEqual(fly(o,c,press),fly(JSON.parse(JSON.stringify(o)),c,press))
        checkpoints++
      }
      const old=o
      o=fly(old,c,press)
      assert.ok(o.stars>=old.stars&&o.down>=old.down&&o.down<=o.stars)
      for(const a of o.objects)if(a.wing)seen.add(a.wing)
    }
    assert.ok(seen.size>=2)
    seen.forEach(n=>unique.add(n))
  }
}
assert.deepEqual(unique,new Set(wings))
assert.ok(unique.size>=8)
const conf=(...kit)=>({...boot,kit,route:'vein'})
const initial=startOrbit(conf())
const beam={...fly(initial,conf(),press).objects.find(a=>a.kind==='bolt'),id:7,vz:0,vy:0,x:.5,y:.5,z:.45}
const fixture=(kit,objects,options={},h=helm)=>fly({...initial,objects,next:20,...options},conf(...kit),h)
const wave=(kit)=>fixture(kit,[],{},press).objects
assert.equal(wave(['twin']).length,3)
assert.ok(wave(['turbo'])[0].vz>wave([])[0].vz)
assert.ok(fixture(['ricochet'],[{...beam,x:.956,vx:1}]).objects[0].vx<0)
let burst=fixture(['burst'],[],{},press)
for(let i=0;i<6;i++)burst=fly(burst,conf('burst'),helm)
assert.equal(burst.objects.length,3)
const enemy={...initial.objects[0],x:.5,y:.5,z:.45,vz:0}
const rock={...initial.objects[2],x:.5,y:.5,z:.45,vz:0,vx:0}
const edge={...enemy,x:.596}
assert.equal(fixture([],[beam,edge]).down,0)
assert.equal(fixture(['orb'],[beam,edge]).down,1)
assert.ok(fixture(['seeker'],[{...beam,z:.22},edge]).objects[0].vx>0)
assert.equal(fixture([],[beam,rock]).down,0)
assert.equal(fixture(['drill'],[beam,rock]).down,1)
assert.equal(fixture(['nova'],[beam,enemy,{...enemy,id:8,x:.72}]).down,2)
const star={...initial.objects[1],z:0,x:.5,y:.76,vz:0}
assert.equal(fixture(['medic'],[star]).shield,88)
assert.equal(fixture([],[{...star,x:.68}]).picked,undefined)
assert.ok(fixture(['net'],[{...star,x:.68}]).picked)
const pulse={...star,kind:'pulse',rx:.02,ry:.02}
assert.equal(fixture([],[pulse]).hits,1)
assert.equal(fixture(['veil'],[pulse]).hits,0)
assert.equal(fixture([] ,[],{tick:119}).signal,undefined)
const discovery=fixture(['beacon'],[],{tick:119})
assert.ok(discovery.signal)
assert.equal(discovery.stars,3)
assert.equal(fly(discovery,conf('beacon'),helm).stars,3)
assert.equal(save({...boot,pool:77}),null)
for(const patch of [{salvo:7},{objects:[{...enemy,wing:'unknown'}]},{objects:[{...rock,wing:'shell'}]}])
  assert.equal(validOrbit({...initial,...patch}),false)
for(const [difficulty,max] of [['safe',0],['hard',5],['extreme',2]]){
  const start={...voyage(51,'add',9,'calm'),difficulty}
  const r=embark(start,'storm')
  assert.deepEqual(save(r),r)
  assert.equal(hull(r),max)
  const q=tried(engage(r))
  assert.equal(q.stats.misses,1)
  assert.equal(tried(q),q)
  assert.equal(shoot(q,-1),q)
  assert.equal(hull(q),max)
  assert.deepEqual(save(q),q)
  const hit=loss=>({...r,orbit:{...r.orbit,next:200,hits:loss}})
  if(!max){
    const safe=hit(8)
    assert.equal(checkHull(safe),safe)
    assert.equal(engage(safe).phase,'play')
    continue
  }
  const last=shoot(engage(hit(max-1)),question(r.seed,0,'add',9).answer)
  assert.equal(last.phase,'flight')
  assert.equal(hull(last),1)
  const stopped=checkHull({...last,orbit:{...last.orbit,hits:1}})
  assert.equal(stopped.phase,'crash')
  assert.equal(hull(stopped),0)
  assert.deepEqual(save(stopped),stopped)
  assert.equal(nextStage(stopped),stopped)
  assert.equal(retryStage(stopped).step,0)
  assert.deepEqual(embark(retryStage(stopped),'storm'),r)
  let actual=r.orbit
  while(actual.tick<actual.total&&actual.hits<max)actual=fly(actual,r,helm)
  assert.ok(actual.hits>=2)
  if(difficulty==='extreme')assert.equal(checkHull({...r,orbit:actual}).phase,'crash')
}
console.log('PASS: 20 gear items, 10 skies, 8 new silhouettes, 400 legacy/new pairs, '+checkpoints+' mid-flight checkpoints.')
