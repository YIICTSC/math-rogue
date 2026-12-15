import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { after, test } from 'node:test'
import { createServer } from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const {renderMonsterAttack:render}=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/monsterAttackSfx.ts')
test('every attack cue is deterministic, distinct, bounded, short and click-safe',()=>{
 const hashes=new Set()
 for(const rate of [24000,44100])for(const element of [undefined,'炎','水','草','虫','光','菌','岩','雷','氷','魔'])for(const category of ['burst','heal','absorb','guard','normal']){
  const pcm=render(element,category,rate,801)
  assert.deepEqual(pcm,render(element,category,rate,801))
  assert.ok(pcm.length/rate>=.12&&pcm.length/rate<=.60)
  assert.equal(pcm[0],0)
  assert.ok(Math.abs(pcm.at(-1))<1e-6)
  let energy=0
  for(const value of pcm){assert.ok(Number.isFinite(value)&&Math.abs(value)<.561); energy+=value*value}
  assert.ok(energy/pcm.length>.00001)
  const digest=createHash('sha256').update(new Uint8Array(pcm.buffer)).digest('hex')
  assert.ok(!hashes.has(digest))
  hashes.add(digest)
 }
 assert.notDeepEqual(render('炎','normal',24000,801),render('炎','normal',24000,802))
 assert.deepEqual(render('__proto__','normal',24000),render(undefined,'normal',24000))
 assert.throws(()=>render('雷','normal',Infinity),RangeError)
})
