import {addPlayer,applyAction,type Action,type World} from '../engine';
import {buildCreativeScenarioWorld} from '../creative';
import {bodyClear,floorAt,voxelWater} from '../voxel';
import {createMatch,advanceMatch,type MatchState,type MatchMarker,type MatchPosition} from './matchRules';
import {createModeTemplate,validateCreateModeTemplate,type CreateModeTemplateV1} from './templateCatalog';

export type RaceTrialMarker=Readonly<{
  id:string;kind:'spawn'|'checkpoint'|'goal';at:MatchPosition;
}>;
export type RaceTrialSnapshot=Readonly<{
  match:MatchState;
  checkpointCount:number;passedCheckpoints:number;elapsedMs:number;finished:boolean;falls:number;
}>;
export type LocalRaceTrial=Readonly<{
  world:World;selfId:string;markers:readonly RaceTrialMarker[];
  submit:(action:Action,now?:number)=>boolean;
  tick:(now?:number)=>boolean;
  snapshot:()=>RaceTrialSnapshot;
  restart:(now?:number)=>RaceTrialResult;
}>;
export type RaceTrialResult={ok:true;value:LocalRaceTrial}|{ok:false;reason:'invalid'|'spawn'};
const id='local-create-race';
const validTime=(time:number)=>Number.isSafeInteger(time)&&time>=0;
const markerRadius=1.15;
const radiusTag=({at}:RaceTrialMarker):MatchMarker=>({position:at,radius:markerRadius});
const copyAt=({x,y,z}:MatchPosition):MatchPosition=>({x,y,z});

export function createLocalRaceTrial(now=Date.now()):RaceTrialResult {
  const sky=createModeTemplate('sky-athletics');
  return sky?createLocalGoalRaceTrial(sky,now):{ok:false,reason:'invalid'};
}

/** Shared ordered-goal trial for a trusted source template. Never published or connected
 * to online admission; only a terrain copy is given to the existing RPG authority. */
export function createLocalGoalRaceTrial(input:CreateModeTemplateV1,now=Date.now()):RaceTrialResult {
  let source:CreateModeTemplateV1;
  try {source=structuredClone(input);if(validateCreateModeTemplate(source).length)return {ok:false,reason:'invalid'};}
  catch {return {ok:false,reason:'invalid'};}
  const {objective,respawn,bounds,scenario,participants}=source;
  if(!validTime(now)||objective.kind!=='goal-order'||respawn.kind!=='checkpoint'||participants.minimum!==1||
    scenario.rules.allowFlight||scenario.rules.allowBuild!==false||scenario.rules.allowBreak!==false||
    scenario.rules.combat!=='off'||!scenario.rules.goal)return {ok:false,reason:'invalid'};
  const markers:RaceTrialMarker[]=[];
  for(const ident of [respawn.fallbackSpawn,...objective.checkpoints,objective.goal]){
    const object=source.objects.find(o=>o.id===ident);
    if(!object||object.kind!=='spawn'&&object.kind!=='checkpoint'&&object.kind!=='goal')return {ok:false,reason:'invalid'};
    markers.push(Object.freeze({id:object.id,kind:object.kind,at:Object.freeze(copyAt(object.at))}));
  }
  const [spawn,...route]=markers;
  const goal=route.at(-1),checkpoints=route.slice(0,-1);
  if(!goal||!checkpoints.length||
    markers.some(({at},i)=>markers.slice(0,i).some(other=>Math.hypot(at.x-other.at.x,at.y-other.at.y,at.z-other.at.z)<=2*markerRadius))||
    [spawn.at.x,spawn.at.y,spawn.at.z].some((value,i)=>value!==[scenario.world.start.x,scenario.world.start.y,scenario.world.start.z][i]))
    return {ok:false,reason:'invalid'};
  let world:World;
  try {
    // The public room intentionally rejects goal rules. Only the sandbox
    // receives terrain + restrictive rules; this local reducer owns the goal.
    world=buildCreativeScenarioWorld({...scenario,rules:{...scenario.rules,goal:null}},undefined,now);
    for(const {at:{x,y,z}} of markers){
      const cx=Math.floor(x),cz=Math.floor(z),water=voxelWater(world,cx,cz,y);
      if(x!==cx+.5||z!==cz+.5||floorAt(world,cx,cz,y+.001,y-.001)!==y||!bodyClear(world,cx,cz,y)||
        water&&water.surface>y)return {ok:false,reason:'spawn'};
    }
    if(!addPlayer(world,id,'試運転'))return {ok:false,reason:'spawn'};
    world.hostId=id;
    if(!applyAction(world,id,{type:'rpg-start'},now))return {ok:false,reason:'spawn'};
  }catch {return {ok:false,reason:'spawn'};}
  const begun=createMatch({end:scenario.rules.goal.mode,checkPoints:checkpoints.map(radiusTag),goal:radiusTag(goal),
    respawn:{mode:'checkpoint',start:spawn.at}},[{id}],now);
  if(!begun)return {ok:false,reason:'invalid'};
  let match:MatchState=begun;
  let lastDirectionalInput=Number.NEGATIVE_INFINITY;
  const gravityIdleDelayMs=110;
  const me=world.players[id];
  const point=():MatchPosition|undefined=>{
    const p=me.position3D;
    return p&&p.y!==undefined&&[p.x,p.y,p.z].every(Number.isFinite)?{x:p.x,y:p.y,z:p.z}:undefined;
  };
  const progress=(stamp:number,from?:MatchPosition)=>{
    const position=point();
    const defeated=!position||position.y<respawn.fallBelow||
      (['x','y','z'] as const).some(axis=>position[axis]<bounds.min[axis]||position[axis]>bounds.max[axis]);
    // Observe only physics positions resulting from real player movement. Never
    // draw a scoring segment across a respawn or world correction.
    match=advanceMatch(match,{tick:match.lastTick+1,now:stamp,
      players:[defeated?{id,defeated:true}:{id,position,from}]});
    const returned=match.respawns.find(directive=>directive.id===id)?.position;
    if(returned){
      me.x=Math.floor(returned.x);me.y=Math.floor(returned.z);
      me.position3D={...returned,surface2D:true,layered2D:true};
      me.lastMove=stamp;
      world.revision++;
    }
  };
  const canAdvance=(stamp:number)=>!match.result&&validTime(stamp)&&stamp>=match.lastNow;
  const submit=(action:Action,stamp=Date.now())=>{
    if(!canAdvance(stamp)||!action||typeof action!=='object')return false;
    const previous=point();
    let changed=false;
    if(action.type==='voxel-move'&&Number.isFinite(action.dx)&&Number.isFinite(action.dy)&&
      Math.hypot(action.dx,action.dy)<=.45){
      if(action.dx!==0||action.dy!==0)lastDirectionalInput=stamp;
      else if(stamp-lastDirectionalInput<gravityIdleDelayMs)return false;
      changed=applyAction(world,id,{type:'voxel-move',dx:action.dx,dy:action.dy},stamp);
    }else if(action.type==='move'&&Number.isInteger(action.dx)&&Number.isInteger(action.dy)&&
      Math.abs(action.dx)+Math.abs(action.dy)===1){
      lastDirectionalInput=stamp;
      changed=applyAction(world,id,{type:'voxel-move',dx:action.dx*.32,dy:action.dy*.32},stamp);
    }else if(action.type==='voxel-jump')changed=applyAction(world,id,{type:'voxel-jump'},stamp);
    if(!changed)return false;
    const next=point();
    const continuous=previous&&next&&Math.hypot(next.x-previous.x,next.y-previous.y,next.z-previous.z)<1;
    progress(stamp,continuous?previous:undefined);
    return true;
  };
  const tick=(stamp=Date.now())=>{
    if(!canAdvance(stamp)||stamp===match.lastNow)return false;
    const previous=point();
    // RPG jump gravity advances on voxel movement. Supply a stationary movement
    // frame only while airborne so releasing the keys still lands/recovers.
    // Do not consume the engine's movement cooldown while directional
    // input is arriving. Otherwise alternating 50ms UI/timer frames can stall jumps.
    if(me.position3D?.vy&&stamp-lastDirectionalInput>=gravityIdleDelayMs)
      applyAction(world,id,{type:'voxel-move',dx:0,dy:0},stamp);
    const next=point();
    const continuous=previous&&next&&Math.hypot(next.x-previous.x,next.y-previous.y,next.z-previous.z)<1;
    progress(stamp,continuous?previous:undefined);
    return true;
  };
  const snapshot=():RaceTrialSnapshot=>({
    match,checkpointCount:checkpoints.length,passedCheckpoints:match.competitors[0].checkpoints,
    elapsedMs:(match.result?.endedAt??match.lastNow)-match.startedAt,
    finished:match.result!==null,falls:match.competitors[0].respawnCount,
  });
  return {ok:true,value:Object.freeze({
    world,selfId:id,markers:Object.freeze(markers),submit,tick,snapshot,
    restart:(stamp=Date.now())=>createLocalGoalRaceTrial(source,stamp),
  })};
}
