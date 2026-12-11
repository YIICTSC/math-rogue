import type {IslandReward} from './islandActionFeedback';

type FieldReward=Pick<IslandReward,'id'|'cue'>;
const WORK_CUES=new Set<FieldReward['cue']>(['wood','stone','dig']);
const FIELD_WORK_MS=650;
// The reward can briefly outlive the render surface on a fast title → field
// round trip. Keep the one-shot identity without retaining the reward itself.
const presented=new WeakSet<FieldReward>();

/** Render-only one-shot. A hidden/menu frame, new action or walking interrupts
 * the clip without replaying the old reward when the scene resumes. */
export function createIslandFieldWorkClock(){
 let newest=0,active=0,ends=0;
 return (reward:FieldReward|undefined,now:number,blocked=false):number|undefined=>{
  if(!reward||blocked||!Number.isFinite(now)){
   if(reward){
    newest=Math.max(newest,reward.id);
    if(WORK_CUES.has(reward.cue))presented.add(reward);
   }
   active=0;return;
  }
  if(reward.id>newest){
   newest=reward.id;
   const start=WORK_CUES.has(reward.cue)&&!presented.has(reward);
   if(start)presented.add(reward);
   active=start?reward.id:0;ends=now+FIELD_WORK_MS;
  }
  if(active!==reward.id||now>=ends){active=0;return;}
  return active||undefined;
 };
}
