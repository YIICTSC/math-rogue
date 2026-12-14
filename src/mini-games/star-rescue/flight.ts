import {PROTAGONISTS} from '../../three/protagonistCatalog'
import {question,shuffled} from './lesson'
import type {MathOp,Limit,Op} from './lesson'
import {startOrbit,validOrbit} from './orbitPhysics'
import type {Orbit} from './orbitPhysics'
export {question}
export type {MathOp,Limit,Op}

// Each checkpoint contains the deterministic question key, learned operations
// and (only while flying) a bounded snapshot of the current sky.
export const KEY = 'learning_rogue.star-rescue.v1'
export type Kit = 'wing'|'magnet'|'prism'|'scout'|'shield'|'pierce'|'cool'|'frost'
export type Pace = 'calm'|'cruise'
export const hidden=['mist','flare'] as const
type Secret=typeof hidden[number]
export type Route = 'calm'|'storm'|'vein'|'ice'|Secret

// The flight journal is part of the same local checkpoint. No asset URL
// or player-provided string is ever read from a save.
export const endings=['dawn','escort','trail','stars','storm','ice'] as const
export type Ending=typeof endings[number]
type Plan={op:Op;limit:Limit;mix:MathOp[];route:Route}
type Journal={
  pages:Ending[]; fresh:Ending[]; path:Plan[]
  guide:Plan[]; picks:Kit[]; secrets:Secret[]
}
export const emptyBook=():Journal=>({pages:[],fresh:[],path:[],guide:[],picks:[],secrets:[]})
export function qualify(r:Flight):Ending[]{
  const visits=r.book.path.map(p=>p.route)
  const results:Ending[]=['dawn']
  if(r.kit.includes('scout')||r.kit.includes('shield'))results.push('escort')
  if(new Set(visits).size>=3)results.push('trail')
  if(r.stars>=32)results.push('stars')
  if(visits.filter(x=>x==='storm').length>=2)results.push('storm')
  if(visits.filter(x=>x==='ice').length>=2)results.push('ice')
  return results
}
function finish(r:Flight):Flight{
  const earned=qualify(r)
  const fresh=earned.filter(k=>!r.book.pages.includes(k))
  return {...r,phase:'clear',book:{...r.book,fresh,pages:[...r.book.pages,...fresh]}}
}
export type Replay='again'|'practice'|'surprise'
export function replay(r:Flight,kind:Replay,nextSeed:number):Flight{
  if(r.phase!=='clear')return r
  const key=kind==='practice'?r.seed:nextSeed===r.seed?nextSeed%0xffffffff+1:nextSeed
  const base=launch(key,r.op,r.limit,r.pace,r.pilot,r.assist)
  const turns=shuffled(destinations(r.book),key)
  const plans=Array.from({length:4},(_,i)=>{
    // Surprise varies the sky, not the school subjects that were enabled.
    const p=r.book.path[i-(4-r.book.path.length)]??r
    return {op:p.op,limit:p.limit,mix:[...p.mix],route:kind==='surprise'?turns[i]:p.route}
  })
  const book={...emptyBook(),pages:[...r.book.pages],secrets:[...r.book.secrets],
    guide:kind==='again'?[]:plans,picks:kind==='practice'?[...r.kit]:[]}
  return {...base,...plans[0],book}
}
function readBook(book:Journal|undefined,phase:Flight['phase'],stage:number):Journal{
  const clean=emptyBook()
  if(!book||typeof book!=='object'){
    if(phase==='clear')clean.pages=['dawn']
    return clean
  }
  if(Array.isArray(book.secrets))clean.secrets=hidden.filter(k=>book.secrets.includes(k))
  function plans(list:Plan[],max:number){
    if(!Array.isArray(list)||list.length>max||!list.every(p=>p&&destinations(clean).includes(p.route)&&validSettings(p.op,p.limit,p.mix,p.route)))return []
    return list.map(({op,limit,mix,route})=>({op,limit,mix,route}))
  }
  clean.path=plans(book.path,phase==='brief'?stage:stage+1)
  clean.guide=plans(book.guide,4)
  if(Array.isArray(book.picks)&&book.picks.length===3&&book.picks.every(k=>kits.includes(k)))clean.picks=book.picks
  if(Array.isArray(book.pages))clean.pages=[...new Set(book.pages.filter(k=>endings.includes(k)))]
  if(phase==='clear'){
    if(!clean.pages.includes('dawn'))clean.pages.unshift('dawn')
    if(Array.isArray(book.fresh))clean.fresh=[...new Set(book.fresh.filter(k=>clean.pages.includes(k)))]
  }
  return clean
}

export type Flight = {
  book:Journal
  pilot:string; assist:boolean; x:number; y:number
  seed:number; op:Op; mix:MathOp[]; limit:Limit; pace:Pace; step:number; kit:Kit[]
  phase:'brief'|'flight'|'play'|'gear'|'clear'; stars:number; down:number
  orbit:Orbit|null; route:Route
}
export const kits:Kit[] = ['wing','magnet','prism','scout','shield','pierce','cool','frost']
export const modes:MathOp[]=['add','sub','mul','div']
export const routes:Route[]=['calm','storm','vein','ice']
// Four public lanes stay connected at every checkpoint (including old practice
// routes). Only the local pilot journal can supply a secret jump coordinate.
export const destinations=(book:Journal):Route[]=>[...routes,...book.secrets]
export const offer=(r:Flight)=>shuffled(kits.filter(k=>!r.kit.includes(k)),r.seed^Math.imul(r.step,971)).slice(0,3)
export const wave=(r:Flight)=>r.kit.length
export const launch=(seed:number,op:Op,limit:Limit,pace:Pace,pilot='high-school-warrior',assist=false):Flight=>
  ({book:emptyBook(),pilot,assist,x:.5,y:.76,seed,op,mix:['add','sub'],limit,pace,step:0,kit:[],phase:'brief',stars:0,down:0,route:'calm',orbit:null})
function validSettings(op:Op,limit:Limit,mix:MathOp[],route:Route){
  return [...modes,'mix'].includes(op)&&[5,9,10,20].includes(limit)&&[...routes,...hidden].includes(route)&&
    Array.isArray(mix)&&mix.length>=2&&mix.length<=4&&new Set(mix).size===mix.length&&mix.every(k=>modes.includes(k))
}
export function depart(r:Flight,op:Op,limit:Limit,mix:MathOp[],route:Route):Flight{
  if(r.phase!=='brief'||!destinations(r.book).includes(route)||!validSettings(op,limit,mix,route))return r
  const plan={op,limit,mix:[...mix],route}
  const next={...r,...plan,book:{...r.book,path:[...r.book.path,plan]},x:.5,y:.76}
  return {...next,phase:'flight',orbit:startOrbit(next)}
}
export function engage(r:Flight):Flight{
  if(r.phase!=='flight'||!r.orbit)return r
  const {signal,picked}=r.orbit
  const secrets=hidden.filter(k=>r.book.secrets.includes(k)||(k==='mist'?signal:picked))
  return {...r,book:{...r.book,secrets},phase:'play',x:Math.max(MIN_X,Math.min(MAX_X,r.x)),y:.76,orbit:null,
    stars:r.stars+r.orbit.stars,down:r.down+r.orbit.down}
}
export function shoot(r:Flight,n:number):Flight{
  if(r.phase!=='play'||question(r.seed,r.step,r.op,r.limit,r.mix).answer!==n)return r
  const step=r.step+1
  const next={...r,step,stars:r.stars+1}
  if(step===12)return finish(next)
  if(step%3===0)return {...next,phase:'gear'}
  return {...next,phase:'flight',orbit:startOrbit(next)}
}
export function equip(r:Flight,k:Kit):Flight{
  if(r.phase!=='gear'||!offer(r).includes(k))return r
  return {...r,...r.book.guide[wave(r)+1],phase:'brief',kit:[...r.kit,k]}
}
export function decode(raw:string|null):Flight|null{
  if(!raw||raw.length>25000)return null
  try{
    const {pilot,assist,x,y,seed,op,mix,limit,pace,step,kit,phase,stars,down,orbit,route,book}=JSON.parse(raw)
    const free=phase==='flight'
    if(typeof pilot!=='string'||!PROTAGONISTS.some(h=>h.id===pilot&&/^(high-school|magic)-/.test(h.id))||
      typeof assist!=='boolean'||!Number.isFinite(x)||!Number.isFinite(y)||
      x<(free?.13:MIN_X)||x>(free?.87:MAX_X)||y<(free?.18:MIN_Y)||y>(free?.84:MAX_Y))return null
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff||!validSettings(op,limit,mix,route)||
      !['calm','cruise'].includes(pace)||!Number.isInteger(step)||step<0||step>12||
      !['brief','flight','play','gear','clear'].includes(phase)||!Number.isInteger(stars)||stars<step||
      !Number.isInteger(down)||down<0||down>stars||!Array.isArray(kit)||kit.length>3)return null
    const stage=Math.floor((step-Number(phase==='gear'||phase==='clear'))/3)
    if(stage!==kit.length||(phase==='clear')!==(step===12)||((phase==='gear'||phase==='brief')&&step%3)||
      stars>step+300*(step+Number(phase==='play'))||(free?!validOrbit(orbit):orbit!==null))return null
    const r:Flight={book:readBook(book,phase,stage),pilot,assist,x,y,seed,op,mix,limit,pace,step,kit,phase,stars,down,orbit,route}
    if(!destinations(r.book).includes(route))return null
    if(r.book.picks.some((k,i)=>!offer({...r,step:3*(i+1),kit:r.book.picks.slice(0,i)}).includes(k)))r.book.picks=[]
    if(kit.some((k:Kit,i:number)=>!offer({...r,step:3*(i+1),kit:kit.slice(0,i)}).includes(k)))return null
    return r
  }catch{return null}
}

export const MIN_X=.165, MAX_X=.835, MIN_Y=.54, MAX_Y=.82
export const radius=(count:number)=>count===2?.144:.117
export const lane=(i:number,count:number)=>(i+.5)/count
// The guide and hit test both use this normalized coordinate space. Assistance
// only aligns to the nearest shield, without looking at its answer.
export function targetAt(x:number,count:number,assist:boolean) {
  const i=Math.min(count-1,Math.max(0,Math.floor(count*x)))
  const center=lane(i,count)
  const aim=assist?center:x
  return {aim,index:Math.abs(aim-center)<=radius(count)?i:-1}
}
