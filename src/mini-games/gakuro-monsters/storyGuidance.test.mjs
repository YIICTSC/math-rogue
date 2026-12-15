import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const base='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(base+'biology.ts')
const {storyGuidance}=await server.ssrLoadModule(base+'storyGuidance.ts')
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
    assert.equal(storyGuidance(s,j=>j),null)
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
