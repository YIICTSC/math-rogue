import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=n=>server.ssrLoadModule('/src/mini-games/gakuro-monsters/'+n)
const bio=await load('biology.ts')
const {family,guideFile,guideRows,guideDeck}=await load('guide.ts')
const {guideSurvey}=await load('guideSurvey.ts')

function ruins(){
 const s=bio.start('aqua')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe','wisp','veil','scale','fang'])bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,region:'dragon',x:bio.relicPoint[0],y:bio.relicPoint[1],
  wins:['member','captain',...['water','mine','city','volcano','snow','stars'].flatMap(x=>[x+'Member',x+'Captain'])]})
 return bio.migrate(structuredClone(s))
}

const record=s=>bio.markGlideStudy(s,['glide','land'],['grip','reach'])

test('the old 68 IDs stay covered by skyTraceGuide; no new names or homes leak from the ruins',()=>{
 const s=ruins()
 assert.deepEqual(bio.ids.slice(66,70),['starroller','skybeetle','glidlet','skysail'])
 assert.equal(bio.markGlideStudy(s,['glide','land'],['reach','grip']),false)
 for(const [id,q,number] of [['glidlet','まくひら',69],['skysail','ソラオウギ',70]]){
  assert.deepEqual(guideRows(s,q),[])
  assert.deepEqual(guideRows(s,'#'+number,'all','dragon'),[])
  assert.deepEqual(guideSurvey(s,'#'+number),[])
  assert.equal(guideFile(s,id),undefined)
  assert.deepEqual(guideRows(s,'#'+number),[{number,id:null,name:'???',caught:false,variant:false,observed:false}])
 }
})

test('only the observed base form is revealed and assigned a net task in Ryusei',()=>{
 const s=ruins()
 assert.equal(record(s),true)
 const r=bio.migrate(structuredClone(s)),file=guideFile(r,'glidlet')
 assert.equal(file.wild,undefined)
 assert.equal(file.zone,'dragon')
 assert.deepEqual(file.checks,{seen:true,caught:false,observed:true})
 assert.equal(guideRows(r,'まくひら','observed','dragon')[0].name,'マクヒラ')
 assert.deepEqual(guideSurvey(r,'#69','dragon')[0].goals,['befriend'])
 assert.equal(file.forms[1].id,null)
 assert.equal(file.forms[1].name,'???')
 assert.deepEqual(guideRows(r,'そらおうぎ'),[])
})

test('evolution preserves the base note without creating an observation or a duplicate personal hand',()=>{
 const s=ruins(),p={...bio.friend('glidlet'),xp:70,bond:2,battleWins:6}
 assert.equal(record(s),true)
 s.caught.push('glidlet')
 const index=s.roster.push(p)-1
 assert.equal(bio.valid(s),true)
 assert.ok(guideDeck(s,'glidlet',index))
 bio.evolve(p,s)
 const r=bio.migrate(JSON.parse(JSON.stringify(s)))
 assert.equal(family(p.id).root,'glidlet')
 assert.equal(guideRows(r,'＃７０','caught','dragon')[0].name,'ソラオウギ')
 assert.deepEqual(guideFile(r,p.id).checks,{seen:true,caught:true})
 assert.equal(guideFile(r,p.id).wild,undefined)
 assert.deepEqual(guideRows(r,'#70','observed'),[])
 assert.equal(guideFile(r,'glidlet').checks.observed,true)
 assert.equal(guideDeck(r,'glidlet',index),undefined)
 assert.ok(guideDeck(r,'skysail',index))
 assert.deepEqual(guideSurvey(r,'#69'),[])
 assert.deepEqual(guideSurvey(r,'#70'),[])
})
