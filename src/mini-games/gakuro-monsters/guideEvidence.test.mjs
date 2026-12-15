import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=n=>server.ssrLoadModule('/src/mini-games/gakuro-monsters/'+n)
const bio=await load('biology.ts')
const {guideRows}=await load('guide.ts')
const {observationNote}=await load('Survey.tsx')
const {default:Lab}=await load('ObservationLab.tsx')
const ja=j=>j,en=(_,e)=>e
test('all twenty notes keep the old API, translate evidence, and hide unrecorded findings',()=>{
 const s=bio.start('leaf')
 for(const id of bio.wildlife){
  bio.observe(s,id,false)
  assert.equal(observationNote(s,id,en),null)
  bio.observe(s,id,true)
  const before=structuredClone(s)
  assert.equal(observationNote(s,id),observationNote(s,id,ja))
  assert.match(observationNote(s,id,en),/[a-zA-Z]/)
  assert.doesNotMatch(observationNote(s,id,en),/[ぁ-ヿ一-龯]/u)
  assert.deepEqual(s,before)
 }
 for(const t of [ja,en]){
  const html=renderToStaticMarkup(React.createElement(Lab,{s,t}))
  for(const id of ['leaf','silk'])assert.ok(html.includes(observationNote(s,id,t)))
 }
})
test('guide counts all seven extra studies without double counting, including after a save round trip',()=>{
 const s=bio.start('leaf')
 for(const id of bio.wildlife)bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,region:'dragon',
  wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember','starsCaptain','dragonMember','dragonCaptain'],
  diel:{time:'day',sky:'clear',logs:[...bio.dielSpecies]}})
 for(const id of bio.dielSpecies)bio.record(s,id)
 const count=()=>guideRows(s,'','observed').length
 assert.equal(count(),23)
 const extra=['caddis','rootlet','twinfin','pendhorn','sledbug','conelet','earbat']
 for(const id of extra)bio.record(s,id)
 assert.equal(count(),25)
 s.snowLoad=2
 assert.equal(count(),26)
 s.senses=15
 assert.equal(count(),28)
 s.river=2
 const before=structuredClone(s)
 assert.equal(count(),30)
 assert.deepEqual(guideRows(s,'','observed').map(row=>row.id).sort(),[...bio.wildlife,...bio.dielSpecies,...extra].sort())
 assert.deepEqual(s,before)
 assert.deepEqual(bio.migrate(JSON.parse(JSON.stringify(s))),before)
})
