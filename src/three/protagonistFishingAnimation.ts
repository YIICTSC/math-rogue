import {AnimationClip,Euler,Quaternion,QuaternionKeyframeTrack} from 'three';

// An original overhand cast, distinct from mining and attacks. The terminal
// frame is a fishing stance, held until the existing bobber state clears.
const times=[0,.18,.33,.53,.72];
const fishingPoses={
  spine:[[0,0,0],[-.12,-.33,0],[.12,.16,0],[.08,.06,0],[.05,.04,0]],
  upper_armR:[[-.36,0,.03],[-2.28,-.13,-.18],[-1.63,.04,.02],[-.91,.03,.05],[-.82,0,.06]],
  forearmR:[[-.27,0,0],[-.63,0,0],[-.11,0,0],[-.31,0,0],[-.35,0,0]],
  upper_armL:[[0,0,0],[-.26,.14,.10],[-.51,.09,.08],[-.27,.06,.06],[-.21,.05,.04]],
} as const;
export const ISLAND_FISHING_CAST_DURATION=times[times.length-1];
export function protagonistFishingClip(rests:ReadonlyMap<string,Quaternion>){
  const tracks=Object.entries(fishingPoses).flatMap(([bone,poses])=>{
    const rest=rests.get(bone);
    if(!rest)return [];
    const values=poses.flatMap(([x,y,z])=>rest.clone().multiply(new Quaternion().setFromEuler(new Euler(x,y,z))).toArray());
    return [new QuaternionKeyframeTrack(`${bone}.quaternion`,times,values)];
  });
  return new AnimationClip('FishingCast',ISLAND_FISHING_CAST_DURATION,tracks);
}
