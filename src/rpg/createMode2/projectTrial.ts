import {addPlayer,applyAction,type Action,type World} from '../engine';
import {buildCreativeScenarioWorld} from '../creative';
import {CREATE_ACTION_IDS,type CreateActionId} from './actionPolicy';
import {createProjectActionAllowed} from './actionGuard';
import {parseCreateProjectDefinition} from './projectDefinition';

const implemented=new Set<CreateActionId>([
  'blockPlace','blockBreak','itemGather',
]);
type TrialError='invalid'|'unsupported'|'spawn';
export type ProjectTrial = Readonly<{
  world:World;
  canPlace:boolean;
  canGather:boolean;
  submit:(action:Action,now?:number)=>boolean;
}>;
/** Local test on a separate world. Deliberately not a network admission surface. */
export function createLocalProjectTrial(input:unknown,now=Date.now()):
  {ok:true;value:ProjectTrial}|{ok:false;reason:TrialError} {
  const definition=parseCreateProjectDefinition(input);
  if(!definition)return {ok:false,reason:'invalid'};
  if(definition.scenario.rules.goal||definition.metadata.timeLimitSeconds!==null||
    definition.metadata.minPlayers>1||CREATE_ACTION_IDS.some(id=>definition.actionPolicy.actions[id]&&!implemented.has(id)))
    return {ok:false,reason:'unsupported'};
  const id='local-create-trial';
  let world:World;
  try {
    world=buildCreativeScenarioWorld(definition.scenario,undefined,now);
    if(!addPlayer(world,id,'試運転'))return {ok:false,reason:'spawn'};
    world.hostId=id;
    if(!applyAction(world,id,{type:'rpg-start'},now))return {ok:false,reason:'spawn'};
  }catch{return {ok:false,reason:'spawn'};}
  const submit=(action:Action,stamp=Date.now())=>{
    const p=world.players[id];
    if(!p||!createProjectActionAllowed(definition.actionPolicy,action,{flying:!!p.creativeFlight,jumping:!!p.position3D?.vy}))return false;
    return applyAction(world,id,action,stamp);
  };
  const {blockPlace,blockBreak,itemGather}=definition.actionPolicy.actions;
  return {ok:true,value:Object.freeze({world,submit,canPlace:blockPlace,canGather:blockBreak&&itemGather})};
}
