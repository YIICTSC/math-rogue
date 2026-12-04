import type {TrainingInput} from './fantasiaTrainingCombat';

const ITEMS=['practice','spark','shield','empty'] as const;
export type TrainingHandItem=typeof ITEMS[number];
export type TrainingHand='left'|'right';
export type TrainingLoadout=Readonly<Record<TrainingHand,TrainingHandItem>>;
type Strike=Extract<TrainingHandItem,'practice'|'spark'>;
type Edges=Readonly<Partial<Record<TrainingHand,boolean>>>;
type HandControls=Readonly<{held?:Edges;pressed?:Edges;dodge?:boolean}>;
type HandAction=Pick<TrainingInput,'action'|'guard'>;
const isItem=(value:unknown):value is TrainingHandItem=>ITEMS.some(item=>value===item);
const isStrike=(item:TrainingHandItem):item is Strike=>item==='practice'||item==='spark';

export const DEFAULT_TRAINING_LOADOUT:TrainingLoadout=Object.freeze({left:'shield',right:'practice'});

/** Session-only. Changing one slot neither exchanges the other nor grants a persistent item. */
export function equipTrainingHand(s:TrainingLoadout,hand:unknown,item:unknown):TrainingLoadout {
 if((hand!=='left'&&hand!=='right')||!isItem(item)||s[hand]===item)return s;
 return Object.freeze({...s,[hand]:item});
}

/** Input translation for the training mode. Callers must supply fresh edges after focus/resume. */
export function trainingActionFromHands(s:TrainingLoadout,input:HandControls):HandAction {
 if(input.dodge===true)return {action:'dodge',guard:false};
 const guarding=(input.held?.left===true&&s.left==='shield')||(input.held?.right===true&&s.right==='shield');
 if(guarding)return {guard:true};
 const left=input.pressed?.left===true&&isStrike(s.left)?s.left:undefined;
 const right=input.pressed?.right===true&&isStrike(s.right)?s.right:undefined;
 if(left&&right&&left!==right)return {guard:false};
 const action=left??right;
 return action?{action,guard:false}:{guard:false};
}
