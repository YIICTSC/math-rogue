import * as bio from './biology'
import type {Save} from './biology'

export const experiments=['guard','heal','order'] as const
export type Experiment=typeof experiments[number]
const answers:Record<Experiment,readonly number[]>={guard:[0,1,6],heal:[3,6,5],order:[4,1]}
export const labOpen=(s:Save)=>bio.atRiver(s)&&bio.riverPair.every(id=>s.seen.includes(id))
const flag=(task:Experiment)=>1<<experiments.indexOf(task)
export const completed=(s:Save,task:Experiment)=>!!((s.riverTrials??0)&flag(task))

// No live save or battle enters the simulator. Build a throwaway team, then
// replace the shuffled hands and piles. Never call settle, learn, or castNet.
function table(task:Experiment){
 const bug=task==='guard'
 const id=bug?'caddis':'rootlet',foe=bug?'rootlet':'caddis'
 const s=bio.start(id)
 const friend=s.roster[0]
 Object.assign(friend,{xp:10,nature:2})
 const b=bio.encounter(s,foe)
 b.demo=true
 const a=bio.ally(b)
 a.hand=bug?[1,3]:task==='heal'?[3]:[1,4]
 a.pile=[0,0,0,1,2]
 b.foe.hand=[0];b.foe.pile=[0,1,2,3]
 if(!bug)a.seeds=2
 if(task==='heal')a.hp-=5
 function play(slot:number){
  // A previous card may have moved the second one to a different hand index.
  const pos=a.hand.indexOf(slot)
  if(pos<0)return
  const prediction=bio.preview(s,b,pos),serial=b.serial,hp=a.hp,target=b.foe.hp
  bio.playCard(s,b,pos)
  if(b.serial!==serial+1||!b.actualDeltas)return
  const actual={...b.actualDeltas}
  if(prediction.loss!==target-b.foe.hp||prediction.heal!==actual.heal||
     prediction.guardSpent!==actual.guardSpent||prediction.fruit!==actual.fruit||
     prediction.weak!==actual.weak||prediction.block!==actual.block)return
  return {actual,hpGain:a.hp-hp}
 }
 if(bug)play(1)
 return {s,b,a,id,foe,play} as const
}

// Deliberately return only pre-action facts to the question screen.
export function problem(task:Experiment){
 const {s,b,a,id,foe}=table(task)
 return {id,foe,level:bio.level(s.roster[0]),energy:b.energy,hp:a.hp,max:a.max,guard:a.guard,
  seeds:a.seeds,choices:answers[task],cards:a.hand.map(slot=>a.cards[slot]),
  incoming:bio.intent(b).name,incomingDamage:bio.enemyPreview(s,b).raw}
}

export function evaluate(task:Experiment,answer:number){
 if(!experiments.includes(task)||!answers[task].includes(answer))return
 const {s,b,a,play}=table(task)
 if(task==='guard'){
  const before=a.guard,hit=play(3)
  if(!hit)return
  const spent=hit.actual.guardSpent
  return {task,answer,before,spent,left:a.guard,damage:hit.actual.damage,
   correct:answer===a.guard&&before===7&&spent===6&&a.guard===1&&b.energy===1}
 }
 if(task==='heal'){
  const before=a.hp,hit=play(3)
  if(!hit)return
  const used=hit.actual.fruit
  return {task,answer,before,used,hp:a.hp,healed:hit.hpGain,
   correct:answer===hit.hpGain&&used===2&&a.seeds===0&&hit.hpGain===5&&a.hp===a.max&&b.energy===2}
 }
 const first=play(answer),second=play(answer===1?4:1)
 if(!first||!second)return
 // Resolution overwrites actualDeltas and ticks weakness down. Compare both
 // the pre-action weakness and the HP change, never the HP change alone.
 const weak=b.foe.weak,hp=a.hp,seeds=a.seeds,guard=a.guard
 const forecast=bio.enemyPreview(s,b)
 bio.endTurn(s,b)
 const loss=hp-a.hp
 return {task,answer,weak,loss,seeds,guard,remaining:b.foe.weak,raw:forecast.raw,
  correct:weak===4&&second.actual.weak===4&&forecast.loss===loss&&loss===0&&b.turn===2}
}
export type Verdict=NonNullable<ReturnType<typeof evaluate>>

// Only the three completion bits belong in the actual journal. The parent
// writes its copy before publishing it, so a failed write cannot grant credit.
export function recordTrial(s:Save,task:Experiment,answer:number){
 if(!labOpen(s)||completed(s,task)||!evaluate(task,answer)?.correct)return false
 s.riverTrials=(s.riverTrials??0)|flag(task)
 return true
}
