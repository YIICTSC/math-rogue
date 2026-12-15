import * as bio from './biology'

type Block='ended'|'active'|'down'|'used'|'energy'

// Optional swap buttons only. A fainted lead is replaced for free by check(),
// not by swap(). Neither path redeals. swap writes top-level fields only.
export function switchPreview(s:bio.Save,b:bio.Battle,index:number){
 if(!Number.isInteger(index)||index<0||!b.allies[index])return
 const partner=bio.partyFor(s,b,index)
 if(!partner)return
 const incoming=b.allies[index],next={...b}
 bio.swap(next,index)
 const reason:Block|null=b.outcome?'ended':index===b.active?'active':
  incoming.hp<=0?'down':b.swapped?'used':b.energy<1?'energy':null
 const enabled=next.active===index&&index!==b.active
 // No projected card when switching is disallowed. When it is allowed,
 // even zero energy can leave a free card, unless frost raises its cost.
 const hand=enabled?incoming.hand.map((slot,at)=>{
  const card=incoming.cards[slot],cost=bio.cost(card,next)
  return {at,name:card.name,cost,affordable:cost<=next.energy}
 }):[]
 return {name:partner.nickname||bio.name(partner.id),variant:!!partner.variant,hp:incoming.hp,
  enabled,reason,cost:1 as const,remaining:next.energy,hand,first:hand.find(card=>card.affordable)}
}
