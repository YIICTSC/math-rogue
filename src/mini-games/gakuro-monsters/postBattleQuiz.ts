import type {Id,Save} from './biology'

export type EarnedExperience={index:number;id:Id;settledXP:number;xp:number}

/** Award against the battle settlement delta, never against lifetime XP or a newly recruited partner. */
export function battleExperience(before:Save,after:Save):EarnedExperience[]{
 return before.roster.flatMap((member,index)=>{
  const next=after.roster[index],xp=(next?.xp??0)-member.xp
  return next?.id===member.id&&Number.isSafeInteger(xp)&&xp>0?[{index,id:member.id,settledXP:next.xp,xp}]:[]
 })
}

export function addBattleQuizBonus(save:Save,earned:readonly EarnedExperience[],correct:number){
 if(correct!==3||new Set(earned.map(row=>row.index)).size!==earned.length||earned.some(row=>
  !Number.isSafeInteger(row.xp)||row.xp<=0||save.roster[row.index]?.id!==row.id||save.roster[row.index].xp!==row.settledXP))return 0
 let total=0
 for(const row of earned){
  const bonus=Math.floor(row.xp/5)
  save.roster[row.index].xp+=bonus;total+=bonus
 }
 return total
}
