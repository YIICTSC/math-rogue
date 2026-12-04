import type {FantasiaSnapshot} from './fantasiaEngine';

export const WAYFORK_REQUEST_ID='village-east-fork';
export const WAYFORK_RESIDENT=Object.freeze({x:-1.2,z:2.5});
/** Existing junction of the village and eastern trails; adds no terrain or collision. */
export const WAYFORK_LANDMARK=Object.freeze({x:0,z:-3});
export type WayforkTarget='wayfork-resident'|'wayfork-landmark';
export type WayforkAction='accept'|'observe'|'report'|'abandon';
export type WayforkStage='offered'|'accepted'|'observed'|'completed';
export type StoredWayforkRequest=Readonly<{id:typeof WAYFORK_REQUEST_ID;stage:Exclude<WayforkStage,'offered'>}>;
type Pose=Pick<FantasiaSnapshot,'position'|'grounded'|'moving'>;
type Copy=readonly [string,string,string];

export function normalizeWayforkRequest(value:unknown):StoredWayforkRequest|undefined {
 if(!value||typeof value!=='object'||Array.isArray(value))return;
 const {id,stage}=value as Partial<StoredWayforkRequest>;
 if(id!==WAYFORK_REQUEST_ID||(stage!=='accepted'&&stage!=='observed'&&stage!=='completed'))return;
 return {id:WAYFORK_REQUEST_ID,stage};
}
export function nearbyWayforkTarget(stage:WayforkStage,pose:Pose|null):WayforkTarget|null {
 if(!pose?.grounded||pose.moving)return null;
 const near=({x,z}:Readonly<{x:number;z:number}>)=>Math.hypot(pose.position.x-x,pose.position.z-z)<=1.65;
 if(near(WAYFORK_RESIDENT))return 'wayfork-resident';
 return stage==='accepted'&&near(WAYFORK_LANDMARK)?'wayfork-landmark':null;
}
export function advanceWayforkRequest(stage:WayforkStage,target:WayforkTarget,action:WayforkAction,pose:Pose|null):WayforkStage{
 if(nearbyWayforkTarget(stage,pose)!==target)return stage;
 if(target==='wayfork-landmark')return stage==='accepted'&&action==='observe'?'observed':stage;
 if(stage==='offered'&&action==='accept')return 'accepted';
 if(stage==='observed'&&action==='report')return 'completed';
 if((stage==='accepted'||stage==='observed')&&action==='abandon')return 'offered';
 return stage;
}
export const wayforkWords={
 resident:['地図係のトワ','Towa, the mapkeeper','ちずがかりの トワ'],
 landmark:['東道の分かれ道','East road fork','ひがしみちの わかれみち'],
 title:['村の分かれ道を地図に','Put the fork on the village map','むらの わかれみちを ちずに'],
 talk:['トワと話す','Talk to Towa','トワと はなす'],
 check:['分かれ道を見渡す','Look over the fork','わかれみちを みわたす'],
 offered:['村の地図を描いているんだ。通りを北に進むと、道が右へも分かれる場所がある。そこから見える道を教えてくれる？',
  'I am drawing a village map. Walk north along the lane until another road branches off to the right. Can you tell me what you see there?',
  'むらの ちずを かいているよ。とおりを きたへ すすむと、みぎにも みちが わかれるよ。そこから みえる みちを おしえてくれる？'],
 accepted:['北へ進み、右へ道が分かれるところを見渡してみて。','Head north and look around where the road branches to the right.','きたへ すすんで、みぎへ みちが わかれる ところを みわたしてね。'],
 observation:['村を抜ける道はそのまま北へ。別の道は東へ曲がり、低い丘の向こうへ続いている。','One road carries on north through the village. The other bends east, past the low hills.','ひとつの みちは むらを ぬけて きたへ。もう ひとつは ひがしへ まがり、ひくい おかの むこうへ つづく。'],
 observed:['分かれ道では何が見えた？　地図に描きたいな。','What did you see at the fork? I would like to draw it on the map.','わかれみちでは なにが みえた？ ちずに かきたいな。'],
 completed:['北へ進む道と、東へ曲がる道だね。教えてくれてありがとう。地図に描いておくよ。','A road north and another turning east. Thank you! I will mark them both.','きたへ すすむ みちと、ひがしへ まがる みちだね。ありがとう。ちずに かいておくよ。'],
 return:['トワに戻って、見えた道を報告する。','Return to Towa and report what you saw.','トワに もどって、みえた みちを ほうこくする。'],
 accept:['引き受ける','Accept','ひきうける'],
 observe:['見渡して記録する','Record what you see','みわたして きろくする'],
 report:['報告する','Report back','ほうこくする'],
 abandon:['依頼をやめる','Drop this request','おねがいを やめる'],
 later:['あとで','Later','あとで'],
 back:['戻る','Back','もどる'],
 failed:['保存できなかったため、依頼は変わっていません。','Could not save. The request has not changed.','ほぞんできなかったので、おねがいは かわっていません。'],
 done:['依頼を完了しました','Request complete','おねがいを たっせいしたよ'],
 task:['住民の依頼','Village request','むらの おねがい'],
} satisfies Record<string,Copy>;
