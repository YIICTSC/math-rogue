import * as bio from './biology'

// Move a physical card already dealt or still in the draw pile. Never create
// an extra copy, even for a highly customised deck with five identical cards.
function offer(side: ReturnType<typeof bio.ally>, slot:number, at:number){
 const source=side.hand.includes(slot)?side.hand:side.pile
 const from=source.indexOf(slot)
 if(from<0)return
 const old=side.hand[at]
 side.hand[at]=slot
 source[from]=old
}

export function openBoard(save:bio.Save,index:number,seed=1){
 if(!Number.isSafeInteger(index)||!save.roster[index]||!Number.isSafeInteger(seed)||seed<1||seed>0xffffffff)return
 const local=structuredClone(save)
 // A reserve keeps its registration number. This is not a party transfer.
 local.squad=[index]
 const b=bio.paperEncounter(local,seed)
 const me=bio.ally(b)
 // The first demonstration always offers an attack and a guard against
 // the family's basic attack. Subsequent hands use the normal draw order.
 if(seed===1){
  offer(me,0,0)
  offer(me,1,1)
  offer(b.foe,0,0)
 }else if(new Set(me.hand).size===1){
  offer(me,me.hand[0]===0?1:0,1)
 }
 return {local,b,index,seed}
}

export type Board=NonNullable<ReturnType<typeof openBoard>>
export function tryMove(board:Board,at:number){
 // Copy the complete opening including the two discard shuffle streams.
 // No callbacks into the app, catch, rewards, study, or save machinery.
 const {local,b}=structuredClone(board)
 const me=bio.ally(b),slot=me.hand[at]
 if(!b.demo||b.outcome||!Number.isInteger(at)||slot===undefined||bio.cost(me.cards[slot],b)>b.energy)return
 const before=me.hp,target=b.foe.hp,energy=b.energy
 const forecast=bio.preview(local,b,at)
 const intent=bio.intent(b).name
 bio.playCard(local,b,at)
 const move=b.actualDeltas!
 const spent=energy-b.energy
 // The reply forecast accounts for guard and status effects the card gave
 // us. Preserve the direct hit separately from either side's end-turn HP.
 const reply=b.outcome?undefined:bio.enemyPreview(local,b)
 bio.endTurn(local,b)
 const actual=reply&&!reply.cancelled?b.actualDeltas:undefined
 return {at,slot,b,spent,forecast,move,intent,reply,actual,
  selfChange:me.hp-before,foeChange:b.foe.hp-target,draw:me.hp===0&&b.foe.hp===0}
}
export type Plan=NonNullable<ReturnType<typeof tryMove>>
