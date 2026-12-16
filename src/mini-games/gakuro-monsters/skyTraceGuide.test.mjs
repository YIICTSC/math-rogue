import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=n=>server.ssrLoadModule('/src/mini-games/gakuro-monsters/'+n)
const bio=await load('biology.ts')
const {family,guideFile,guideRows,guideDeck}=await load('guide.ts')
const {guideSurvey}=await load('guideSurvey.ts')
const archive='ember leaf aqua silk blaze grove tide wing glint lantern spore cap ripple chime reed crane geode basalt mole miner spark volt coil dynamo spring geyser cinder caldera fluff drift floe berg wisp bloom veil eclipse scale shell fang wyrm chalk golem oak crab pincer bulwark schoolwyrm stray crow hornet goldfish gremlin caddis weaver rootlet reedveil twinfin layerbee pendhorn tiltguard sledbug fanfoot conelet skycone earbat sonarwing'.split(' ')

function tablet(){
 const s=bio.start('aqua')
 for(const id of ['leaf','silk','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe','wisp','veil'])bio.observe(s,id,true)
 Object.assign(s,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,region:'stars',x:bio.runePoint[0],y:bio.runePoint[1],
  wins:['member','captain',...['water','mine','city','volcano','snow'].flatMap(x=>[x+'Member',x+'Captain'])]})
 return bio.migrate(structuredClone(s))
}

test('old guide numbers persist and the solved tablet alone discloses no new forms',()=>{
 const s=tablet()
 assert.deepEqual(bio.ids.slice(0,68),[...archive,'starroller','skybeetle'])
 for(const [id,q,number] of [['starroller','ほしころ',67],['skybeetle','テンキュウコガネ',68]]){
  assert.deepEqual(guideRows(s,q),[])
  assert.deepEqual(guideRows(s,'#'+number,'all','stars'),[])
  assert.deepEqual(guideSurvey(s,'#'+number),[])
  assert.equal(guideFile(s,id),undefined)
  assert.deepEqual(guideRows(s,'#'+number),[{number,id:null,name:'???',caught:false,variant:false,observed:false}])
 }
})

test('the study reveals one record, not a wild map pin or an evolved name',()=>{
 const s=tablet()
 assert.equal(bio.markSkyTrace(s,['band','masked'],'band'),true)
 assert.equal(bio.valid(s),true)
 const file=guideFile(s,'starroller')
 assert.equal(file.wild,undefined)
 assert.equal(file.zone,'stars')
 assert.deepEqual(file.checks,{seen:true,caught:false,observed:true})
 assert.equal(guideRows(s,'ほしころ','observed','stars')[0].name,'ホシコロ')
 assert.deepEqual(guideSurvey(s,'#67','stars')[0].goals,['befriend'])
 assert.equal(file.forms[1].id,null)
 assert.equal(file.forms[1].name,'???')
 assert.deepEqual(guideRows(s,'てんきゅうこがね'),[])
})

test('evolution keeps the observed base record but does not invent a second study or a personal deck',()=>{
 const s=tablet(),p={...bio.friend('starroller'),xp:70,bond:2,battleWins:6}
 assert.equal(bio.markSkyTrace(s,['band','masked'],'band'),true);s.caught.push('starroller')
 const index=s.roster.push(p)-1
 assert.equal(bio.valid(s),true)
 assert.ok(guideDeck(s,'starroller',index))
 bio.evolve(p,s)
 const r=bio.migrate(JSON.parse(JSON.stringify(s)))
 assert.equal(family(p.id).root,'starroller')
 assert.equal(guideRows(r,'＃６８','caught','stars')[0].name,'テンキュウコガネ')
 assert.deepEqual(guideFile(r,p.id).checks,{seen:true,caught:true})
 assert.equal(guideFile(r,p.id).wild,undefined)
 assert.deepEqual(guideRows(r,'#68','observed'),[])
 assert.equal(guideFile(r,'starroller').checks.observed,true)
 assert.equal(guideDeck(r,'starroller',index),undefined)
 assert.ok(guideDeck(r,'skybeetle',index))
 assert.deepEqual(guideSurvey(r,'#67'),[])
 assert.deepEqual(guideSurvey(r,'#68'),[])
})
