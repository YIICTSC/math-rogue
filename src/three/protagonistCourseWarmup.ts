/** Time in seconds. This pose is presentation-only: physics owns the character's position. */
export const COURSE_WARMUP_SECONDS = 3.15;

type PoseBone = (name: string, x: number, z: number, y?: number) => void;
function ease(start: number, end: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

/** All offsets are relative to the individual rig's rest frame, never to the previous pose. */
export function applyCourseWarmupPose(seconds: number, pose: PoseBone) {
  const stretch = ease(0, .32, seconds) * (1 - ease(1.03, 1.45, seconds));
  const sway = Math.sin((seconds - .2) * Math.PI * 2 / 1.2);
  const wave = ease(1.2, 1.65, seconds) * (1 - ease(2.66, COURSE_WARMUP_SECONDS, seconds));
  const beat = Math.sin((seconds - 1.65) * Math.PI * 2 * 3);
  const lean = stretch * sway;
  pose('spine', -.035 * stretch, .105 * lean - .07 * wave, .075 * wave);
  pose('head', -.065 * wave, -.05 * lean + .04 * wave);
  pose('upper_arm.R', -.57 * stretch - .35 * wave, (.17 + .09 * sway) * stretch + 1.64 * wave);
  pose('upper_arm.L', -.57 * stretch, (-.17 + .09 * sway) * stretch - .14 * wave);
  pose('forearm.R', -.55 * stretch - .12 * wave, (1.28 + .32 * beat) * wave);
  pose('forearm.L', -.55 * stretch, 0);
}
