/** The caller applies returned coin and clock deltas alongside the state in one save. */
export type ResidentId = 'mina' | 'sora' | 'nagi';
export type Place = 'village' | 'inn' | 'woods' | 'ridge';
export type LivingWorld = Readonly<{bounty:number; follower:ResidentId|null; serviceCount:number}>;
type Shift = readonly [number, Place, 'sleep'|'work'|'rest'|'patrol'];
const schedules:Record<ResidentId,readonly Shift[]> = {
  mina: [[0,'inn','sleep'],[330,'village','work'],[720,'inn','rest'],[780,'village','work'],[1050,'village','rest'],[1260,'inn','sleep']],
  sora: [[0,'inn','sleep'],[390,'woods','patrol'],[600,'village','rest'],[780,'ridge','work'],[1080,'inn','rest'],[1320,'inn','sleep']],
  nagi: [[0,'village','patrol'],[300,'inn','sleep'],[780,'inn','rest'],[960,'village','patrol'],[1200,'inn','work']],
};
export const residentNames = {mina:'ミナ',sora:'ソラ',nagi:'ナギ'} as const;
const ids = Object.keys(schedules) as ResidentId[];
export const fines = {theft:15,trespass:5,assault:40} as const;
export function initialLivingWorld():LivingWorld { return {bounty:0,follower:null,serviceCount:0}; }
export function readLivingWorld(raw:unknown):LivingWorld|null {
  if(!raw || typeof raw!=='object'||Array.isArray(raw)) return null;
  const {bounty,follower,serviceCount}=raw as LivingWorld;
  if(!Number.isInteger(bounty)||bounty<0||bounty>999||!Number.isInteger(serviceCount)||serviceCount<0||serviceCount>9999) return null;
  if(follower!==null && (!ids.includes(follower)||bounty!==0)) return null;
  return {bounty,follower,serviceCount};
}
export function residentsAt(state:LivingWorld,worldMinute:number) {
  const minute=Number.isFinite(worldMinute)?((worldMinute%1440)+1440)%1440:0;
  return ids.map(id=>{
    const shifts=schedules[id];
    let shift=shifts[0];
    for(const entry of shifts) if(entry[0]<=minute) shift=entry;
    const following=state.follower===id;
    return {id,name:residentNames[id],place:following?'party' as const:shift[1],
      task:following?'follow' as const:shift[2],
      available:!state.follower && !state.bounty && shift[2]==='rest'};
  });
}
export type LivingAction =
  | {type:'recruit'|'dismiss'; id:ResidentId}
  | {type:'offense'; crime:keyof typeof fines; place:Place; visible:readonly ResidentId[]}
  | {type:'pay'; coins:number}
  | {type:'service'};
/** visible = awake candidates within sight supplied by the scene. Send once per incident, not per frame.
 * A companion leaves after a witnessed offense. Service works off 20 coins per two in-game hours.
 * Recruitment is initiated in conversation; the caller owns proximity checks. */
export function livingAction(state:LivingWorld,worldMinute:number,action:LivingAction) {
  const result=(next:LivingWorld|null,cost=0,minutes=0,witnesses:ResidentId[]=[])=>({
    state:next??state,ok:next!==null,cost,minutes,witnesses,
  });
  if(!Number.isFinite(worldMinute)||!readLivingWorld(state))return result(null);
  const residents=residentsAt(state,worldMinute);
  switch(action.type){
    case 'recruit':
      return result(residents.some(r=>r.id===action.id&&r.available)?{...state,follower:action.id}:null);
    case 'dismiss':
      return result(state.follower!==null&&state.follower===action.id?{...state,follower:null}:null);
    case 'offense': {
      if(!Object.prototype.hasOwnProperty.call(fines,action.crime)||!Array.isArray(action.visible))return result(null);
      const witnesses=residents.filter(r=>r.place===action.place&&r.task!=='sleep'&&action.visible.includes(r.id)).map(r=>r.id);
      return result(witnesses.length?{...state,bounty:Math.min(999,state.bounty+fines[action.crime]),follower:null}:state,0,0,witnesses);
    }
    case 'pay':
      return state.bounty && Number.isSafeInteger(action.coins)&&action.coins>=state.bounty
        ? result({...state,bounty:0},state.bounty):result(null);
    case 'service':
      return state.bounty?result({...state,bounty:Math.max(0,state.bounty-20),serviceCount:Math.min(9999,state.serviceCount+1)},0,120):result(null);
    default:return result(null);
  }
}
