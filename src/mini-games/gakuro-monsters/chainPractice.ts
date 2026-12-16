import * as bio from './biology'
import type {Board} from './strategyBoard'

export const rounds=3
export type Step={board:Board;label:string;turn:number;hit:number;loss:number;guard:number}
export const finished=({b}:Board)=>!!b.outcome||b.turn>rounds

// Isolate each checkpoint including both shuffle streams. Undo and retry
// therefore never advance the real save or deal an easier hand.
export function advance(board:Board,at:number|'pass'):Step|undefined {
 if(!board.b.demo||finished(board))return
 const next=structuredClone(board)
 const {local,b}=next,me=bio.ally(b)
 const myHP=me.hp,foeHP=b.foe.hp,turn=b.turn
 let label:string
 if(at==='pass'){
  label=bio.intent(b).name
  bio.endTurn(local,b)
 }else{
  if(!Number.isInteger(at)||at<0||at>=me.hand.length)return
  const card=me.cards[me.hand[at]]
  if(!card||bio.cost(card,b)>b.energy)return
  label=card.name
  bio.playCard(local,b,at)
 }
 return {board:next,label,turn,hit:foeHP-b.foe.hp,loss:myHP-me.hp,guard:me.guard}
}
