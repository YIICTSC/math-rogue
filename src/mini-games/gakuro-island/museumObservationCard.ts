type Copy=readonly [ja:string,en:string,hi:string];
export const seaStarObservationChoices={
 center:{
  label:['真ん中から広がる形','How the shape spreads from the center','まんなかから ひろがる かたち'],
  feedback:['中心から5本の腕が広がっています。真ん中を目印にすると、星のような形が見えてくるね。','Five arms spread from the center. Starting there helps you see the star-shaped outline.','まんなかから 5ほんの うでが ひろがっています。まんなかを めじるしにすると、ほしの かたちが みえるね。'],
 },
 tips:{
  label:['腕の先の形','The arm tips','うでの さきの かたち'],
  feedback:['腕の根元から先へ目を動かすと、だんだん細くなっているのがわかるね。','Trace an arm from its base to its tip. It gets narrower toward the end.','うでの ねもとから さきへ みていくと、だんだん ほそくなっているね。'],
 },
 gaps:{
  label:['腕と腕のあいだ','The spaces between the arms','うでと うでの あいだ'],
  feedback:['腕だけでなく、そのあいだの空いた形にも注目すると、星の輪郭をたどりやすいね。','Notice the gaps as well as the arms. They help you trace the star’s outline.','うでだけでなく、あいだの すきまを みると、ほしの かたちが わかりやすいね。'],
 },
} as const satisfies Record<string,{label:Copy;feedback:Copy}>;
export type SeaStarObservation=keyof typeof seaStarObservationChoices;
export const SEA_STAR_OBSERVATION_CHOICES=Object.keys(seaStarObservationChoices) as SeaStarObservation[];

export function normalizeSeaStarObservation(value:unknown,donated:boolean):SeaStarObservation|undefined{
 return donated&&typeof value==='string'&&Object.hasOwn(seaStarObservationChoices,value)?value as SeaStarObservation:undefined;
}
