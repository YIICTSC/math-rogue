import * as bio from './biology'
import {family} from './guide'

type Tr=(ja:string,en:string)=>string

// Candidate only. Reading the field note can't move, recruit, or reorder partners.
export function iwamineEvidence(s:bio.Save,school:bio.School,t:Tr){
 if((school!=='cityMember'&&school!=='cityCaptain')||!bio.mineOpen(s)||!bio.cityOpen(s)||
    !bio.cityNotes(s)||!s.circuit||!bio.canDuel(s,school))return
 const known=(['geode','mole'] as const).filter(id=>s.seen.includes(id)&&s.observed.includes(id))
 if(!known.length)return
 const order=[...s.squad,...s.roster.map((_,i)=>i).filter(i=>!s.squad.includes(i))]
 const offered=new Set<bio.Id>()
 const picks=order.flatMap(index=>{
  const p=s.roster[index]
  if(!p||!s.seen.includes(p.id)||!s.caught.includes(p.id))return []
  const root=family(p.id).root
  if(!known.some(id=>id===root)||offered.has(root))return []
  const element=bio.species[p.id][1]
  const cards=bio.catalog(p)
  // Fixed and custom slots both belong to the actual deck; never treat a
  // neutral, status-only or merely learnable move as a type advantage.
  const deck=bio.deck(p)
  const slot=deck.find(n=>{
   const card=cards[n]
   return card&&!bio.neutral(n)&&(card.damage??0)>0&&(card.element??element)==='岩'
  })
  if(slot===undefined)return []
  offered.add(root)
  const card=cards[slot]
  return [{index,partyIndex:s.squad.indexOf(index),id:p.id,name:bio.name(p.id),slot,card:card.name,
   attack:bio.affinity(card.element??element,'雷'),incoming:bio.affinity('雷',element)}]
 }).slice(0,2)
 const fallback=picks.length?undefined:{id:known[0],label:t('岩峰の観察記録を見る','View Iwamine field notes')}
 return {picks,fallback}
}
