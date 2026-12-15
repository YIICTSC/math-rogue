import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const base='/src/mini-games/gakuro-monsters/'
const {fieldReaction,fieldDashReactionMs}=await server.ssrLoadModule(base+'fieldBehavior.ts')
const {fieldBehaviorCopy}=await server.ssrLoadModule(base+'fieldBehaviorCopy.ts')

test('six field species react differently to walking/standing and an accepted dash',()=>{
 assert.ok(fieldDashReactionMs>=800&&fieldDashReactionMs<=1000)
 const calm=new Set(), dashed=new Set()
 for(const id of ['silk','leaf','aqua','ember','glint','spore']){
  const quiet=fieldReaction(id,true,false), dash=fieldReaction(id,true,true)
  assert.equal(quiet.kind,'quiet')
  assert.equal(dash.kind,'dash')
  assert.notDeepEqual(quiet,dash)
  assert.ok([quiet,dash].every(r=>r.lift>=0&&r.lift<=.3&&r.scale>=.75&&r.scale<=1.1))
  calm.add(JSON.stringify(quiet))
  dashed.add(JSON.stringify(dash))
  for(const en of [false,true]){
   assert.ok(fieldBehaviorCopy(id,false,en))
   assert.notEqual(fieldBehaviorCopy(id,false,en),fieldBehaviorCopy(id,true,en))
  }
  assert.equal(fieldReaction(id,false,true),undefined)
 }
 assert.equal(calm.size,6)
 assert.equal(dashed.size,6)
 assert.equal(fieldReaction('lantern',true,true),undefined)
 assert.equal(fieldReaction('toString',true,true),undefined)
})
