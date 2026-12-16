import type {Season} from './engine';

export const TOWN_SITE='facility-town-hall' as const;
export const TOWN_NAME=['潮風役場','Sea Breeze Town Hall','しおかぜ やくば'] as const;
export const TOWN_SEASONS=['spring','summer','autumn','winter'] as const;
export const TOWN_HOURS=[8,18] as const;
export const TOWN_STATIONS=[['島の達成度','Island milestones','しまの めあて'],['施設の案内板','Facility directory','たてもの あんない'],['季節の掲示板','Seasonal noticeboard','きせつの けいじばん']] as const;
export const TOWN_IDEAS={
 picnic:[['花のピクニック','Blossom picnic','はなの ピクニック'],['浜辺のピクニック','Beach picnic','はまべの ピクニック'],['落ち葉のピクニック','Autumn picnic','おちばの ピクニック'],['雪の日のお茶会','Snow-day tea party','ゆきの おちゃかい']],
 walk:[['春の花めぐり','Spring flower walk','はるの はなめぐり'],['浜辺の観察会','Beach nature walk','はまべの かんさつかい'],['紅葉さんぽ','Autumn leaves walk','もみじ さんぽ'],['雪の足あと探し','Snow tracks walk','ゆきの あしあとさがし']],
 music:[['若葉の音楽会','Green leaves concert','わかばの おんがくかい'],['夕凪の音楽会','Sunset concert','ゆうなぎの おんがくかい'],['木の実の音楽会','Harvest concert','きのみの おんがくかい'],['冬灯りの音楽会','Winter lights concert','ふゆあかりの おんがくかい']],
} as const;
export const TOWN_IDEA_IDS=['picnic','walk','music'] as const;
export type TownIdea=(typeof TOWN_IDEA_IDS)[number];
export const TOWN_OUTING_STOPS=3;
type OutingKey=`${Season}:${TownIdea}`;
export type TownJournal=Readonly<{version:1;plans:Readonly<Partial<Record<Season,TownIdea>>>;outings?:Readonly<Partial<Record<OutingKey,number>>>}>;
export const townOutingKey=(season:Season,idea:TownIdea):OutingKey=>`${season}:${idea}`;
export function readTownJournal(raw:unknown):TownJournal|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>k!=='version'&&k!=='plans'&&k!=='outings'))return;
 const {version,plans,outings}=raw as Partial<TownJournal>;
 if(version!==1||!plans||typeof plans!=='object'||Array.isArray(plans))return;
 const keys=Object.keys(plans);if(keys.some(k=>!TOWN_SEASONS.some(s=>s===k)))return;
 const ordered:Partial<Record<Season,TownIdea>>={};
 for(const s of TOWN_SEASONS){if(Object.hasOwn(plans,s)){const v=plans[s];if(!v||!TOWN_IDEA_IDS.includes(v))return;ordered[s]=v;}}
 const route:Partial<Record<OutingKey,number>>={};
 if(outings!==undefined){
  if(!outings||typeof outings!=='object'||Array.isArray(outings))return;
  let count=0;
  for(const season of TOWN_SEASONS)for(const idea of TOWN_IDEA_IDS){
   const key=townOutingKey(season,idea);
   if(!Object.hasOwn(outings,key))continue;
   const n=outings[key];if(typeof n!=='number'||!Number.isInteger(n)||n<1||n>TOWN_OUTING_STOPS)return;
   route[key]=n;count++;
  }
  if(count!==Object.keys(outings).length)return;
 }
 if(!keys.length&&!Object.keys(route).length)return;
 return Object.freeze({version:1,plans:Object.freeze(ordered),...(Object.keys(route).length?{outings:Object.freeze(route)}:{})});
}
export const sameTownJournal=(a:TownJournal|undefined,b:TownJournal|undefined)=>TOWN_SEASONS.every(s=>a?.plans[s]===b?.plans[s]&&TOWN_IDEA_IDS.every(i=>a?.outings?.[townOutingKey(s,i)]===b?.outings?.[townOutingKey(s,i)]));
