import assert from 'node:assert/strict'
import {test,after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const m=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/regionalAnnex.ts')
const k=p=>p.x+','+p.y
test('every region contributes three complete walkable side areas',()=>{
 assert.equal(m.regionalAnnexRegions.length,9)
 const labels=new Set()
 for(const region of m.regionalAnnexRegions){
  assert.equal(m.regionalAnnexes(region).length,3)
  const doors=new Set()
  for(const area of m.regionalAnnexes(region)){
   labels.add(area.ja);doors.add(k(area.mainExit))
   assert.equal(area.mask.length,10);assert.ok(area.mask.every(x=>x.length===15))
   const floor=area.mask.join('').replaceAll('#','').replaceAll('~','').length
   assert.ok(floor>=70,area.ja)
   const q=[area.arrival],seen=new Set([k(area.arrival)])
   for(const p of q)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const next={x:p.x+dx,y:p.y+dy}
    if(m.regionalAnnexWalkable(area,next)&&!seen.has(k(next))){seen.add(k(next));q.push(next)}
   }
   assert.equal(q.length,floor,area.ja)
   for(const p of [area.exit,area.feature,...area.habitatSlots])assert.ok(seen.has(k(p)),area.ja+': '+k(p))
   assert.equal(new Set(area.habitatSlots.map(k)).size,4)
  }
  assert.equal(doors.size,3)
 }
 assert.equal(labels.size,27)
})
test('leave and return with original story data; reject invalid and occupied area values',()=>{
 for(const region of m.regionalAnnexRegions)for(const a of m.regionalAnnexes(region)){
  const s={region,...a.mainExit,story:['untouched']}
  assert.equal(m.validRegionalAnnex(s),true)
  assert.equal(m.followRegionalAnnex({...s,x:6,y:5},a.index),false)
  assert.equal(m.followRegionalAnnex(s,a.index),true)
  assert.equal(m.validRegionalAnnex(s),true)
  assert.equal(k(s),k(a.arrival))
  assert.equal(m.validRegionalAnnex({...s,regionalAnnex:'0'}),false)
  assert.equal(m.validRegionalAnnex({...s,forestArea:'ridge'}),false)
  assert.equal(m.validRegionalAnnex({...s,x:0,y:0}),false)
  assert.equal(m.followRegionalAnnex({...s,...a.habitatSlots[1]},a.index),false)
  assert.equal(m.followRegionalAnnex(s,a.index),true)
  assert.equal(k(s),k(a.mainArrival))
  assert.equal('regionalAnnex' in s,false)
  assert.deepEqual(s.story,['untouched'])
 }
})
