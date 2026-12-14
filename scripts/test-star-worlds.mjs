// node scripts/test-star-worlds.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'

const bundle=await build({
  stdin:{contents:"export * from './flight';export * from './orbitPhysics'",resolveDir:'src/mini-games/star-rescue'},
  bundle:true,write:false,platform:'node',format:'esm'
})
const {depart,launch,fly,replay,destinations,signalRing,loan,validOrbit,engage,shoot,question,decode,equip,offer}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const load=r=>decode(JSON.stringify(r))
const easy=launch(84,'add',5,'calm')
const leg=(r,route)=>depart(r,r.op,r.limit,r.mix,route)
const jump=(r,ticks,x=.5)=>{
  let orbit=r.orbit
  for(let i=0;i<ticks;++i)orbit=fly(orbit,r,{x,y:.76,held:false})
  return {...r,x,orbit}
}
const initial=leg(easy,'calm')
assert.deepEqual(destinations(easy.book),['calm','storm','vein','ice'])
const old=structuredClone(initial)
delete old.book.secrets
old.book.pages=['escort','stars']
const restored=load(old)
assert.deepEqual(restored.book.pages,old.book.pages)
assert.deepEqual(restored.book.secrets,[])
assert.deepEqual(restored.orbit,initial.orbit)
assert.equal(leg(easy,'mist'),easy)
assert.equal(leg(easy,'flare'),easy)
assert.equal(load({...initial,route:'mist'}),null)
assert.equal(load({...initial,orbit:{...initial.orbit,picked:true}}),null)
assert.equal(load({...initial,orbit:{...initial.orbit,signal:true}}),null)

const noProbe=jump(initial,118,.26)
assert.equal(noProbe.orbit.signal,undefined)
const scan=jump(noProbe,1,.26)
assert.equal(scan.orbit.signal,true)
assert.deepEqual(load(scan),scan)
assert.deepEqual(engage(scan).book.secrets,['mist'])
const caught=jump(initial,258)
assert.equal(caught.orbit.picked,true)
const q=engage(load(caught))
assert.deepEqual(q.book.secrets,['flare'])
assert.equal(shoot(q,99),q)
assert.equal(signalRing(150,0).cx,.26)
assert.equal(signalRing(150,1).cx,.74)
const hit=fly(initial.orbit,initial,{x:.5,y:.76,held:true})
assert.deepEqual(engage({...initial,orbit:hit}).book.secrets,[])
assert.deepEqual(engage({...initial,orbit:{...initial.orbit,stars:100,down:1}}).book.secrets,[])

// Earn both in a live leg, then play full courses with every branch order.
const entry=jump(scan,140,.5)
assert.equal(entry.orbit.picked,true)
const known=engage(load(entry))
assert.deepEqual(known.book.secrets,['mist','flare'])
assert.equal(loan('mist'),'cool')
assert.equal(loan('flare'),'prism')
const worlds=destinations(known.book)
const flights=worlds.map(route=>jump(leg({...easy,book:known.book},route),155))
assert.equal(new Set(flights.map(r=>JSON.stringify(r.orbit.objects))).size,6)
let checkpoints=0
for(const route of worlds)for(const next of worlds)for(const pace of ['calm','cruise']){
  let r={...easy,pace,book:{...known.book,path:[],pages:['stars']}}
  const path=[route,next,next,route]
  for(const sky of path){
    r=leg(r,sky)
    for(let i=0;i<3;i++){
      assert.equal(r.phase,'flight')
      assert.equal(r.route,sky)
      for(let tick=1;tick<r.orbit.total;tick++){
        r.orbit=fly(r.orbit,r,{x:.5,y:.76,held:true})
        if(tick%60===0){
          assert.ok(validOrbit(r.orbit))
          assert.deepEqual(load(r),r)
          checkpoints++
        }
      }
      r=engage(r)
      assert.equal(r.orbit,null)
      const a=question(r.seed,r.step,r.op,r.limit,r.mix).answer
      r=shoot(r,a)
    }
    if(r.phase==='gear')r=equip(r,offer(r)[0])
  }
  assert.equal(r.phase,'clear')
  assert.ok(r.book.pages.includes('stars'))
  assert.deepEqual(r.book.path.map(p=>p.route),path)
  for(const kind of ['again','practice','surprise']){
    const fresh=replay(load(r),kind,123)
    assert.deepEqual(fresh.book.secrets,['mist','flare'])
    assert.deepEqual(fresh.book.pages,r.book.pages)
    assert.deepEqual(load(fresh),fresh)
    if(kind==='practice')assert.deepEqual(fresh.book.guide,r.book.path)
  }
}
console.log('PASS 6 worlds, 2 discoveries, 72 routes, V3 restore, sealed secrets, replay & '+checkpoints+' live checkpoints')
