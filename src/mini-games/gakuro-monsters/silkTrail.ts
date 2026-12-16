import type { Friend, Save } from './biology'

// This pocket map never borrows the main map position or its collision grid.
// Only A and B can open gaps. Walking back over a finished bridge is always safe.
export const canopy=['.o#..#D','..#..#.','#.#.B=.','.A=..##','S.#..##'] as const
const tiles=canopy.join('')
const entry=tiles.indexOf('S'),dew=tiles.indexOf('D')
const posts=[tiles.indexOf('A'),tiles.indexOf('B')]
export const directions={up:-7,left:-1,right:1,down:7} as const
export type Direction=keyof typeof directions
export type TrailCommand=Direction|'spin'|'inspect'
export type SilkTrail={index:number;cell:number;bridges:0|1|2;done:boolean}

export function spinner(p?:Friend){return p?.id==='silk'||p?.id==='wing'}
export function trailOpen(s:Save){
 return s.region==='forest'&&s.dew&&s.wins.includes('captain')&&s.roster.some(spinner)
}

function traversable(cell:number,n:number){
 return Number.isInteger(cell)&&cell>=0&&cell<tiles.length&&tiles[cell]!=='#'&&
  (tiles[cell]!=='='||posts.slice(0,n).includes(cell-1))
}

// Precompute each connected component from the entrance for journal checks.
// A valid-looking cell on the other side of an unopened gap is not reachable.
function reachable(n:number){
 const points=new Set([entry])
 for(const from of points)for(const d of Object.values(directions)){
  const to=from+d
  if(traversable(to,n)&&(Math.abs(d)===7||Math.floor(from/7)===Math.floor(to/7)))points.add(to)
 }
 return points
}
const zones=[reachable(0),reachable(1),reachable(2)]
export function validSilkTrail(s:Save){
 const r=s.silkTrail
 return r===undefined||!!r&&typeof r==='object'&&Object.keys(r).length===4&&
   Number.isSafeInteger(r.index)&&r.index>=0&&spinner(s.roster[r.index])&&s.dew&&s.wins.includes('captain')&&
   [0,1,2].includes(r.bridges)&&typeof r.done==='boolean'&&(!r.done||r.bridges===2)&&zones[r.bridges].has(r.cell)
}

// Called only after the underlying old-version journal has passed validation.
// Keep the same partner and both knots when only a resume position is damaged.
export function restoreTrail(s:Save,record:SilkTrail):Save{
 const candidate={...s,silkTrail:record}
 if(validSilkTrail(candidate))return candidate
 if(record&&typeof record==='object'){
  const repaired={...s,silkTrail:{...record,cell:entry}}
  if(validSilkTrail(repaired))return repaired
 }
 return s
}

export function startTrail(s:Save,index:number){
 if(!trailOpen(s)||s.silkTrail!==undefined||!Number.isSafeInteger(index)||index<0||!spinner(s.roster[index]))return false
 s.silkTrail={index,cell:entry,bridges:0,done:false}
 return true
}
export function contextAction(r:SilkTrail){
 if(r.cell===dew&&!r.done)return 'inspect'
 if(r.bridges<2&&r.cell===posts[r.bridges])return 'spin'
}
export function destination(r:SilkTrail,d:Direction){
 const to=r.cell+directions[d]
 return zones[r.bridges].has(to)&&(d==='up'||d==='down'||Math.floor(r.cell/7)===Math.floor(to/7))?to:undefined
}
export function moveTrail(s:Save,command:TrailCommand){
 const r=s.silkTrail
 if(!r||!trailOpen(s)||!validSilkTrail(s))return false
 if(command==='spin'||command==='inspect'){
  if(command!==contextAction(r))return false
  if(command==='spin')r.bridges=r.bridges===0?1:2
  else r.done=true
 }else{
  const to=destination(r,command)
  if(to===undefined)return false
  r.cell=to
 }
 return true
}
