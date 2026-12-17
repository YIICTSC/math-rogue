import {actFieldCombat, type FieldAction, type FieldCombat} from './fantasiaFieldCombat';
import {readLivingWorld} from './fantasiaLivingWorld';

// A battle-local flag, never part of the expedition or the save payload.
export type CompanionCombat=FieldCombat & {aidUsed?:boolean;aidNote?:string};

export function actWithCompanion(before:CompanionCombat,action:FieldAction,locale?:string):CompanionCombat {
  const step:CompanionCombat=actFieldCombat(before,action);
  if(step===before)return before; // Invalid input must not reset aid or advance combat.
  const next=step.aidNote?{...step,aidNote:undefined}:step;
  const follower=readLivingWorld(before.campaign.living)?.follower;
  if(!follower||before.aidUsed||next.turn<=before.turn||next.status==='won')return next;
  const L=(ja:string,en:string,hi:string)=>locale==='ENGLISH'?en:locale==='HIRAGANA'?hi:ja;

  // Only reimburse damage/resources from this turn. Re-entering and retreating
  // cannot replenish a depleted bar for free.
  if(follower==='mina'&&next.status==='active'&&next.taken>0){
    const n=Math.min(12,next.taken,next.maxHp-next.hp);
    if(n>0)return {...next,hp:next.hp+n,aidUsed:true,
      aidNote:L('ミナの手当て','Mina’s first aid','ミナの てあて')+' · HP +'+n};
  }
  if(follower==='sora'&&next.status==='active'&&(action==='spell'||action==='ward')){
    const n=Math.min(10,before.mp-next.mp,next.maxMp-next.mp);
    if(n>0)return {...next,mp:next.mp+n,aidUsed:true,
      aidNote:L('ソラの星明かり','Sora’s starlight','ソラの ほしあかり')+' · MP +'+n};
  }
  if(follower==='nagi'&&next.taken>0){
    const note=L('ナギが攻撃を防いだ！','Nagi blocked the hit!','ナギが まもった！');
    return {...next,hp:next.hp+next.taken,taken:0,status:'active',log:note,aidUsed:true,aidNote:note};
  }
  return next;
}
