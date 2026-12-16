import {canWalk,getConditions,getIslandForState,getResidents,type IslandResident,type IslandState,type Item} from './engine';
import {MAX_FRIENDSHIP,RESIDENT_GIFT_ITEMS,RESIDENT_LIKES,type FriendshipRecord,type ResidentGift,type ResidentId} from './friendshipCatalog';
import {spendIslandEnergy} from './islandEnergy';
export {RESIDENT_GIFT_ITEMS,RESIDENT_LIKES} from './friendshipCatalog';

export type FriendshipCode='talked'|'already-talked'|'gifted'|'unknown-resident'|'too-far'|'clock-rollback'|'already-gifted'|'invalid-gift'|'no-item'|'need-energy';
export interface FriendshipResult {
  state:IslandState; code:FriendshipCode; resident?:IslandResident; gift?:ResidentGift; liked?:boolean; delta?:number; message?:string;
}
const empty:FriendshipRecord={points:0,lastTalkDay:0,lastGiftDay:0};
const known=(id:string):id is ResidentId=>Object.hasOwn(RESIDENT_LIKES,id);
const giftItems:readonly string[]=RESIDENT_GIFT_ITEMS;
const validGift=(id:string):id is ResidentGift=>giftItems.includes(id);
const nearby=(state:IslandState,resident:IslandResident)=>canWalk(getIslandForState(state),state.position)&&
  Math.abs(resident.x-state.position.x)+Math.abs(resident.z-state.position.z)<=1;
export function residentFriendship(state:IslandState,id:string) {
  const day=getConditions(state).day;
  const record=known(id)?state.friendships[id]??empty:empty;
  const {points}=record;
  const level:0|1|2|3=points>=24?3:points>=12?2:points>=4?1:0;
  const likes:readonly Item[]=known(id)?RESIDENT_LIKES[id]:[];
  return {points,level,talkedToday:day===record.lastTalkDay,giftedToday:day===record.lastGiftDay,likes};
}

export function talkToResident(state:IslandState,id:string):FriendshipResult {
  if(!known(id))return {state,code:'unknown-resident'};
  const resident=getResidents(state).find(npc=>npc.id===id);
  if(!resident||!nearby(state,resident))return {state,code:'too-far'};
  const {day}=getConditions(state);
  const current=state.friendships[id]??empty;
  const message=resident.name+'「'+resident.dialogue+'」';
  if(day<state.friendshipDay||day<current.lastTalkDay)return {state,code:'clock-rollback',resident,message};
  if(day===current.lastTalkDay)return {state,code:'already-talked',resident,message,delta:0};
  const points=Math.min(MAX_FRIENDSHIP,current.points+1);
  return {state:{...state,friendshipDay:day,friendships:{...state.friendships,[id]:{...current,points,lastTalkDay:day}}},
    code:'talked',resident,message,delta:points-current.points};
}

export function giveResidentGift(state:IslandState,id:string,item:string):FriendshipResult {
  if(!known(id))return {state,code:'unknown-resident'};
  const resident=getResidents(state).find(npc=>npc.id===id);
  if(!resident||!nearby(state,resident))return {state,code:'too-far'};
  if(!validGift(item))return {state,code:'invalid-gift'};
  const {day}=getConditions(state),current=state.friendships[id]??empty;
  if(day<state.friendshipDay||day<current.lastGiftDay)return {state,code:'clock-rollback',resident};
  if(day===current.lastGiftDay)return {state,code:'already-gifted',resident};
  if(!Number.isInteger(state.inventory[item])||state.inventory[item]<1)return {state,code:'no-item',resident};
  const paid=spendIslandEnergy(state);
  if(!paid)return {state,code:'need-energy',resident};
  const likes:readonly Item[]=RESIDENT_LIKES[id],liked=likes.includes(item);
  const points=Math.min(MAX_FRIENDSHIP,current.points+(liked?3:2));
  return {state:{...paid,inventory:{...state.inventory,[item]:state.inventory[item]-1},friendshipDay:day,
    friendships:{...state.friendships,[id]:{...current,points,lastGiftDay:day}}},
    code:'gifted',resident,gift:item,liked,delta:points-current.points,
    message:resident.name+(liked?'「わあ、これ大好き！ ありがとう！」':'「ありがとう。大切にするね。」')};
}
