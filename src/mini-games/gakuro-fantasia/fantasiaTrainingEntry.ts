import type {FantasiaSnapshot} from './fantasiaEngine';

/** Ground beside the south lane, away from Mina's interaction radius. */
export const FIELD_TRAINING_POINT=Object.freeze({x:5.4,z:17.4,reach:1.25});
export function canOpenFieldTraining(pose:Pick<FantasiaSnapshot,'position'|'location'|'moving'|'grounded'>|null):boolean{
 return !!pose&&pose.location==='village'&&pose.grounded&&!pose.moving&&
  Math.hypot(pose.position.x-FIELD_TRAINING_POINT.x,pose.position.z-FIELD_TRAINING_POINT.z)<=FIELD_TRAINING_POINT.reach;
}
export const fieldTrainingWords={
 enter:['訓練に挑む','Challenge the training','くんれんに ちょうせん'],
 title:['守り人の訓練','Guardian training','まもりびとの くんれん'],
 body:['この場所から訓練に挑みますか？ 終えたら同じ場所に戻ります。',
  'Enter training from here? You will return to this spot when you leave.',
  'ここから くんれんに ちょうせんする？ おえたら おなじ ばしょに もどるよ。'],
 cancel:['やめる','Cancel','やめる'],
 back:['探索に戻る','Return to exploration','たんけんに もどる'],
 load:['訓練場を開いています…','Opening training…','くんれんじょうを ひらいています…'],
 unavailable:['訓練場を開けませんでした。','Training could not open.','くんれんじょうを ひらけませんでした。'],
} as const;
