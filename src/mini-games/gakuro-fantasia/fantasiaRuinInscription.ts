import type {FantasiaSnapshot} from './fantasiaEngine';

/** One ground-level point, shared by the artwork and the interaction. */
export const RUIN_INSCRIPTION=Object.freeze({x:35.8,z:-6.5,reach:2.15});
type ObservationPose=Pick<FantasiaSnapshot,'position'|'location'|'moving'|'grounded'>;
export function canReadRuinInscription(pose:ObservationPose|null):boolean{
 return !!pose&&pose.location==='ruin'&&pose.grounded&&!pose.moving&&
  Math.hypot(pose.position.x-RUIN_INSCRIPTION.x,pose.position.z-RUIN_INSCRIPTION.z)<=RUIN_INSCRIPTION.reach;
}
export const ruinInscriptionCopy={
 interact:['石碑を調べる','Read inscription','せきひを しらべる'],
 title:['風渡りの石碑','Windpass inscription','かぜわたりの せきひ'],
 context:['古い遺跡・南側の広場','Ancient ruins · South court','ふるい いせき・みなみの ひろば'],
 text:['「石に風の音を刻む。帰り道を忘れぬよう、道は村へ続く。」',
  '“We carved the sound of wind into stone. Remember the way home: the road leads back to the village.”',
  '「いしに かぜの おとを きざむ。かえりみちを わすれぬよう、みちは むらへ つづく。」'],
 hint:['探索の手がかり','Exploration clue','たんけんの てがかり'],
 clue:['遺跡から来た道を村の分かれ道まで戻り、北へ続く街道をたどると、風渡りの稜線に着く。',
  'Retrace the road to the village fork, then follow the north road to Windpass Ridge.',
  'いせきから きた みちを むらの わかれみちまで もどり、きたへ つづく みちを いくと、かぜわたりの おねに つくよ。'],
 back:['戻る','Back','もどる'],
} as const;
