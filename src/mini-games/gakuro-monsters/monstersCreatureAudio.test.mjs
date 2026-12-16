import assert from 'node:assert/strict'
import fs from 'node:fs'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
const {monsterStrike}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/monstersCreatureAudio.ts')
const profiles=JSON.parse(fs.readFileSync(new URL('../../../docs/gakuro-monsters/sfx/cry-profiles.json',import.meta.url),'utf8'))
const read=(path,format='mp3')=>fs.readFileSync(new URL('../../../public/sfx/gakuro-monsters/'+path+'.'+format,import.meta.url))
test('all game creatures have distinct original cry assets and each elemental attack is packaged',()=>{
 assert.deepEqual(profiles.map(p=>p.id).sort(),[...bio.ids].sort())
 const clips=profiles.map(p=>{
  const clip=read('cry/'+p.id,p.format)
  if(p.format==='wav'){assert.equal(clip.toString('ascii',0,4),'RIFF');assert.equal(clip.toString('ascii',8,12),'WAVE')}
  return clip
 })
 for(const clip of clips)assert.ok(clip.length>550)
 assert.equal(new Set(clips.map(x=>x.toString('hex'))).size,bio.ids.length)
 for(const type of ['flame','tide','leaf','wing','light','spore','stone','spark','frost','arcane','plain']){
  for(const variant of ['normal','burst'])assert.ok(read('hit/'+type+'-'+variant).length>550)
 }
})
test('sound uses the actual affordable move and never modifies the save or battle',()=>{
 const s=bio.start('leaf'),b=bio.encounter(s,'silk')
 b.allies[0].hand=[0,1,3]
 const old=structuredClone({s,b})
 assert.equal(monsterStrike(s,b,'ally',0)?.cue,'plain-normal')
 assert.equal(monsterStrike(s,b,'ally',1),undefined)
 assert.equal(monsterStrike(s,b,'ally',3),undefined)
 assert.equal(monsterStrike(s,b,'ally',2)?.cue,'leaf-normal')
 assert.deepEqual({s,b},old)
 b.energy=0
 assert.equal(monsterStrike(s,b,'ally',2),undefined)
 b.energy=3;b.foe.hand=[0]
 assert.equal(monsterStrike(s,b,'enemy')?.id,'silk')
 b.foe.hp=1;b.foe.venom=1
 assert.equal(monsterStrike(s,b,'enemy'),undefined)
 b.outcome='victory'
 assert.equal(monsterStrike(s,b,'ally',0),undefined)
})
