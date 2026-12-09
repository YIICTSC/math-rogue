import {buildCreativeScenarioWorld} from '../creative';
import {parseCreativeScenario} from '../creativeScenario';
import {applyAction,type Action,type World} from '../engine';
import {isMachinePart} from '../machineryParts';
import type {RpgAdventureSetup} from '../setup';
import {VOXEL_CATALOG} from '../voxelCatalog';
import {createProjectActionAllowed} from './actionGuard';
import type {CreateActionPolicyV1} from './actionPolicy';
import {parseOnlinePublication,type OnlinePublicationV1} from './onlinePublication';

const allowedBlocks = new Set(Object.keys(VOXEL_CATALOG).filter(block =>
  !isMachinePart(block) && block!=='lift_platform' && block!=='warehouse_chest' &&
  block!=='irrigator' && block!=='magma_block' && block!=='bubbling_stone',
));

/** Prepare a clean session from authored terrain and rules, not a saved runtime.
 * A host's launch setup (including a classroom assignment) is private and does
 * not carry over into this session. Admission and room lifecycle live elsewhere.
 */
export function prepareOnlineBuildWorld(
  scenarioInput:unknown, publicationInput:unknown, _setup?:RpgAdventureSetup, now=Date.now(),
): {world:World;publication:OnlinePublicationV1}|null {
  try {
    const scenario=parseCreativeScenario(scenarioInput);
    const publication=parseOnlinePublication(publicationInput);
    if(!scenario||!publication||publication.seating.lateJoin!=='closed')return null;
    const {rules}=scenario, flags=publication.actionPolicy.actions;
    if(rules.goal!==null||rules.combat!=='off'||rules.allowFlight||
      rules.materials!==publication.materials||
      (rules.allowBuild!==false)!==flags.blockPlace||(rules.allowBreak!==false)!==flags.blockBreak)return null;
    // Do not activate machines or fluid/hazard blocks indirectly by loading them
    // as map edits. Keep the original project unchanged and decline this launch.
    if(scenario.world.edits.some(({block})=>block!==null&&!allowedBlocks.has(block)))return null;
    const world=buildCreativeScenarioWorld(scenario,undefined,now);
    return {world,publication};
  }catch{return null;}
}

const allowedTypes:ReadonlySet<Action['type']>=new Set([
  'move','voxel-move','voxel-snap','voxel-place','voxel-break','life-work','life-hit','life-cancel',
]);

export function isOnlineBuildActionType(type:unknown):type is Action['type'] {
  return typeof type==='string'&&allowedTypes.has(type as Action['type']);
}

/** Apply only active, participating players' basic building and gathering.
 * This checks capabilities; the regular engine still owns proximity, energy,
 * occupancy, spawn, terrain protection, and material accounting.
 */
export function applyOnlineBuildAction(
  world:World, policy:CreateActionPolicyV1, id:string, action:Action, stamp=Date.now(),
):boolean {
  if(!world.creativeScenario||!world.started||world.ended||!Object.hasOwn(world.players,id))return false;
  const player=world.players[id];
  if(!player||player.spectator||!action||!isOnlineBuildActionType(action.type))return false;
  if(!createProjectActionAllowed(policy,action,{flying:!!player.creativeFlight,jumping:!!player.position3D?.vy}))return false;
  if(action.type==='voxel-place'&&(!action.block||!allowedBlocks.has(action.block)))return false;
  return applyAction(world,id,action,stamp);
}
