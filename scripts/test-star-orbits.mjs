// node scripts/test-star-orbits.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const result = await build({
  stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'
})
const {startOrbit,fly,validOrbit,loan,pairs,activePairs,kits,routes,launch,decode,engage} =
  await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
const idle={x:.5,y:.76,held:false}, shoot={...idle,held:true}
const plan=(route,kit=[],step=0)=>({route,kit,seed:42,pace:'calm',step})
function until(c,t,player=idle,o=startOrbit(c)){
  while(o.tick<t) o=fly(o,c,player)
  return o
}
const byKind=(o,kind)=>o.objects.filter(a=>a.kind===kind)

assert.deepEqual(routes.map(loan),['shield','wing','magnet','frost'])
assert.deepEqual(pairs,[['wing','scout'],['magnet','prism'],['shield','frost'],['cool','pierce']])
assert.equal(new Set(pairs.flat()).size,8)
assert.deepEqual(activePairs(['prism','scout','magnet'],'storm'),[0,1])
assert.deepEqual(activePairs(['prism','scout','magnet'],'ice'),[1])

// Verify the formation, trajectory and actual boss fire, not just distinct seeds.
const cross=byKind(until(plan('storm'),38),'drone').filter(a=>a.id>3)
assert.equal(cross.length,2)
assert.ok(cross[0].x<cross[1].x && cross[0].vx>0 && cross[1].vx<0)
const stream=byKind(until(plan('vein'),200),'star')
assert.ok(stream.some(a=>a.x<.4)&&stream.some(a=>a.x>.7))
assert.ok(stream.length>byKind(until(plan('calm'),200),'star').length)
const [rock,star]=until(plan('ice'),72).objects.filter(a=>a.id>3)
assert.deepEqual([rock.kind,star.kind,rock.vy],['rock','star',star.vy])
assert.ok(Math.abs(rock.x-star.x)>rock.rx+star.rx)
assert.deepEqual(routes.map(route=>byKind(until(plan(route,[],9),83),'pulse').length),[1,3,3,2])
assert.equal(startOrbit(plan('calm')).shield,180)

// Four distinct synergies, with controls isolating the individual upgrades.
const volley=(route,kit)=>byKind(until(plan(route,kit),1,shoot),'bolt')
assert.equal(volley('calm',['scout']).length,2)
assert.equal(volley('storm',[]).length,3)
const escorts=volley('storm',['scout'])
assert.equal(escorts.length,5)
assert.ok(escorts.some(a=>a.vx===0&&a.x<.45)&&escorts.some(a=>a.vx===0&&a.x>.55))
const collect=(route,kit)=>until(plan(route,kit),1,{...idle,x:.27,y:.28}).stars
assert.equal(collect('storm',['prism']),1)
assert.equal(collect('vein',[]),1)
assert.equal(collect('vein',['prism']),2)
const ice=plan('ice',['shield'],9)
// Let the two pulses separate before meeting the left one.
const inbound=until(ice,115)
const pulse=byKind(inbound,'pulse')[0]
const contact={...idle,x:pulse.x,y:pulse.y}
const blocked=fly(inbound,ice,contact)
assert.equal(blocked.objects.find(a=>a.id===pulse.id).kind,'star')
assert.equal(blocked.breaks,1)
assert.equal(blocked.stars,0)
assert.ok(validOrbit(blocked))
const collected=until(ice,134,contact,JSON.parse(JSON.stringify(blocked)))
assert.equal(collected.stars,1)
assert.ok(!collected.objects.some(a=>a.id===pulse.id))
const power=volley('calm',['pierce'])[0], boost=volley('calm',['cool','pierce'])[0]
assert.ok(power.hp===2&&boost.hp===3&&boost.vy<power.vy)
assert.equal(volley('calm',['cool'])[0].hp,1)
assert.equal(until(plan('calm',['cool','pierce']),1,shoot).cooldown,7)

// Old flight snapshot: a one-second checkpoint with no book or loan fields.
const legacy={...launch(42,'add',5,'calm'),book:undefined,phase:'flight',orbit:{
  tick:60,total:360,next:4,rng:1305,cooldown:0,shield:0,stars:0,hits:0,down:0,breaks:0,objects:[
    {id:1,kind:'drone',x:.5,y:.23000000000000062,rx:.065,ry:.06,vx:0,vy:.085,hp:1},
    {id:2,kind:'star',x:.27,y:.43999999999999906,rx:.036,ry:.04,vx:0,vy:.16,hp:1},
    {id:3,kind:'rock',x:.7580000000000024,y:.2299999999999996,rx:.055,ry:.055,vx:-.022,vy:.17,hp:2}
  ]}}
const restored=decode(JSON.stringify(legacy))
assert.deepEqual(restored.orbit,legacy.orbit)
const lesson=engage({...restored,orbit:fly(restored.orbit,restored,idle)})
assert.ok(decode(JSON.stringify(lesson)))
assert.equal(lesson.orbit,null)
for(const patch of [{down:1,stars:0},{objects:[{...legacy.orbit.objects[0],kind:['drone']}]},
  {objects:[{...legacy.orbit.objects[0],hp:12}]},{breaks:4}]) {
  assert.equal(decode(JSON.stringify({...legacy,orbit:{...legacy.orbit,...patch}})),null)
}

// Test all 93 subsets up to the three-kit cap, including duplicate loans.
let simulations=0,peak=0
for(const route of routes)for(let mask=0;mask<256;mask++){
  const kit=Object.freeze(kits.filter((_,i)=>mask&(1<<i)))
  if(kit.length>3)continue
  const expected=pairs.flatMap((pair,i)=>pair.every(k=>kit.includes(k)||loan(route)===k)?[i]:[])
  assert.deepEqual(activePairs(kit,route),expected)
  for(const pace of ['calm','cruise']){
    const c={...plan(route,kit,9),pace,seed:mask%2?0xffffffff:1}
    const a=until(c,90,shoot)
    const b=until({...c,kit:kit.filter(k=>k!==loan(route))},90,shoot)
    assert.deepEqual(a,b)
    assert.ok(validOrbit(a))
    const mid=JSON.parse(JSON.stringify(a))
    const end=until(c,a.total,shoot,mid)
    assert.deepEqual(end,until(c,a.total,shoot))
    assert.ok(end.stars>=a.stars && end.stars>=end.down && end.stars<=300)
    assert.equal(fly(end,c,shoot),end)
    peak=Math.max(peak,end.objects.length)
    simulations++
  }
}
assert.equal(simulations,744)
assert.ok(peak<=90)
console.log('PASS: 744 seeded route/loadout flights with resume, 4 synergies, legacy checkpoint and rejected invalid snapshots')
