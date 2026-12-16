import * as bio from './biology'

type Block='ended'|'active'|'down'|'used'|'energy'

export function switchPreview(s:bio.Save,b:bio.Battle,index:number){
 if(!Number.isInteger(index)||index<0||!b.allies[index])return
 const partner=bio.partyFor(s,b,index)
 if(!partner)return
 const incoming=b.allies[index]
 const reason:Block|null=b.outcome?'ended':index===b.active?'active':
  incoming.hp<=0?'down':b.swapped?'used':b.energy<1?'energy':null
 const enabled=bio.canSwap(b,index)
 // Forecast the attack against the incoming ally. This does not draw cards
 // or advance live battle state.
 const forecast=enabled?bio.enemyPreview(s,{...b,active:index}):undefined
 // An incoming ally ticks poison/burn after the opponent's action, including
 // newly applied status. Preserve the direct forecast and show the total too.
 const move=forecast&&!forecast.cancelled?bio.intent(b):undefined
 const residual=move&&forecast?Math.max(0,Math.min(incoming.hp-forecast.loss,
   incoming.venom+(move.poison||0)+(incoming.burn+forecast.burn>0?2:0))):0
 const shown=forecast?{...forecast,statusLoss:residual,totalLoss:forecast.loss+residual}:undefined
 return {name:partner.nickname||bio.name(partner.id),variant:!!partner.variant,hp:incoming.hp,
  enabled,reason,cost:1 as const,forecast:shown}
}
