import React from 'react'
import * as bio from './biology'

type Props={s:bio.Save;b:bio.Battle;t:(ja:string,en:string)=>string}

export default function CounterCoach({s,b,t}:Props){
 if(b.school!=='mineCaptain'||b.id!=='basalt'||b.outcome||!b.foe.counter)return null
 const me=bio.ally(b)
 const options=me.hand.map((slot,i)=>({i,slot,card:me.cards[slot],hit:bio.preview(s,b,i)}))
  .filter(x=>bio.cost(x.card,b)<=b.energy)
 const attacks=options.filter(x=>x.hit.counter>0)
 if(!attacks.length)return null
 let wait:string|undefined
 // A damaging card with block receives the counter BEFORE its guard applies.
 for(const guard of options.filter(x=>x.hit.block>0&&!x.hit.raw)){
  const copy=structuredClone(b),unit=bio.ally(copy)
  // A draw can reshuffle. Never consume the player's ambient random stream.
  unit.seed=1
  bio.playCard(s,copy,guard.i)
  if(copy.outcome)continue
  for(const attack of attacks){
   const at=unit.hand.indexOf(attack.slot)
   if(at<0)continue
   const damage=attack.hit.counter
   const pair=guard.card.name+' → '+attack.card.name
   if(bio.cost(attack.card,copy)>copy.energy){
    wait=t(attack.card.name+'の↩は自分に'+damage+'。今は'+guard.card.name+'で守り、攻撃は見送ろう。',
     attack.card.name+' costs '+damage+' HP in counters. Guard with '+guard.card.name+' and skip attacking this turn.')
    continue
   }
   const after=bio.preview(s,copy,at).counter
   if(after<damage)return <small data-counter-coach="">{pair}{t(' の順で自分への反撃',' cuts counter damage ')}↩{damage} → {after}</small>
  }
 }
 return wait?<small data-counter-coach="">{wait}</small>:null
}
