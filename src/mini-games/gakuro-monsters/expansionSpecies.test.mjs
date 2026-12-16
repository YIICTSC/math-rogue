import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>vite.close())
const {expansionFamilies,expansionTraits,expansionFieldSpecies,expansionSpecies}=await vite.ssrLoadModule('/src/mini-games/gakuro-monsters/expansionSpecies.ts')
const bio=await vite.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const online=await vite.ssrLoadModule('/src/mini-games/gakuro-monsters/onlineBattleEngine.ts')
const legacy=["ember","leaf","aqua","silk","blaze","grove","tide","wing","glint","lantern","spore","cap","ripple","chime","reed","crane","geode","basalt","mole","miner","spark","volt","coil","dynamo","spring","geyser","cinder","caldera","fluff","drift","floe","berg","wisp","bloom","veil","eclipse","scale","shell","fang","wyrm","chalk","golem","oak","crab","pincer","bulwark","schoolwyrm","stray","crow","hornet","goldfish","gremlin","caddis","weaver","rootlet","reedveil","twinfin","layerbee","pendhorn","tiltguard","sledbug","fanfoot","conelet","skycone","earbat","sonarwing","starroller","skybeetle","glidlet","skysail"]
test('205 playable forms, original numbering preserved, every family distinct',()=>{
 assert.equal(bio.ids.length,205)
 assert.equal(new Set(bio.ids).size,205)
 assert.deepEqual(bio.ids.slice(0,70),legacy)
 assert.equal(new Set(bio.ids.map(bio.name)).size,205)
 assert.equal(Object.keys(expansionSpecies).length,135)
 assert.equal(expansionFamilies.length,45)
 assert.equal(expansionFieldSpecies.length,45)
 const count={}
 for(const f of expansionFamilies){
  count[f.region]=(count[f.region]??0)+1
  assert.equal(f.forms.length,3)
  assert.equal(expansionFieldSpecies.find(t=>t.family===f.family)?.id,f.forms[0].id)
  f.forms.forEach((m,i)=>{
   const t=expansionTraits(m.id)
   assert.equal(t.family,f.family)
   assert.equal(t.stage,i+1)
   assert.equal(t.region,f.region)
   assert.equal(t.habitat,f.habitat)
   assert.equal(t.body,f.body)
   assert.equal(t.palette.length,3)
   assert.ok(t.habitatLabel&&m.description)
   assert.equal(bio.nextForm(m.id),f.forms[i+1]?.id??'')
   if(i)assert.ok(m.hp>f.forms[i-1].hp)
  })
 }
 assert.equal(Object.keys(count).length,9)
 assert.ok(Object.values(count).every(n=>n===5))
 assert.equal(expansionTraits('ember'),undefined)
 assert.equal(expansionTraits('ex-fake-1'),undefined)
})
test('all added forms have real authored cards, party legality, canonical PvP eligibility and a battle',()=>{
 for(const id of bio.ids.slice(70)){
  const s=bio.start(id),f=s.roster[0]
  assert.equal(bio.valid(s),true,id)
  assert.deepEqual(bio.migrate(structuredClone(s)),s,id)
  assert.ok(bio.life(f)>0)
  assert.ok(bio.elements.includes(bio.species[id][1]))
  const catalog=bio.catalog(f)
  assert.equal(catalog.length,bio.trainingTechnique+1)
  assert.equal(new Set(catalog.map(c=>c.name)).size,catalog.length)
  assert.equal(catalog[bio.particle].name,'電光の粒')
  assert.ok(catalog[bio.trainingTechnique].name)
  assert.ok(catalog.every(c=>Number.isInteger(c.cost)&&c.name.length>0))
  for(const xp of [0,10,50,100,190]){
   const learned={...f,xp}
   assert.ok(bio.moves(learned).length>=3)
   assert.ok(bio.deck(learned).every(slot=>catalog[slot]))
  }
  const b=bio.encounter(bio.start('ember'),id)
  assert.equal(b.id,id)
  assert.deepEqual(online.normalizeTeam([{id,level:5}]),[{id,level:5}])
 }
})

test('all 270 expansion techniques have unique names and meaningful curated battle effects',()=>{
 const names=new Set(),kits=new Set(),effects=new Set()
 const legacyMoves=new Set(legacy.flatMap(id=>bio.formMoves(id).map(card=>card.name)))
 const mechanicKeys=new Set(['cost','damage','block','type','name','description','element','heal','draw','poison','burn','weak','cleanse','damageBasedOnBlock','damagePerCardPlayed','damagePerAttackPlayed','exhaust'])
 const fingerprint=card=>JSON.stringify(Object.entries(card)
  .filter(([key,value])=>!['name','description','element','type'].includes(key)&&value)
  .sort(([a],[b])=>a.localeCompare(b)))
 for(const family of expansionFamilies){
  const [base,middle,final]=family.forms.map(form=>form.id)
  const cards=bio.formMoves(final)
  assert.equal(cards.length,6,final)
  assert.deepEqual(bio.formMoves(base),cards.slice(0,5))
  assert.deepEqual(bio.formMoves(middle),cards.slice(0,5))
  const kit=JSON.stringify(cards.map(fingerprint))
  assert(!kits.has(kit),final)
  kits.add(kit)
  for(const [slot,card] of cards.entries()){
   assert(card.name.trim()===card.name&&card.name.length>=3,final)
   assert(!names.has(card.name)&&!legacyMoves.has(card.name),card.name)
   assert(!card.name.startsWith(family.motif+'・'),card.name)
   names.add(card.name);effects.add(fingerprint(card))
   assert(Object.keys(card).every(key=>mechanicKeys.has(key)),card.name)
   assert.equal(card.element,family.element,card.name)
   assert(card.cost>=0&&card.cost<=3&&card.damage>=0&&card.damage<=24&&card.block>=0&&card.block<=13,card.name)
   assert(!card.damageBasedOnBlock||card.cost>0&&card.damage>0,card.name)
   assert(!card.damagePerAttackPlayed&&!card.damagePerCardPlayed||card.damage>0,card.name)
   assert.equal(Boolean(card.exhaust),slot===5,card.name)
  }
 }
 assert.equal(names.size,270)
 assert.equal(kits.size,45)
 assert(effects.size>=90,'at least one third of effects differ independent of names and elements')
})
