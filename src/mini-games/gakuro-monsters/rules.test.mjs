import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const game=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
function stageEvolution(p){const g=game.evolutionRequirements(p.id);if(!g)return;p.xp=Math.max(p.xp,(g.level-1)*10);p.bond=Math.max(p.bond,g.bond);if(g.wins)p.battleWins=Math.max(p.battleWins??0,g.wins)}
const guide=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/guide.ts')
const reserve=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/reserve.ts')
const meadow=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/Meadow.tsx')
const lab=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/riverExperiment.ts')
const canopy=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/silkTrail.ts')
const reports=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/clubReports.ts')
const desk=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/strategyBoard.ts')
test('capture, six-member limit, reserves, study, learn, evolve, integrity guard',()=>{
 const save=game.start('ember')
 for(let i=0;i<7;i++){
  const b=game.encounter(save,'silk')
  const before=game.captureRate(save,b);b.foe.hp=1
  assert.ok(game.captureRate(save,b)>before)
  game.castNet(save,b,0);assert.equal(b.outcome,'caught')
  game.settle(save,b)
 }
 assert.equal(save.roster.length,8);assert.equal(save.squad.length,6)
 assert.equal(save.roster[1].id,'silk')
 assert.equal(game.valid(JSON.parse(JSON.stringify(save))),true)
 const leader=save.roster[0]
 assert.equal(game.moves(leader).length,5)
 stageEvolution(leader);game.evolve(leader,save);assert.equal(leader.id,'blaze')
 assert.equal(game.moves(leader).length,6)
 assert.deepEqual(save.seen,['ember','silk','blaze'])
 game.learn(save);assert.equal(leader.xp,73)
 for(const invalid of [{version:7},{x:-1},{squad:[0,0]},{squad:[0,30]},{roster:[{id:'__proto__'}]}])assert.equal(game.valid({...save,...invalid}),false)
})
test('duel cannot capture, swapping preserves decks, energy and per-turn locks',()=>{
 const save=game.start('aqua')
 save.roster.push(game.friend('leaf'));save.squad.push(1)
 const b=game.encounter(save,'wing','captain')
 game.castNet(save,b,0)
 assert.equal(b.outcome,null);assert.equal(b.energy,3)
 const hand=b.allies[0].hand.slice()
 game.swap(b,1);game.swap(b,0)
 assert.equal(b.energy,2);assert.equal(b.active,1)
 assert.deepEqual(b.allies[0].hand,hand)
 game.endTurn(save,b)
 assert.equal(b.energy,3);assert.equal(b.turn,2)
 game.swap(b,0);assert.deepEqual(game.ally(b).hand,hand)
})
test('host block-based and cost calculations, debuff, defeat and victory',()=>{
 const s=game.start('aqua'),b=game.encounter(s,'ember','member')
 b.allies[0].hand=[1,3,1]
 game.playCard(s,b,0)
 assert.equal(game.ally(b).guard>=8,true)
 game.playCard(s,b,0)
 assert.equal(b.energy,1);assert.ok(b.foe.hp<=b.foe.max-13)
 b.energy=0;game.playCard(s,b,0);assert.equal(game.ally(b).hand.length,1)
 b.foe.venom=b.foe.hp
 game.endTurn(s,b);assert.equal(b.outcome,'victory')
 game.settle(s,b);assert.deepEqual(s.wins,['member'])
 const b2=game.encounter(s,'silk','captain')
 b2.foe.hand=[0];game.ally(b2).hp=1
 game.endTurn(s,b2);assert.equal(b2.outcome,'defeat')
})
test('all species run through many deck cycles, with no damage or energy underflow',()=>{
 for(const id of game.ids){
  const save=game.start(id),b=game.encounter(save,id,'captain')
  for(let i=0;i<80;i++){
   for(let j=0;j<5;j++)game.playCard(save,b,0)
   game.endTurn(save,b)
   assert.ok(game.intent(b));assert.ok(b.energy>=0&&b.foe.hp>=0&&game.ally(b).hp>=0)
   if(b.outcome)break
  }
  assert.ok(b.outcome)
 }
})

test('V1 migration keeps base forms, not borrowed opponents, and cannot rewrite malformed records',()=>{
 const old=game.start('ember')
 old.version=1
 for(const key of ['gates','region','caught','observed','alert','dew'])delete old[key]
 old.roster[0].id='blaze'
 old.seen=['ember','blaze','wing'];old.wins=['captain']
 const v2=game.migrate(old)
 assert.deepEqual(v2.caught,['ember','blaze'])
 assert.equal(v2.seen.includes('wing'),true)
 assert.equal(old.version,1)
 assert.throws(()=>game.migrate({...old,version:3}))
 assert.throws(()=>game.migrate({...old,roster:[]}))
 assert.throws(()=>game.migrate({...v2,dew:true}))
 assert.throws(()=>game.migrate({...v2,region:'forest'}))
})
test('observing is distinct from ownership; alarm and calm affect field and combat',()=>{
 const s=game.start('leaf'),b=game.encounter(s,'leaf')
 const base=game.fieldRate(s,'leaf'),combat=game.captureRate(s,b)
 assert.equal(s.observed.length,0)
 game.observe(s,'leaf',false);game.observe(s,'leaf',false)
 assert.deepEqual(s.alert,['leaf'])
 assert.ok(game.fieldRate(s,'leaf')<base&&game.captureRate(s,b)<combat)
 game.observe(s,'leaf',true);game.observe(s,'leaf',true)
 assert.deepEqual(s.observed,['leaf']);assert.deepEqual(s.alert,[])
 assert.ok(game.fieldRate(s,'leaf')>base&&game.captureRate(s,b)>combat)
 game.observe(s,'silk',true);assert.equal(s.caught.includes('silk'),false)
 assert.deepEqual(game.migrate(JSON.parse(JSON.stringify(s))),s)
})
test('report requires evidence and lab, pays once, forest requires both awards',()=>{
 const s=game.start('aqua')
 const coins=s.coins
 assert.equal(game.reportDew(s,'dew'),false)
 game.observe(s,'silk',true);game.observe(s,'leaf',true)
 assert.equal(game.reportDew(s,'dew'),false)
 s.x=2;s.y=3
 assert.equal(game.reportDew(s,'sand'),false)
 assert.equal(game.reportDew(s,'dew'),true)
 assert.equal(game.reportDew(s,'dew'),false)
 assert.equal(s.coins,coins+25)
 game.travel(s,'forest');assert.equal(s.region,'school')
 s.wins.push('captain');game.travel(s,'forest')
 assert.equal(game.migrate(s).region,'forest')
 for(const id of ['glint','spore']){
  const b=game.encounter(s,id)
  game.castNet(s,b,0);game.settle(s,b)
  const f=s.roster.at(-1)
  f.xp=20;f.bond=2;stageEvolution(f);game.evolve(f,s)
  assert.equal(f.id,game.nextForm(id))
  assert.ok(s.caught.includes(id)&&s.caught.includes(f.id))
 }
 game.travel(s,'school');assert.deepEqual([s.x,s.y],[4,5])
})


test('V2 import retains the forest team; a second field survey unlocks the waterside',()=>{
 const s=game.start('aqua')
 game.observe(s,'silk',true);game.observe(s,'leaf',true)
 s.x=2;s.y=2;game.reportDew(s,'dew');s.wins.push('member','captain')
 game.travel(s,'forest')
 game.observe(s,'glint',true)
 const old={...s,version:2};delete old.gates
 const v3=game.migrate(structuredClone(old))
 assert.deepEqual(v3,s)
 assert.equal(v3.version,3);assert.equal(v3.gates,false)
 game.travel(v3,'water');assert.equal(v3.region,'forest')
 game.observe(v3,'spore',true);game.travel(v3,'water')
 assert.equal(v3.region,'water')
 assert.deepEqual([v3.x,v3.y],[2,5])
 assert.equal(game.canDuel(v3,'waterMember'),false)
 assert.equal(game.canDuel(v3,'waterCaptain'),false)
 assert.equal(game.canDuel(v3,'captain'),false)
 assert.equal(game.routeWater(v3,'slow','fast'),false)
 game.observe(v3,'ripple',true);game.observe(v3,'reed',true)
 assert.equal(game.routeWater(v3,'slow','fast'),false)
 ;[v3.x,v3.y]=game.gatePoint
 for(const [a,b] of [['fast','slow'],['fast','fast'],['slow','slow']]){
  assert.equal(game.routeWater(v3,a,b),false);assert.equal(v3.gates,false)
 }
 assert.equal(game.routeWater(v3,'slow','fast'),true)
 assert.equal(game.routeWater(v3,'slow','fast'),false)
 assert.equal(game.canDuel(v3,'waterMember'),true)
 assert.equal(game.canDuel(v3,'waterCaptain'),false)
 for(const [id,school] of [['reed','waterMember'],['chime','waterCaptain'],['chime','waterCaptain']]){
  assert.equal(game.canDuel(v3,school),true)
  const b=game.encounter(v3,id,school)
  game.castNet(v3,b,0);assert.equal(b.outcome,null)
  b.foe.venom=b.foe.hp;game.endTurn(v3,b)
  game.settle(v3,b)
 }
 assert.deepEqual(v3.wins,['member','captain','waterMember','waterCaptain'])
 assert.throws(()=>game.migrate({...v3,gates:false}))
 assert.deepEqual(game.migrate(structuredClone(v3)),v3)
 game.travel(v3,'forest');game.travel(v3,'school')
 assert.equal(v3.region,'school')
 assert.deepEqual(v3.roster.map(p=>p.id),s.roster.map(p=>p.id))
 assert.ok(game.valid(v3))
})
test('Mikagami cleanse and one counter per stance; both waterside species can be raised',()=>{
 const s=game.start('leaf'),b=game.encounter(s,'chime','waterCaptain')
 b.foe.hp-=8;b.foe.venom=2;b.foe.weak=1;b.foe.hand=[4,1]
 game.endTurn(s,b)
 assert.equal(b.foe.hp,b.foe.max-6);assert.equal(b.foe.venom,0)
 assert.equal(b.foe.weak,0);assert.equal(b.cardEffect,'heal')
 assert.ok(b.foe.guard>0)
 game.endTurn(s,b)
 assert.equal(b.foe.counter,4);assert.equal(b.cardEffect,'guard')
 const a=game.ally(b),hp=a.hp
 a.hand=[0,0]
 game.playCard(s,b,0);assert.equal(a.hp,hp-4)
 game.playCard(s,b,0);assert.equal(a.hp,hp-4)
 for(const id of ['ripple','reed']){
  const duel=game.encounter(s,id)
  game.castNet(s,duel,0);game.settle(s,duel)
  const f=s.roster.at(-1)
  f.xp=20;f.bond=2;stageEvolution(f);game.evolve(f,s)
  assert.equal(f.id,game.nextForm(id))
  const battle=game.encounter(s,'glint')
  game.swap(battle,s.squad.length-1);game.ally(battle).hand=[5]
  game.playCard(s,battle,0);assert.equal(battle.cardEffect,'burst')
 }
})


test('legacy deck order, learned techniques, per-individual editing and evolution',()=>{
 const s=game.start('leaf'),p=s.roster[0]
 p.pick=3
 assert.deepEqual(game.deck(p),[0,1,0,2,3,0,1,3])
 assert.deepEqual(game.slots(game.migrate(structuredClone(s)).roster[0]),[0,1,3])
 for(const invalid of [[1,1],[5,1,1],[6,0,1],[7,0,2],[4,0,0],[1,0,2.2],['2',3,0],new Array(3)]){
  assert.equal(game.equip(p,s.study,invalid),false)
  assert.throws(()=>game.migrate({...s,roster:[{...p,slots:invalid}]}))
 }
 for(const id of game.ids){
  const f=game.friend(id)
  for(const style of game.styles){
   const list=game.build(f,s.study,style)
   assert.equal(game.equip(f,s.study,list),true)
   assert.ok(game.deck(f).every(n=>game.catalog(f)[n]))
  }
 }
 s.roster.push(game.friend('leaf'));s.squad.push(1)
 p.bond=2;p.xp=20;game.learn(s)
 const custom=[6,7,4]
 assert.ok(game.equip(p,s.study,custom))
 custom[0]=1
 assert.deepEqual(game.slots(p),[6,7,4])
 assert.deepEqual(game.slots(s.roster[1]),[0,1,0])
 stageEvolution(p);game.evolve(p,s);assert.deepEqual(game.slots(p),[6,7,4])
 assert.equal(game.deck(p).filter(i=>i===5).length,1)
 assert.equal(game.catalog(p)[6].name,'きずな突き')
 assert.deepEqual(game.migrate(JSON.parse(JSON.stringify(s))),s)
 const b=game.encounter(s,'glint')
 const first=structuredClone(game.ally(b))
 game.swap(b,1)
 assert.equal(b.action,'swap');assert.equal(b.actualDeltas,undefined)
 assert.deepEqual(b.allies[0],first)
})
test('preview is side-effect-free and HP loss matches resolution including guard, immunity and counter',()=>{
 for(const id of game.ids){
  const s=game.start(id),p=s.roster[0]
  p.xp=20;p.bond=2;game.learn(s)
  for(const foe of ['ember','leaf','aqua','silk','glint','spore']){
   for(const n of [0,1,2,3,4,5,6,7]){
    if(n===5&&game.nextForm(id))continue
    const b=game.encounter(s,foe),a=game.ally(b)
    b.foe.guard=2;b.foe.weak=1;b.foe.venom=3;b.foe.counter=4
    a.hp-=4;a.guard=2;a.weak=1;a.hand=[n]
    b.attacks=1;b.played=2
    const snapshot=structuredClone(b)
    const hit=game.preview(s,b,0)
    assert.deepEqual(b,snapshot)
    game.playCard(s,b,0)
    assert.equal(snapshot.foe.hp-b.foe.hp,hit.loss)
    assert.equal(a.hp,snapshot.allies[0].hp-hit.counter-hit.recoil+hit.heal)
    assert.equal(b.actualDeltas.damage,hit.loss);assert.equal(b.actualDeltas.ratio,hit.ratio)
    if(!n||n===6)assert.equal(hit.ratio,1)
    if(id==='glint'&&foe==='glint'&&n===3){assert.equal(hit.ratio,0);assert.equal(hit.loss,0)}
   }
  }
 }
})

test('Iwamine route: import old journal, investigate, roll stones, leave, duel, revisit',()=>{
 const s=game.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed'])game.observe(s,id,true)
 s.dew=true;s.gates=true;s.region='water';s.wins=['member','captain','waterMember']
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 game.travel(s,'mine');assert.equal(s.region,'water')
 s.wins.push('waterCaptain');game.travel(s,'mine');assert.equal(s.region,'mine')
 const solution=Array.from('RUUDRDRUUULU')
 assert.equal(game.crossCave(s,solution),false)
 for(const id of ['geode','mole']){
  game.observe(s,id,true)
  const b=game.encounter(s,id)
  game.castNet(s,b,0);game.settle(s,b)
  const p=s.roster.at(-1);p.xp=20;p.bond=2;stageEvolution(p);game.evolve(p,s)
  assert.equal(p.id,game.nextForm(id));assert.ok(game.deck(p).includes(5))
 }
 assert.equal(game.crossCave(s,solution),false)
 ;[s.x,s.y]=game.cavePoint
 assert.equal(game.canDuel(s,'mineMember'),false)
 for(const moves of [[],['R','X'],solution.slice(0,-1),['L',...solution],[...solution,'R']])assert.equal(game.crossCave(s,moves),false)
 assert.equal(game.crossCave(s,solution),true)
 assert.equal(game.crossCave(s,solution),false)
 assert.equal(game.canDuel(s,'mineCaptain'),false)
 assert.equal(game.valid({...s,observed:s.observed.slice(0,-1)}),false)
 for(const [duel,id] of [['mineMember','mole'],['mineCaptain','basalt'],['mineCaptain','basalt']]){
  assert.ok(game.canDuel(s,duel))
  const b=game.encounter(s,id,duel)
  game.castNet(s,b,0);assert.equal(b.outcome,null)
  b.outcome='victory';game.settle(s,b)
 }
 assert.equal(s.wins.filter(k=>k==='mineCaptain').length,1)
 game.travel(s,'school');assert.equal(s.region,'mine')
 game.travel(s,'water');assert.equal(s.region,'water')
 game.travel(s,'mine');assert.equal(game.migrate(structuredClone(s)).cave,true)
})
test('rock armour carries over up to 16; the prepared counter triggers only once',()=>{
 const s=game.start('aqua')
 assert.equal(game.affinity('水','岩'),1.25);assert.equal(game.affinity('炎','岩'),.8)
 const b=game.encounter(s,'basalt','mineCaptain')
 for(const [name,guard] of [['石の盾',7],['結晶集め',10],['岩石反撃',16]]){
  assert.equal(game.intent(b).name,name)
  game.endTurn(s,b);assert.equal(b.foe.guard,guard)
 }
 assert.equal(b.foe.counter,10);assert.equal(b.actualDeltas.counter,10)
 const a=game.ally(b);a.hand=[0,0];const hp=a.hp
 assert.equal(game.preview(s,b,0).counter,10)
 game.playCard(s,b,0);assert.equal(a.hp,hp-10);assert.equal(b.actualDeltas.retaliation,10)
 game.playCard(s,b,0);assert.equal(a.hp,hp-10);assert.equal(b.actualDeltas.retaliation,0)
 b.foe.guard=21;b.foe.hand=[3];game.endTurn(s,b);assert.equal(b.foe.guard,16)
})

test('Raimei: real connectivity, no bypass, both observations and prior certificate required',()=>{
 const s=game.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode'])game.observe(s,id,true)
 s.dew=true;s.gates=true;s.cave=true;s.region='mine';s.wins=['member','captain','waterMember','waterCaptain','mineMember']
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 game.travel(s,'city');assert.equal(s.region,'mine')
 s.wins.push('mineCaptain');game.travel(s,'city');assert.equal(s.region,'city')
 let turns=game.freshCircuit()
 assert.equal(game.traceCircuit(turns).status,'open')
 for(const tile of [4,7,-1,9])assert.equal(game.rotateWire(turns,tile),turns)
 turns=game.rotateWire(turns,5)
 assert.equal(game.traceCircuit(turns).status,'short')
 assert.deepEqual(game.traceCircuit(turns).path,[4,1,2,5])
 const problem=turns
 for(const tile of [1,0,3,5,5,5])turns=game.rotateWire(turns,tile)
 assert.equal(game.traceCircuit(turns).status,'lit')
 assert.deepEqual(game.traceCircuit(turns).path,[4,1,0,3,6,7,8,5])
 assert.equal(game.connectCircuit(s,turns),false)
 for(const id of ['spark','coil']){
  game.observe(s,id,true)
  const b=game.encounter(s,id);game.castNet(s,b,0);game.settle(s,b)
  const p=s.roster.at(-1);p.xp=20;p.bond=2;stageEvolution(p);game.evolve(p,s)
  assert.equal(game.nextForm(id),p.id);assert.equal(game.editable(p,100,8),false)
 }
 assert.equal(game.connectCircuit(s,turns),false)
 ;[s.x,s.y]=game.circuitPoint
 for(const invalid of [problem,[],new Array(9),turns.map((x,i)=>i===4?1:x)])assert.equal(game.connectCircuit(s,invalid),false)
 assert.equal(game.canDuel(s,'cityMember'),false)
 assert.equal(game.connectCircuit(s,turns),true)
 assert.equal(game.connectCircuit(s,turns),false)
 assert.equal(game.canDuel(s,'cityCaptain'),false)
 assert.equal(game.valid({...s,observed:s.observed.slice(0,-1)}),false)
 for(const [duel,id] of [['cityMember','spark'],['cityCaptain','dynamo'],['cityCaptain','dynamo']]){
  assert.ok(game.canDuel(s,duel))
  const b=game.encounter(s,id,duel)
  game.castNet(s,b,0);assert.equal(b.outcome,null)
  b.outcome='victory';game.settle(s,b)
 }
 assert.equal(s.wins.filter(k=>k==='cityCaptain').length,1)
 game.travel(s,'water');assert.equal(s.region,'city')
 game.travel(s,'mine');assert.equal(s.region,'mine')
 game.travel(s,'city');assert.equal(game.migrate(structuredClone(s)).circuit,true)
})
test('electric techniques: one disposable card per squad per turn, queued enemy spark and bounded chain',()=>{
 const s=game.start('coil');s.roster.push(game.friend('spark'));s.squad.push(1)
 const b=game.encounter(s,'dynamo','cityCaptain'),a=game.ally(b)
 assert.equal(game.affinity('雷','水'),1.25);assert.equal(game.affinity('雷','岩'),.8)
 a.hand=[2,1,3,4,0,1,0,3]
 game.playCard(s,b,0);assert.equal(a.charge,2)
 game.playCard(s,b,0);assert.equal(b.actualDeltas.generated,1)
 assert.equal(a.hand.at(-1),8);assert.equal(a.hand.length,7)
 const energy=b.energy
 game.playCard(s,b,a.hand.length-1);assert.equal(b.energy,energy)
 assert.equal(a.charge,3)
 const hit=game.preview(s,b,0)
 assert.equal(hit.chain,1);assert.equal(hit.discharge,3)
 game.playCard(s,b,0);assert.equal(a.charge,0);assert.equal(b.actualDeltas.damage,hit.loss)
 game.playCard(s,b,0);assert.equal(b.actualDeltas.generated,0);assert.ok(!a.discard.includes(8))
 const c=game.encounter(s,'dynamo','cityCaptain')
 c.allies[0].hand=[1,1];c.allies[1].hand=[2]
 game.playCard(s,c,0);game.swap(c,1);game.playCard(s,c,0)
 assert.ok(c.allies[0].hand.includes(8));assert.ok(!game.ally(c).hand.includes(8))
 for(const [intent,charge] of [['ぜんまい',2],['粒の盾',2],['電光の粒',3],['電光リレー',0]]){
  assert.equal(game.intent(c).name,intent)
  game.endTurn(s,c);assert.equal(c.foe.charge,charge)
  assert.equal(c.foe.hand.length,5)
  assert.ok(c.allies.every(a=>![...a.hand,...a.discard,...a.pile].includes(8)))
 }
 assert.equal(c.actualDeltas.discharge,3)
 assert.equal(c.actualDeltas.chain,1)
 assert.ok(!c.foe.discard.includes(8))
})

test('Volcano: both field records, valid temperature, return to camp and certificate sequence',()=>{
 const s=game.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil'])game.observe(s,id,true)
 s.dew=true;s.gates=true;s.cave=true;s.circuit=true;s.region='city';s.wins=['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember']
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 game.travel(s,'volcano');assert.equal(s.region,'city')
 s.wins.push('cityCaptain');game.travel(s,'volcano');assert.equal(s.region,'volcano')
 const cool=['shade','pond','spring','rim','sun','camp'],hot=['sun','rim','wind','pond','shade','camp']
 const rescue=['shade','pond','wind']
 assert.equal(rescue.reduce(game.hike,game.newHike()).rescued,true)
 for(const route of [cool,hot])assert.ok(game.sampled(route.reduce(game.hike,game.newHike())))
 assert.equal(game.finishHike(s,cool),false)
 for(const id of ['spring','cinder']){
  game.observe(s,id,true)
  const b=game.encounter(s,id);game.castNet(s,b,0);game.settle(s,b)
  const p=s.roster.at(-1);p.xp=20;p.bond=2;stageEvolution(p);game.evolve(p,s)
  assert.equal(game.nextForm(id),p.id)
 }
 assert.equal(game.finishHike(s,cool),false)
 ;[s.x,s.y]=game.thermalPoint
 for(const invalid of [[],['rim'],cool.slice(0,-1),[...rescue,...cool],[...hot,'shade'],new Array(129)])assert.equal(game.finishHike(s,invalid),false)
 assert.equal(game.canDuel(s,'volcanoMember'),false)
 assert.equal(game.finishHike(s,cool),true)
 assert.equal(game.finishHike(s,hot),false)
 assert.equal(game.canDuel(s,'volcanoCaptain'),false)
 assert.equal(game.valid({...s,observed:s.observed.slice(0,-1)}),false)
 for(const [duel,id] of [['volcanoMember','spring'],['volcanoCaptain','caldera'],['volcanoCaptain','caldera']]){
  assert.ok(game.canDuel(s,duel))
  const b=game.encounter(s,id,duel);b.outcome='victory';game.settle(s,b)
 }
 assert.equal(s.wins.filter(k=>k==='volcanoCaptain').length,1)
 game.travel(s,'city');assert.equal(s.region,'city')
 game.travel(s,'volcano');assert.equal(game.migrate(structuredClone(s)).thermal,true)
})
test('Burn caps at three, ticks through guard and is curable; recoil never floors a survivor',()=>{
 const s=game.start('spring'), b=game.encounter(s,'caldera','volcanoCaptain'),a=game.ally(b)
 a.hand=[3,3,3];b.foe.guard=100
 for(const delta of [2,1,0]){
  assert.equal(game.preview(s,b,0).burn,delta)
  game.playCard(s,b,0);assert.equal(b.actualDeltas.burn,delta)
 }
 assert.equal(b.foe.burn,3)
 const hp=b.foe.hp
 game.endTurn(s,b);assert.equal(b.foe.burn,2);assert.equal(b.foe.hp,hp-2)
 assert.equal(a.burn,1)
 a.hand=[2];game.playCard(s,b,0);assert.equal(a.burn,0)
 const c=game.start('cinder')
 for(const [hp,counter,loss] of [[7,0,5],[4,0,3],[4,2,1],[4,4,0]]){
  const m=game.encounter(c,'basalt'),u=game.ally(m)
  u.hand=[4];u.hp=hp;m.foe.counter=counter
  assert.equal(game.preview(c,m,0).recoil,loss)
  game.playCard(c,m,0)
  assert.equal(m.actualDeltas.recoil,loss)
  assert.equal(u.hp,hp-counter-loss)
 }
})

test('Snow: solved via observations, not required partners or loadouts; all reachable cave states recover',()=>{
 const s=game.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder'])game.observe(s,id,true)
 s.dew=true;s.gates=true;s.cave=true;s.circuit=true;s.thermal=true;s.region='volcano';s.wins=['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember']
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 game.travel(s,'snow');assert.equal(s.region,'volcano')
 s.wins.push('volcanoCaptain');game.travel(s,'snow');assert.equal(s.region,'snow')
 const code=state=>state.at+42*Number(state.frozen),start=game.newSlide()
 const states=new Map([[code(start),start]]),edges=new Map()
 for(const [n,h] of states){
  const next=[...'UDLRF'].map(d=>game.slide(h,d))
  for(const q of next)states.set(code(q),q)
  edges.set(n,next.map(code))
 }
 const recoverable=new Set([game.iceGoal+42])
 for(let i=0;i<states.size;i++)for(const [n,next] of edges)if(next.some(m=>recoverable.has(m)))recoverable.add(n)
 assert.equal(states.size,34);assert.deepEqual(recoverable,new Set(states.keys()))
 const route=[...'UURFRULUR']
 ;[s.x,s.y]=game.icePoint
 assert.equal(game.finishSlide(s,route),false)
 for(const id of ['fluff','floe'])game.observe(s,id,true)
 const party=structuredClone(s.roster)
 for(const invalid of [[],['F',...route],route.slice(0,-1),route.filter(d=>d!=='F'),[...route,'L'],new Array(129)])assert.equal(game.finishSlide(s,invalid),false)
 assert.equal(game.canDuel(s,'snowMember'),false)
 assert.equal(game.finishSlide(s,route),true)
 assert.equal(game.finishSlide(s,route),false)
 assert.deepEqual(s.roster,party)
 assert.equal(game.canDuel(s,'snowCaptain'),false)
 assert.equal(game.valid({...s,observed:s.observed.slice(0,-1)}),false)
 for(const [duel,id] of [['snowMember','fluff'],['snowCaptain','berg'],['snowCaptain','berg']]){
  assert.ok(game.canDuel(s,duel))
  const b=game.encounter(s,id,duel);b.outcome='victory';game.settle(s,b)
 }
 assert.equal(s.wins.filter(k=>k==='snowCaptain').length,1)
 game.travel(s,'volcano');assert.equal(s.region,'volcano')
 game.travel(s,'snow');assert.equal(game.migrate(structuredClone(s)).ice,true)
})
test('Frost: first attack surcharge only, guard unaffected, cleanse, two sides expire independently',()=>{
 const s=game.start('fluff'),b=game.encounter(s,'berg','snowCaptain'),a=game.ally(b)
 assert.equal(game.affinity('炎','氷'),1.25);assert.equal(game.affinity('氷','草'),1.25)
 a.hand=[3];game.playCard(s,b,0);assert.equal(b.foe.freeze,1)
 const hp=a.hp;game.endTurn(s,b)
 assert.equal(b.actualDeltas.frostLoss,3);assert.equal(a.hp,hp-5)
 assert.equal(b.foe.freeze,0);assert.equal(a.freeze,1)
 a.hand=[1,3,0]
 game.playCard(s,b,0);assert.equal(b.energy,2);assert.equal(a.freeze,1)
 assert.equal(game.preview(s,b,0).frostCost,1);assert.equal(game.cost(a.cards[3],b),2)
 b.energy=1;const before=structuredClone(b)
 game.playCard(s,b,0);assert.deepEqual(b,before)
 b.energy=3;game.playCard(s,b,0)
 assert.equal(b.energy,1);assert.equal(b.actualDeltas.frostCost,1)
 assert.equal(game.cost(a.cards[0],b),1);assert.equal(a.freeze,0)
 game.endTurn(s,b);assert.equal(b.foe.freeze,0)
 a.freeze=1;a.hand=[2];game.playCard(s,b,0);assert.equal(a.freeze,0)
 a.freeze=1;game.endTurn(s,b);assert.equal(a.freeze,0)
})

test('Hoshiyomi: read both inscriptions, trace the star and certify once without altering the team',()=>{
 const s=game.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe'])game.observe(s,id,true)
 s.dew=true;s.gates=true;s.cave=true;s.circuit=true;s.thermal=true;s.ice=true;s.region='snow';s.wins=['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember']
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 game.travel(s,'stars');assert.equal(s.region,'snow')
 s.wins.push('snowCaptain');game.travel(s,'stars');assert.equal(s.region,'stars')
 const route=[1,3,5,2,4,1]
 let prefix=[]
 for(const n of route){
  for(const wrong of [0,1,2,3,4,5,6])if(wrong!==n)assert.equal(game.traceRune(prefix,wrong),prefix)
  prefix=game.traceRune(prefix,n)
 }
 assert.deepEqual(prefix,route)
 assert.equal(game.traceRune(prefix,1),prefix)
 ;[s.x,s.y]=game.runePoint
 game.observe(s,'wisp',true);assert.equal(game.finishRunes(s,route),false)
 game.observe(s,'veil',true)
 const before=structuredClone(s)
 for(const invalid of [[],new Array(6),[1,2,3,4,5,1],route.slice(0,-1),[...route,1]])assert.equal(game.finishRunes(s,invalid),false)
 assert.deepEqual(s,before);assert.equal(game.canDuel(s,'starsMember'),false)
 assert.equal(game.finishRunes(s,route),true)
 assert.equal(game.finishRunes(s,route),false)
 assert.deepEqual(s.roster,before.roster);assert.equal(game.canDuel(s,'starsCaptain'),false)
 for(const [duel,id] of [['starsMember','wisp'],['starsCaptain','eclipse'],['starsCaptain','eclipse']]){
  assert.ok(game.canDuel(s,duel))
  const b=game.encounter(s,id,duel);b.outcome='victory';game.settle(s,b)
 }
 assert.equal(s.wins.filter(k=>k==='starsCaptain').length,1)
 game.travel(s,'snow');assert.equal(s.region,'snow')
 game.travel(s,'stars');assert.equal(game.migrate(structuredClone(s)).runes,true)
})
test('Spirits promote one real card and empower only the next attack; a mirage protects once before guard',()=>{
 const s=game.start('wisp'),b=game.encounter(s,'eclipse','starsCaptain'),a=game.ally(b)
 assert.equal(game.affinity('光','魔'),1.25);assert.equal(game.affinity('魔','岩'),1.25)
 a.hand=[2,1,2];a.pile=[1,3,0]
 game.playCard(s,b,0)
 assert.deepEqual(a.hand,[3,1,2]);assert.deepEqual(a.pile,[1,0])
 assert.equal(a.summon,1)
 game.playCard(s,b,2);assert.equal(b.actualDeltas.summon,0)
 assert.equal(game.intent(b).name,'幻影生成')
 game.endTurn(s,b)
 assert.equal(a.summon,1);assert.equal(b.foe.mirage,1)
 a.hand=[0,0]
 const hit=game.preview(s,b,0)
 assert.equal(hit.combo,5);assert.equal(hit.dodged,6)
 game.playCard(s,b,0)
 assert.equal(b.actualDeltas.damage,hit.loss);assert.equal(a.summon,0);assert.equal(b.foe.mirage,0)
 assert.equal(game.preview(s,b,0).combo,0);assert.equal(game.preview(s,b,0).dodged,0)
 assert.equal(game.intent(b).name,'星よび')
 game.endTurn(s,b)
 assert.equal(game.intent(b).name,'幻惑');assert.equal(b.foe.summon,1)
 assert.equal(b.foe.hand.length,5)
 game.endTurn(s,b)
 assert.equal(b.actualDeltas.combo,5);assert.equal(b.foe.summon,0)
})

test('Seven prior field discoveries restore the sky sluice; eight distinct captains confer qualification',()=>{
 const s=game.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe','wisp','veil'])game.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,region:'stars',
   wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember']})
 game.travel(s,'dragon');assert.equal(s.region,'stars')
 s.wins.push('starsCaptain')
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 game.travel(s,'dragon');assert.equal(s.region,'dragon')
 const route=['turn','turn','stone','freeze','star']
 ;[s.x,s.y]=game.relicPoint
 game.observe(s,'scale',true);assert.equal(game.finishRelic(s,route),false)
 game.observe(s,'fang',true)
 const before=structuredClone(s)
 for(const invalid of [[],new Array(5),['stone',...route],route.slice(0,-1),[...route,'turn'],[...Array(126).fill('turn'),...route]])assert.equal(game.finishRelic(s,invalid),false)
 assert.deepEqual(s,before);assert.equal(game.canDuel(s,'dragonMember'),false)
 assert.equal(game.finishRelic(s,route),true)
 assert.equal(game.finishRelic(s,route),false)
 assert.deepEqual(s.roster,before.roster);assert.equal(game.canDuel(s,'dragonCaptain'),false)
 assert.equal(game.eligible(s),false)
 for(const [duel,id] of [['dragonMember','shell'],['dragonCaptain','wyrm'],['dragonCaptain','wyrm']]){
  assert.ok(game.canDuel(s,duel))
  const b=game.encounter(s,id,duel);b.outcome='victory';game.settle(s,b)
 }
 assert.equal(s.wins.filter(k=>k==='dragonCaptain').length,1)
 game.travel(s,'stars');assert.equal(s.region,'stars')
 game.travel(s,'dragon')
 const loaded=game.migrate(structuredClone(s))
 assert.equal(loaded.relic,true);assert.equal(game.eligible(loaded),true)
 for(const id of game.certificates)assert.equal(game.eligible({...s,wins:s.wins.filter(k=>k!==id).concat('member')}),false)
})
test('Resonance reserves exactly one breath, announces it and clears its charge as previewed',()=>{
 const s=game.start('wyrm'),b=game.encounter(s,'wyrm','dragonCaptain'),a=game.ally(b)
 a.hand=[2,3,1];a.pile=[5,0,0,1,0,4,0];a.discard=[]
 game.playCard(s,b,0);assert.equal(a.mana,1)
 game.playCard(s,b,0);assert.equal(a.awake,true)
 assert.equal(a.hand[0],5);assert.equal(a.cards[5].breath,true);assert.equal(game.preview(s,b,0).mana,0)
 game.endTurn(s,b);assert.equal(a.hand[0],5)
 game.playCard(s,b,0);assert.equal(a.spent,true);assert.equal(a.awake,false);assert.equal(a.mana,0)
 assert.equal(a.cards[5].breath,undefined)
 game.endTurn(s,b);assert.equal(game.intent(b).breath,true);assert.equal(b.foe.awake,true)
 game.endTurn(s,b);assert.equal(b.foe.spent,true)
 const fresh=game.encounter(s,'wyrm','dragonCaptain')
 assert.equal(game.ally(fresh).spent,false);assert.equal(game.ally(fresh).cards[5].name,'流星の翼')
})

function qualified(){
 const s=game.start('tide')
 for(const id of game.wildlife)game.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,region:'dragon',
   wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember','starsCaptain','dragonMember','dragonCaptain']})
 s.roster.push(game.friend('wing'));s.squad.push(1);s.caught.push('wing');game.record(s,'wing')
 return s
}
test('Nationals require eight distinct certificates. One checkpoint per match, never a partial championship.',()=>{
 const s=qualified()
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 for(const k of game.certificates){
  const invalid={...s,wins:s.wins.filter(w=>w!==k)}
  assert.equal(game.startCup(invalid),undefined)
  assert.equal(game.valid({...invalid,cup:1}),false)
 }
 for(const cup of [-1,10,.1,null,'1'])assert.equal(game.valid({...s,cup}),false)
 for(let round=0;round<8;round++){
  let b=game.startCup(s)
  assert.equal(b.cup.round,round)
  game.castNet(s,b,0);assert.equal(b.outcome,null);assert.equal(b.energy,3)
  const loss=structuredClone(b)
  loss.outcome='defeat';game.settle(s,loss)
  assert.equal(game.cupRound(s),round)
  const before=s.coins
  for(let leg=0;leg<game.nationals[round].length;leg++){
   b.outcome='victory';b.foe.hp=0;b.allies[0].hp=7;b.allies[1].hp=0
   game.settle(s,b)
   const once=structuredClone(s)
   game.settle(s,b);assert.deepEqual(s,once)
   if(game.nextOpponent(b)){
    assert.equal(s.cup,7);assert.equal(s.coins,before)
    assert.equal(game.startCup(game.migrate(structuredClone(s))).id,'caldera')
    assert.equal(game.relay(s,b,1),undefined)
    b=game.relay(s,b,0);assert.equal(b.cup.leg,leg+1)
    assert.equal(b.allies[0].hp,19);assert.equal(b.allies[1].hp,0)
   }
  }
  assert.equal(s.cup,round+1);assert.equal(s.coins,before+40)
  assert.deepEqual(game.migrate(structuredClone(s)),s)
 }
 assert.equal(game.startCup(s),undefined)
 assert.equal(s.wins.length,16)
 game.travel(s,'stars');assert.equal(s.region,'stars')
})
test('Counter double knockouts: a survivor may advance, a wiped squad retries',()=>{
 for(const survivor of [true,false]){
  const s=qualified();s.cup=4
  const b=game.startCup(s)
  b.foe.hp=1;b.foe.counter=6;b.allies[0].hp=1;b.allies[0].hand=[0]
  b.allies[1].hp=Number(survivor)
  game.playCard(s,b,0);game.settle(s,b)
  assert.equal(b.outcome,survivor?'victory':'defeat')
  assert.equal(s.cup,survivor?5:4)
 }
})
test('A telegraphed guard strike accounts for pre-action ticks and death without advancing the board',()=>{
 const s=qualified();s.cup=4
 for(const hp of [1,32]){
  const b=game.startCup(s)
  b.foe.guard=12;b.foe.hand=[3,0];b.foe.hp=hp;b.foe.venom=1
  const state=structuredClone(b),forecast=game.enemyPreview(s,b)
  assert.deepEqual(b,state);assert.equal(forecast.cancelled,hp===1)
  game.endTurn(s,b)
  assert.equal(forecast.loss,game.ally(state).hp-game.ally(b).hp)
 }
})

test('The night board is available even after nationals. Resolve the mirror, net once, and recover a full squad.',()=>{
 const s=qualified()
 s.cup=8
 for(let i=0;i<4;i++){s.squad.push(s.roster.length);s.roster.push(game.friend('wing'))}
 const old=structuredClone(s)
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 assert.equal(game.netChalk(s),false)
 for(const invalid of [new Array(3),[1,1,1],[2,1,2],[1,2,1,0],null])assert.equal(game.traceChalk(s,invalid),false)
 assert.deepEqual(s,old);assert.equal(game.traceChalk(s,[1,2,1]),true)
 const discovered=game.migrate(structuredClone(s))
 assert.equal(game.netChalk(discovered),true)
 assert.deepEqual(discovered.squad,old.squad);assert.equal(game.chalkIndex(discovered),6)
 assert.equal(game.netChalk(discovered),false)
 assert.equal(game.practice(discovered),undefined)
 assert.equal(game.chalkLead(discovered),true)
 assert.deepEqual(discovered.squad,[6,0,1,2,3,4])
 assert.deepEqual(discovered.roster.slice(0,6),old.roster)
 assert.deepEqual(game.migrate(structuredClone(discovered)),discovered)
 assert.equal(discovered.cup,8);assert.deepEqual(discovered.wins,old.wins)
})
test('Practice requires the chalk partner to take part. Evolution and completion never grant duplicate rewards.',()=>{
 const s=game.start('ember')
 game.traceChalk(s,[1,2,1]);game.netChalk(s);game.chalkLead(s)
 const p=s.roster[1]
 let b=game.practice(s)
 game.swap(b,1);b.foe.hp=1;game.ally(b).hand=[0];game.playCard(s,b,0);game.settle(s,b)
 assert.equal(b.outcome,'victory');assert.equal(s.classroom,2);assert.equal(p.xp,0)
 for(const expected of [3,4]){
  b=game.practice(s)
  assert.equal(game.captureRate(s,b),0);game.castNet(s,b,0)
  assert.equal(b.outcome,null)
  b.foe.hp=1;game.ally(b).hand=[0];game.playCard(s,b,0)
  game.settle(s,b)
  assert.equal(s.classroom,expected)
  const once=structuredClone(s)
  assert.deepEqual(game.migrate(once),s)
  game.settle(s,b);assert.deepEqual(s,once)
  assert.equal(game.practice(s),undefined)
  if(expected===3){
   assert.equal(p.xp,20);assert.equal(p.bond,2)
   game.evolve(p,s);assert.equal(p.id,'golem')
   assert.equal(game.moves(p)[5].name,'石灰の城')
  }
 }
 assert.equal(s.coins,60)
 assert.ok(s.caught.includes('chalk')&&s.caught.includes('golem'))
 assert.equal(game.netChalk(s),false);assert.equal(game.traceChalk(s,[1,2,1]),false)
 const stale=game.encounter(s,'chalk')
 stale.outcome='caught';game.settle(s,stale)
 assert.equal(s.roster.length,2)
 assert.equal(game.valid({...s,roster:[...s.roster,p]}),false)
 assert.equal(game.valid({...s,classroom:1}),false)
})

test('Rival research: different starters, independent history, separate retreats and no reward replays',()=>{
 const starters=game.starters.map(k=>game.start(k))
 assert.equal(new Set(starters.map(s=>game.rivalPlan(s,'mio').id)).size,3)
 for(const s of starters){
  s.wins.push('rival')
  assert.deepEqual(game.migrate(structuredClone(s)),s)
  assert.equal(game.startRival(s,'saku'),undefined)
  assert.equal(game.startRival(s,'ritsu'),undefined)
  const b=game.startRival(s,'mio'),before=structuredClone(b)
  game.castNet(s,b,0);assert.deepEqual(b,before)
  assert.ok(game.withdrawRival(s,b));assert.equal(game.withdrawRival(s,b),false)
  const lost=game.startRival(s,'mio')
  lost.allies.forEach(a=>{a.hp=0});lost.outcome='defeat';game.settle(s,lost);game.settle(s,lost)
  assert.deepEqual(game.rivalHistory(s,'mio'),{wins:0,losses:1,left:1,last:'lost'})
  const won=game.startRival(s,'mio')
  assert.notDeepEqual(won.foe.hand,lost.foe.hand)
  won.foe.hp=0;won.outcome='victory';game.settle(s,won)
  assert.equal(game.rivalPhase(s,'mio'),'wait')
  assert.equal(game.fileProject(s,'mio',[0,2]),false)
  assert.ok(game.valid(s));assert.equal(s.roster[0].bond,1)
 }
})
test('Shared notebooks: three distinct tasks, one-time rewards, any number of postgame rematches',()=>{
 const projects={mio:[2,0],saku:[1,2,2,0],ritsu:[2,0]}
 let s=qualified()
 const initial=s.coins
 for(const key of game.rivals){
  function win(){
   const b=game.startRival(s,key)
   assert.ok(b)
   b.foe.hp=0;b.outcome='victory'
   game.settle(s,b)
   const once=structuredClone(s)
   game.settle(s,b);assert.equal(game.withdrawRival(s,b),false)
   assert.deepEqual(s,once);assert.ok(game.valid(s))
   s=game.migrate(JSON.parse(JSON.stringify(s)))
  }
  win()
  assert.equal(game.startRival(s,key),undefined)
  for(const bad of [[],new Array(projects[key].length),[0,1],[0,2,1],null])assert.equal(game.fileProject(s,key,bad),false)
  assert.ok(game.fileProject(s,key,projects[key]))
  assert.equal(game.fileProject(s,key,projects[key]),false)
  win();assert.equal(game.rivalPhase(s,key),'done')
 }
 assert.equal(s.coins,initial+135)
 s.cup=8
 for(const key of game.rivals){
  for(let i=0;i<4;i++){
   const b=game.startRival(s,key)
   assert.equal(b.rival.phase,'post')
   b.foe.hp=0;b.outcome='victory';game.settle(s,b)
   game.settle(s,b)
  }
  assert.equal(game.rivalHistory(s,key).wins,6)
  assert.equal(s.coins,initial+135)
 }
 for(const bad of [{mio:null},{saku:[]},{mio:{wins:2,losses:0,left:0,last:'won'}},{x:1},null])assert.equal(game.valid({...s,rivals:bad}),false)
 assert.ok(game.valid(s))
})

test('Linked lights: both trails from every dial position; observations, opponent and trophy never overwritten',()=>{
 for(const trail of ['river','ridge']){
  const s=qualified();s.cup=8
  assert.equal(game.startTrial(s),undefined)
  assert.equal(game.traceLight(s,trail,3),false)
  assert.equal(game.traceLight(s,trail,trail==='river'?2:1),true)
  assert.equal(game.openGrove(s,new Array(3)),false)
  assert.equal(game.shiftLamp([0,0,0],3),false)
  const target=game.trailMarks[trail]
  for(let n=0;n<27;n++){
   const sample=structuredClone(s)
   const angles=[n%3,Math.floor(n/3)%3,Math.floor(n/9)]
   for(let i=0;i<3;i++)for(let j=0;j<2&&angles[i]!==target[i];j++)game.shiftLamp(angles,i)
   assert.deepEqual(angles,target)
   assert.ok(game.openGrove(sample,angles))
   assert.equal(game.openGrove(sample,angles),false)
   assert.notEqual(game.startTrial(sample),undefined)
   assert.deepEqual(sample.observed,s.observed);assert.equal(sample.cup,8)
   assert.deepEqual(game.migrate(structuredClone(sample)),sample)
  }
 }
})
test('Forest guardian: 40/70/100, free retries after defeat, exactly one trusted friend even with full party',()=>{
 const s=game.start('ember')
 for(let i=0;i<6;i++){
  const wild=game.encounter(s,'silk');game.castNet(s,wild,0);game.settle(s,wild)
 }
 assert.ok(game.traceLight(s,'river',2));assert.ok(game.openGrove(s,[2,1,0]))
 const fail=game.startTrial(s);game.castNet(s,fail,0);assert.equal(fail.outcome,null)
 fail.outcome='defeat';fail.allies.forEach(a=>{a.hp=0});game.settle(s,fail)
 assert.equal(game.befriend(s,0),false)
 const b=game.startTrial(s);b.foe.hp=0;b.outcome='victory';game.settle(s,b)
 assert.equal(game.startTrial(s),undefined)
 for(const rate of [40,70,100]){
  assert.equal(game.trust(s),rate)
  assert.equal(game.befriend(s,.999),rate===100)
  assert.ok(game.valid(s))
 }
 const done=structuredClone(s)
 game.settle(s,b)
 assert.equal(game.befriend(s,0),false);assert.deepEqual(s,done)
 assert.equal(s.roster.at(-1).id,'oak');assert.equal(s.squad.length,6)
 assert.equal(game.valid({...s,incident:undefined}),false)
 assert.equal(game.valid({...s,incident:{...s.incident,misses:3}}),false)
})
test('Seeds belong to the acting guardian and only one use consumes them; previews agree',()=>{
 const s=game.start('oak')
 for(let n=0;n<=3;n++)for(let card=0;card<6;card++){
  const b=game.encounter(s,'oak'),a=game.ally(b)
  a.hand=[card];a.seeds=n
  const p=game.preview(s,b,0),hp=b.foe.hp
  assert.equal(a.seeds,n)
  game.playCard(s,b,0)
  assert.equal(a.guard,p.block)
  assert.equal(hp-b.foe.hp,p.loss)
  assert.equal(a.seeds,card>=3?0:Math.min(3,n+(card===1?2:1)))
  assert.equal(b.foe.seeds,0)
  assert.equal(b.actualDeltas.fruit,card>=3?n:0)
  assert.equal(b.actualDeltas.seed,p.seed)
 }
})
test('Tower checkpoints use selected copies, keep HP, and cannot pay twice or resume stale fights',()=>{
 const s=qualified()
 assert.equal(game.openTower(s,[0],0),false)
 s.cup=8;s.roster[0].xp=80
 assert.ok(game.equip(s.roster[0],0,[1,3,4]))
 for(const indices of [[],[2],new Array(1),[0,1,1]])assert.equal(game.openTower(s,indices,0),false)
 assert.ok(game.openTower(s,[1,0],0))
 assert.equal(game.openTower(s,[0],0),false)
 const rev=()=>game.towerRevision(s)
 assert.equal(game.startFloor(s,2,0,rev()),undefined)
 const stale=game.startFloor(s,0,1,rev())
 assert.equal(game.pauseTower(s,stale),true)
 assert.equal(game.pauseTower(s,stale),false)
 assert.ok(game.retireTower(s,rev()))
 assert.ok(game.openTower(s,[1,0],rev()))
 stale.foe.hp=0;stale.outcome='victory';game.settle(s,stale)
 assert.equal(s.tower.run.floor,1)
 s.roster[0].xp=120;s.roster[0].slots[0]=2;s.squad=[1]
 const real=structuredClone(s);delete real.tower
 for(let floor=1;floor<=5;floor++){
  const b=game.startFloor(s,0,1,rev())
  assert.equal(b.tower.floor,floor)
  assert.equal(game.partyFor(s,b,1).xp,80)
  assert.deepEqual(game.partyFor(s,b,1).slots,[1,3,4])
  assert.equal(game.captureRate(s,b),0)
  game.castNet(s,b,0);assert.equal(b.energy,3)
  assert.equal(b.allies[0].hp,floor===1?b.allies[0].max:0)
  if(floor>1)assert.equal(b.allies[1].hp,floor===3?28:10)
  b.foe.hp=0;b.outcome='victory';b.allies[0].hp=0;b.allies[1].hp=10
  const fake=structuredClone(b)
  fake.tower.team[0].xp++;game.settle(s,fake)
  assert.equal(s.tower.run.floor,floor)
  game.settle(s,b);const applied=structuredClone(s);game.settle(s,b)
  assert.deepEqual(s,applied);assert.equal(s.tower.best,floor)
  assert.deepEqual(game.migrate(JSON.parse(JSON.stringify(s))),s)
  assert.equal(game.restTower(s,rev()),floor===2)
  assert.equal(game.restTower(s,rev()),false)
 }
 assert.equal(s.tower.run,undefined)
 const retry=rev();assert.ok(game.openTower(s,[1],retry))
 assert.ok(!game.retireTower(s,retry))
 const loss=game.startFloor(s,1,0,rev())
 loss.allies[0].hp=0;loss.outcome='defeat';game.settle(s,loss)
 assert.equal(s.tower.run,undefined);assert.equal(s.tower.best,5)
 delete s.tower;assert.deepEqual(s,real)
})
test('Keeper reserves a real card before the turn; switching never rerolls the intent',()=>{
 const s=qualified();s.cup=8
 game.openTower(s,[0,1],0)
 s.tower.best=4;s.tower.run.floor=5
 const b=game.startFloor(s,0,0,game.towerRevision(s))
 assert.equal(b.id,'shell')
 const before=game.intent(b)
 game.swap(b,1)
 assert.equal(game.intent(b),before)
 game.ally(b).counter=12
 game.endTurn(s,b)
 assert.ok(b.actualDeltas.retaliation>0)
 assert.equal(b.foe.hand[0],1)
 const attack=game.intent(b)
 const projection=game.enemyPreview(s,b)
 const hp=game.ally(b).hp
 game.endTurn(s,b)
 assert.equal(b.cardName,attack.name)
 assert.equal(hp-game.ally(b).hp,projection.loss)
 assert.equal(game.valid(s),true)
 for(const bad of [{floor:6},{team:[]},{hp:[0,0]},{hp:[1,1.5]},{rested:'no'}]){
   const copy=structuredClone(s)
   Object.assign(copy.tower.run,bad)
   assert.equal(game.valid(copy),false)
 }
})
test('Sanctuary habitats recover after every step, support both orders and cannot issue duplicates',()=>{
 for(const order of [['forest','water'],['water','forest']]){
  let s=game.start('ember')
  assert.equal(game.inspectNest(s,'__proto__'),false)
  assert.equal(game.chooseWalker(s,null),false)
  assert.equal(game.chooseWalker(s,1),false)
  for(const k of order){
   const forest=k==='forest',home=forest?'shade':'still',path=forest?[2]:[0,1,1,0]
   assert.equal(game.prepareNest(s,k,home),false)
   assert.equal(game.inspectNest(s,k),true)
   assert.equal(game.inspectNest(s,k),false)
   assert.equal(game.prepareNest(s,k,forest?'sun':'rush'),false)
   s=game.migrate(JSON.parse(JSON.stringify(s)))
   assert.equal(game.raiseNest(s,k,path),false)
   assert.equal(game.prepareNest(s,k,home),true)
   for(const bad of [[],new Array(path.length),null,[...path,0],['2'],[1,0,0,1]])assert.equal(game.raiseNest(s,k,bad),false)
   s=game.migrate(JSON.parse(JSON.stringify(s)))
   const i=s.roster.length
   assert.equal(game.raiseNest(s,k,path),true)
   const p=s.roster[i],id=p.id
   assert.ok(p.variant&&s.caught.includes(id)&&game.hasVariant(s,id))
   assert.equal(game.hasVariant(s,game.nextForm(id)),false)
   assert.equal(game.chooseWalker(s,i),true)
   const normal={...p};delete normal.variant
   assert.equal(game.life(p),game.life(normal))
   assert.deepEqual(game.catalog(p),game.catalog(normal))
   assert.deepEqual(game.deck(p),game.deck(normal))
   p.xp=20;p.bond=2;stageEvolution(p);game.evolve(p,s)
   s=game.migrate(JSON.parse(JSON.stringify(s)))
   assert.equal(s.walk,i)
   assert.equal(s.roster[s.walk].variant,true)
   assert.ok(game.hasVariant(s,id)&&game.hasVariant(s,game.nextForm(id)))
   assert.equal(game.raiseNest(s,k,path),false)
   assert.equal(s.roster.length,i+1)
   assert.equal(game.chooseWalker(s,undefined),true)
  }
  assert.equal(s.coins,30);assert.equal(s.study,0);assert.deepEqual(s.wins,[])
  assert.equal(game.valid({...s,walk:s.roster.length}),false)
  assert.equal(game.valid({...s,nursery:undefined}),false)
  assert.equal(game.valid({...s,nursery:{...s.nursery,water:{step:3,index:s.nursery.forest.index}}}),false)
 }
})
test('Full party keeps its normal siblings; tower copies retain the actual markings',()=>{
 const s=qualified();s.cup=8
 for(let i=0;i<4;i++){
  game.record(s,'silk')
  if(!s.caught.includes('silk'))s.caught.push('silk')
  s.squad.push(s.roster.length);s.roster.push(game.friend('silk'))
 }
 const team=s.squad.slice()
 game.inspectNest(s,'forest');game.prepareNest(s,'forest','shade');game.raiseNest(s,'forest',[2])
 assert.deepEqual(s.squad,team)
 assert.ok(game.chooseWalker(s,6));assert.equal(s.walk,6)
 assert.ok(game.valid(s))
 const rare=s.roster[6];s.roster[5]={...rare};delete s.roster[5].variant
 s.squad=[6,5,0,1,2,3];assert.ok(game.openTower(s,[5,6],0))
 rare.bond=4;rare.xp=20;stageEvolution(rare);game.evolve(rare,s)
 assert.ok(game.valid(s))
 const b=game.startFloor(s,0,0,1)
 assert.equal(game.partyFor(s,b,0).variant,undefined)
 game.swap(b,1)
 assert.equal(game.partyFor(s,b,1).id,'silk')
 assert.equal(game.partyFor(s,b,1).variant,true)
 const duplicate=structuredClone(s);duplicate.tower.run.team[0].variant=true
 assert.equal(game.valid(duplicate),false)
 b.outcome='victory';b.foe.hp=0;delete b.tower.team[1].variant
 game.settle(s,b)
 assert.equal(s.tower.run.floor,1)
})

test('Tide clock: location, tide and specimen must agree; every cell has a visible way home',()=>{
 const s=qualified()
 assert.equal(game.returnCoast(s),false);assert.equal(game.stepCoast(s,'W'),false)
 assert.equal(game.startCoast(s),undefined)
 s.cup=8
 assert.equal(game.returnCoast(s),true)
 assert.equal(game.studyCoast(s),false)
 assert.equal(game.stepCoast(s,'U'),false)
 const open=[s.shore],visited=new Set(),edges=[]
 const key=q=>q.pos*4+q.phase
 for(const q of open){
  if(visited.has(key(q)))continue
  visited.add(key(q))
  const exits=[...'UDLRW'].map(k=>game.shoreStep(q,k)).filter(next=>next!==q)
  assert.ok(exits.length>0)
  for(const next of exits){
   assert.equal(next.phase,(q.phase+1)%4)
   assert.ok(game.coastOpen(next.pos,next.phase))
   assert.equal(next.notes,q.notes)
   assert.ok(Math.abs(next.pos%5-q.pos%5)+Math.abs(Math.floor(next.pos/5)-Math.floor(q.pos/5))<=1)
  }
  edges.push([key(q),exits.map(key)]);open.push(...exits)
 }
 assert.equal(visited.size,73)
 for(const target of [key(s.shore),0,4*4+2,12*4]){
  const safe=new Set([target])
  for(let i=0;i<visited.size;i++)for(const [pos,next] of edges)if(next.some(n=>safe.has(n)))safe.add(pos)
  assert.equal(safe.size,visited.size)
 }
 for(const bad of [{phase:4},{phase:NaN},{pos:17,phase:1},{pos:5},{notes:3},{pos:-1},{pos:25}]){
  assert.equal(game.valid({...s,shore:{...s.shore,...bad}}),false)
 }
})
test('Both tide branches preserve copies and skills. Challenge results, studies and materials are single-use',()=>{
 for(const chosen of ['pincer','bulwark']){
  const second=chosen==='pincer'?'bulwark':'pincer'
  const s=qualified();s.cup=8
  assert.ok(game.valid(s));assert.deepEqual(game.migrate(structuredClone(s)),s)
  const go=path=>{for(const a of path)assert.equal(game.stepCoast(s,a),true)}
  go('LLUUWWRUULWW');assert.ok(game.studyCoast(s));assert.equal(game.studyCoast(s),false)
  go('RWRRRW');assert.ok(game.studyCoast(s));go('LDDL')
  const preserved=structuredClone(s)
  const first=game.startCoast(s)
  game.castNet(s,first,0);assert.equal(first.outcome,null);assert.equal(first.energy,3)
  first.outcome='defeat';game.settle(s,first);assert.deepEqual(s,preserved)
  const win=b=>{b.outcome='victory';b.foe.hp=0;game.settle(s,b);assert.ok(game.valid(s))}
  win(first);win(first)
  const i=game.specimens(s)[0],crab=s.roster[i]
  assert.equal(s.roster.length,preserved.roster.length+1)
  game.evolve(crab,s);assert.equal(crab.id,'crab')
  assert.equal(game.startCoast(s),undefined)
  assert.ok(game.equip(crab,0,[1,1,2]));assert.equal(game.recommendedBranch(crab),'bulwark')
  assert.ok(game.equip(crab,0,[0,0,2]));assert.equal(game.recommendedBranch(crab),'pincer')
  const old={...crab}
  assert.ok(game.openTower(s,[i],0))
  assert.ok(game.molt(s,i,chosen));assert.equal(game.molt(s,i,second),false)
  assert.deepEqual(crab,{...old,id:chosen})
  assert.ok(game.valid(s));assert.equal(s.tower.run.team[0].id,'crab')
  assert.equal(game.startCoast(s),undefined)
  s.squad=[i,0,1];const repeat=game.startCoast(s)
  assert.ok(game.ally(repeat).hand.includes(4))
  win(structuredClone(repeat));assert.deepEqual(game.specimens(s),[i])
  game.playCard(s,repeat,game.ally(repeat).hand.indexOf(4));assert.ok(repeat.shore.played)
  game.swap(repeat,1)
  win(repeat);win(first);win(repeat)
  assert.deepEqual(game.specimens(s),[i,i+1])
  assert.equal(game.molt(s,i+1,chosen),false);assert.ok(game.molt(s,i+1,second))
  assert.ok(game.shoreComplete(s));assert.equal(game.startCoast(s),undefined)
  assert.equal(s.coins,preserved.coins)
  assert.equal(game.molt(s,i+1,second),false);assert.deepEqual(game.migrate(structuredClone(s)),s)
  game.returnCoast(s);assert.equal(s.shore.notes,3);assert.ok(game.shoreComplete(s))
 }
})

test('Studio rejects external URLs, non-JPEG data, unsupported angles and oversized frames',async()=>{
 const lab=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/album.ts')
 // Synthetic SOF header to exercise size checks; browser smoke renders a real JPEG.
 const jpeg=(w,h)=>'data:image/jpeg;base64,'+Buffer.from([255,216,255,192,0,11,8,h>>8,h&255,w>>8,w&255,1,1,17,0,255,217]).toString('base64')
 const frame={subject:'senior',backdrop:'room',pose:'stand',angle:'front',framing:'full',flat:false,image:jpeg(960,640)}
 assert.ok(lab.goodPhoto(frame))
 for(const image of ['https://example.invalid/p.png','data:image/svg+xml;base64,AAAA','data:image/jpeg;base64,/9j/aaaa',jpeg(3,2),jpeg(1200,800),jpeg(900,901),'X'.repeat(lab.limit+1)])assert.equal(lab.goodPhoto({...frame,image}),false)
 for(const invalid of [{subject:'stranger'},{flat:true,angle:'back'},{pose:'bad'},{flat:1},{framing:'none'},{caption:'hi'},{backdrop:'link'}])assert.equal(lab.goodPhoto({...frame,...invalid}),false)
})
test('The three local photo slots survive a failed write, reject stale changes and never touch the game save',async()=>{
 const lab=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/album.ts')
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 const memory=new Map([[game.storageKey,'unchanged']])
 let quota=false
 const storage={getItem:k=>memory.get(k)??null,removeItem:k=>memory.delete(k),setItem:(k,v)=>{if(quota)throw Error('quota');memory.set(k,v)}}
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
 try{
  const a=lab.readAlbum()
  const frame={subject:'golem',backdrop:'mint',pose:'wave',angle:'three',framing:'close',flat:false,
   image:'data:image/jpeg;base64,'+Buffer.from([255,216,255,192,0,11,8,2,128,3,192,1,1,17,0,255,217]).toString('base64')}
  assert.equal(memory.size,1)
  for(const i of [-1,3,0.1,NaN])assert.throws(()=>lab.savePhoto(a,i,frame))
  const b=lab.savePhoto(a,0,frame)
  assert.deepEqual(a.slots,[null,null,null])
  assert.throws(()=>lab.savePhoto(a,1,frame))
  const c=lab.savePhoto(lab.savePhoto(b,2,frame),1,frame)
  assert.deepEqual(lab.readAlbum().slots,[frame,frame,frame])
  quota=true
  assert.throws(()=>lab.savePhoto(c,2,{...frame,subject:'senior'}))
  assert.deepEqual(lab.readAlbum(),c)
  quota=false
  let d=lab.savePhoto(c,1,null)
  assert.deepEqual(d.slots,[frame,null,frame])
  d=lab.savePhoto(d,2,null)
  d=lab.savePhoto(d,0,null)
  assert.deepEqual(d,a)
  assert.equal(memory.size,1)
  for(const corrupt of ['{',JSON.stringify({version:1,slots:[]}),JSON.stringify({version:1,slots:[null,null,{...frame,image:'file://local'}]})]){
   memory.set(lab.albumKey,corrupt);assert.throws(()=>lab.savePhoto(a,0,frame))
   assert.equal(memory.get(lab.albumKey),corrupt)
  }
  assert.equal(memory.get(game.storageKey),'unchanged')
 }finally{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage}
})
test('Breathing below: two photos, one mirrored answer each; no repeated or unearned dragon',()=>{
 assert.deepEqual(game.ids.slice(43,47),['crab','pincer','bulwark','schoolwyrm'])
 const day=[true,false,true,true,false],night=day.slice().reverse()
 for(const full of [false,true]){
  const s=game.start('leaf')
  assert.ok(!game.lightSchool(s,day));assert.ok(!game.holdSchool(s))
  game.traceChalk(s,[1,2,1]);game.netChalk(s)
  if(full)for(let i=2;i<6;i++){
   const b=game.encounter(s,'silk');game.castNet(s,b,0);game.settle(s,b)
  }
  for(const answer of [day,night]){
   for(let n=0;n<32;n++){
    const lights=Array.from({length:5},(_,i)=>!!(n&(1<<i))),d=structuredClone(s)
    assert.equal(game.lightSchool(d,lights),String(lights)===String(answer))
    assert.ok(game.valid(d))
   }
   for(const bad of [null,[],Array(5),[1,0,1,1,0]])assert.equal(game.lightSchool(s,bad),false)
   assert.ok(game.lightSchool(s,answer))
   assert.deepEqual(game.migrate(structuredClone(s)),s)
  }
  const raw=game.encounter(s,'schoolwyrm')
  game.castNet(s,raw,0);assert.equal(raw.outcome,null)
  raw.outcome='victory';raw.foe.hp=0;game.settle(s,raw);assert.equal(s.cellar,2)
  assert.ok(!game.holdSchool(s))
  const before=structuredClone(s)
  const loss=game.startCellar(s)
  for(const a of loss.allies)a.hp=0
  game.endTurn(s,loss);game.settle(s,loss);assert.deepEqual(s,before)
  const b=game.startCellar(s)
  b.foe.hp=1;b.foe.venom=1;game.endTurn(s,b);game.settle(s,b)
  assert.equal(s.cellar,3);assert.equal(game.startCellar(s),undefined)
  assert.ok(game.holdSchool(s))
  const complete=structuredClone(s)
  assert.ok(!game.holdSchool(s));game.settle(s,b);assert.deepEqual(s,complete)
  assert.equal(s.coins,before.coins);assert.equal(s.roster.length,before.roster.length+1)
  assert.equal(s.squad.length,full?6:3);assert.equal(s.roster.at(-1).id,'schoolwyrm')
  assert.ok(!game.valid({...s,cellar:3}))
  assert.ok(!game.valid({...s,roster:s.roster.concat(s.roster.at(-1))}))
  assert.deepEqual(game.migrate(complete),s)
 }
})
test('Quake obeys the same four-guard line in forecasts and play, for both sides',()=>{
 const s=game.start('leaf')
 game.traceChalk(s,[1,2,1]);game.netChalk(s)
 game.lightSchool(s,[true,false,true,true,false]);game.lightSchool(s,[false,true,true,false,true])
 const base=game.startCellar(s);game.endTurn(s,base)
 assert.ok(game.intent(base).quake)
 for(const guard of [0,3,4,9,21]){
  const b=structuredClone(base),a=game.ally(b),hp=a.hp
  a.guard=guard
  const hit=game.enemyPreview(s,b)
  assert.equal(hit.raw,guard>=4?7:20)
  game.endTurn(s,b);assert.equal(hp-a.hp,hit.loss)
 }
 const p=game.start('schoolwyrm');p.roster[0].nature=1
 for(const guard of [0,3,4,9]){
  const b=game.encounter(p,'silk'),a=game.ally(b)
  a.hand=[5];b.foe.guard=guard
  const hit=game.preview(p,b,0),hp=b.foe.hp
  assert.equal(hit.raw,guard>=4?6:19)
  game.playCard(p,b,0);assert.equal(hp-b.foe.hp,hit.loss)
 }
})
test('Tracks and wings: both observations work independently; off-site frames or crossing the tracks fail',()=>{
 assert.deepEqual(game.ids.slice(47,49),['stray','crow'])
 for(const id of game.yardIds){
  for(const frame of [-1,0,1,2,3,4,5,6,7,2.9,NaN,'2',null])for(const route of ['above','gate',null]){
   const s=game.start('ember'),copy=structuredClone(s)
   assert.equal(game.helpYard(s,id,id==='stray'?'shade':'tag'),false)
   const ok=game.markTrack(s,id,frame,route)
   assert.equal(ok,[2,3,4].includes(frame)&&route===(id==='stray'?'gate':'above'))
   if(ok){
    assert.ok(s.seen.includes(id)&&!s.caught.includes(id))
    assert.equal(game.markTrack(s,id,3,route),false)
    assert.deepEqual(game.migrate(structuredClone(s)),s)
   }else assert.deepEqual(s,copy)
  }
 }
})
test('Yard friends join once, never duplicate, and an existing full team stays intact',()=>{
 for(const order of [['stray','crow'],['crow','stray']])for(const count of [1,5,6]){
  let s=game.start('aqua')
  for(let i=1;i<count;i++){
   const b=game.encounter(s,'silk');game.castNet(s,b,0);game.settle(s,b)
  }
  const cash=s.coins,team=s.squad.slice()
  for(const id of order){
   const b=game.encounter(s,id)
   game.castNet(s,b,0);assert.equal(b.outcome,null)
   b.outcome='caught';game.settle(s,b);assert.equal(s.roster.length,count)
   assert.ok(game.markTrack(s,id,3,id==='stray'?'gate':'above'))
  }
  for(const id of order){
   s=game.migrate(JSON.parse(JSON.stringify(s)))
   for(const bad of ['lure','chase',null,id==='stray'?'tag':'shade'])assert.ok(!game.helpYard(s,id,bad))
   assert.ok(game.helpYard(s,id,id==='stray'?'shade':'tag'))
   assert.ok(!game.helpYard(s,id,id==='stray'?'shade':'tag'))
   assert.ok(game.valid(s));assert.equal(s.roster.at(-1).id,id)
   assert.ok(!game.valid({...s,roster:[...s.roster,s.roster.at(-1)]}))
   assert.equal(game.moves(s.roster.at(-1)).length,6)
  }
  assert.deepEqual(s.squad.slice(0,count),team)
  assert.equal(s.squad.length,Math.min(count+2,6))
  assert.equal(s.coins,cash)
  for(const yard of [null,[],{},'crow',{stray:1,crow:2},{...s.yard,extra:1},{...s.yard,stray:3}])assert.ok(!game.valid({...s,yard}))
 }
})
test('Motion lab: compare equal-time distances, then record the observed movement',()=>{
 assert.deepEqual(game.ids.slice(49,51),['hornet','goldfish'])
 for(const id of game.labIds){
  const best=id==='hornet'?2:1
  assert.equal(game.longest(id),best)
  for(const n of [-1,0,1,2,3,1.5,null,NaN,'2','1']){
   const s=game.start('aqua'),snapshot=structuredClone(s)
   assert.equal(game.fileMotion(s,id,id==='hornet'?'stay':'glide'),false)
   assert.equal(game.logMotion(s,id,n),n===best)
   if(n===best){
    assert.ok(s.seen.includes(id)&&!s.caught.includes(id))
    assert.deepEqual(game.migrate(structuredClone(s)),s)
    assert.equal(game.logMotion(s,id,n),false)
   }else assert.deepEqual(s,snapshot)
  }
 }
})
test('Motion lab: digital friends only, two orders, no game economy or full-team replacement',()=>{
 for(const order of [['hornet','goldfish'],['goldfish','hornet']])for(const count of [1,5,6]){
  let s=game.start('ember')
  for(let i=1;i<count;i++){const b=game.encounter(s,'silk');game.castNet(s,b,0);game.settle(s,b)}
  const team=s.squad.slice(),coins=s.coins
  for(const id of order){
   const b=game.encounter(s,id)
   game.castNet(s,b,0);assert.equal(b.outcome,null)
   b.outcome='caught';game.settle(s,b);assert.equal(s.roster.length,count)
   assert.ok(game.logMotion(s,id,game.longest(id)))
  }
  for(const id of order){
   s=game.migrate(JSON.parse(JSON.stringify(s)))
   const answer=id==='hornet'?'stay':'glide'
   for(const bad of [undefined,'wrong',null,id==='hornet'?'glide':'stay'])assert.ok(!game.fileMotion(s,id,bad))
   assert.ok(game.fileMotion(s,id,answer));assert.ok(!game.fileMotion(s,id,answer))
   assert.ok(game.valid(s))
   assert.ok(!game.valid({...s,roster:[...s.roster,s.roster.at(-1)]}))
   assert.equal(game.moves(s.roster.at(-1)).length,6)
  }
  assert.deepEqual(s.squad.slice(0,count),team)
  assert.equal(s.squad.length,Math.min(6,count+2));assert.equal(s.coins,coins)
  for(const lab of [null,[],{},'hornet',{hornet:1,goldfish:2},{...s.lab,extra:1},{...s.lab,hornet:3}])assert.ok(!game.valid({...s,lab}))
 }
})
test('Memory machine: diagnose a single swap from recorded transitions, not a downstream mismatch',()=>{
 const expected=[[2,0,1],[1,0,2],[0,1,2]]
 for(const [n,starter] of ['ember','leaf','aqua'].entries()){
  const s=game.start(starter)
  assert.equal(game.machineIndex(s),n)
  for(const index of [null,NaN,-1,0,1,2,3,3.1,'0']){
   const copy=structuredClone(s)
   assert.equal(game.locateFault(copy,index),index===n)
   if(index!==n)assert.deepEqual(s,copy)
  }
  const log=game.machineLog(n)
  assert.equal(log.length,3)
  assert.deepEqual(game.repairRow(n,n),expected[n])
  for(const [i,{before,after,rule}] of log.entries()){
   assert.deepEqual(before,i?log[i-1].after:[0,1,2])
   assert.equal(i,rule)
   const [a,b,c]=before
   const correct=[[c,a,b],[c,b,a],[b,a,c]][i]
   assert.equal(String(correct)===String(after),n!==i)
  }
  assert.ok(!game.restoreMachine(s,expected[n]))
  assert.ok(game.locateFault(s,n))
  assert.ok(!game.locateFault(s,n))
  for(const order of [null,[],Array(3),[0,1,2,0],['0','1','2']])assert.ok(!game.restoreMachine(s,order))
  for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){
   const save=game.migrate(structuredClone(s)),order=[a,b,c]
   assert.equal(game.restoreMachine(save,order),String(order)===String(expected[n]))
   assert.equal(game.restoreMachine(save,order),false)
   assert.ok(game.valid(save))
  }
 }
})
test('Workshop has a single friend, retains the team and cannot be bypassed by a net or a rematch',()=>{
 assert.equal(game.ids[51],'gremlin')
 const s=game.start('aqua')
 for(let i=1;i<6;i++){const b=game.encounter(s,'silk');game.castNet(s,b,0);game.settle(s,b)}
 const team=s.squad.slice(),coins=s.coins
 const duel=game.encounter(s,'gremlin')
 game.castNet(s,duel,0);assert.equal(duel.outcome,null)
 duel.outcome='caught';game.settle(s,duel);assert.equal(s.roster.length,6)
 assert.ok(game.locateFault(s,2));assert.ok(game.restoreMachine(s,[0,1,2]))
 assert.equal(s.roster.length,7);assert.deepEqual(s.squad,team)
 assert.equal(s.coins,coins);assert.deepEqual(game.migrate(structuredClone(s)),s)
 for(const machine of [undefined,1,3,0,'2',true])assert.ok(!game.valid({...s,machine}))
 assert.ok(!game.valid({...s,roster:[...s.roster,s.roster.at(-1)]}))
 assert.equal(game.moves(s.roster.at(-1)).length,6)
 assert.deepEqual(game.machineLog(-1),[]);assert.deepEqual(game.machineLog(3),[])
})

test('Mikagami: first encounter, studied turn, rematch, stale receipts and unique certificate',()=>{
 const s=game.start('leaf')
 Object.assign(s,{region:'water',gates:true,dew:true,wins:['member','captain','waterMember'],observed:['silk','leaf','glint','spore','ripple','reed']})
 s.observed.forEach(k=>game.record(s,k))
 for(const rematch of [false,true]){
  const b=game.encounter(s,'chime','waterCaptain')
  assert.equal(b.mikagami.rematch,rematch)
  assert.deepEqual(b.foe.hand,rematch?[5,4,1,0,3]:[1,0,4,5,3])
  assert.equal(b.foe.hp,64)
  const saved=structuredClone(s)
  game.castNet(s,b,0);game.settle(s,b);assert.deepEqual(s,saved)
  game.learn(s);const p=s.roster[0],before=[p.xp,p.bond,s.coins]
  b.foe.venom=999;game.endTurn(s,b)
  const previous=structuredClone(b)
  game.settle(s,b);game.settle(s,b);game.settle(s,previous)
  assert.deepEqual([p.xp,p.bond,s.coins],[before[0]+15,before[1]+1,before[2]+30])
  assert.equal(s.wins.filter(n=>n==='waterCaptain').length,1)
  assert.equal(game.valid(s),true)
 }
 assert.equal(game.encounter(s,'chime').mikagami,undefined)
})
test('Nagi tracks actual retaliations, healing and simultaneous knockouts, not predictions',()=>{
 for(const reserve of [true,false]){
  const s=game.start('ember')
  if(reserve){s.squad.push(1);s.roster.push(game.friend('leaf'))}
  const b=game.encounter(s,'chime','waterCaptain'),a=game.ally(b)
  game.endTurn(s,b);assert.equal(b.foe.counter,4)
  a.guard=3;a.hand=[0];game.preview(s,b,0)
  assert.equal(b.mikagami.blocked,0)
  game.playCard(s,b,0)
  assert.deepEqual([b.mikagami.blocked,b.mikagami.returned],[3,1])
  b.foe.hp=34;b.foe.hand=[4,0];b.foe.venom=2
  game.endTurn(s,b);assert.equal(b.mikagami.cleared,true)
  assert.equal(b.mikagami.restored,4)
  b.foe.hp=1;b.foe.guard=0;b.foe.counter=4;a.hp=1;a.hand=[0];a.guard=0
  game.playCard(s,b,0)
  assert.equal(b.outcome,reserve?'victory':'defeat')
  assert.equal(b.active,reserve?1:0)
 }
})

test('Chalk family: evolution preserves learned slots and bond, rehearsal cannot mint progress',()=>{
 for(const nature of [0,1,2])for(const reserve of [true,false])for(const xp of [20,190]){
  const s=game.start('aqua')
  game.traceChalk(s,[1,2,1]);game.netChalk(s)
  const i=game.chalkIndex(s),p=s.roster[i]
  Object.assign(p,{nature,xp,bond:4,slots:[0,1,4]})
  if(reserve)s.squad=[0]
  assert.equal(game.chalkDemo(s),undefined)
  const prior=structuredClone(p)
  game.evolve(p,s);game.evolve(p,s)
  assert.deepEqual(p,{...prior,id:'golem'})
  assert.equal(game.deck(p).filter(n=>n===5).length,1)
  for(const progress of [2,3,4]){
   s.classroom=progress
   const before=structuredClone(game.migrate(s))
   for(const index of [0,1,0]){
    const {local,b}=game.chalkDemo(s)
    assert.notEqual(local.roster[i],p)
    assert.equal(local.squad[0],i);assert.equal(b.demo,true)
    assert.equal(game.captureRate(local,b),0);game.castNet(local,b,0);assert.equal(b.outcome,null)
    const a=game.ally(b),m=a.cards[a.hand[index]]
    assert.equal(m.name,index?'白い線':'石灰の城')
    const cast=game.preview(local,b,index)
    game.playCard(local,b,index)
    assert.equal(b.foe.max-b.foe.hp,cast.loss)
    assert.equal(a.guard,cast.block);assert.equal(a.counter,index?0:8)
    assert.equal(b.energy,index?2:1)
    const forecast=game.enemyPreview(local,b)
    assert.equal(forecast.counter,index?0:8)
    assert.equal(forecast.loss,index?(nature===1?5:6):0)
    const foeHP=b.foe.hp
    game.endTurn(local,b)
    assert.equal(a.max-a.hp,forecast.loss)
    assert.equal(foeHP-b.foe.hp,forecast.counter)
    if(!index)assert.equal([...a.hand,...a.pile,...a.discard].includes(5),false)
    b.outcome='victory';b.foe.hp=0;game.settle(s,b)
    b.outcome='caught';game.settle(s,b)
    assert.deepEqual(s,before)
   }
  }
 }
})

test('Field net: measured reach, free retries, old tutorial, unlocked nets, receipt only once',()=>{
 const s=game.start('leaf')
 assert.equal(game.swingNet(s,'silk',1,1,0,'basic',0),undefined)
 for(const [id,region] of [['silk','school'],['glint','forest'],['ripple','water']]){
  s.region=region;game.record(s,id)
  s.x=14;assert.equal(game.swingNet(s,id,1,1,0,'basic',0),undefined)
  ;[s.x,s.y]=game.sweepSpots[id]
  const kind=id==='ripple'?'water':'bug'
  if(id!=='glint')assert.equal(game.sweepRate(s,id,kind),0)
  game.observe(s,id,true)
  assert.ok(game.sweepRate(s,id,'basic')<=game.sweepRate(s,id,kind))
  for(let tick=0;tick<4;tick++)for(let step=0;step<3;step++)for(let aim=0;aim<3;aim++){
   const frame=game.sweepFrame(id,step,tick,aim),r=game.swingNet(s,id,step,tick,aim,kind,0)
   assert.equal(r.outcome==='caught',frame.height===aim&&frame.range===2)
   if(!r.outcome){
    const saved=structuredClone(s)
    assert.equal(game.captureRate(s,r),0)
    game.castNet(s,r,0);assert.equal(r.outcome,null);assert.equal(r.energy,3)
    r.outcome='caught';game.settle(s,r)
    assert.deepEqual(s,saved)
   }
  }
  const [tick,aim]=id==='silk'?[1,0]:id==='glint'?[2,2]:[1,1]
  const b=game.swingNet(s,id,1,tick,aim,kind,id==='silk'?.9999:0)
  assert.equal(b.outcome,'caught')
  const before=structuredClone(s)
  const invalid=structuredClone(b);invalid.id='leaf';game.settle(s,invalid);assert.deepEqual(s,before)
  game.settle(s,b)
  assert.equal(s.coins,before.coins+10)
  assert.equal(s.roster.at(-1).id,id)
  assert.equal(s.roster.length,before.roster.length+1)
  const after=structuredClone(s)
  game.settle(s,structuredClone(b));assert.deepEqual(s,after)
 }
 assert.ok(game.sweepRate(s,'glint','bug')>game.sweepRate(s,'glint','water'))
 assert.ok(game.sweepRate(s,'ripple','water')>game.sweepRate(s,'ripple','bug'))
 for(const args of [[3,0,1],[1,-1,1],[1,1,NaN],[1,2,1.1]])assert.equal(game.swingNet(s,'ripple',...args,'basic',0),undefined)
})

test('In-game weather: 36 skies, proximity, evidence, repetition and optional net only',()=>{
 const s=game.start('aqua')
 for(const id of ['silk','leaf','glint','spore','ripple'])game.observe(s,id,true)
 s.wins.push('captain');s.dew=true
 assert.ok(game.valid(s))
 const base=game.fieldRate(s,'glint'),odds=game.sweepRate(s,'glint','bug')
 assert.equal(game.rest(s,'night','ice'),false)
 assert.equal(s.diel,undefined)
 let combinations=0
 for(const [region,id,time,sky,approach,evidence] of [['school','wing','dawn','clear',0,1],['forest','lantern','night','fog',1,0],['water','chime','dusk','rain',0,1]]){
  s.region=region
  for(const h of game.dielTimes)for(const w of game.dielSkies){
   combinations++;assert.ok(game.rest(s,h,w))
   assert.equal(game.dielVisitor(s),h===time&&w===sky?id:undefined)
  }
  game.rest(s,time,sky)
  assert.equal(game.noteDiel(s,id,approach,evidence),false)
  ;[s.x,s.y]=game.dielOrders[id].spot
  assert.equal(game.noteDiel(s,id,1-approach,evidence),false)
  assert.equal(game.noteDiel(s,id,approach,1-evidence),false)
  assert.equal(game.noteDiel(s,id,approach,evidence),true)
  const written=structuredClone(s)
  assert.equal(game.noteDiel(s,id,approach,evidence),false)
  assert.deepEqual(s,written);assert.deepEqual(game.migrate(structuredClone(s)),s)
  assert.ok(s.seen.includes(id)&&!s.caught.includes(id))
 }
 assert.equal(combinations,36);assert.equal(game.dielBoost(s),5)
 assert.equal(game.sweepRate(s,'glint','bug'),odds+5)
 assert.equal(game.fieldRate(s,'glint'),base);assert.equal(s.coins,30);assert.equal(s.roster.length,1)
 for(const logs of [['wing','wing'],['wing','gremlin'],new Array(1),null]){
  assert.equal(game.valid({...s,diel:{...s.diel,logs}}),false)
 }
})

test('Guide: 70 stable legacy numbers, 135 regional forms and 11 later additions, nine original routes, and hidden names',()=>{
 const s=game.start('leaf'),before=structuredClone(s)
 assert.equal(game.ids.length,216)
 assert.equal(game.ids.slice(70,205).filter(id=>id.startsWith('ex-')).length,135)
 assert.ok(game.ids.slice(0,70).every(id=>!id.startsWith('ex-')))
 assert.deepEqual(guide.guideRows(s).map(row=>row.number),game.ids.map((_,i)=>i+1))
 assert.equal(guide.guideRows(s,'','hidden').length,215)
 assert.equal(guide.guideRows(s,'＃２')[0].name,game.name('leaf'))
 assert.equal(guide.guideRows(s,'このはね')[0].id,'leaf')
 assert.equal(guide.guideRows(s,game.name('grove')).length,0)
 assert.equal(guide.guideRows(s,'','all','event').length,0)
 assert.equal(guide.guideFile(s,'grove'),undefined)
 assert.deepEqual(guide.guideFile(s,'leaf').forms.map(r=>r.id),['leaf',null,null,null])
 assert.deepEqual(s,before)
 for(const zone of guide.guideZones.filter(z=>z!=='event')){
  const points=meadow.regionPoints({...s,region:zone}).filter(k=>meadow.wild(k)&&!k.startsWith('ex-')).sort()
  assert.deepEqual(game.wildlife.filter(k=>!k.startsWith('ex-')&&guide.wildHome[k]===zone).sort(),points)
  assert.ok(points.length)
 }
 for(const id of game.ids.slice(0,70)){
  const info=guide.family(id)
  assert.ok(info.forms.includes(id))
  if(game.batForm(id)){assert.equal(info.zone,'mine');assert.equal(info.wild,undefined)}
  else if(game.glideStudyForm(id)){assert.equal(info.zone,'dragon');assert.equal(info.wild,undefined)}
  else if(game.skyTraceForm(id)){assert.equal(info.zone,'stars');assert.equal(info.wild,undefined)}
  else if(game.coneForm(id)){assert.equal(info.zone,'volcano');assert.equal(info.wild,undefined)}
  else if(game.haulerForm(id)){assert.equal(info.zone,'snow');assert.equal(info.wild,undefined)}
  else if(game.sensorForm(id)){assert.equal(info.zone,'city');assert.equal(info.wild,undefined)}
  else if(game.riverForm(id)){assert.equal(info.zone,'water');assert.equal(info.wild,undefined)}
  else assert.equal(info.zone==='event',!info.wild)
  if(info.wild)assert.ok(meadow.regionPoints({...s,region:info.zone}).includes(info.wild))
 }
})
test('Guide: card lists preserve real slots, reserves, branch rules and evolution history without writes',()=>{
 for(const id of game.ids)for(const xp of [0,10,90])for(const bond of [0,2])for(const study of [0,2]){
  const s=game.start(id);s.study=study
  s.roster.push({...game.friend(id),xp,bond,slots:[0,0,3]})
  const before=structuredClone(s)
  const d=guide.guideDeck(s,id,1),p=s.roster[1]
  assert.deepEqual(guide.guideFile(s,id).members,[0,1])
  assert.deepEqual(d.order,game.deck(p))
  assert.deepEqual(d.chosen,[0,0,3])
  assert.equal(d.cards.reduce((n,c)=>n+c.copies,0),d.order.length)
  for(const c of d.cards){
   assert.equal(c.card.name,game.catalog(p)[c.slot].name)
   assert.equal(c.editable,game.editable(p,study,c.slot))
   assert.equal(c.learned,c.editable||d.order.includes(c.slot))
   assert.equal(c.chosen,d.chosen.filter(k=>k===c.slot).length)
  }
  assert.deepEqual(s,before)
 }
 const s=game.start('silk')
 Object.assign(s.roster[0],{xp:20,bond:2});stageEvolution(s.roster[0]);game.evolve(s.roster[0],s)
 assert.deepEqual(guide.guideFile(s,'silk').members,[])
 assert.equal(guide.guideDeck(s,'silk',0),undefined)
 assert.equal(guide.guideDeck(s,'wing',0).cards[5].editable,false)
 assert.deepEqual(guide.family('bulwark').forms,['crab','pincer','bulwark'])
})

test('The optional 3D fields mirror the map and wildlife visitors without a second save',()=>{
 const s=game.start('aqua')
 for(const [region,basic] of [['school',['silk','aqua','ember','leaf']],['water',['ripple','reed']],['mine',['geode','mole']],['city',['spark','coil']],['volcano',['spring','cinder']],['snow',['fluff','floe']],['stars',['wisp','veil']],['dragon',['scale','fang']]]){
  Object.assign(s,{region})
  for(const sky of game.dielSkies)for(const time of game.dielTimes){
   game.rest(s,time,sky)
   const before=JSON.stringify(s),visitor=game.dielVisitor(s),actors=meadow.forestActors(s)
   assert.deepEqual(actors.map(a=>a.id),visitor?[...basic,visitor]:basic)
   for(const a of actors){
    assert.deepEqual([a.x,a.y],meadow.places[a.id].slice(0,2))
    assert.equal(a.near,Math.hypot(s.x-a.x,s.y-a.y)<=2.5)
   }
   assert.equal(JSON.stringify(s),before)
  }
 }
 Object.assign(s,{region:'forest',dew:true,wins:['captain']})
 for(const sky of game.dielSkies)for(const time of game.dielTimes){
  game.rest(s,time,sky)
  for(let x=0;x<15;x++)for(let y=0;y<10;y++){
   Object.assign(s,{x,y})
   const before=JSON.stringify(s),actors=meadow.forestActors(s)
   assert.deepEqual(actors.map(a=>a.id),sky==='fog'&&time==='night'?['glint','spore','lantern']:['glint','spore'])
   for(const a of actors){
    assert.deepEqual([a.x,a.y],meadow.places[a.id].slice(0,2))
    assert.equal(a.near,Math.hypot(x-a.x,y-a.y)<=2.5)
   }
   assert.equal(JSON.stringify(s),before)
  }
 }
})

test('Fog signals: evidence and three forks, one note, no changes to normal observations or routes',()=>{
 const actions=['big-small-big','off','wait','right','left','left']
 for(const id of game.starters){
  let s=game.start(id)
  for(const k of ['silk','leaf'])game.observe(s,k,true)
  Object.assign(s,{wins:['captain'],dew:true,region:'forest',x:8,y:4})
  const before=structuredClone(s)
  assert.deepEqual(game.migrate(structuredClone(s)),before)
  assert.ok(game.rest(s,'night','fog'))
  assert.equal(game.noteEcho(s,0,actions[0]),false)
  assert.ok(game.noteDiel(s,'lantern',1,0))
  assert.equal(game.valid({...s,echo:6}),false) // missing juvenile sighting
  for(const echo of [0,-1,null,2.5,7,'2'])assert.equal(game.valid({...s,echo}),false)
  const originals=structuredClone(s),marks=meadow.regionPoints(s)
  for(const [step,correct] of actions.entries()){
   const snapshot=structuredClone(s)
   for(const time of game.dielTimes)for(const sky of game.dielSkies){
    assert.ok(game.rest(s,time,sky))
    if(time!=='night'||sky!=='fog')assert.equal(game.noteEcho(s,step,correct),false)
    assert.ok(game.valid(s))
   }
   assert.ok(game.rest(s,'night','fog'))
   for(const choice of ['small-big-small','on','run','wait','left','right','',null,[],{}]){
    if(choice!==correct)assert.equal(game.noteEcho(s,step,choice),false)
   }
   assert.deepEqual(s,snapshot)
   assert.ok(game.noteEcho(s,step,correct))
   assert.equal(game.noteEcho(s,step,correct),false)
   s=game.migrate(JSON.parse(JSON.stringify(s)))
   assert.equal(s.echo,step+1)
   assert.deepEqual(meadow.regionPoints(s),marks)
  }
  actions.forEach((choice,i)=>assert.equal(game.noteEcho(s,i,choice),false))
  assert.deepEqual(s,{...originals,seen:[...originals.seen,'glint'],echo:6})
  assert.equal(game.dielBoost(s),0)
 }
})

test('reserve: stable individual number survives filters, team moves, evolution and save',()=>{
 const s=game.start('ember')
 for(let i=0;i<7;i++){
  const b=game.encounter(s,'silk')
  b.foe.hp=1;game.castNet(s,b,0);game.settle(s,b)
 }
 const old=structuredClone(s)
 assert.deepEqual(game.migrate(structuredClone(old)),old)
 const p=s.roster[7]
 p.xp=80;p.bond=2
 game.equip(p,s.study,[0,1,3])
 game.chooseWalker(s,7)
 const untouched=structuredClone(s.roster[1])
 assert.equal(reserve.editProfile(s,7,{nickname:'  なつ　 の  風  '}),true)
 assert.equal(reserve.editProfile(s,7,{favorite:true}),true)
 assert.deepEqual(s.roster[1],untouched)
 assert.equal(p.nickname,'なつ の 風')
 assert.equal(p.favorite,true)
 const shown=patch=>reserve.reserveView(s,{...reserve.initialReserve,...patch}).indices
 const before=JSON.stringify(s)
 assert.deepEqual(shown({favorites:true,root:'silk',element:game.species.silk[1]}),[7])
 assert.deepEqual(shown({favorites:true,root:'ember'}),[])
 assert.deepEqual(shown({order:'highest'}),[7,0,1,2,3,4,5,6])
 assert.deepEqual(shown({order:'lowest'}),[1,2,3,4,5,6,0,7])
 assert.equal(JSON.stringify(s),before)
 assert.ok(reserve.movePartner(s,7,'lead'))
 assert.deepEqual(s.squad,[7,0,1,2,3,4])
 assert.deepEqual(shown({}),[7,0,1,2,3,4,5,6])
 assert.deepEqual(shown({order:'registered'}),[0,1,2,3,4,5,6,7])
 assert.ok(reserve.movePartner(s,7,'reserve'))
 assert.ok(reserve.movePartner(s,7,'lead'))
 assert.equal(s.roster[s.squad[0]],p)
 assert.deepEqual(game.slots(p),[0,1,3])
 assert.equal(s.walk,7)
 stageEvolution(p);game.evolve(p,s)
 assert.equal(p.id,'wing')
 assert.deepEqual(shown({favorites:true,root:'silk'}),[7])
 assert.deepEqual(s.roster[1],untouched)
 const restored=game.migrate(JSON.parse(JSON.stringify(s)))
 assert.equal(restored.roster[7].nickname,'なつ の 風')
 assert.equal(restored.roster[7].favorite,true)
 assert.equal(restored.walk,7)
 assert.deepEqual(restored,s)
})
test('reserve: safe normalized nicknames, optional fields, no removal or invalid selection',()=>{
 const s=game.start('leaf')
 const before=structuredClone(s)
 const p=s.roster[0]
 assert.equal(reserve.movePartner(s,0,'reserve'),false)
 for(const i of [-1,0.2,1,NaN,Infinity]){
  assert.equal(reserve.movePartner(s,i,'lead'),false)
  assert.equal(reserve.editProfile(s,i,{favorite:true}),false)
 }
 assert.deepEqual(s,before)
 assert.equal(game.normalizeNickname('　か\u3099\t くろ\u202e\u200b　'),'が くろ')
 for(const raw of ['か\u200b\u3099','コ\u202e\u3099','か\u0001\u3099']){
  reserve.editProfile(s,0,{nickname:raw})
  assert.equal(game.normalizeNickname(p.nickname),p.nickname)
  assert.equal(game.valid(s),true)
 }
 assert.equal(game.normalizeNickname('🐛'.repeat(13)),'🐛'.repeat(12))
 reserve.editProfile(s,0,{nickname:'<b>あ</b>'})
 assert.equal(p.nickname,'<b>あ</b>')
 reserve.editProfile(s,0,{favorite:true})
 reserve.editProfile(s,0,{nickname:' \n　'})
 reserve.editProfile(s,0,{favorite:false})
 assert.deepEqual(s,before)
 for(const bad of [{nickname:' '},{nickname:10},{nickname:'x'.repeat(13)},{nickname:'\u202e'},{favorite:'true'},{favorite:1}]){
  assert.throws(()=>game.migrate({...s,roster:[{...p,...bad}]}))
 }
 // Branch evolutions have one biological family, not three distinct move sets.
 for(const id of ['crab','pincer','bulwark']){
  const figure={...s,roster:[game.friend(id)],seen:[id]}
  const result=reserve.reserveView(figure,{...reserve.initialReserve,root:'crab'})
  assert.deepEqual(result.indices,[0])
  assert.equal(result.families[0].label,game.name(id))
 }
})

function riverSave(){
 const s=game.start('aqua')
 for(const id of ['leaf','silk','glint','spore','ripple','reed'])game.observe(s,id,true)
 s.dew=true;s.region='water';s.wins=['member','captain']
 ;[s.x,s.y]=game.gatePoint
 return s
}
test('River: additions at the same gate, reversible exploration, one paired note outside field/rival counts',()=>{
 assert.deepEqual(game.gatePoint,[7,5])
 assert.equal(game.wildlife.length,20)
 assert.deepEqual(game.ids.slice(0,52),'ember leaf aqua silk blaze grove tide wing glint lantern spore cap ripple chime reed crane geode basalt mole miner spark volt coil dynamo spring geyser cinder caldera fluff drift floe berg wisp bloom veil eclipse scale shell fang wyrm chalk golem oak crab pincer bulwark schoolwyrm stray crow hornet goldfish gremlin'.split(' '))
 assert.deepEqual(game.ids.slice(52,56),['caddis','weaver','rootlet','reedveil'])
 const s=riverSave()
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 assert.equal(game.visitRiver(s),false)
 assert.ok(game.routeWater(s,'slow','fast'))
 const baseline=structuredClone(s)
 assert.equal(guide.guideRows(s,'イシツヅリ').length,0)
 assert.equal(guide.guideRows(s,'#53')[0].id,null)
 for(const patch of [{region:'forest'},{x:5},{gates:false}]){
  const away={...structuredClone(s),...patch},before=structuredClone(away)
  assert.equal(game.visitRiver(away),false)
  for(const id of game.riverPair){
   const b=game.encounter(away,id)
   assert.equal(game.captureRate(away,b),0)
   game.castNet(away,b,0);assert.equal(b.outcome,null)
   b.outcome='caught';game.settle(away,b)
  }
  assert.deepEqual(away,before)
 }
 assert.ok(game.visitRiver(s))
 assert.deepEqual(guide.guideRows(s,'','seen','water').map(r=>r.number),[13,15,53,55])
 assert.equal(guide.guideRows(s,'#54')[0].id,null)
 assert.equal(game.noteRiver(s,'nest'),false)
 assert.ok(game.noteRiver(s,'roots'))
 const saved=game.migrate(JSON.parse(JSON.stringify(s)))
 assert.equal(saved.river,1)
 assert.equal(game.noteRiver(saved,'roots'),false)
 assert.equal(game.noteRiver({...saved,x:0},'nest'),false)
 assert.ok(game.noteRiver(saved,'nest'))
 assert.equal(game.noteRiver(saved,'nest'),false)
 assert.equal(game.noteRiver(saved,'roots'),false)
 assert.deepEqual(guide.guideRows(saved,'','observed','water').map(r=>r.number),[13,15,53,55])
 assert.deepEqual(saved,{...baseline,river:2,seen:[...baseline.seen,'caddis','rootlet']})
 for(const invalid of [{river:3},{river:true},{gates:false},{seen:baseline.seen},{seen:[...saved.seen,'weaver']}]){
  assert.throws(()=>game.migrate({...saved,...invalid}))
 }
 game.travel(saved,'forest')
 assert.deepEqual(game.migrate(structuredClone(saved)),saved)
})
test('River: optional study never gates capture, retained slots, reserve identity or evolution',()=>{
 const s=riverSave()
 assert.ok(game.routeWater(s,'slow','fast'))
 assert.ok(game.canDuel(s,'waterMember'))
 assert.ok(game.visitRiver(s))
 for(const id of game.riverPair){
  const evolved=game.nextForm(id)
  const blocked=game.encounter(s,evolved)
  assert.equal(game.captureRate(s,blocked),0)
  game.castNet(s,blocked,0);assert.equal(blocked.outcome,null)
  const b=game.encounter(s,id)
  game.castNet(s,b,0);game.settle(s,b)
  const p=s.roster.at(-1)
  assert.equal(p.id,id);assert.equal(game.moves(p).length,4)
  Object.assign(p,{xp:10,bond:2,nickname:'みずべ',favorite:true})
  assert.equal(game.moves(p).length,5)
  assert.ok(game.equip(p,0,[0,3,4]))
  assert.equal(game.canEvolve(p),false)
  p.xp=20;stageEvolution(p);game.evolve(p,s)
  assert.equal(p.id,evolved);assert.equal(game.moves(p).length,6)
  assert.equal(p.nickname,'みずべ');assert.equal(p.favorite,true)
  assert.deepEqual(game.slots(p),[0,3,4])
  assert.equal(guide.family(evolved).root,id)
  assert.deepEqual(guide.guideFile(s,evolved).members,[s.roster.length-1])
  assert.equal(s.river,undefined)
  assert.deepEqual(game.migrate(JSON.parse(JSON.stringify(s))),s)
 }
 assert.ok(game.canDuel(s,'waterMember'))
 assert.deepEqual(s.observed,riverSave().observed)
})
test('River: bounded guard converts before counter; seeds heal, weaken or shield once, preview equals play',()=>{
 for(const id of ['caddis','weaver','rootlet','reedveil'])for(const guard of [0,2,6,9,20])for(const seeds of [0,1,2,3]){
  const s=game.start(id)
  s.roster[0].nature=0
  for(let n=0;n<game.formMoves(id).length;n++){
   const b=game.encounter(s,'basalt'),a=game.ally(b)
   Object.assign(a,{guard,seeds,hp:a.max-12,hand:[n],burn:1})
   b.foe.counter=8
   const before=structuredClone(b),hit=game.preview(s,b,0)
   assert.deepEqual(b,before)
   const bug=id==='caddis'||id==='weaver'
   const spent=bug&&(n===3||n===5)?Math.min(6,guard):0
   const used=!bug&&n>=3?seeds:0
   assert.equal(hit.guardSpent,spent)
   if(spent)assert.equal(hit.raw,(n===3?5:11)+spent+1)
   assert.equal(hit.fruit,used)
   assert.equal(hit.counter,hit.raw?Math.max(0,8-(guard-spent)):0)
   if(!bug&&n===3)assert.equal(hit.heal,3*seeds)
   if(!bug&&n===4)assert.equal(hit.weak,1+seeds)
   if(!bug&&n===5)assert.equal(hit.block,5+3*seeds)
   game.playCard(s,b,0)
   assert.equal(a.guard,Math.max(0,guard-spent-(hit.raw?8:0))+hit.block)
   assert.equal(a.seeds,seeds+hit.seed-used)
   assert.equal(a.hp,before.allies[0].hp-hit.counter+hit.heal)
   assert.equal(b.foe.weak,hit.weak)
   assert.equal(before.foe.hp-b.foe.hp,hit.loss)
   assert.equal(b.actualDeltas.guardSpent,spent)
   if(!bug&&n===5)assert.equal(a.burn,0)
   if(bug&&n===5)assert.equal(a.mirage,1)
  }
 }
})
test('River: enemy intent accounts for start-of-turn guard reset and seed use',()=>{
 for(const id of ['caddis','weaver','rootlet','reedveil'])for(const seeds of [0,1,2,3]){
  const s=game.start('leaf')
  for(let n=0;n<game.formMoves(id).length;n++){
   const b=game.encounter(s,id),a=game.ally(b),hp=a.hp
   Object.assign(b.foe,{hand:[n],guard:12,seeds,hp:b.foe.max-10})
   const before=structuredClone(b),hit=game.enemyPreview(s,b)
   assert.deepEqual(b,before);assert.equal(hit.guardSpent,0)
   game.endTurn(s,b)
   assert.equal(hp-a.hp,hit.loss)
   assert.equal(b.foe.hp,before.foe.hp+hit.heal)
   assert.equal(b.foe.seeds,seeds+hit.seed-hit.fruit)
   assert.equal(a.weak,Math.max(0,hit.weak-1))
  }
 }
})

test('River lab: real guard, HP cap and order with fixed initial cards and two different timestamps',()=>{
 assert.equal(lab.problem('guard').guard,7)
 assert.equal(lab.problem('guard').energy,2)
 assert.deepEqual(lab.problem('guard').choices,[0,1,6])
 assert.deepEqual(lab.evaluate('guard',1),{task:'guard',answer:1,before:7,spent:6,left:1,damage:15,correct:true})
 assert.deepEqual(lab.evaluate('heal',5),{task:'heal',answer:5,before:37,used:2,hp:42,healed:5,correct:true})
 assert.equal(lab.problem('order').incomingDamage,7)
 assert.deepEqual(lab.evaluate('order',1),{task:'order',answer:1,weak:4,loss:0,seeds:0,guard:6,remaining:3,raw:5,correct:true})
 assert.deepEqual(lab.evaluate('order',4),{task:'order',answer:4,weak:3,loss:0,seeds:1,guard:6,remaining:2,raw:5,correct:false})
 for(const task of lab.experiments){
  const q=lab.problem(task)
  assert.equal(q.level,2)
  assert.equal(Object.hasOwn(q,'correct'),false)
  assert.equal(q.choices.filter(n=>lab.evaluate(task,n).correct).length,1)
  assert.deepEqual(lab.problem(task),q)
  assert.equal(lab.evaluate(task,999),undefined)
 }
})
test('River lab: no encounter, ownership, growth, money, study, or optional observation needed to record',()=>{
 const s=riverSave()
 assert.equal(lab.labOpen(s),false)
 assert.ok(game.routeWater(s,'slow','fast'))
 assert.equal(lab.labOpen(s),false)
 assert.equal(lab.recordTrial(s,'guard',1),false)
 assert.ok(game.visitRiver(s))
 assert.ok(lab.labOpen(s))
 const before=structuredClone(s)
 assert.deepEqual(game.migrate(structuredClone(s)),s)
 assert.equal(lab.recordTrial({...s,x:1},'guard',1),false)
 for(const [task,answer] of [['guard',6],['heal',6],['order',4],['order','1'],['evil',1]]){
  assert.equal(lab.recordTrial(s,task,answer),false)
 }
 assert.deepEqual(s,before)
 for(const [task,answer,mask] of [['order',1,4],['guard',1,5],['heal',5,7]]){
  assert.ok(lab.recordTrial(s,task,answer))
  assert.ok(lab.completed(s,task))
  assert.equal(lab.recordTrial(s,task,answer),false)
  assert.deepEqual(s,{...before,riverTrials:mask})
  assert.deepEqual(game.migrate(JSON.parse(JSON.stringify(s))),s)
 }
 for(const riverTrials of [0,8,2.5,true,'3',null])assert.equal(game.valid({...s,riverTrials}),false)
 assert.equal(game.valid({...s,seen:s.seen.filter(id=>id!=='rootlet')}),false)
 game.travel(s,'forest')
 assert.equal(lab.labOpen(s),false)
 assert.ok(game.valid(s))
 game.travel(s,'water');[s.x,s.y]=game.gatePoint
 assert.ok(lab.labOpen(s))
 assert.ok(lab.experiments.every(k=>lab.completed(s,k)))
})

function silkTrip(){
 const s=game.start('ember')
 game.observe(s,'silk',true)
 game.observe(s,'leaf',true)
 Object.assign(s,{dew:true,region:'forest',x:5,y:4,wins:['member','captain']})
 assert.equal(canopy.trailOpen(s),false)
 for(let i=0;i<7;i++){
  const b=game.encounter(s,'silk')
  game.castNet(s,b,0)
  game.settle(s,b)
  s.roster[i+1].nickname='コト'
 }
 assert.ok(game.valid(s))
 return s
}

test('Dew-silk: a specific reserve partner bridges both gaps; the journal never moves the expedition',()=>{
 const s=silkTrip()
 const before=structuredClone(s)
 assert.ok(canopy.trailOpen(s))
 assert.ok(!canopy.startTrail(s,0))
 assert.ok(!canopy.startTrail(s,8))
 assert.ok(!canopy.startTrail({...s,region:'school'},7))
 assert.ok(!s.squad.includes(7))
 assert.ok(canopy.startTrail(s,7))
 assert.ok(!canopy.startTrail(s,6))
 function step(cmd,cell,bridges){
  assert.ok(canopy.moveTrail(s,cmd))
  assert.deepEqual(s,{...before,silkTrail:{index:7,cell,bridges,done:cmd==='inspect'}})
  assert.deepEqual(game.migrate(JSON.parse(JSON.stringify(s))),s)
 }
 assert.ok(!canopy.moveTrail(s,'spin'))
 assert.ok(!canopy.moveTrail(s,'inspect'))
 step('right',29,0);step('up',22,0)
 assert.ok(!canopy.moveTrail(s,'right'))
 step('spin',22,1)
 assert.ok(!canopy.moveTrail(s,'spin'))
 step('right',23,1);step('right',24,1);step('up',17,1);step('right',18,1)
 assert.ok(!canopy.moveTrail(s,'right'))
 step('spin',18,2)
 step('right',19,2);step('right',20,2);step('up',13,2);step('up',6,2)
 assert.ok(!canopy.moveTrail(s,'right')) // cannot wrap to the next row
 step('inspect',6,2)
 assert.ok(!canopy.moveTrail(s,'inspect'))
 for(const d of ['down','down','left','left','left','down','left','left','down','left'])assert.ok(canopy.moveTrail(s,d))
 assert.deepEqual(s.silkTrail,{index:7,cell:28,bridges:2,done:true})
})

test('Dew-silk: recover bad steps, retain old journals, follow partner identity through evolution and travel',()=>{
 const old=silkTrip()
 assert.deepEqual(game.migrate(old),old)
 const s=structuredClone(old)
 canopy.startTrail(s,7)
 const r=s.silkTrail
 for(const cell of [null,1.5,-1,35,6,23,19,18,20,30,'28']){
  const broken={...old,silkTrail:{...r,cell}}
  assert.equal(game.valid(broken),false)
  assert.deepEqual(game.migrate(broken),s)
  assert.equal(broken.silkTrail.cell,cell)
 }
 for(const patch of [{index:0},{index:8},{bridges:3},{done:true},{done:1}]){
  assert.deepEqual(game.migrate({...old,silkTrail:{...r,...patch}}),old)
 }
 assert.throws(()=>game.migrate({...s,squad:[],silkTrail:{...r,cell:99}}))
 assert.ok(reserve.movePartner(s,7,'lead'))
 assert.ok(reserve.editProfile(s,7,{nickname:'モモ'}))
 const p=s.roster[7]
 p.xp=20;p.bond=2;stageEvolution(p);game.evolve(p,s)
 assert.ok(reserve.movePartner(s,7,'reserve'))
 game.travel(s,'school')
 assert.equal(canopy.moveTrail(s,'right'),false)
 game.travel(s,'forest')
 const loaded=game.migrate(structuredClone(s))
 assert.equal(loaded.roster[loaded.silkTrail.index].nickname,'モモ')
 assert.equal(loaded.roster[loaded.silkTrail.index].id,'wing')
 assert.ok(canopy.moveTrail(loaded,'right'))
})

function redPenSave(){
 const s=riverSave()
 Object.assign(s,{x:8,y:4,region:'forest'})
 assert.ok(game.rest(s,'night','fog'))
 assert.ok(game.noteDiel(s,'lantern',1,0))
 for(const [i,choice] of ['big-small-big','off','wait','right','left','left'].entries())assert.ok(game.noteEcho(s,i,choice))
 game.travel(s,'water')
 ;[s.x,s.y]=game.gatePoint
 assert.ok(game.routeWater(s,'slow','fast'))
 assert.ok(game.visitRiver(s))
 assert.ok(game.noteRiver(s,'roots'));assert.ok(game.noteRiver(s,'nest'))
 for(const id of game.labIds){
  assert.ok(game.logMotion(s,id,game.longest(id)))
  assert.ok(game.fileMotion(s,id,id==='hornet'?'stay':'glide'))
 }
 assert.ok(game.valid(s))
 return s
}

test('Red pencil: four completed sources, two supported drafts each, one shared simulation page',()=>{
 const old=redPenSave()
 const keys=['forest','river','hornet','goldfish']
 assert.deepEqual(reports.topics(old),keys)
 assert.deepEqual(game.migrate(old),old)
 for(const key of keys){
  let matches=0
  for(const f of ['a','b','wish'])for(const i of ['a','b','all']){
   const s=structuredClone(old)
   const reason=reports.judge(s,key,f,i)
   assert.equal(reason,f==='wish'?'wish':i==='all'?'all':f===i?'fits':f+i)
   assert.equal(reports.publish(s,key,f,i),reason==='fits')
   if(reason==='fits'){
    matches++
    assert.equal(reports.published(s,key),f)
    assert.deepEqual(game.migrate(JSON.parse(JSON.stringify(s))),s)
    assert.ok(!reports.publish(s,key,f,i))
    delete s.redPen
   }
   assert.deepEqual(s,old)
  }
  assert.equal(matches,2)
 }
 const s=structuredClone(old)
 for(const k of keys)assert.ok(reports.publish(s,k,'a','a'))
 assert.deepEqual(s,{...old,redPen:{forest:'signal',river:'stones',motion:'fin'}})
 assert.ok(!reports.publish(s,'hornet','a','b'))
 assert.equal(s.redPen.motion,'fin')
 assert.ok(reports.publish(s,'hornet','b','b'))
 assert.deepEqual(s,{...old,redPen:{forest:'signal',river:'stones',motion:'wingSpeed'}})
 assert.ok(reports.publish(s,'forest','b','b'))
 assert.ok(!reports.publish(s,'forest','wish','b'))
 assert.equal(s.redPen.forest,'shade')
})

test('Red pencil: never reveal pending work; discard only invalid or stale pages on load',()=>{
 const fresh=game.start('ember')
 assert.ok(game.logMotion(fresh,'goldfish',game.longest('goldfish')))
 assert.deepEqual(reports.topics(fresh),[])
 for(const k of ['hornet','goldfish','river','forest','toString'])assert.ok(!reports.publish(fresh,k,'a','a'))
 const s=redPenSave()
 for(const bad of [null,true,'a',1,{},[],{motion:'shade'},{forest:'a'},{motion:'unknown'},{unknown:'fin'}]){
  const record={...s,redPen:bad}
  assert.equal(game.valid(record),false)
  assert.deepEqual(game.migrate(record),s)
 }
 const incomplete={...s,river:1,echo:5}
 assert.ok(game.valid(incomplete))
 assert.deepEqual(reports.topics(incomplete),['hornet','goldfish'])
 assert.deepEqual(game.migrate({...incomplete,redPen:{river:'stones',forest:'signal',motion:'swimSpeed'}}),
  {...incomplete,redPen:{motion:'swimSpeed'}})
 assert.deepEqual(game.migrate({...s,redPen:{forest:'shade',river:'unknown',motion:'hover'}}),
  {...s,redPen:{forest:'shade',motion:'hover'}})
 assert.throws(()=>game.migrate({...s,squad:[],redPen:{forest:'unknown'}}))
})

function senseSave(){
 const s=game.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil'])game.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,region:'city',x:7,y:5,
  wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain']})
 assert.ok(game.valid(s))
 return s
}

test('Two senses: optional controls do not change the 20 field marks, circuit, certificates or thresholds',()=>{
 assert.deepEqual(game.ids.slice(56,60),['twinfin','layerbee','pendhorn','tiltguard'])
 assert.equal(game.wildlife.length,20)
 assert.deepEqual(game.circuitPoint,[7,5])
 const s=senseSave()
 assert.equal(game.visitSensors(s),false)
 assert.equal(game.noteSensors(s,0),false)
 assert.ok(game.connectCircuit(s,[1,1,0,1,0,0,0,0,0]))
 assert.equal(game.noteSensors(s,0),false)
 const base=structuredClone(s)
 assert.deepEqual(game.migrate(base),base)
 for(const id of game.ids.slice(56,60)){
  assert.equal(guide.guideFile(s,id),undefined)
  assert.equal(guide.guideRows(s,game.name(id)).length,0)
 }
 for(const patch of [{region:'forest'},{x:5},{circuit:undefined}]){
  const away={...structuredClone(s),...patch},before=structuredClone(away)
  assert.equal(game.visitSensors(away),false)
  for(const id of game.sensorPair){
   const b=game.encounter(away,id)
   assert.equal(game.captureRate(away,b),0);game.castNet(away,b,0)
   assert.equal(b.outcome,null);b.outcome='caught';game.settle(away,b)
  }
  assert.deepEqual(away,before)
 }
 assert.ok(game.visitSensors(s))
 const open={...base,seen:[...base.seen,...game.sensorPair]}
 assert.deepEqual(s,open)
 assert.ok(game.canDuel(s,'cityMember'))
 for(const v of [-1,4,256,false,null,1.5,'1',NaN])assert.equal(game.noteSensors(s,v),false)
 let mask=0
 for(const index of [0,3,2,1]){
  assert.equal(game.sensorIndex(!!(index&1),!!(index&2)),index)
  assert.equal(game.reacts('both',index),index===3)
  assert.equal(game.reacts('one',index),index===1||index===2)
  assert.ok(game.noteSensors(s,index))
  mask|=1<<index
  assert.equal(game.noteSensors(s,index),false)
  assert.deepEqual(game.migrate(structuredClone(s)),{...open,senses:mask})
  assert.deepEqual(guide.guideRows(s,'','observed','city').map(r=>r.id),mask===15?['spark','coil',...game.sensorPair]:['spark','coil'])
 }
 for(const senses of [0,-1,16,'15',null,true,1.5,{}]){
  assert.equal(game.valid({...s,senses}),false)
  assert.deepEqual(game.migrate({...s,senses}),open)
 }
 assert.deepEqual(game.migrate({...base,senses:15}),base)
 assert.throws(()=>game.migrate({...s,circuit:undefined}))
 assert.throws(()=>game.migrate({...s,seen:[...s.seen,'layerbee']}))
 assert.throws(()=>game.migrate({...s,senses:0,squad:[]}))
 game.travel(s,'mine');assert.equal(game.atSensors(s),false)
 assert.equal(game.migrate(s).senses,15)
})
test('Two senses: net and evolve before any experiment, preserve slots on return',()=>{
 const s=senseSave();s.circuit=true
 assert.ok(game.visitSensors(s))
 for(const id of game.sensorPair){
  const b=game.encounter(s,id)
  assert.ok(game.captureRate(s,b)>0);game.castNet(s,b,0);game.settle(s,b)
  const p=s.roster.at(-1)
  assert.equal(p.id,id);assert.equal(game.moves(p).length,4)
  p.xp=10;p.bond=2
  assert.equal(game.moves(p).length,5);assert.ok(game.equip(p,0,[1,3,4]))
  assert.equal(game.canEvolve(p),false)
  p.xp=20;stageEvolution(p);game.evolve(p,s)
  assert.equal(game.nextForm(id),p.id)
  assert.equal(game.moves(p).length,6);assert.deepEqual(game.slots(p),[1,3,4])
  assert.equal(game.captureRate(s,game.encounter(s,p.id)),0)
  assert.deepEqual(guide.guideFile(s,p.id).members,[s.roster.length-1])
  assert.equal(s.senses,undefined)
 }
 assert.deepEqual(game.migrate(structuredClone(s)),s)
})
test('Two senses: charge and guard read before the card; pulse never blocks retaliation or doubles damage',()=>{
 for(const id of game.ids.slice(56,60))for(const charge of [0,1,3])for(const guard of [0,2,10])for(const n of [0,1,2,3,4,5]){
  if(n===5&&game.nextForm(id))continue
  const s=game.start(id),p=s.roster[0]
  p.xp=10;p.nature=2
  const both=game.species[id][1]==='雷'
  const foe=both?'aqua':'leaf'
  const b=game.encounter(s,foe),a=game.ally(b)
  Object.assign(a,{charge,guard,hand:[n]});b.foe.counter=4
  const before=structuredClone(b),hit=game.preview(s,b,0)
  assert.deepEqual(b,before)
  const reaction=both?n>=3:n===2||n===3||n===5
  const mark=both?n===3||n===5:n===2
  const vib=guard>0||mark
  const bonus=reaction&&(both?charge>0&&vib:(charge>0)!==vib)?4:0
  const power=(both?[5,0,0,4,7,12]:[5,0,4,6,0,13])[n]
  const expected=power?Math.ceil((power+1+bonus)*(n===0?1:1.25)):0
  assert.equal(hit.raw,expected)
  assert.equal(hit.discharge,0);assert.equal(hit.generated,0)
  assert.deepEqual(hit.signal,reaction?{index:Number(charge>0)+2*Number(vib),spent:charge,bonus}:undefined)
  game.playCard(s,b,0)
  assert.deepEqual(b.actualDeltas.signal,hit.signal)
  assert.equal(a.charge,reaction?0:n===1?charge:Math.min(3,charge+1))
  assert.equal(a.hp,before.allies[0].hp-(power?Math.max(0,4-guard):0))
  assert.equal(a.guard,Math.max(0,guard-(power?4:0))+hit.block)
  assert.equal(b.foe.hp,before.foe.hp-hit.loss)
  assert.equal(a.discard.includes(n),n!==5)
 }
})
test('Two senses: enemy uses the same rules after guard resets, including pulse mark and charge loss',()=>{
 for(const id of game.sensorPair)for(const opening of [0,1]){
  const s=game.start('ember'),b=game.encounter(s,id)
  b.foe.hand=[opening,3]
  game.endTurn(s,b)
  const before=structuredClone(b),hit=game.enemyPreview(s,b)
  assert.deepEqual(b,before)
  const expected={index:(id==='twinfin'?2:0)+Number(opening===0),spent:Number(opening===0),bonus:opening===0?4:0}
  assert.deepEqual(hit.signal,expected)
  const hp=game.ally(b).hp
  game.endTurn(s,b)
  assert.deepEqual(b.actualDeltas.signal,expected)
  assert.equal(b.foe.charge,0);assert.equal(hp-game.ally(b).hp,hit.loss)
 }
})

function snowDeskSave(){
 const s=game.start('leaf')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe'])game.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,region:'snow',x:7,y:3,
  wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain']})
 assert.ok(game.valid(s))
 return s
}

test('Snow delivery: one cave, two extra forms, three measured footprints and a separate equal-share record',()=>{
 assert.deepEqual(game.ids.slice(60,62),['sledbug','fanfoot'])
 assert.equal(game.wildlife.length,20)
 assert.deepEqual(game.icePoint,[7,3])
 const s=snowDeskSave()
 assert.equal(game.visitSnowDesk(s),false)
 assert.ok(game.finishSlide(s,[...'UURFRULUR']))
 const base=structuredClone(s)
 assert.deepEqual(game.migrate(structuredClone(s)),base)
 assert.equal(game.comparePads(s,[2,3,6]),false)
 assert.equal(guide.guideRows(s,'セオイムシ').length,0)
 assert.equal(guide.guideFile(s,'fanfoot'),undefined)
 for(const patch of [{region:'volcano'},{ice:undefined},{x:5}]){
  const away={...structuredClone(s),...patch},before=structuredClone(away)
  assert.equal(game.visitSnowDesk(away),false)
  const b=game.encounter(away,'sledbug')
  assert.equal(game.captureRate(away,b),0)
  game.castNet(away,b,0);assert.equal(b.outcome,null)
  b.outcome='caught';game.settle(away,b);assert.deepEqual(away,before)
 }
 assert.ok(game.visitSnowDesk(s))
 const seen={...base,seen:[...base.seen,'sledbug']}
 assert.ok(game.canDuel(s,'snowMember'))
 assert.equal(game.matchLoad(s,8,4),false)
 for(const invalid of [null,[],[2,3],[2,3,3],[2,3,'6'],[2,3,6,6],new Array(3)])assert.equal(game.comparePads(s,invalid),false)
 assert.deepEqual(s,seen)
 for(const [w,p,per,pose] of [[6,2,3,0],[6,3,2,1],[6,6,1,2],[8,2,4,0],[8,4,2,3],[3,3,1,1]]){
  assert.deepEqual(game.averageLoad(w,p),{weight:w,pads:p,per,pose})
 }
 for(const [w,p] of [[2,1],[0,0],[9,4],['8',4],[8,'4'],[6,4],[8,0]])assert.equal(game.averageLoad(w,p),undefined)
 assert.ok(game.comparePads(s,[6,2,3]))
 assert.equal(game.comparePads(s,[2,3,6]),false)
 for(const [w,p] of [[8,2],[3,3],[6,3],[4,2],[8,'4']])assert.equal(game.matchLoad(s,w,p),false)
 assert.deepEqual(game.migrate(structuredClone(s)),{...seen,snowLoad:1})
 assert.equal(guide.guideFile(s,'sledbug').checks.observed,false)
 assert.ok(game.matchLoad(s,8,4));assert.equal(game.matchLoad(s,8,4),false)
 assert.deepEqual(game.migrate(structuredClone(s)),{...seen,snowLoad:2})
 assert.deepEqual(guide.guideRows(s,'','observed','snow').map(r=>r.id),['fluff','floe','sledbug'])
 for(const snowLoad of [0,-1,3,2.5,'2',null,false,{}]){
  assert.equal(game.valid({...s,snowLoad}),false)
  assert.deepEqual(game.migrate({...s,snowLoad}),seen)
 }
 assert.deepEqual(game.migrate({...base,snowLoad:2}),base)
 assert.throws(()=>game.migrate({...s,ice:undefined}))
 assert.throws(()=>game.migrate({...s,seen:[...s.seen,'fanfoot']}))
 assert.throws(()=>game.migrate({...s,squad:[],snowLoad:5}))
 game.travel(s,'volcano');assert.equal(game.atSnowDesk(s),false)
 assert.equal(game.migrate(s).snowLoad,2)
})
test('Snow delivery: study does not gate the net, ordinary growth, decks or evolution',()=>{
 const s=snowDeskSave();s.ice=true
 assert.ok(game.visitSnowDesk(s))
 const b=game.encounter(s,'sledbug')
 assert.ok(game.captureRate(s,b)>0);game.castNet(s,b,0);game.settle(s,b)
 const p=s.roster.at(-1)
 assert.equal(p.id,'sledbug');assert.equal(game.moves(p).length,4)
 p.xp=10;p.bond=2
 assert.equal(game.moves(p).length,5);assert.ok(game.equip(p,0,[1,3,4]))
 assert.equal(game.canEvolve(p),false)
 p.xp=20;stageEvolution(p);game.evolve(p,s)
 assert.equal(p.id,'fanfoot')
 assert.equal(game.moves(p).length,6);assert.deepEqual(game.slots(p),[1,3,4])
 assert.equal(game.captureRate(s,game.encounter(s,p.id)),0)
 assert.equal('observed' in guide.guideFile(s,p.id).checks,false)
 assert.deepEqual(guide.guideFile(s,p.id).members,[s.roster.length-1])
 assert.equal(s.snowLoad,undefined)
 assert.deepEqual(game.migrate(structuredClone(s)),s)
})
test('Snow delivery: full groups of three spend before a counter; never add guard twice',()=>{
 for(const guard of [0,1,2,3,5,6,8,9,12])for(const n of [3,5])for(const counter of [0,5])for(const status of [false,true]){
  const s=game.start('fanfoot'),p=s.roster[0]
  p.xp=20;p.nature=1
  const b=game.encounter(s,'leaf'),a=game.ally(b)
  Object.assign(a,{guard,hand:[n],weak:+status,freeze:+status})
  Object.assign(b.foe,{hp:100,max:100,counter,mirage:+status,guard:1})
  const packed=n===3?1:0,extra=Math.min(2-packed,Math.floor(guard/3))
  const bonus=4*(packed+extra),remaining=guard-3*extra
  const before=structuredClone(b),hit=game.preview(s,b,0)
  assert.deepEqual(b,before)
  const full=Math.ceil(((n===3?3:10)+bonus+1)*1.25*(status?.65:1))
  assert.deepEqual(hit.cargo,{packed,extra,bonus,remaining})
  assert.equal(hit.guardSpent,extra*3);assert.equal(hit.raw,full-(status?Math.min(6,full):0))
  assert.equal(hit.loss,Math.max(0,hit.raw-1))
  const taken=hit.raw?counter:0
  assert.equal(hit.counter,Math.max(0,taken-remaining))
  game.playCard(s,b,0)
  assert.deepEqual(b.actualDeltas.cargo,hit.cargo);assert.equal(b.actualDeltas.guardSpent,hit.guardSpent)
  assert.equal(a.guard,Math.max(0,remaining-taken));assert.equal(a.hp,a.max-hit.counter)
  assert.equal(b.foe.hp,100-hit.loss);assert.equal(b.energy,3-(n===3?1:2)-Number(status))
  assert.equal(a.discard.includes(n),n===3)
 }
 const s=game.start('fanfoot');s.roster[0].nature=1;s.roster.push(game.friend('ember'));s.squad.push(1)
 const b=game.encounter(s,'aqua'),a=game.ally(b);a.hand=[1,3]
 game.playCard(s,b,0);assert.equal(a.guard,9)
 game.swap(b,1);assert.equal(a.guard,9);assert.equal(game.ally(b).guard,0)
 game.endTurn(s,b);game.swap(b,0)
 const hit=game.preview(s,b,0)
 assert.equal(hit.cargo.remaining,6);game.playCard(s,b,0);assert.equal(a.guard,6)
})
test('Snow delivery: the enemy loses guard at tick; one preloaded bundle still works',()=>{
 for(const state of ['ready','frost','cancel']){
  const s=game.start('ember'),b=game.encounter(s,'sledbug')
  b.foe.hand=[1,3]
  game.endTurn(s,b);assert.equal(b.foe.guard,8)
  if(state==='frost')b.foe.freeze=1
  if(state==='cancel'){b.foe.hp=1;b.foe.venom=1}
  const before=structuredClone(b),hit=game.enemyPreview(s,b)
  assert.deepEqual(b,before)
  assert.deepEqual(hit.cargo,{packed:1,extra:0,bonus:4,remaining:0})
  assert.equal(hit.cancelled,state==='cancel')
  assert.equal(hit.loss,state==='cancel'?0:state==='frost'?5:8)
  const hp=game.ally(b).hp
  game.endTurn(s,b)
  assert.equal(hp-game.ally(b).hp,hit.loss)
  if(state==='cancel')assert.equal(b.outcome,'victory')
  else assert.deepEqual(b.actualDeltas.cargo,hit.cargo)
 }
})

test('Partner practice: copies the registered reserve, not a same-name teammate; never settles',()=>{
 const s=game.start('ember')
 s.study=1
 for(let i=0;i<7;i++){
  const b=game.encounter(s,'silk')
  b.foe.hp=1;game.castNet(s,b,0);game.settle(s,b)
 }
 for(const i of [1,7])Object.assign(s.roster[i],{nickname:'わたげ',nature:2,bond:5,xp:i===1?10:90})
 s.roster[7].slots=[7,4,6]
 assert.ok(game.valid(s))
 const before=structuredClone(s)
 for(const i of [-1,0.5,8])assert.equal(desk.openBoard(s,i),undefined)
 const board=desk.openBoard(s,7)
 const {local,b}=board
 assert.deepEqual(local.squad,[7]);assert.equal(b.id,'silk')
 assert.notEqual(local.roster[7],s.roster[7]);assert.equal(game.ally(b).max,game.life(s.roster[7]))
 for(const unit of [game.ally(b),b.foe]){
  assert.deepEqual([...unit.pile,...unit.hand].sort(),game.deck(s.roster[7]).sort())
 }
 assert.equal(game.captureRate(local,b),0)
 game.castNet(local,b,0);assert.equal(b.outcome,null)
 b.outcome='victory'
 const copy=structuredClone(local)
 game.settle(local,b)
 assert.deepEqual(local,copy);assert.deepEqual(s,before)
})

test('Partner practice: repeated seeds, costs, forecasts and discard draws use one isolated stream per side',()=>{
 for(const id of game.ids){
  const s=game.start(id),p=s.roster[0]
  Object.assign(p,{xp:100,nature:1,bond:3,slots:[7,0,6]});s.study=1
  const ticket=structuredClone(s)
  for(const seed of [1,2,173]){
   const board=desk.openBoard(s,0,seed),before=structuredClone(board)
   assert.deepEqual(board,desk.openBoard(s,0,seed))
   const hand=game.ally(board.b).hand
   assert.ok(new Set(hand).size>1)
   if(seed===1){assert.deepEqual(hand.slice(0,2),[0,1]);assert.equal(board.b.foe.hand[0],0)}
   for(const at of [4,1,3,0,2]){
    const trial=desk.tryMove(board,at)
    const {local,b}=structuredClone(board)
    const expected=game.preview(local,b,at)
    game.playCard(local,b,at)
    assert.equal(trial.spent,board.b.energy-b.energy)
    assert.deepEqual(trial.forecast,expected)
    assert.equal(trial.move.damage,expected.loss)
    assert.deepEqual(trial.reply,game.enemyPreview(local,b))
    game.endTurn(local,b)
    assert.deepEqual(trial.b,b)
    assert.equal(trial.selfChange,game.ally(b).hp-game.ally(before.b).hp)
    assert.equal(trial.foeChange,b.foe.hp-before.b.foe.hp)
    assert.equal(trial.actual.damage,trial.reply.loss)
   }
   assert.deepEqual(desk.tryMove(board,0),desk.tryMove(board,0))
   assert.deepEqual(board,before)
  }
  assert.deepEqual(s,ticket)
 }
})

test('Partner practice: no invented reply on KO, status KO or mutual KO; reject invalid plays',()=>{
 const board=desk.openBoard(game.start('ember'),0)
 game.ally(board.b).hp=1
 board.b.foe.hp=1
 for(const index of [-1,.2,5])assert.equal(desk.tryMove(board,index),undefined)
 board.b.energy=0;assert.equal(desk.tryMove(board,0),undefined)
 board.b.energy=3
 assert.equal(desk.tryMove(board,0).actual,undefined)
 board.b.foe.counter=1
 const draw=desk.tryMove(board,0)
 assert.ok(draw.draw);assert.equal(draw.actual,undefined)
 board.b.foe.counter=0;board.b.foe.guard=100;board.b.foe.venom=2
 const tick=desk.tryMove(board,1)
 assert.ok(tick.reply.cancelled);assert.equal(tick.actual,undefined)
 assert.equal(tick.selfChange,0);assert.equal(tick.foeChange,-1)
})

test('Guide: Guren flight evidence reveals only the observed base form',()=>{
 const s=game.start('leaf')
 assert.deepEqual(game.ids.slice(62,64),['conelet','skycone'])
 assert.deepEqual(guide.guideRows(s,'','all','volcano'),[])
 assert.deepEqual(guide.guideRows(s,'ハネボックリ'),[])
 assert.equal(guide.guideFile(s,'conelet'),undefined)
 s.seen.push('conelet')
 assert.deepEqual(guide.guideRows(s,'','observed','volcano').map(row=>row.id),['conelet'])
 const f=guide.guideFile(s,'conelet')
 assert.equal(f.entry.number,63)
 assert.equal(f.checks.observed,true)
 assert.equal(f.checks.caught,false)
 assert.deepEqual(f.forms.map(row=>row.id),['conelet',null])
 assert.deepEqual(guide.guideRows(s,'ソラカサマツ'),[])
 assert.equal(guide.guideFile(s,'skycone'),undefined)
 s.seen.push('skycone')
 s.caught.push('conelet','skycone')
 assert.equal(guide.guideFile(s,'skycone').entry.number,64)
 assert.deepEqual(guide.guideRows(s,'','observed','volcano').map(row=>row.id),['conelet'])
})

test('Guide: mine echo study hides the evolved form and does not turn it into a field note',()=>{
 const s=game.start('leaf')
 assert.deepEqual(game.ids.slice(64,66),['earbat','sonarwing'])
 assert.deepEqual(guide.guideRows(s,'','all','mine'),[])
 assert.deepEqual(guide.guideRows(s,'イシミミ'),[])
 assert.equal(guide.guideFile(s,'earbat'),undefined)
 s.seen.push('earbat')
 const file=guide.guideFile(s,'earbat')
 assert.equal(file.entry.number,65)
 assert.equal(file.checks.observed,true)
 assert.equal(file.checks.caught,false)
 assert.deepEqual(file.forms.map(row=>row.id),['earbat',null])
 assert.deepEqual(guide.guideRows(s,'ヒビキコウ'),[])
 assert.equal(guide.guideFile(s,'sonarwing'),undefined)
 s.seen.push('sonarwing')
 s.caught.push('earbat','sonarwing')
 assert.equal(guide.guideFile(s,'sonarwing').entry.number,66)
 assert.deepEqual(guide.guideRows(s,'','observed','mine').map(row=>row.id),['earbat'])
})
