import { AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack } from 'three';

const workPoses = {
  Mine: {
    times: [0, .19, .33, .58],
    spine: [[0, 0], [-.2, -.23], [.34, .17], [0, 0]],
    upper_armR: [[0, 0], [-2.18, -.2], [-.56, -.24], [0, 0]],
    forearmR: [[0, 0], [-.48, 0], [-.09, 0], [0, 0]],
    upper_armL: [[0, 0], [-.64, .17], [-.36, .12], [0, 0]],
  },
  Build: {
    times: [0, .12, .28, .50],
    spine: [[0, 0], [-.08, 0], [.23, 0], [0, 0]],
    upper_armR: [[0, 0], [-.64, -.28], [-1.16, -.13], [0, 0]],
    forearmR: [[0, 0], [-.90, 0], [-.18, 0], [0, 0]],
    upper_armL: [[0, 0], [-.64, .28], [-1.16, .13], [0, 0]],
    forearmL: [[0, 0], [-.90, 0], [-.18, 0], [0, 0]],
  },
};

// The cast shares a rig, but each character's rest orientation comes from its own model.
export function protagonistWorkClips(rests: ReadonlyMap<string, Quaternion>) {
  return Object.entries(workPoses).map(([name, { times, ...bones }]) => {
    const tracks = Object.entries(bones).flatMap(([bone, poses]) => {
      const rest = rests.get(bone);
      if (!rest) return [];
      const values = poses.flatMap(([pitch, turn]) =>
        rest.clone().multiply(new Quaternion().setFromEuler(new Euler(pitch, turn, 0))).toArray());
      return [new QuaternionKeyframeTrack(`${bone}.quaternion`, times, values)];
    });
    return new AnimationClip(name, times[times.length - 1], tracks);
  });
}
