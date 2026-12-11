import {CREATIVE_SCENARIO_GOAL_RADIUS,parseCreativeScenario,type ScenarioPosition} from '../creativeScenario';
import {MAP_HEIGHT,MAP_WIDTH} from '../worldDimensions';
import {WORLD_SCALE} from '../worldLandscape';
import {parseCreateProjectDefinition} from './projectDefinition';
import {parseRaceCourseDefinition} from './raceCourseDefinition';
import {validateCreateModeTemplate,type CreateModeTemplateObject,type CreateModeTemplateV1} from './templateCatalog';

export type AuthoredRaceError='project'|'route'|'unsupported'|'marker-overlap'|'spawn'|'checkpoint'|'goal';
export type AuthoredRaceResult=
  | {ok:true;template:CreateModeTemplateV1}
  | {ok:false;reason:AuthoredRaceError;checkpointIndex?:number};

const MIN_WORLD_Y=-18;
const marker=(id:string,kind:'spawn'|'checkpoint'|'goal',at:ScenarioPosition):CreateModeTemplateObject=>({
  id,kind,at:{x:at.x,y:at.y,z:at.z},
});

/**
 * Projects keep their own rules and map. This projects only the approved map,
 * author's route, and display copy into a new one-person parkour trial.
 * Unsupported online, competitive, and timer settings fail closed. Flight,
 * building and combat are always disabled for this parkour preview, irrespective
 * of the original builder's normal permissions.
 *
 * Coordinates are feet height and centered on a block. This step checks the
 * author references/coordinates without running the game. Call
 * createLocalGoalRaceTrial(result.template) next for authoritative physical
 * checks (solid dry floor and body clearance) and the separate running world.
 */
export function deriveAuthoredGoalRaceTemplate(input:unknown,routeInput?:unknown):AuthoredRaceResult {
  const project=parseCreateProjectDefinition(input);
  if(!project)return {ok:false,reason:'project'};
  const {metadata,scenario}=project;
  if(metadata.minPlayers!==1||metadata.timeLimitSeconds!==null||scenario.rules.combat!=='off')
    return {ok:false,reason:'unsupported'};
  const route=routeInput===undefined?project.raceCourse:parseRaceCourseDefinition(routeInput);
  if(!route)return {ok:false,reason:'route'};
  if(!route.start)return {ok:false,reason:'spawn'};
  if(!route.goal)return {ok:false,reason:'goal'};
  if(!route.checkpoints.length)return {ok:false,reason:'checkpoint'};
  const {start,checkpoints,goal}=route;
  const ordered=[start,...checkpoints,goal];
  for(let i=1;i<ordered.length;i++){
    const a=ordered[i];
    if(ordered.slice(0,i).some(b=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=2*CREATIVE_SCENARIO_GOAL_RADIUS))
      return {ok:false,reason:'marker-overlap',...(i<=checkpoints.length?{checkpointIndex:i-1}:{})};
  }
  const checkIds=checkpoints.map((_,i)=>'checkpoint-'+(i+1));
  const copy=parseCreativeScenario({
    version:1,world:{...scenario.world,start},rules:{
      materials:'gather',allowFlight:false,allowBuild:false,allowBreak:false,combat:'off',
      goal:{position:goal,mode:'all'},
    },
  });
  if(!copy)return {ok:false,reason:'route'};
  const toDisplay=(label:string)=>({ja:label,en:label,hi:label});
  const template:CreateModeTemplateV1={
    version:1,id:'authored-goal-race',genre:'parkour',
    title:toDisplay(metadata.title),
    summary:metadata.description?toDisplay(metadata.description):{
      ja:'チェックポイントを順に通ってゴールへ。',en:'Pass the checkpoints in order to finish.',hi:'チェックポイントを じゅんばんに とおって ゴールへ。',
    },
    bounds:{min:{x:0,y:MIN_WORLD_Y,z:0},max:{x:MAP_WIDTH,y:WORLD_SCALE.ceiling+1,z:MAP_HEIGHT}},
    participants:{minimum:1,maximum:1,lateJoin:'spectate'},
    environment:{daylight:'fixed-day',startsAtHour:12},
    objective:{kind:'goal-order',checkpoints:checkIds,goal:'finish'},
    respawn:{kind:'checkpoint',fallbackSpawn:'start',fallBelow:Math.max(MIN_WORLD_Y,Math.min(...ordered.map(p=>p.y))-8)},
    startingEquipment:[],
    objects:[
      marker('start','spawn',start),
      ...checkpoints.map((at,i)=>marker(checkIds[i],'checkpoint',at)),
      marker('finish','goal',goal),
    ],
    scenario:copy,
  };
  return validateCreateModeTemplate(template).length?{ok:false,reason:'route'}:{ok:true,template};
}
