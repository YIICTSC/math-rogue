import {FANTASIA_ROADS} from './fantasiaEngine';

function site<Id extends string>(
 id:Id,[x,z]:readonly [number,number],name:string,en:string,kana:string,landmark:string,
){
 return Object.freeze({id,x,z,name,en,kana,landmark});
}

// Intermediate waystones, not fast-travel landing points or scripted doors.
// IDs double as permanent victory keys; moving a road must not reset a victory.
export const FIELD_ENCOUNTERS=Object.freeze([
 site('briar',FANTASIA_ROADS[2][3],'茨尾の仔狼','Briartail Cub','いばらおの こおおかみ','西の林道'),
 site('mist',FANTASIA_ROADS[2][5],'霧羽の梟','Mistwing Owl','きりばねの ふくろう','森の奥道の手前'),
 site('slate',FANTASIA_ROADS[1][5],'石鎧の番兵','Slate Warden','いしよろいの ばんぺい','遺跡の東坂'),
 site('ember',FANTASIA_ROADS[0][8],'灯火の古竜','Ember Elderwyrm','ともしびの こりゅう','展望道の峠'),
] as const);
export type FieldEncounter=typeof FIELD_ENCOUNTERS[number];
export type FieldEncounterId=FieldEncounter['id'];

export function nearestFieldEncounter(x:number,z:number,cleared:readonly string[]=[],radius=5):FieldEncounter|null{
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<0)return null;
 let best:FieldEncounter|null=null;
 for(const enemy of FIELD_ENCOUNTERS){
  if(cleared.includes(enemy.id))continue;
  const distance=Math.hypot(enemy.x-x,enemy.z-z);
  if(distance<=radius&&(!best||distance<radius)){best=enemy;radius=distance;}
 }
 return best;
}
