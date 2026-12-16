import * as bio from './biology'

// Three distinct opening plans drawn from real research tower decks.
// No round calls the campaign's settlement, inventory or persistence API.
export const circuit=[{floor:1,door:0},{floor:3,door:1},{floor:5,door:0}] as const
export const rival=(leg:number)=>bio.towerFloors[circuit[leg].floor-1][circuit[leg].door].id

export function openRelay(s:bio.Save){
 if(!bio.towerOpen(s)||!s.squad.length)return
 return {used:[] as number[],scores:[] as Score[],stage:undefined as Stage|undefined}
}
export type Relay=NonNullable<ReturnType<typeof openRelay>>
type Stage={local:bio.Save;b:bio.Battle;runner:number}
type Score={runner:number;damage:number;bonus:number}
export function available(s:bio.Save,r:Relay){
 if(!bio.towerOpen(s)||r.stage||r.scores.length>=circuit.length)return []
 return s.squad.filter(i=>!!s.roster[i]&&!r.used.includes(i))
}
export function enterLeg(s:bio.Save,r:Relay,index:number):Relay|undefined{
 if(!available(s,r).includes(index))return
 // The main tower may be paused on any floor. Build a disposable tower
 // in a deep clone and keep only this runner's real deck and stats.
 const local:bio.Save={...structuredClone(s),tower:undefined}
 const {floor,door}=circuit[r.scores.length]
 if(!bio.openTower(local,[index],bio.towerRevision(local))||!local.tower?.run)return
 local.tower.run.floor=floor
 const b=bio.startFloor(local,door,0,bio.towerRevision(local))
 if(!b)return
 b.demo=true
 return {...r,stage:{local,b,runner:index}}
}
export function playRelay(r:Relay,at:number|'pass'):Relay|undefined{
 if(!r.stage||!r.stage.b.demo||!bio.towerOpen(r.stage.local)||r.stage.b.outcome||r.scores.length>=circuit.length)return
 const stage=structuredClone(r.stage)
 const {b,local,runner}=stage,me=bio.ally(b)
 if(at==='pass')bio.endTurn(local,b)
 else{
  if(!Number.isInteger(at)||at<0||at>=me.hand.length)return
  const card=me.cards[me.hand[at]]
  if(!card||bio.cost(card,b)>b.energy)return
  bio.playCard(local,b,at)
 }
 if(!b.outcome&&b.turn<=2)return {...r,stage}
 const damage=Math.max(0,b.foe.max-b.foe.hp)
 const bonus=Math.floor(20*me.hp/me.max)
 const used=[...r.used,runner]
 return {scores:[...r.scores,{runner,damage,bonus}],used:used.length>=local.squad.length?[]:used,stage:undefined}
}
export const score=(r:Relay)=>r.scores.reduce((sum,x)=>sum+x.damage+x.bonus,0)
