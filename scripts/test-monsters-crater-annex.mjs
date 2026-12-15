import assert from 'node:assert/strict'
import {
 craterSize,craterMask,craterBlocked,craterWalkable,craterHeight,
 craterLinks,craterLinkAt,craterObservations,
} from '../src/mini-games/gakuro-monsters/craterAnnex.ts'

const cells=craterMask.flatMap((r,y)=>[...r].map((_,x)=>({x,y})))
const id=({x,y})=>x+':'+y
const ns=({x,y})=>[{x:x+1,y},{x:x-1,y},{x,y:y+1},{x,y:y-1}]
const passes=cells.filter(craterWalkable)
assert.equal(craterMask.length,craterSize.height)
assert(craterMask.every(r=>r.length===craterSize.width))
assert.equal(passes.length,80)
assert.equal(craterBlocked.length+passes.length,150)
assert(craterBlocked.every(([x,y])=>!craterWalkable({x,y})))
for(const p of [{x:-1,y:4},{x:3.5,y:2},{x:1,y:10},{x:4,y:NaN}])assert(!craterWalkable(p))
const start=craterLinks[0].craterArrival,end=craterLinks[1].craterArrival
function flood(first,allow){
 const visited=new Set([id(first)]),queue=[first]
 for(const p of queue)for(const q of ns(p)) if(craterWalkable(q)&&allow(q)&&!visited.has(id(q))){
  visited.add(id(q));queue.push(q)
 }
 return visited
}
assert.equal(flood(start,()=>true).size,passes.length)
assert.equal(flood(end,()=>true).size,passes.length)

const along=(x1,y1,x2,y2)=>{
 assert(x1===x2||y1===y2)
 const strideX=Math.sign(x2-x1),strideY=Math.sign(y2-y1)
 return Array.from({length:Math.abs(x2-x1)+Math.abs(y2-y1)+1},(_,i)=>({x:x1+i*strideX,y:y1+i*strideY}))
}
const rim=[...along(2,4,2,2),...along(2,2,12,2).slice(1),...along(12,2,12,7).slice(1)]
const ravine=[...along(2,4,2,7),...along(2,7,12,7).slice(1)]
for(const path of [rim,ravine]){
 assert.deepEqual(path[0],start);assert.deepEqual(path.at(-1),end)
 assert(path.every(craterWalkable))
 assert(path.every((cell,i)=>i===0||ns(path[i-1]).some(n=>id(n)===id(cell))))
 assert(!path.some(p=>craterLinkAt('crater',p)))
}
assert.deepEqual(rim.filter(p=>ravine.some(q=>id(q)===id(p))),[start,end])
for(const [i,o] of craterObservations.entries()){
 assert(craterWalkable(o.cell)&&flood(start,()=>true).has(id(o.cell)))
 assert([rim,ravine][i].some(p=>id(p)===id(o.cell)))
}
for(const l of craterLinks){
 for(const [side,exit,arrival] of [['main',l.mainExit,l.mainArrival],['crater',l.craterExit,l.craterArrival]]){
  assert(probeInBounds(exit)&&probeInBounds(arrival))
  assert.equal(craterLinkAt(side,exit)?.id,l.id)
  assert.equal(craterLinkAt(side,arrival),undefined)
  assert(ns(exit).some(n=>id(n)===id(arrival)))
  if(side==='crater')assert(craterWalkable(exit)&&craterWalkable(arrival))
 }
}
function probeInBounds(p){return p.x>=0&&p.x<15&&p.y>=0&&p.y<10}
const high=craterObservations[0].cell,low=craterObservations[1].cell
assert(craterHeight(high.x,high.y)-craterHeight(low.x,low.y)>.85)
for(const p of passes)for(const n of ns(p).filter(craterWalkable)){
 const a=craterHeight(p.x,p.y),b=craterHeight(n.x,n.y)
 assert(Number.isFinite(a)&&Number.isFinite(b))
 assert(Math.abs(a-b)<.4)
 const h=craterHeight((p.x+n.x)/2,(p.y+n.y)/2)
 assert(h>=Math.min(a,b)-.02&&h<=Math.max(a,b)+.02)
}
console.log('Guren crater: 80 reachable tiles, disjoint paths, 2 stations and reciprocal exits validated')
