import assert from 'node:assert/strict'
import {test} from 'node:test'
import {beginTrip, follow, observe, stations, legs} from './migrationRoute.ts'

test('six routes: unlimited retries, no skips, exactly one lift, tailwind and roost',()=>{
 let trip=beginTrip()
 const orders=new Set()
 for(let pass=0;pass<6;pass++){
  orders.add(stations(trip).join())
  for(let leg=0;leg<3;leg++){
   assert.equal(trip.leg,leg)
   assert.equal(trip.pick,null)
   assert.deepEqual([...stations(trip)].sort(),[0,1,2])
   assert.equal(legs[leg].clues.length,3)
   assert.equal(follow(trip),trip)
   for(const invalid of [-1,3,1.5,NaN])assert.equal(observe(trip,invalid),trip)
   for(const wrong of [1,2,1]){
    trip=observe(Object.freeze(trip),wrong)
    assert.equal(trip.pick,wrong)
    assert.equal(follow(trip),trip)
   }
   trip=observe(trip,0)
   assert.equal(trip.pick,0)
   assert.equal(observe(trip,2),trip)
   trip=follow(Object.freeze(trip))
  }
 }
 assert.equal(orders.size,6)
 assert.deepEqual(trip,beginTrip())
})
