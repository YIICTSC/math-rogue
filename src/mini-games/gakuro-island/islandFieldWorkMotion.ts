import type {IslandReward} from './islandActionFeedback';

type FieldReward=Pick<IslandReward,'id'|'cue'>;
const WORK_CUES=new Set<FieldReward['cue']>(['wood','stone','dig']);
const FIELD_WORK_MS=650;

/** Render-only one-shot. A hidden/menu frame, new action or walking interrupts
 * the clip without replaying the old reward when the scene resumes. */
export function createIslandFieldWorkClock(){
 let newest=0,active=0,ends=0;
 return (reward:FieldReward|undefined,now:number,blocked=false):number|undefined=>{
  if(!reward||blocked||!Number.isFinite(now)){
   if(reward)newest=Math.max(newest,reward.id);
   active=0;return;
  }
  if(reward.id>newest){
   newest=reward.id;active=WORK_CUES.has(reward.cue)?reward.id:0;ends=now+FIELD_WORK_MS;
  }
  if(active!==reward.id||now>=ends){active=0;return;}
  return active||undefined;
 };
}
