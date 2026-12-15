import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const m=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/forestAnnex.ts')
const key=p=>p.x+','+p.y

function path(a,b,excluded=new Set()){
 const q=[[a]],seen=new Set([key(a)])
 for(const steps of q){
  const p=steps.at(-1)
  if(key(p)===key(b))return steps
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const next={x:p.x+dx,y:p.y+dy}, k=key(next)
   if(m.ridgeWalkable(next)&&!seen.has(k)&&!excluded.has(k)){seen.add(k);q.push([...steps,next])}
  }
 }
}
test('ridge contains genuine connected walkable terrain with a choice of routes',()=>{
 assert.ok(m.ridgeMask.every(r=>r.length===m.ridgeSize.width))
 assert.equal(m.ridgeMask.length,m.ridgeSize.height)
 assert.equal(m.ridgeSize.width*m.ridgeSize.height-m.ridgeBlocked.length,78)
 assert.ok(m.ridgeBlocked.every(([x,y])=>!m.ridgeWalkable({x,y})))
 assert.ok(m.ridgeTrees.every(([x,y])=>!m.ridgeWalkable({x,y})))
 for(const p of [{x:-1,y:5},{x:15,y:5},{x:6.5,y:5},{x:6,y:10},{x:9,y:NaN}])assert.equal(m.ridgeWalkable(p),false)
 const a=m.ridgeLinks[0].ridgeExit,b=m.ridgeLinks[1].ridgeExit
 const first=path(a,b)
 const alternate=path(a,b,new Set(first.slice(1,-1).map(key)))
 assert.equal(first.length,16)
 assert.equal(alternate.length,16)
 assert.notDeepEqual(first,alternate)
 const ids=new Set()
 for(const o of m.ridgeObservations){
  assert.ok(!ids.has(key(o.cell)))
  ids.add(key(o.cell))
  assert.ok(path(a,o.cell)&&path(b,o.cell))
  assert.ok(o.promptJa&&o.promptEn)
 }
})
test('links are reciprocal and do not replace existing original forest landmarks or spawn sites',()=>{
 const original=new Set(['1,5','14,5','5,3','4,1','6,1','11,6','10,8','12,5','8,4'])
 for(const l of m.ridgeLinks){
  assert.equal(m.ridgeLinkAt('main',l.mainExit).id,l.id)
  assert.equal(m.ridgeLinkAt('ridge',l.ridgeExit).id,l.id)
  for(const p of [l.mainExit,l.mainArrival])assert.equal(original.has(key(p)),false)
  for(const p of [l.ridgeExit,l.ridgeArrival])assert.ok(m.ridgeWalkable(p))
  assert.equal(m.ridgeLinkAt('ridge',l.ridgeArrival),undefined)
  assert.equal(m.ridgeLinkAt('main',l.mainArrival),undefined)
 }
})
