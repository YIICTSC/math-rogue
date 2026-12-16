import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=n=>server.ssrLoadModule('/src/mini-games/gakuro-monsters/'+n)
const bio=await load('biology.ts')
const guide=await load('guide.ts'),online=await load('onlineBattleEngine.ts')
const {movePartner}=await load('reserve.ts')
const {growthGoal,default:Goal}=await load('EvolutionGoal.tsx')
const ja=j=>j,en=(_,e)=>e
const render=(s,index,t)=>renderToStaticMarkup(React.createElement(Goal,{s,index,t}))

test('actual first net: active partner gets XP, new recruit starts at zero and can lead',()=>{
 const s=bio.start('ember'),battle=bio.encounter(s,'silk')
 battle.foe.hp=1
 bio.castNet(s,battle,0)
 assert.equal(battle.outcome,'caught')
 bio.settle(s,battle)
 assert.ok(bio.valid(s))
 assert.equal(s.roster[1].id,'silk')
 assert.equal(growthGoal(s,0).xpLeft,60)
 assert.equal(growthGoal(s,0).bondLeft,1)
 assert.equal(growthGoal(s,1).xpLeft,70)
 assert.equal(growthGoal(s,1).bondLeft,2)
 assert.match(render(s,1,ja),/先頭にする/)
 assert.match(render(s,1,en),/Choose Lead/)
 assert.ok(movePartner(s,1,'lead'))
 bio.learn(s)
 assert.equal(growthGoal(s,1).xpLeft,67)
 assert.equal(growthGoal(s,0).xpLeft,60)
 assert.ok(bio.valid(s))
})

test('all forms, threshold edges, no reveals, no side effects',()=>{
 for(const id of bio.ids){
  const s=bio.start(id),p=s.roster[0]
  if(id==='crab'){
   for(const t of [ja,en])assert.doesNotMatch(render(s,0,t),/Lv\.|XP|♥|ツキバサミ|カサダテガニ/)
   assert.match(render(s,0,ja),/干潟/)
   assert.match(render(s,0,en),/tide stone/)
  }else if(!bio.nextForm(id)){
   assert.equal(render(s,0,en),'')
  }else{
   for(const xp of [0,9,10,19,20,190])for(const bond of [0,1,2,3]){
    Object.assign(p,{xp,bond})
    const before=structuredClone(s),g=growthGoal(s,0)
    assert.equal(g.ready,bio.canEvolve(p))
    assert.equal(g.xpLeft,Math.max(0,(bio.evolutionRequirements(id).level-1)*10-xp))
    assert.equal(g.bondLeft,Math.max(0,bio.evolutionRequirements(id).bond-bond))
    assert.equal(g.targetLevel,bio.evolutionRequirements(id).level)
    for(const t of [ja,en]){
     const html=render(s,0,t)
     assert.equal(html.includes(bio.name(bio.nextForm(id))),false)
     assert.equal(html.includes('data-evolution-goal="ready"'),g.ready)
     assert.equal(html.match(/<progress /g).length,g.wins?3:2)
    }
    assert.deepEqual(s,before)
   }
  }
 }
})

test('same species reserve is not the ready leader, including a full squad',()=>{
 const s=bio.start('leaf')
 s.roster[0].xp=70;s.roster[0].bond=2;s.roster[0].battleWins=6
 for(let i=1;i<=6;i++)s.roster.push(bio.friend('leaf'))
 s.squad=[0,1,2,3,4,5]
 assert.ok(bio.valid(s))
 assert.match(render(s,0,en),/Ready!/)
 assert.match(render(s,6,en),/Replace #6/)
 assert.equal(growthGoal(s,6).slot,-1)
 assert.equal(growthGoal(s,7),undefined)
 assert.ok(movePartner(s,6,'lead'))
 bio.learn(s)
 assert.equal(growthGoal(s,6).xpLeft,67)
 assert.equal(growthGoal(s,0).ready,true)
 bio.evolve(s.roster[0],s)
 assert.equal(growthGoal(s,0).targetLevel,12)
 assert.deepEqual(bio.migrate(JSON.parse(JSON.stringify(s))),s)
})

test('compact result shows deficits without action paragraphs and completed gauges cap at the goal',()=>{
 const s=bio.start('ember')
 const compact=t=>renderToStaticMarkup(React.createElement(Goal,{s,index:0,t,compact:true}))
 assert.match(compact(ja),/あと 70 XP · 絆 あと ♥2/)
 assert.match(compact(en),/70 XP left · Bond 2 left/)
 assert.doesNotMatch(compact(en),/Study|Pet|progress/)
 Object.assign(s.roster[0],{xp:120,bond:1,battleWins:6})
 assert.match(compact(en),/XP ✓ · Bond 1 left/)
 s.roster[0].bond=8
 assert.match(compact(en),/Ready to evolve!/)
 assert.match(render(s,0,en),/XP 70 \/ 70/)
 assert.match(render(s,0,en),/♥ 2 \/ 2/)
 assert.doesNotMatch(render(s,0,en),/120 \/ 70|8 \/ 2/)
 assert.equal(s.roster[0].xp,120)
 assert.equal(s.roster[0].bond,8)
})

test('ordinary training needs seven wild wins, and six with perfect quizzes',()=>{
 for(const bonus of [false,true]){
  const s=bio.start('ember'),p=s.roster[0];p.bond=2
  const caught=bio.encounter(s,'silk');caught.foe.hp=1;bio.castNet(s,caught,0);bio.settle(s,caught)
  assert.equal(bio.trainingWins(p),0);assert.equal(bio.trainingWins(s.roster[1]),0)
  p.xp=0
  const n=bonus?6:7
  for(let i=1;i<=n;i++){
   const b=bio.encounter(s,'silk');b.foe.hp=0;b.outcome='victory';bio.settle(s,b)
   if(bonus)p.xp+=2
   assert.equal(bio.trainingWins(p),i)
   if(i===1)assert.ok(bio.learnedBattleTechniques(p).has(4))
   if(i===4){
    assert.ok(bio.knowsTrainingTechnique(p));assert.ok(bio.deck(p).includes(bio.trainingTechnique))
    const practice=bio.encounter(s,'silk'),hand=practice.allies[0].hand
    hand.splice(0,hand.length,bio.trainingTechnique)
    const before=practice.foe.hp
    bio.playCard(s,practice,0)
    assert.ok(practice.foe.hp<before,'the earned technique is playable and does damage')
   }
   assert.equal(bio.canEvolve(p),i===n)
  }
  assert.equal(bio.trainingWins(s.roster[1]),0)
  bio.evolve(p,s);assert.equal(p.id,'blaze')
  assert.deepEqual(bio.migrate(JSON.parse(JSON.stringify(s))),s)
 }
})
test('legacy friends retain their saves and evolution progress is capped',()=>{
 const s=bio.start('ember'),p=s.roster[0];delete p.battleWins;p.xp=180;p.bond=20
 assert.equal(bio.trainingWins(p),3)
 assert.equal(bio.canEvolve(p),false)
 assert.ok(bio.valid(s))
 assert.deepEqual(bio.migrate(JSON.parse(JSON.stringify(s))),s)
})

test('all three starters keep old numbers and grow through four forms without losing their saved deck',()=>{
 const lines=[['ember','blaze','homuragale','suncrest'],['leaf','grove','morikozue','midorioh'],['aqua','tide','shiosuberi','uminagi']]
 const {family,guideFile,guideRows,guideDeck}=guide
 assert.deepEqual(bio.starters,lines.map(line=>line[0]))
 assert.deepEqual(bio.ids.slice(205,211),lines.flatMap(line=>line.slice(2)))
 assert.deepEqual(bio.ids.slice(0,7),['ember','leaf','aqua','silk','blaze','grove','tide'])
 for(const line of lines){
  const s=bio.start(line[0]),p=s.roster[0]
  assert.deepEqual(family(line[3]).forms,line)
  assert.equal(guideFile(s,line[0]).forms[3].name,'???')
  assert.equal(guideRows(s,'#'+(bio.ids.indexOf(line[3])+1))[0].name,'???')
  const signatures=new Set()
  for(const [i,[level,wins,bond]] of [[8,6,2],[12,9,3],[16,14,4]].entries()){
   assert.deepEqual(bio.evolutionRequirements(p.id),{level,wins,bond})
   Object.assign(p,{xp:(level-1)*10,battleWins:wins-1,bond,nickname:'相棒',favorite:true,slots:[4,0,1]})
   bio.evolve(p,s);assert.equal(p.id,line[i]);assert.equal(bio.canEvolve(p),false)
   p.battleWins++;p.bond--;assert.equal(bio.canEvolve(p),false)
   p.bond++
   const pre={...p}
   bio.evolve(p,s)
   assert.deepEqual(p,{...pre,id:line[i+1]})
   assert.ok(bio.hasFinisher(p.id))
   const card=guideDeck(s,p.id,0).cards.find(c=>c.slot===5)
   assert.ok(card.learned&&card.card.exhaust)
   signatures.add(card.card.name)
   assert.deepEqual(bio.migrate(JSON.parse(JSON.stringify(s))),s)
   assert.deepEqual(family(p.id).forms,line)
  }
  assert.equal(signatures.size,3)
  assert.equal(bio.nextForm(p.id),'')
  assert.equal(bio.canEvolve(p),false)
  assert.deepEqual(guideFile(s,p.id).forms.map(form=>form.id),line)
  const catchAttempt=bio.encounter(s,p.id);catchAttempt.foe.hp=1
  assert.equal(bio.captureRate(s,catchAttempt),0)
  bio.castNet(s,catchAttempt,0);assert.notEqual(catchAttempt.outcome,'caught')
  const match=online.createMatch([[{id:p.id,level:16}],[{id:'silk',level:16}]],81)
  const u=match.players[0].team[0];u.hand.splice(0,u.hand.length,5)
  const shown=online.viewMatch(match,0).hand[0]
  assert.equal(shown.name,bio.catalog(p)[5].name)
  assert.ok(shown.description?.ja,'online server describes the fixed evolved technique')
  assert.ok(online.applyMove(match,0,{kind:'card',index:0},match.revision))
  assert.ok(u.exhausted.includes(5))
 }
})
