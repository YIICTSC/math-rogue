import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sideEvents,sideEventsFor,sideEventDone,sideEventNear,sideEventLocation,actSideEvent,validSideEventRecords} from './sideEvents.ts'

test('27 original optional interactions across nine regions and no ID collisions',()=>{
 const kinds=new Set(['observe','care','pattern'])
 assert.equal(sideEvents.length,27)
 assert.equal(new Set(sideEvents.map(event=>event.id)).size,27)
 for(const region of ['school','forest','water','mine','city','volcano','snow','stars','dragon']){
  const events=sideEventsFor(region)
  assert.equal(events.length,3)
  assert.deepEqual(new Set(events.map(e=>e.kind)),kinds)
  assert.equal(new Set(events.map(e=>e.point.x+15*e.point.y)).size,3)
  for(const e of events)assert(e.point.x>=0&&e.point.x<15&&e.point.y>=0&&e.point.y<10&&e.title.every(Boolean)&&e.note.every(Boolean))
 }
})

test('only matching places admit a detour and the side ledger saves no main rewards',()=>{
 for(const e of sideEvents){
  const s={region:e.region,...e.point,coins:72,roster:[{xp:10}],wins:['member']}
  const choice=e.kind==='care'?[1,0]:e.expected
  assert.equal(sideEventNear(s,e),true)
  assert.equal(actSideEvent({...s,x:100},e,choice[0]),'blocked')
  assert.equal(actSideEvent({...s,region:e.region==='school'?'forest':'school'},e,choice[0]),'blocked')
  assert.equal(actSideEvent({...s,forestArea:'ridge'},e,choice[0]),'blocked')
  const annex={...s,x:1,y:2,regionalAnnex:e.annex}
  assert.equal(sideEventLocation(annex,e),undefined)
  assert.equal(sideEventNear(annex,e,{x:1,y:2}),true)
  if(e.kind!=='care'){
   assert.equal(actSideEvent(s,e,e.actions.findIndex((_,i)=>i!==choice[0])),'wrong')
   assert.equal(s.sideEventRecords,undefined)
  }
  for(let i=0;i<choice.length;i++){
   assert.equal(actSideEvent(s,e,choice[i]),i===choice.length-1?'done':'progress')
   if(e.kind==='care'&&i===0)assert.equal(actSideEvent(s,e,choice[0]),'blocked','the same object does not count twice')
   assert(validSideEventRecords(s.sideEventRecords))
  }
  const after=JSON.parse(JSON.stringify(s))
  assert(sideEventDone(after,e))
  assert.equal(actSideEvent(after,e,choice[0]),'blocked')
  assert.deepEqual(after,s)
  assert.equal(s.coins,72);assert.deepEqual(s.roster,[{xp:10}]);assert.deepEqual(s.wins,['member'])
 }
})

test('old saves remain valid, but a malformed side ledger is rejected',()=>{
 for(const wrong of [[],false,{'no-event':3},{'window-tracks':1},{'lost-labels':0},{'evening-chime':4},{'evening-chime':'2'}])assert.equal(validSideEventRecords(wrong),false)
 assert(validSideEventRecords(undefined));assert(validSideEventRecords({}));assert(validSideEventRecords({'lost-labels':2,'window-tracks':3,'evening-chime':1}))
})
