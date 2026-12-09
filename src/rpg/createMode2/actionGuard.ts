import type { Action } from '../engine';
import {
  parseCreateActionPolicy, type CreateActionFlags, type CreateActionId,
} from './actionPolicy';

/** Do not derive these bits from an incoming action packet. */
export type CreateProjectMotion = Readonly<{ flying?: boolean; jumping?: boolean }>;
export type CreateProjectEffect =
  | 'enemyDamage' | 'playerDamage' | 'fallDamage' | 'waterDamage'
  | 'environmentDamage' | 'naturalRecovery' | 'respawn' | 'learningCredit';

const effectCapabilities = {
  enemyDamage: 'enemyCombat', playerDamage: 'playerCombat',
  fallDamage: 'fallDamage', waterDamage: 'waterDamage',
  environmentDamage: 'environmentDamage', naturalRecovery: 'naturalRecovery', respawn: 'respawn',
  learningCredit: 'learning',
} as const satisfies Record<CreateProjectEffect, CreateActionId>;

function plainRecord(value: unknown): value is object {
  if (typeof value !== 'object' || value === null) return false;
  const proto=Object.getPrototypeOf(value);
  return proto===Object.prototype || proto===null;
}
function dataField(value: object, key: string): PropertyDescriptor | undefined {
  const field=Object.getOwnPropertyDescriptor(value,key);
  if(field && (!field.enumerable || !Object.hasOwn(field,'value'))) throw new TypeError('Invalid action field');
  return field;
}
function enabled(flags: CreateActionFlags, ...capabilities: CreateActionId[]) {
  return capabilities.every(capability=>flags[capability]===true);
}

/** Capability check for explicitly managed Create Mode 2.0 matches only.
 * Run at the authority before existing gameplay validation; does not replace turn,
 * distance, host permission or material checks. Legacy worlds do not call this.
 *
 * The switch only permits explicitly mapped existing actions. Combat and advanced
 * mechanics still need an authoritative implementation. Unknown, scripts,
 * client-reported outcomes, admin tools and indirect machine edits stay denied.
 */
export function createProjectActionAllowed(
  policy: unknown, packet: unknown, motion: CreateProjectMotion = {},
): boolean {
  const flags=parseCreateActionPolicy(policy)?.actions;
  if(!flags)return false;
  try {
    if(!plainRecord(packet))return false;
    const type=dataField(packet,'type')?.value as Action['type'] | undefined;
    switch(type){
      case 'move':
      case 'voxel-move': {
        const flightDash=dataField(packet,'flightDash'), groundDash=dataField(packet,'groundDash');
        if((flightDash&&flightDash.value!==true)||(groundDash&&groundDash.value!==true))return false;
        if(groundDash&&type!=='voxel-move')return false;
        if(flightDash&&motion.flying!==true || groundDash&&motion.flying===true)return false;
        if(motion.flying===true&&!flags.flight)return false;
        return !(flightDash||groundDash)||flags.dash;
      }
      case 'voxel-jump':
        if(motion.flying===true)return flags.flight;
        return flags.jump&&(motion.jumping!==true||flags.doubleJump);
      case 'voxel-dive':
        return motion.flying!==true||flags.flight;
      case 'voxel-snap':
        return motion.flying!==true||flags.flight;
      case 'voxel-creative-flight':
        return flags.flight;
      case 'voxel-climb':
        return motion.flying!==true;
      case 'voxel-place':
      case 'voxel-sign':
      case 'life-build':
      case 'life-place':
      case 'life-rotate':
      case 'voxel-room-register':
      case 'voxel-room-place':
        return flags.blockPlace;
      case 'voxel-break':
        // Break currently generates drops in the same action; never bypass gather denial.
        return enabled(flags,'blockBreak','itemGather');
      case 'life-pack':
      case 'voxel-room-pack':
        return enabled(flags,'blockBreak','itemGather');
      case 'life-work':
      case 'life-hit':
      case 'life-cast':
      case 'life-reel':
      case 'voxel-bottle-honey':
        return flags.itemGather;
      case 'life-craft':
      case 'life-furniture-craft':
      case 'voxel-room-craft':
      case 'voxel-craft':
      case 'voxel-compost':
      case 'voxel-seeds':
      case 'voxel-tools':
        return flags.itemCraft;
      case 'voxel-potion':
        return flags.itemUse;
      case 'voxel-storage':
        return flags.itemTransfer;
      case 'voxel-transport':{
        const command=dataField(packet,'command')?.value;
        if(command==='glide')return enabled(flags,'vehicleUse','flight','itemUse');
        if(command==='boost')return enabled(flags,'vehicleUse','flight','itemUse','dash');
        if(command==='launch')return enabled(flags,'vehicleUse','itemUse');
        if(command==='cargo')return enabled(flags,'vehicleUse','itemTransfer');
        return (command==='board'||command==='dock'||command==='stow')&&flags.vehicleUse;
      }
      case 'life-cancel':
      case 'life-enter':
      case 'life-leave':
      case 'life-room-move':
      case 'hero-set':
        return true;
      default:
        return false;
    }
  } catch {
    return false;
  }
}

/** Policy query for future server-side events, never client-declared combat/hits.
 * A player-vs-player hit must carry an authoritative same-team determination.
 * Learning credit is for a checked/deduplicated result, not a client answer count.
 */
export function createProjectEffectAllowed(
  policy: unknown, effect: CreateProjectEffect, context: Readonly<{sameTeam?: boolean}> = {},
): boolean {
  const flags=parseCreateActionPolicy(policy)?.actions;
  if(!flags||!Object.hasOwn(effectCapabilities,effect))return false;
  if(effect==='playerDamage'&&
      (typeof context.sameTeam!=='boolean'||context.sameTeam&&!flags.friendlyFire))return false;
  return flags[effectCapabilities[effect]]===true;
}
