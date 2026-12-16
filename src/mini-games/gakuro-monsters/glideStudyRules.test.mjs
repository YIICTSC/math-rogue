import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const reload=s=>game.migrate(JSON.parse(JSON.stringify(s)))
function dragon(){
 // Synthetic save starts before the relic puzzle. No post-observation flags.
 const s=game.start('aqua')
 for(const id of game.wildlife)game.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,region:'dragon',
  x:game.relicPoint[0],y:game.relicPoint[1],wins:['member','captain','waterMember','waterCaptain',
  'mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember','starsCaptain']})
 assert.deepEqual(reload(s),s)
 return s
}
const samples=['land','glide'],answers=['grip','reach']
const finish=s=>game.finishRelic(s,['turn','turn','stone','freeze','star'])
test('at the restored gate: compare both poses before recording the glider',()=>{
 const s=dragon()
 assert.deepEqual(game.ids.slice(68,70),['glidlet','skysail'])
 assert.equal(game.markGlideStudy(s,samples,answers),false)
 assert.equal(game.valid({...s,seen:[...s.seen,'glidlet']}),false)
 assert.ok(finish(s))
 const prior=structuredClone(s)
 for(const bad of [[],['land'],['land','land'],['glide','glide'],[...samples,'land'],null]){
  assert.equal(game.markGlideStudy(s,bad,answers),false)
 }
 for(const bad of [[],['reach','grip'],['grip','grip'],[...answers,'reach'],null]){
  assert.equal(game.markGlideStudy(s,samples,bad),false)
 }
 assert.equal(game.markGlideStudy({...s,y:0},samples,answers),false)
 assert.equal(game.markGlideStudy({...s,region:'stars'},samples,answers),false)
 const early=game.encounter(s,'glidlet')
 game.castNet(s,early,0)
 assert.equal(early.outcome,null)
 assert.equal(game.captureRate(s,early),0)
 game.settle(s,early)
 assert.deepEqual(s,prior)
 assert.ok(game.markGlideStudy(s,samples,answers))
 assert.equal(game.markGlideStudy(s,samples,answers),false)
 assert.equal(game.captureRate(s,game.encounter(s,'skysail')),0)
 assert.deepEqual(reload(s),{...prior,seen:[...prior.seen,'glidlet']})
 assert.equal(game.valid({...s,seen:[...s.seen,'skysail']}),false)
})
test('travel invalidates remote capture settlement; partner develops normally after return',()=>{
 let s=dragon()
 assert.ok(finish(s))
 assert.ok(game.markGlideStudy(s,['glide','land'],answers))
 const stale=game.encounter(s,'glidlet')
 game.castNet(s,stale,0);assert.equal(stale.outcome,'caught')
 game.travel(s,'stars')
 const away=structuredClone(s)
 game.settle(s,stale)
 assert.deepEqual(s,away)
 s=reload(s)
 game.travel(s,'dragon')
 ;[s.x,s.y]=game.relicPoint
 for(let i=0;i<3;i++){
  const b=game.encounter(s,'glidlet')
  if(i)game.swap(b,1)
  game.castNet(s,b,0)
  assert.equal(b.outcome,'caught')
  game.settle(s,b)
  s=reload(s)
  assert.equal(game.moves(s.roster[1]).length,i?5:4)
 }
 assert.equal(game.canEvolve(s.roster[1]),false,'net XP cannot replace wins')
 for(let i=0;i<6;i++){const b=game.encounter(s,'glidlet');game.swap(b,1);b.foe.hp=0;b.outcome='victory';game.settle(s,b)}
 assert.ok(game.canEvolve(s.roster[1]))
 game.evolve(s.roster[1],s)
 s=reload(s)
 assert.equal(s.roster[1].id,'skysail')
 assert.equal(game.moves(s.roster[1]).length,6)
})
test('synthetic hands: preview and play share the cue, including blocked and cancelled attacks',()=>{
 const s=game.start('skysail')
 Object.assign(s.roster[0],{xp:160,nature:0})
 for(const slot of [0,1,3,4,5])for(const action of [0,1])for(const cancelled of [true,false]){
  const b=game.encounter(s,'wyrm','dragonCaptain'),a=game.ally(b)
  a.hand=[slot];a.guard=60
  b.foe.hand=[action]
  if(cancelled)b.foe.venom=b.foe.hp
  const snapshot=structuredClone(b),p=game.preview(s,b,0)
  assert.deepEqual(b,snapshot)
  const basic=structuredClone(b)
  delete game.ally(basic).cards[slot].glide
  const plain=game.preview(s,basic,0)
  const defend=!cancelled&&action===0&&[1,4,5].includes(slot)
  const strike=!cancelled&&action===1&&[3,5].includes(slot)
  assert.equal(p.block-plain.block,defend?4:0)
  assert.equal(p.raw-plain.raw,strike?4:0)
  const hp=b.foe.hp
  game.playCard(s,b,0)
  assert.equal(hp-b.foe.hp,p.loss)
  assert.equal(a.guard,60+p.block)
 }
})
test('mirror prediction terminates and preserves the existing defender cue',()=>{
 const s=game.start('skysail')
 const b=game.encounter(s,'skysail')
 b.foe.hand=[5];game.ally(b).hand=[5]
 const before=structuredClone(b)
 const cue=game.enemyPreview(s,b)
 assert.equal(cue.attack,true)
 game.preview(s,b,0)
 assert.deepEqual(b,before)
 assert.deepEqual(game.enemyPreview(s,b),cue)
})
