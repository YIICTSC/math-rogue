import {validAux,type Aux} from './auxiliary'
import {cleanPostcards,postcardsFor,type Postcard} from './endingAlbum'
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
  |'seeker'|'burst'|'orb'|'ricochet'|'nova'|'drill'|'medic'|'net'|'veil'|'beacon'|'turbo'|'twin'
export type Pace = 'calm'|'cruise'
export const hidden=['mist','flare'] as const
type Secret=typeof hidden[number]
export const outer=['garden','ruins','rings','forge'] as const
export type Route = 'calm'|'storm'|'vein'|'ice'|Secret|typeof outer[number]

// The flight journal is part of the same local checkpoint. No asset URL
// or player-provided string is ever read from a save.
export const endings=['dawn','escort','trail','stars','storm','ice'] as const
export type Ending=typeof endings[number]
type Plan={op:Op;limit:Limit;mix:MathOp[];route:Route}
type Journal={
  pages:Ending[]; fresh:Ending[]; path:Plan[]
  guide:Plan[]; picks:Kit[]; secrets:Secret[]; finds?:Route[]
  album?:Postcard[]; albumFresh?:Postcard[]
}
export const emptyBook=():Journal=>({pages:[],fresh:[],path:[],guide:[],picks:[],secrets:[]})
export function qualify(r:Flight):Ending[]{
  const visits=r.book.path.map(p=>p.route)
  const results:Ending[]=['dawn']
  if(r.kit.includes('scout')||r.kit.includes('shield'))results.push('escort')
  if(new Set(visits).size>=3)results.push('trail')
  if(r.stars>=32)results.push('stars')
  if(visits.filter(x=>x==='storm').length>=(r.voyage===6?1:2))results.push('storm')
  if(visits.filter(x=>x==='ice').length>=(r.voyage===6?1:2))results.push('ice')
  return results
}
function finish(r:Flight):Flight{
  const earned=qualify(r)
  const fresh=earned.filter(k=>!r.book.pages.includes(k))
  const album=cleanPostcards(r.book.album)
  const albumFresh=postcardsFor(r).filter(id=>!album.includes(id))
  return {...r,phase:'clear',book:{...r.book,fresh,pages:[...r.book.pages,...fresh],album:[...album,...albumFresh],albumFresh}}
}
export type Replay='again'|'practice'|'surprise'
export function replay(r:Flight,kind:Replay,nextSeed:number):Flight{
  if(r.phase!=='clear')return r
  const key=kind==='practice'?r.seed:nextSeed===r.seed?nextSeed%0xffffffff+1:nextSeed
  const base=voyage(key,r.op,r.limit,r.pace,r.pilot,r.assist)
  if(r.voyage===6||kind!=='practice')base.voyage=6
  const turns=shuffled(allDestinations(r.book),key)
  const plans=Array.from({length:4},(_,i)=>{
    // Surprise varies the sky, not the school subjects that were enabled.
    const p=r.book.path[i-(4-r.book.path.length)]??r
    return {op:p.op,limit:p.limit,mix:[...p.mix],route:kind==='surprise'?turns[i]:p.route}
  })
  const book={...emptyBook(),pages:[...r.book.pages],secrets:[...r.book.secrets],
    guide:kind==='again'?[]:plans,picks:kind==='practice'?[...r.kit]:[]}
  if(r.book.finds)Object.assign(book,{finds:[...r.book.finds]})
  if(r.book.album?.length)Object.assign(book,{album:[...r.book.album]})
  // Practising an interrupted V4 trip preserves its original draws.
  if(kind==='practice'&&r.pool!==5){delete base.pool;delete base.difficulty}
  else base.difficulty=r.difficulty??'safe'
  return {...base,...plans[0],book}
}
function readBook(book:Journal|undefined,phase:Flight['phase'],stage:number):Journal{
  const clean=emptyBook()
  if(!book||typeof book!=='object'){
    if(phase==='clear')clean.pages=['dawn']
    return clean
  }
  if(Array.isArray(book.secrets))clean.secrets=hidden.filter(k=>book.secrets.includes(k))
  if(Array.isArray(book.finds))clean.finds=[...new Set(book.finds.filter(k=>allDestinations(clean).includes(k)))]
  function plans(list:Plan[],max:number){
    if(!Array.isArray(list)||list.length>max||!list.every(p=>p&&allDestinations(clean).includes(p.route)&&validSettings(p.op,p.limit,p.mix,p.route)))return []
    return list.map(({op,limit,mix,route})=>({op,limit,mix,route}))
  }
  clean.path=plans(book.path,phase==='brief'?stage:stage+1)
  clean.guide=plans(book.guide,4)
  if(Array.isArray(book.picks)&&book.picks.length===3&&book.picks.every(k=>kits.includes(k)))clean.picks=book.picks
  const album=cleanPostcards(book.album)
  if(album.length)clean.album=album
  if(Array.isArray(book.pages))clean.pages=[...new Set(book.pages.filter(k=>endings.includes(k)))]
  if(phase==='clear'){
    if(!clean.pages.includes('dawn'))clean.pages.unshift('dawn')
    const albumFresh=cleanPostcards(book.albumFresh).filter(k=>album.includes(k))
    if(albumFresh.length)clean.albumFresh=albumFresh
    if(Array.isArray(book.fresh))clean.fresh=[...new Set(book.fresh.filter(k=>clean.pages.includes(k)))]
  }
  return clean
}

export type Difficulty='safe'|'hard'|'extreme'
export const durability=(d?:Difficulty,v?:6)=>d==='extreme'?2:d==='hard'?5:d==='safe'&&v===6?10:0
type StageRecord={stars:number;down:number;damage:number;misses:number}
export type Flight = {
  aux?:Aux
  difficulty?:Difficulty;stats?:StageRecord
  book:Journal; pool?:5; voyage?:6
  pilot:string; assist:boolean; x:number; y:number
  seed:number; op:Op; mix:MathOp[]; limit:Limit; pace:Pace; step:number; kit:Kit[]
  phase:'brief'|'flight'|'play'|'gear'|'clear'|'result'|'crash'; stars:number; down:number
  orbit:Orbit|null; route:Route
}
const classics:Kit[] = ['wing','magnet','prism','scout','shield','pierce','cool','frost']
export const kits:Kit[] = [...classics,'seeker','burst','orb','ricochet','nova','drill','medic','net','veil','beacon','turbo','twin']
export const modes:MathOp[]=['add','sub','mul','div']
export const routes:Route[]=['calm','storm','vein','ice']
// Four public lanes stay connected at every checkpoint (including old practice
// routes). Only the local pilot journal can supply a secret jump coordinate.
export const destinations=(book:Journal):Route[]=>[...routes,...book.secrets]
export const allDestinations=(book:Journal):Route[]=>[...destinations(book),...outer]
// The version is per expedition, not per save key. Old picks, practice,
// and an offer already open before this update must validate as before.
export const offer=(r:Flight)=>shuffled((r.pool===5?kits:classics).filter(k=>!r.kit.includes(k)),r.seed^Math.imul(r.step,971)).slice(0,3)
export const wave=(r:Flight)=>r.kit.length
export const launch=(seed:number,op:Op,limit:Limit,pace:Pace,pilot='high-school-warrior',assist=false):Flight=>
  ({book:emptyBook(),pilot,assist,x:.5,y:.76,seed,op,mix:['add','sub'],limit,pace,step:0,kit:[],phase:'brief',stars:0,down:0,route:'calm',orbit:null})
// V1–V4 can finish and rehearse the exact old 12-question course. Only a
// fresh expedition starts the 24-question format with the expanded draft.
export const voyage=(...args:Parameters<typeof launch>):Flight=>({...launch(...args),pool:5,difficulty:'safe'})
export const expedition=(...args:Parameters<typeof launch>):Flight=>({...voyage(...args),voyage:6})
export const visited=(r:Flight,k:Route)=>r.voyage===6&&r.book.path.some(p=>p.route===k)
export function nextRoute(r:Flight,preferred?:Route):Route{
  const choices=allDestinations(r.book)
  if(preferred&&choices.includes(preferred)&&!visited(r,preferred))return preferred
  const i=choices.indexOf(r.route)
  return [...choices.slice(i+1),...choices.slice(0,i+1)].find(k=>!visited(r,k))??'calm'
}
export const span=(r:{pool?:5})=>r.pool===5?6:3
export const radioStep=(r:Flight)=>r.pool===5?Math.floor(r.step/2):r.step
export const bossRound=(r:Flight,step=r.step)=>r.pool===5?step%6>=3:Math.floor(step/3)===3
function validSettings(op:Op,limit:Limit,mix:MathOp[],route:Route){
  return [...modes,'mix'].includes(op)&&[5,9,10,20].includes(limit)&&[...routes,...hidden,...outer].includes(route)&&
    Array.isArray(mix)&&mix.length>=2&&mix.length<=4&&new Set(mix).size===mix.length&&mix.every(k=>modes.includes(k))
}
export function depart(r:Flight,op:Op,limit:Limit,mix:MathOp[],route:Route):Flight{
  if(r.phase!=='brief'||visited(r,route)||!allDestinations(r.book).includes(route)||!validSettings(op,limit,mix,route))return r
  const plan={op,limit,mix:[...mix],route}
  const next={...r,...plan,book:{...r.book,path:[...r.book.path,plan]},x:.5,y:.76}
  if(r.pool===5)next.stats={stars:r.stars,down:r.down,damage:0,misses:0}
  return {...next,phase:'flight',orbit:startOrbit(next)}
}
// Contact damage only exists during flight. A collision invulnerability
// window belongs to the orbit and persists in its mid-leg checkpoint.
export function hull(r:Flight){
  return Math.max(0,durability(r.difficulty,r.voyage)-(r.stats?.damage??0)-(r.orbit?.hits??0))
}
export function checkHull(r:Flight):Flight{
  if(r.phase!=='flight'||!r.stats||!durability(r.difficulty,r.voyage)||hull(r)>0)return r
  return {...r,...(r.orbit?.aux?{aux:r.orbit.aux}:{}),phase:'crash',orbit:null,stats:{...r.stats,damage:durability(r.difficulty,r.voyage)},x:.5,y:.76}
}
export function retryStage(r:Flight):Flight{
  if(r.phase!=='crash'||!r.stats)return r
  const {stats,...rest}=r
  // The same problem set and draft are replayable, not farmable.
  return {...rest,phase:'brief',stars:stats.stars,down:stats.down,step:r.kit.length*6,
    book:{...r.book,path:r.book.path.slice(0,-1)}}
}
export function tried(r:Flight):Flight{
  if(r.phase!=='play'||!r.stats)return r
  const bit=1<<(r.step%6)
  if(r.stats.misses&bit)return r
  return {...r,stats:{...r.stats,misses:r.stats.misses|bit}}
}
export function nextStage(r:Flight):Flight{
  if(r.phase!=='result')return r
  const {stats,...next}=r
  return r.step===24?finish(next):{...next,phase:'gear'}
}
export function engage(r:Flight):Flight{
  if(r.phase!=='flight'||!r.orbit)return r
  const end=checkHull(r)
  if(end!==r)return end
  const {signal,picked}=r.orbit
  const secrets=hidden.filter(k=>r.book.secrets.includes(k)||(k==='mist'?signal:picked))
  const finds=r.orbit.surveyed?{finds:[...new Set([...(r.book.finds??[]),r.route])]}:{}
  const tally=r.stats?{stats:{...r.stats,damage:r.stats.damage+r.orbit.hits}}:{}
  return {...r,...tally,...(r.orbit.aux?{aux:r.orbit.aux}:{}),book:{...r.book,secrets,...finds},phase:'play',x:Math.max(MIN_X,Math.min(MAX_X,r.x)),y:.76,orbit:null,
    stars:r.stars+r.orbit.stars,down:r.down+r.orbit.down}
}
export function shoot(r:Flight,n:number):Flight{
  if(r.phase!=='play'||question(r.seed,r.step,r.op,r.limit,r.mix).answer!==n)return r
  const step=r.step+1
  const next={...r,step,stars:r.stars+1}
  if(r.pool===5&&step%6===0)return {...next,phase:'result'}
  if(step===4*span(r))return finish(next)
  if(step%span(r)===0)return {...next,phase:'gear'}
  if(r.voyage!==6&&r.pool===5&&step%6>=3)return {...next,phase:'play',orbit:null,x:.5,y:.76}
  return {...next,phase:'flight',orbit:startOrbit(next)}
}
export function equip(r:Flight,k:Kit):Flight{
  if(r.phase!=='gear'||!offer(r).includes(k))return r
  const guide=r.book.guide[wave(r)+1]
  const route=r.voyage===6?nextRoute(r,guide?.route):guide?.route??r.route
  return {...r,...guide,route,phase:'brief',kit:[...r.kit,k]}
}
export function decode(raw:string|null):Flight|null{
  if(!raw||raw.length>48000)return null
  try{
    const {pilot,assist,x,y,seed,op,mix,limit,pace,step,kit,phase,stars,down,orbit,route,book,pool,difficulty,stats,voyage,aux}=JSON.parse(raw)
    if(voyage!==undefined&&(pool!==5||voyage!==6))return null
    if(pool!==undefined&&pool!==5)return null
    const stride=span({pool})
    const free=phase==='flight'
    if(voyage!==6&&pool===5&&(free||phase==='crash')&&step%stride>=3)return null
    if(typeof pilot!=='string'||!PROTAGONISTS.some(h=>h.id===pilot&&/^(high-school|magic)-/.test(h.id))||
      typeof assist!=='boolean'||!Number.isFinite(x)||!Number.isFinite(y)||
      x<(free?.13:MIN_X)||x>(free?.87:MAX_X)||y<(free?.18:MIN_Y)||y>(free?.84:MAX_Y))return null
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff||!validSettings(op,limit,mix,route)||
      !['calm','cruise'].includes(pace)||!Number.isInteger(step)||step<0||step>4*stride||
      !['brief','flight','play','gear','clear','result','crash'].includes(phase)||!Number.isInteger(stars)||stars<step||
      !Number.isInteger(down)||down<0||down>stars||!Array.isArray(kit)||kit.length>3)return null
    const result=phase==='result'
    const stage=Math.floor((step-Number(phase==='gear'||phase==='clear'||result))/stride)
    if(pool!==5&&(result||phase==='crash'||difficulty!==undefined||stats!==undefined))return null
    if(pool===5&&!['safe','hard','extreme'].includes(difficulty))return null
    if(stage!==kit.length||(phase==='clear')!==(step===4*stride&&!result)||((phase==='gear'||phase==='brief'||result)&&step%stride)||
      stars>step+300*(step+Number(phase==='play'))||(free?!validOrbit(orbit):orbit!==null))return null
    const r:Flight={book:readBook(book,phase,stage),pilot,assist,x,y,seed,op,mix,limit,pace,step,kit,phase,stars,down,orbit,route}
    if(aux!==undefined){
      if(voyage!==6||!validAux(aux,seed)||aux.bombStage>stage||aux.legs.some((n:number)=>n>=6*(stage+1)))return null
      r.aux=aux
    }
    if(orbit?.aux!==undefined&&(!validAux(orbit.aux,seed)||orbit.aux.bombStage>stage||
      orbit.aux.legs.some((n:number)=>n>=6*(stage+1))))return null
    if(free&&aux&&!orbit.aux)return null
    if(pool===5){
      r.pool=5;r.difficulty=difficulty
      if(voyage===6){
        r.voyage=6
        const visits=r.book.path.map(p=>p.route)
        if(visits.length!==stage+Number(phase!=='brief')||new Set(visits).size!==visits.length||
          (phase==='brief'?visits.includes(route):visits.at(-1)!==route)||
          (free&&orbit.total!==1200))return null
      }else if(free&&orbit.total===1200)return null
      if(result||phase==='crash'||free||phase==='play'){
        const max=durability(difficulty,voyage)
        const through=result?6:step%6+Number(phase==='play')
        if(!stats||![stats.stars,stats.down,stats.misses,stats.damage].every(n=>Number.isInteger(n)&&n>=0)||
          stats.down>down||stats.down>stats.stars||stats.stars<stage*6||stats.stars>stars-step+stage*6||
          stats.misses>=2**through||stats.damage>900||
          (phase==='crash'&&(!max||stats.damage!==max))||
          (phase!=='crash'&&max&&stats.damage+(orbit?.hits??0)>=max))return null
        r.stats={stars:stats.stars,down:stats.down,damage:stats.damage,misses:stats.misses}
      }else if(stats!==undefined)return null
    }
    if(!allDestinations(r.book).includes(route))return null
    if(r.book.picks.some((k,i)=>!offer({...r,step:stride*(i+1),kit:r.book.picks.slice(0,i)}).includes(k)))r.book.picks=[]
    if(kit.some((k:Kit,i:number)=>!offer({...r,step:stride*(i+1),kit:kit.slice(0,i)}).includes(k)))return null
    // Only a validated, already-completed save can earn the new migration cards.
    if(r.phase==='clear'){
      const earned=postcardsFor(r), stored=r.book.album??[]
      r.book.album=[...new Set([...stored,...earned])]
      if(r.book.albumFresh)r.book.albumFresh=r.book.albumFresh.filter(k=>earned.includes(k))
    }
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
