import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const base='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(base+'biology.ts')
const {fieldObservationHint,storyGuidance}=await server.ssrLoadModule(base+'storyGuidance.ts')
function check(s,stage,step,target){
  const before=JSON.stringify(s)
  const ja=storyGuidance(s,j=>j)
  const en=storyGuidance(s,(_,e)=>e)
  assert.deepEqual([ja.stage,ja.step,ja.target],[stage,step,target])
  assert.notEqual(ja.detail,en.detail)
  if(target) assert.ok(ja.label.includes(bio.name(target)))
  assert.equal(JSON.stringify(s),before)
  return ja.detail
}
test('one objective at a time, including retry, return visits and handoff',()=>{
  for(const id of bio.starters){
    const s=bio.start(id)
    const hint=check(s,'survey','observe','silk')
    bio.observe(s,'silk',false)
    assert.notEqual(check(s,'survey','observe','silk'),hint)
    bio.observe(s,'silk',true)
    check(s,'survey','observe','leaf')
    bio.observe(s,'leaf',true)
    check(s,'report','report')
    s.x=2;s.y=2
    assert.equal(bio.reportDew(s,'dew'),true)
    check(s,'duel','member')
    assert.ok(bio.canDuel(s,'member'))
    s.wins.push('member')
    check(s,'duel','captain')
    assert.ok(bio.canDuel(s,'captain'))
    s.wins.push('captain')
    check(s,'forest','forest')
    bio.travel(s,'forest')
    check(s,'forest','observe','glint')
    bio.observe(s,'glint',true)
    check(s,'forest','observe','spore')
    bio.observe(s,'spore',true)
    check(s,'open','water')
    bio.travel(s,'school')
    check(s,'open','forest')
    bio.travel(s,'forest')
    bio.travel(s,'water')
    assert.equal(s.region,'water')
    check(s,'open','observe','ripple')
  }
})
test('leaf and spore first; member or both wins before reporting',()=>{
  for(const captain of [false,true]){
    const s=bio.start('aqua')
    bio.observe(s,'leaf',true)
    check(s,'survey','observe','silk')
    bio.observe(s,'silk',true)
    s.wins.push('member')
    if(captain)s.wins.push('captain')
    check(s,'report','report')
    s.x=2;s.y=2
    bio.reportDew(s,'dew')
    if(!captain){check(s,'duel','captain');continue}
    check(s,'forest','forest')
    bio.travel(s,'forest')
    bio.observe(s,'spore',true)
    check(s,'forest','observe','glint')
  }
})

test('every later school recommends only the next core activity',()=>{
 const s=bio.start('leaf'), t=j=>j
 for(const [region,a,b,flag,place] of [
  ['water','ripple','reed','gates','gate'],['mine','geode','mole','cave','cave'],
  ['city','spark','coil','circuit','circuit'],['volcano','spring','cinder','thermal','thermal'],
  ['snow','fluff','floe','ice','ice'],['stars','wisp','veil','runes','runes'],
  ['dragon','scale','fang','relic','relic'],
 ]){
  s.region=region
  check(s,'open','observe',a)
  bio.observe(s,b,true)
  check(s,'open','observe',a)
  bio.observe(s,a,true)
  assert.equal(storyGuidance(s,t).place,place)
  s[flag]=true
  assert.equal(storyGuidance(s,t).place,region+'Member')
  assert.equal(bio.canDuel(s,region+'Member'),true)
  s.wins.push(region+'Member')
  assert.equal(storyGuidance(s,t).place,region+'Captain')
  assert.equal(bio.canDuel(s,region+'Captain'),true)
  s.wins.push(region+'Captain')
  assert.equal(storyGuidance(s,t).step,region==='dragon'?'nationals':'travel')
 }
 s.cup=8
 assert.equal(storyGuidance(s,t).step,'complete')
})

test('discovery help matches the current trace, revealed creature and resting state',()=>{
 const s=bio.start('leaf')
 for(const tr of [j=>j,(_,e)=>e]){
  const story=storyGuidance(s,tr),label=story.label
  const hidden=fieldObservationHint(story,{revealed:false},tr)
  const revealed=fieldObservationHint(story,{revealed:true},tr)
  const waiting=fieldObservationHint(story,null,tr)
  assert.match(hidden,/痕跡|trace/i)
  assert.match(hidden,/調べる|Inspect/)
  assert.match(revealed,/観察|Watch/)
  assert.doesNotMatch(revealed,/痕跡|trace|調べる|Inspect/)
  assert.match(waiting,/少し待って|Wait a little/)
  assert.doesNotMatch([hidden,revealed,waiting].join(' '),/左|右|center|left|right|イトマユ|Silk/i)
  assert.equal(story.label,label)
 }
 bio.observe(s,'silk',true);bio.observe(s,'leaf',true)
 const report=storyGuidance(s,j=>j)
 assert.equal(fieldObservationHint(report,null,j=>j),report.detail)
})
