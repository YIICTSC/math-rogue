import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'

const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const folder='/src/mini-games/gakuro-monsters/'
const bio=await server.ssrLoadModule(folder+'biology.ts')
const guide=await server.ssrLoadModule(folder+'guide.ts')
const {guideSurvey}=await server.ssrLoadModule(folder+'guideSurvey.ts')

test('unknown forms never leak through text, number or habitat',()=>{
 const s=bio.start('ember')
 assert.deepEqual(guideSurvey(s).map(r=>r.id),['ember'])
 assert.deepEqual(guideSurvey(s,bio.name('silk')),[])
 assert.deepEqual(guideSurvey(s,'#'+(bio.ids.indexOf('silk')+1)),[])
 assert.deepEqual(guideSurvey(s,'','event'),[])
 s.observed=['ember']
 assert.deepEqual(guideSurvey(s),[])
})

test('only outstanding guide goals, local routes first, no changes to save',()=>{
 const s={...bio.start('ember'),region:'water',seen:[...bio.ids]}
 const before=JSON.stringify(s),tasks=guideSurvey(s)
 assert.equal(tasks[0].zone,'water')
 assert.equal(new Set(tasks.map(t=>t.id)).size,bio.ids.length)
 for(const task of tasks){
  const file=guide.guideFile(s,task.id)
  assert.equal(task.goals.includes('befriend'),!file.checks.caught)
  assert.equal(task.goals.includes('observe'),file.checks.observed===false)
  assert.equal(task.goals.includes('pattern'),file.checks.variant===false)
 }
 for(const zone of guide.guideZones)assert.deepEqual(guideSurvey(s,'',zone),tasks.filter(t=>t.zone===zone))
 assert.equal(JSON.stringify(s),before)
})

test('evolution, branching, study records and full-width search',()=>{
 const s={...bio.start('ember'),seen:[...bio.ids],caught:[...bio.ids].filter(k=>!['crab','pincer','bulwark','blaze','silk'].includes(k)),observed:['silk'],river:2,senses:15,snowLoad:2}
 const tasks=guideSurvey(s)
 for(const id of ['blaze','pincer','bulwark'])assert.equal(tasks.find(t=>t.id===id).evolve,true)
 assert.equal(tasks.find(t=>t.id==='crab').evolve,false)
 assert.deepEqual(guideSurvey(s,'＃４')[0].goals,['befriend','pattern'])
 for(const id of ['caddis','rootlet','twinfin','pendhorn','sledbug'])assert.ok(!tasks.some(t=>t.id===id))
})
