import type {LanguageMode} from '../../types';
import type {FantasiaSnapshot} from './fantasiaEngine';

type Words=readonly [ja:string,en:string,hi:string];
type Point=Readonly<{x:number;z:number}>;
export type RequestStage='offered'|'accepted'|'inspected'|'completed';
export type StoredRequestStage=Exclude<RequestStage,'offered'>;
export function normalizeStoredRequestStage(value:unknown):StoredRequestStage|undefined {
 return value==='accepted'||value==='inspected'||value==='completed'?value:undefined;
}
export type RequestTarget='resident'|'lantern';
export type RequestAction='accept'|'inspect'|'report';
type Pose=Pick<FantasiaSnapshot,'position'|'grounded'>;
export const villageRequest={
 id:'south-lantern',title:['村の灯りを確かめて','Check the village lantern','むらの あかりを たしかめて'],
 resident:{id:'mina',x:1.3,z:17,name:['ミナ','Mina','ミナ']},
 lantern:{x:-2.4,z:10,name:['南通りの灯り','South lane lantern','みなみどおりの あかり']},
 prompts:{
  offered:['村の灯りを見てきてもらえる？　道を村の中へ進むと、左に背の高い灯りがあるよ。','Could you check the village lantern? Follow the road farther into the village and look for the tall lantern on the left.','むらの あかりを みてきてくれる？ みちを むらの なかへ すすむと、ひだりに せの たかい あかりが あるよ。'],
  accepted:['道を村の中へ。左の灯りを近くで調べてね。','Follow the road into the village and inspect the lantern on the left.','みちを むらの なかへ。ひだりの あかりを ちかくで しらべてね。'],
  nearLantern:['道を照らす背の高い灯りだ。ガラスの中を見てみよう。','This tall lantern lights the lane. Take a closer look through the glass.','みちを てらす せの たかい あかりだ。ガラスの なかを みてみよう。'],
  lantern:['ガラスの奥で、小さな火が静かに揺れている。灯りは無事だ。','A small flame flickers behind the glass. The lantern is fine.','ガラスの むこうで、ちいさな ひが ゆれている。あかりは ぶじだ。'],
  inspected:['灯りは無事だった？　見てきたことを聞かせて。','Was the lantern all right? Tell me what you saw.','あかりは ぶじだった？ みてきたことを きかせて。'],
  completed:['確かめてくれてありがとう。これで、夜も安心して道を歩けるね。','Thank you for checking. Now we can walk this lane safely at night.','たしかめてくれて ありがとう。これで よるも あんしんして あるけるね。'],
 },
 notes:{
  accepted:['村の中へ進み、道の左にある灯りを調べる。','Walk into the village and inspect the lantern on the left.','むらの なかへ すすみ、みちの ひだりの あかりを しらべる。'],
  inspected:['来た道を戻ってミナに報告する。','Go back the way you came and report to Mina.','きた みちを もどって ミナに ほうこくする。'],
  completed:['ミナへの報告が済みました。','Reported back to Mina.','ミナに ほうこくしたよ。'],
 },
} as const;
export function requestWords(words:Words,lang:LanguageMode){
 return words[lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0];
}
const inRange=(pose:Pose|null,point:Point)=>!!pose&&pose.grounded&&Math.hypot(pose.position.x-point.x,pose.position.z-point.z)<=2.45;
export function nearbyRequestTarget(stage:RequestStage,pose:Pose|null):RequestTarget|null {
 if(inRange(pose,villageRequest.resident))return 'resident';
 if(stage==='accepted'&&inRange(pose,villageRequest.lantern))return 'lantern';
 return null;
}
const transitions={
 accept:{from:'offered',at:'resident',next:'accepted'},
 inspect:{from:'accepted',at:'lantern',next:'inspected'},
 report:{from:'inspected',at:'resident',next:'completed'},
} as const;
export function advanceVillageRequest(stage:RequestStage,action:RequestAction,pose:Pose|null):RequestStage {
 const {from,at,next}=transitions[action];
 return stage===from&&nearbyRequestTarget(stage,pose)===at?next:stage;
}
