import {fantasiaBlocked,terrainHeight} from './fantasiaEngine';
import type {FantasiaCampaign} from './fantasiaCampaign';
import {fines,livingAction,readLivingWorld,residentsAt,type ResidentId} from './fantasiaLivingWorld';
import {fantasiaSky,validFantasiaMinute} from './fantasiaTime';

export const LIVING_CHEST=Object.freeze({x:2,z:6});
type Position={x:number;z:number};
type Actor=Position&{id:ResidentId};
export type LivingFieldAction='take'|'return'|'pay'|'service';
type Campaign=FantasiaCampaign&{borrowed?:boolean};
export type LivingFieldResult={
  ok:boolean;campaign:Campaign;minutes:number;cost:number;witnesses:ResidentId[];
  reason:'taken'|'witnessed'|'returned'|'paid'|'served'|'invalid'|'tooFar'|'missing'|'busy'|'funds'|'noDebt'
};

function valid(p:Position){
  return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&!fantasiaBlocked(p.x,p.z,terrainHeight(p.x,p.z),.05);
}
// Test terrain along the ray at eye level. Check walls and tree trunks too.
function withinSight(a:Position,b:Position,range:number){
  if(!valid(a)||!valid(b))return false;
  const distance=Math.hypot(a.x-b.x,a.z-b.z);
  if(distance>range)return false;
  const steps=Math.ceil(distance/.2),h=terrainHeight(a.x,a.z)+1.46,dy=terrainHeight(b.x,b.z)+1.13-h;
  for(let i=1;i<steps;i++){
    const f=i/steps,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,y=h+dy*f;
    if(y<=terrainHeight(x,z)||fantasiaBlocked(x,z,y,.06))return false;
  }
  return true;
}
export function nearbyLivingChest(player:Position){return withinSight(player,LIVING_CHEST,2.5);}

export function performLivingAction(campaign:Campaign,worldMinute:number,player:Position,
  actors:readonly Actor[],action:LivingFieldAction):LivingFieldResult {
  const fail=(reason:LivingFieldResult['reason']):LivingFieldResult=>({ok:false,campaign,minutes:0,cost:0,witnesses:[],reason});
  const {living,inventory}=campaign;
  if(!readLivingWorld(living)||!validFantasiaMinute(worldMinute)||!Array.isArray(actors)||!valid(player)||
    !Number.isSafeInteger(inventory.coins)||inventory.coins<0||inventory.coins>999999)return fail('invalid');
  if(action==='take'||action==='return'){
    if(!nearbyLivingChest(player))return fail('tooFar');
    if(action==='return'){
      if(!campaign.borrowed)return fail('missing');
      const next={...campaign,living:{...living,bounty:Math.max(0,living.bounty-fines.theft)}};
      delete next.borrowed;
      return {ok:true,campaign:next,cost:0,minutes:0,witnesses:[],reason:'returned'};
    }
    // No stacking, sale, or bypass of pre-existing restitution.
    if(campaign.borrowed||living.bounty)return fail('busy');
    // A person en route can still see us, even if the timetable already lists the destination.
    // Only independent observers report offenses, not a companion in the player's party.
    const sky=fantasiaSky(worldMinute);
    const range=(sky.phase==='day'?12:sky.phase==='night'?6:9)*(sky.weather==='mist'?.7:1);
    const visible=actors.filter(a=>withinSight(a,player,range)).map(a=>a.id);
    const witnesses:ResidentId[]=[];
    let consequence=living;
    for(const r of residentsAt(living,worldMinute)){
      if(r.place==='party'||r.task==='sleep'||!visible.includes(r.id))continue;
      // Evaluate each report against the original snapshot: one fine per act, not per observer.
      const report=livingAction(living,worldMinute,{type:'offense',crime:'theft',place:r.place,visible:[r.id]});
      if(!report.ok)return fail('invalid');
      consequence=report.state;
      witnesses.push(...report.witnesses);
    }
    return {ok:true,campaign:{...campaign,living:consequence,borrowed:true},cost:0,minutes:0,
      witnesses,reason:witnesses.length?'witnessed':'taken'};
  }
  if(action!=='pay'&&action!=='service')return fail('invalid');
  if(!living.bounty)return fail('noDebt');
  const awake=residentsAt(living,worldMinute).some(r=>r.id==='nagi'&&r.task!=='sleep');
  if(!awake||!actors.some(a=>a?.id==='nagi'&&withinSight(a,player,3)))return fail('tooFar');
  const result=livingAction(living,worldMinute,action==='pay'?{type:'pay',coins:inventory.coins}:{type:'service'});
  if(!result.ok)return fail('funds');
  const next={...campaign,living:result.state,inventory:{...inventory,coins:inventory.coins-result.cost}};
  delete next.borrowed;
  return {ok:true,campaign:next,cost:result.cost,minutes:result.minutes,witnesses:[],reason:action==='pay'?'paid':'served'};
}
