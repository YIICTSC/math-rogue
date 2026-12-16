import type {FantasiaSnapshot} from './fantasiaEngine';

export const WATER_DIVIDER=Object.freeze({x:36.6,z:-17.25,reach:1.4});
export function canReadWaterDivider(pose:Pick<FantasiaSnapshot,'position'|'location'|'moving'|'grounded'>|null):boolean{
 return !!pose&&pose.location==='ruin'&&pose.grounded&&!pose.moving&&
  Math.hypot(pose.position.x-WATER_DIVIDER.x,pose.position.z-WATER_DIVIDER.z)<=WATER_DIVIDER.reach;
}
export const waterDividerWords={
 interact:['分水石を調べる','Inspect the water divider','みずを わける いしを しらべる'],
 title:['二つに分かれる水路','Where the Water Splits','ふたつに わかれる みずのみち'],
 context:['古い遺跡・中庭の北奥','Ancient ruins · Beyond the north court','ふるい いせき・なかにわの きたおく'],
 text:['石の溝は、深いほうと浅いほうに分かれている。少しの雨なら深い溝を流れ、水が増えると浅い溝にも届く仕組みだ。',
  'One groove is deeper than the other. Light rain runs into the deep channel; when the water rises, it also reaches the shallow one.',
  'いしの みぞは、ふかい ほうと あさい ほうに わかれる。あめが すくないと ふかい みぞへ、みずが ふえると あさい みぞにも ながれる。'],
 clue:['水路図の二本の線は、同じ量を分ける印ではなかった。村と畑へ、水の量に応じて流すための跡だ。',
  'The two lines on the courtyard map did not mean an equal split. They marked how rain could reach the village and fields as the water rose.',
  'なかにわの ずの ふたつの せんは、おなじ りょうを わける しるしでは なかった。みずの おおさに あわせて、むらと はたけへ ながした あとだ。'],
 trail:['中庭の北へ歩くと、柱の手前に水を分ける溝が残っています。',
  'Walk north out of the courtyard. Before the pillar, look for grooves that split the water.',
  'なかにわから きたへ あるくと、はしらの てまえに、みずを わける みぞが のこっているよ。'],
} as const;
