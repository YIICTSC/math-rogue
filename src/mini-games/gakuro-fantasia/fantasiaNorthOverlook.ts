import {FANTASIA_ROADS,type FantasiaSnapshot} from './fantasiaEngine';

const [x,z]=FANTASIA_ROADS[0][9];
export const NORTH_OVERLOOK=Object.freeze({x,z,reach:2.4});
type ObservationPose=Pick<FantasiaSnapshot,'position'|'location'|'moving'|'grounded'>;
export function canReadNorthOverlook(pose:ObservationPose|null):boolean{
 return !!pose&&pose.location==='ridge'&&pose.grounded&&!pose.moving&&
  Math.hypot(pose.position.x-x,pose.position.z-z)<=NORTH_OVERLOOK.reach;
}
export const northOverlookCopy={
 interact:['風景を眺める','Take in the view','けしきを ながめる'],
 title:['重なる山影','Layers of mountains','かさなる やまかげ'],
 context:['北の街道・道の終わり','North road · Trail end','きたの みち・みちの おわり'],
 text:['街道がここで途切れ、その先には山の尾根が幾重にも重なっている。',
  'The road ends here. Beyond it, mountain ridges overlap in layers.',
  'みちは ここで おわり。その さきには、やまの おねが いくつも かさなっている。'],
 clue:['風が吹き抜けると、歩いてきた道が、山の斜面に細い線のように見える。',
  'As the wind passes, the road below looks like a thin line on the mountainside.',
  'かぜが ふきぬけると、したの みちが、やまの ななめの ところに ほそい せんのように みえる。'],
} as const;
