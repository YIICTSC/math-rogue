import { battleTiming,type BattleCue,type BattleEvent } from './battleFeedback';
import type { IslandAction,OneBlock } from './oneBlockState';

/** One Block has its own turn/receipt state machine, not the Adventure battle
 * event stream. Translate only a real accepted same-battle strike or ward,
 * proven by the reducer's resource/HP/turn changes. Do not touch game state. */
export function oneBlockDefenseVoiceCue(before:OneBlock,after:OneBlock,action:IslandAction):BattleCue|null {
 const old=before.activeDefense,next=after.activeDefense;
 if(before===after||!old||!next||after.revision!==before.revision+1||next.serial!==old.serial||next.turns!==old.turns+1||next.lastAction!==action.type)return null;
 const hero={side:'hero'} as const;
 const foe={side:'foe',index:old.wave} as const;
 const events:BattleEvent[]=[];
 if(action.type==='defense-strike'&&after.energy===before.energy-1){
  const hit=next.wave!==old.wave?old.hp:old.hp-next.hp;
  if(hit>0)events.push({art:'slash',from:hero,to:foe,outcome:'hit',hp:-hit});
 }else if(action.type==='defense-ward'&&after.stock.stone===before.stock.stone-1&&(next.ward||next.feedback==='blocked')){
  events.push({art:'guard',from:hero,to:hero,outcome:'power'});
 }
 // Accepted movement/breath/meal are deliberately silent, but their fresh
 // revision interrupts any previous battle cry. Rejected actions return null;
 // the caller must not publish them. Result/retreat already have no live map.
 return {revision:after.revision,events,...battleTiming(events)};
}
