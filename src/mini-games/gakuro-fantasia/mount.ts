import { fantasiaBlocked, terrainHeight, type FantasiaMotion } from './fantasiaEngine';
import type { FantasiaRegion } from './fantasiaRegions';

// Windstride is borrowed for this outing; save only the hero's regular
// ground position. A reload starts on foot, never mounted in an interior.
export const MOUNT_STABLE = Object.freeze({ x: 1.8, z: 21 });
export const MOUNT_SPEED = 12;
const clearance = .68;
type GroundPosition = Pick<FantasiaMotion, 'x' | 'z' | 'grounded'>;

export function nearMountStable(x: number, z: number) {
  return Math.hypot(x - MOUNT_STABLE.x, z - MOUNT_STABLE.z) <= 2.8;
}

export function isMountAreaSafe(x: number, z: number) {
  return Number.isFinite(x) && Number.isFinite(z) &&
    !fantasiaBlocked(x, z, terrainHeight(x, z), clearance);
}

export function canMount(s: GroundPosition, region: FantasiaRegion, busy: boolean, danger: boolean) {
  return region === 'heartland' && !busy && !danger && s.grounded &&
    nearMountStable(s.x, s.z) && isMountAreaSafe(s.x, s.z);
}

export function canDismount(s: GroundPosition, region: FantasiaRegion) {
  // Always permit leaving a mount near an encounter or gate. The hero
  // lands on the same point, so there's no displacement through walls.
  return region === 'heartland' && s.grounded && Number.isFinite(s.x) &&
    Number.isFinite(s.z) && !fantasiaBlocked(s.x, s.z, terrainHeight(s.x, s.z));
}

export function advanceMounted(s: FantasiaMotion, right: number, forward: number, elapsed: number) {
  s.moving = s.sprinting = false;
  if (!s.grounded || ![right, forward, elapsed, s.yaw].every(Number.isFinite) ||
      elapsed <= 0 || !isMountAreaSafe(s.x, s.z)) return;
  const distance = MOUNT_SPEED * Math.min(.05, elapsed);
  // Sweep in short increments even on a slow frame; slide on the free axis
  // like the walking controller. Measure clearance at the destination floor.
  const steps = Math.ceil(distance / .18);
  const stride = distance / steps / Math.max(1, Math.hypot(right, forward));
  const cos = Math.cos(s.yaw), sin = Math.sin(s.yaw);
  const dx = (right * cos + forward * sin) * stride;
  const dz = (right * sin - forward * cos) * stride;
  const x = s.x, z = s.z;
  for (let i = 0; i < steps; i++) {
    if (dx && isMountAreaSafe(s.x + dx, s.z)) s.x += dx;
    if (dz && isMountAreaSafe(s.x, s.z + dz)) s.z += dz;
  }
  s.y = terrainHeight(s.x, s.z);
  s.vertical = 0;
  s.sprinting = s.moving = Math.hypot(s.x - x, s.z - z) > .0001;
}
