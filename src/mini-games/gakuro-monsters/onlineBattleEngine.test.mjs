import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {normalizeTeam,createMatch,applyMove,viewMatch,forfeit}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/onlineBattleEngine.ts')
const teams=[[{id:'aqua',level:8},{id:'grove',level:7}],[{id:'ember',level:4},{id:'silk',level:2}]]
const fresh=()=>createMatch(teams,12345)
test('public roster strips no data silently and rejects unknown species and manipulated stats',()=>{
 assert.deepEqual(normalizeTeam(teams[0]),teams[0])
 for(const t of [undefined,{},[],new Array(4).fill({id:'ember',level:1}),[{id:'constructor',level:1}],[{id:'nonexistent',level:1}],[{id:'ember',level:0}],[{id:'ember',level:21}],[{id:'ember',level:1.5}],[{id:'ember',level:'1'}],[{id:'ember',level:1,hp:100}],[{id:'leaf',level:1,nickname:'private'}]])assert.equal(normalizeTeam(t),null)
 assert.throws(()=>createMatch([[],teams[1]]),TypeError)
})
test('canonical trained HP, deterministic deck, and private hand partition',()=>{
 const a=fresh(),b=fresh(),av=viewMatch(a,0),bv=viewMatch(a,1)
 assert.deepEqual(av,viewMatch(b,0))
 assert.equal(av.players[0].team[0].maxHp,33+14)
 assert.equal(av.players[0].team[0].hp,av.players[0].team[0].maxHp)
 assert.equal(av.players[0].team[0].id,'aqua')
 assert.equal(av.hand.length,5)
 assert.deepEqual(bv.hand,[])
 assert.deepEqual(av.players,bv.players)
 assert(!JSON.stringify(bv).includes(av.hand[0].name))
 assert(!Object.hasOwn(av.players[1].team[0],'pile'))
 assert(!Object.hasOwn(av.players[1].team[0],'cards'))
})
test('revision and turn ownership protect the authoritative state',()=>{
 const m=fresh(),before=structuredClone(m)
 for(const [seat,move,rev] of [[1,{kind:'pass'},0],[0,{kind:'pass'},NaN],[0,{kind:'pass'},1],[0,{kind:'card',index:-1},0],[0,{kind:'card',index:9},0],[0,{kind:'card',index:0,damage:1000},0],[0,{kind:'switch',index:0},0],[0,{kind:'switch',index:2},0],[0,{kind:'pass',power:100},0]])assert.equal(applyMove(m,seat,move,rev),false)
 assert.deepEqual(m,before)
 assert.equal(applyMove(m,0,{kind:'switch',index:1},0),true)
 assert.equal(viewMatch(m,0).players[0].active,1)
 assert.equal(viewMatch(m,1).turn,1)
 assert.equal(viewMatch(m,1).hand.length,5)
 assert.equal(applyMove(m,1,{kind:'pass'},0),false,'stale packet')
 assert.equal(applyMove(m,1,{kind:'pass'},1),true)
 assert.equal(viewMatch(m,0).turn,0)
})
test('card outcome, automatic next teammate, final knockout, and bounded logs',()=>{
 const m=fresh()
 for(let i=0;i<500&&m.phase==='playing';i++){
  const p=viewMatch(m,m.turn),card=p.hand.findIndex(c=>c.damage>0&&c.cost<=p.players[p.seat].energy)
  assert(applyMove(m,p.seat,card>=0?{kind:'card',index:card}:{kind:'pass'},p.revision))
  assert(m.log.length<=16)
 }
 assert.equal(m.phase,'finished')
 assert(m.winner===0||m.winner===1)
 assert(m.players[m.winner===0?1:0].team.every(p=>p.hp===0))
 assert.equal(viewMatch(m,0).hand.length,0)
 assert.equal(applyMove(m,0,{kind:'pass'},m.revision),false)
})
test('non-active seat can forfeit and 100 turns without fighting draws',()=>{
 const m=fresh()
 assert(applyMove(m,1,{kind:'forfeit'},m.revision));assert.equal(m.winner,0)
 assert.equal(forfeit(m,0),false)
 const d=fresh()
 for(let i=0;i<100;i++)assert(applyMove(d,d.turn,{kind:'pass'},d.revision))
 assert.equal(d.phase,'finished');assert.equal(d.winner,null);assert.equal(d.log.at(-1)?.kind,'draw')
})

test('status support is effective even on a zero-damage card',()=>{
 const seeds=Array.from({length:40},(_,i)=>i*919+1)
 const m=seeds.map(seed=>createMatch([[{id:'silk',level:1}],[{id:'ember',level:1}]],seed)).find(s=>viewMatch(s,0).hand.some(c=>c.name==='糸の壁'))
 assert(m)
 const index=viewMatch(m,0).hand.findIndex(c=>c.name==='糸の壁')
 const before=viewMatch(m,1).players[1].team[0].hp
 assert(applyMove(m,0,{kind:'card',index},0))
 const [ally,foe]=viewMatch(m,1).players
 assert.equal(foe.team[0].weak,1)
 assert.equal(foe.team[0].hp,before)
 assert.equal(ally.team[0].guard,6)
})
