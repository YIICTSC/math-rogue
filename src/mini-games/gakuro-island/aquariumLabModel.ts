import type {IslandState} from './engine';
import {FISH_CATALOG,FISH_IDS,type Water} from './fishCatalog';
import {fishInWater} from './fishing';

export type AquariumConditions=Readonly<{warm:boolean;daytime:boolean;wet:boolean}>;
export const AQUARIUM_INITIAL:AquariumConditions={warm:true,daytime:true,wet:false};
const waters:readonly Water[]=['river','sea'];
/** Uses the in-game rules as an interactive exhibit. Never advances island time,
 * mutates a donation, unlocks a fish, or implies the real species has this rule. */
export function aquariumLab(state:Pick<IslandState,'fishDonations'>,preview:AquariumConditions){
 const season=preview.warm?'summer':'winter',hour=preview.daytime?12:21,weather=preview.wet?(preview.warm?'rain':'snow'):'clear';
 return waters.map(water=>{
  const conditions={season,hour,weather,day:1,minute:0} as const;
  const available=new Set([...fishInWater(water,conditions),...fishInWater(water,conditions,'pond'),...fishInWater(water,conditions,'connected')]);
  const ids=FISH_IDS.filter(id=>FISH_CATALOG[id].water===water&&state.fishDonations[id]===true);
  return {water,figures:ids.map(id=>({id,available:available.has(id)})),availableCount:ids.filter(id=>available.has(id)).length};
 });
}
