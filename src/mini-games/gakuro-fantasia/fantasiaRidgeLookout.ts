import {FANTASIA_ROADS,type FantasiaSnapshot} from './fantasiaEngine';

// Use the existing bend on the northern trail, not another collision or landmark mesh.
const [x,z]=FANTASIA_ROADS[0][7];
export const RIDGE_LOOKOUT=Object.freeze({x,z,reach:2.5});
type LookoutPose=Pick<FantasiaSnapshot,'position'|'location'|'moving'|'grounded'>;
export function canReadRidgeLookout(pose:LookoutPose|null):boolean{
 return !!pose&&pose.location==='ridge'&&pose.grounded&&!pose.moving&&
  Math.hypot(pose.position.x-x,pose.position.z-z)<=RIDGE_LOOKOUT.reach;
}
export const ridgeLookoutCopy={
 interact:['稜線から見渡す','Survey the ridge','おねから みわたす'],
 title:['風渡りの稜線','Windpass Ridge','かぜわたりの おね'],
 context:['北の街道・風の曲がり角','North road · Windward bend','きたの みち・かぜの まがりかど'],
 text:['振り返ると、北の街道が村へ向かってゆるく曲がっている。',
  'Behind you, the north road bends gently back toward the village.',
  'ふりかえると、きたの みちが むらに むかって ゆるく まがっている。'],
 clue:['足元の草が揺れている。遺跡の石碑に刻まれた風は、ここを通る風かもしれない。',
  'Grass sways at your feet. This may be the wind the ruin inscription speaks of.',
  'あしもとの くさが ゆれている。いせきの せきひに あったのは、ここを とおる かぜかも しれない。'],
} as const;
