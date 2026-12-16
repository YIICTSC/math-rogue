import type {Season} from './engine';
export const RESORT_SITE='facility-resort' as const;
export const RESORT_NAME=['凪の岬リゾート','Stillwater Cape Resort','なぎの みさき リゾート'] as const;
export const RESORT_HOURS=[7,22] as const;
export const RESORT_SEASONS=['spring','summer','autumn','winter'] as const;
export const RESORT_EVENTS=[
 ['春色のテラス','Spring terrace','はるいろの テラス'],['夏の波音会','Summer waves','なつの なみおとかい'],
 ['秋の夕景会','Autumn sunsets','あきの ゆうけいかい'],['冬のランタン会','Winter lanterns','ふゆの ランタンかい'],
] as const;
export const RESORT_VIEWS={
 bay:{label:['波音の席','Bay bench','なみおとの せき'],mark:'≈'},
 reef:{label:['灯台の席','Lighthouse bench','とうだいの せき'],mark:'◇'},
 lantern:{label:['ランタンの席','Lantern bench','ランタンの せき'],mark:'✦'},
} as const;
export const RESORT_MOODS={
 day:{label:['昼','Daylight','ひる'],mark:'☀',sky:'#8ac9d0',sea:'#50a0ad',island:'#83a96f',light:'#fff4bf'},
 dusk:{label:['夕暮れ','Sunset','ゆうぐれ'],mark:'◒',sky:'#eb967d',sea:'#7a6a99',island:'#a48782',light:'#ffe0a0'},
 night:{label:['星空','Starlight','ほしぞら'],mark:'✦',sky:'#293957',sea:'#386173',island:'#576986',light:'#f3e6b4'},
} as const;
export type ResortView=keyof typeof RESORT_VIEWS;
export type ResortMood=keyof typeof RESORT_MOODS;
export const RESORT_VIEW_IDS=Object.keys(RESORT_VIEWS) as ResortView[];
export const RESORT_MOOD_IDS=Object.keys(RESORT_MOODS) as ResortMood[];
export type ResortCard=Readonly<{season:Season;view:ResortView;mood:ResortMood}>;
export type ResortAlbum=Readonly<{version:1;cards:readonly ResortCard[]}>;
export function readResortAlbum(raw:unknown):ResortAlbum|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==2)return;
 const {version,cards}=raw as Partial<ResortAlbum>;
 if(version!==1||!Array.isArray(cards)||!cards.length||cards.length>4)return;
 const seen=new Set<Season>();
 for(const c of cards){
  if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).length!==3||!RESORT_SEASONS.includes(c.season)||
     !RESORT_VIEW_IDS.includes(c.view)||!RESORT_MOOD_IDS.includes(c.mood)||seen.has(c.season))return;
  seen.add(c.season);
 }
 return {version:1,cards:RESORT_SEASONS.flatMap(s=>cards.filter(c=>c.season===s).map(({season,view,mood})=>({season,view,mood})))};
}
export const sameResortAlbum=(a:ResortAlbum|undefined,b:ResortAlbum|undefined)=>
 a===b||!!a&&!!b&&a.cards.length===b.cards.length&&a.cards.every((c,i)=>{const d=b.cards[i];return c.season===d.season&&c.view===d.view&&c.mood===d.mood;});
