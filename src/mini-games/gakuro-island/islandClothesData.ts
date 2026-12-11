import {ISLAND_TAILORED_WAVE_TWENTY} from './islandTailoredLooksWaveTwenty';
import {ISLAND_TAILORED_WAVE_NINETEEN} from './islandTailoredLooksWaveNineteen';
import {ISLAND_TAILORED_WAVE_EIGHTEEN} from './islandTailoredLooksWaveEighteen';
import {ISLAND_TAILORED_WAVE_SEVENTEEN} from './islandTailoredLooksWaveSeventeen';
import {ISLAND_TAILORED_WAVE_SIXTEEN} from './islandTailoredLooksWaveSixteen';
import {ISLAND_TAILORED_WAVE_FIFTEEN} from './islandTailoredLooksWaveFifteen';
import {ISLAND_TAILORED_WAVE_FOURTEEN} from './islandTailoredLooksWaveFourteen';
import {ISLAND_TAILORED_WAVE_THIRTEEN} from './islandTailoredLooksWaveThirteen';
import {ISLAND_TAILORED_WAVE_TWELVE} from './islandTailoredLooksWaveTwelve';
import {ISLAND_TAILORED_WAVE_ELEVEN} from './islandTailoredLooksWaveEleven';
import {ISLAND_TAILORED_WAVE_TEN} from './islandTailoredLooksWaveTen';
import {ISLAND_TAILORED_WAVE_NINE} from './islandTailoredLooksWaveNine';
import {ISLAND_TAILORED_WAVE_EIGHT} from './islandTailoredLooksWaveEight';
import {ISLAND_TAILORED_WAVE_SEVEN} from './islandTailoredLooksWaveSeven';
import {ISLAND_TAILORED_WAVE_SIX} from './islandTailoredLooksWaveSix';
import {ISLAND_TAILORED_WAVE_FIVE} from './islandTailoredLooksWaveFive';
import {ISLAND_TAILORED_WAVE_FOUR} from './islandTailoredLooksWaveFour';
import type {Season} from './engine';
import {ISLAND_TAILORED_WAVE_THREE} from './islandTailoredLooksWaveThree';
import {ISLANDCRAFT_LOOKS} from './islandCraftLooks';
export const CLOTHES='facility-clothes' as const;
export const CLOTHES_NAME=['波のポケット洋服店','Wave Pocket Outfitters','なみの ポケット ようふくてん'] as const;
export const CLOTHES_HOURS=[9,19] as const;
export const LOOKS={
 satchel:{names:['潮風の斜めがけバッグ','Sea-breeze satchel','しおかぜの ななめがけ バッグ'],tone:'#1d8d9b',trim:'#f5d184',price:16},
 apron:{names:['花屋のポケットエプロン','Florist’s pocket apron','はなやの ポケット エプロン'],tone:'#e57982',trim:'#fff0b4',price:20},
 pouch:{names:['森のウエストポーチ','Woodland waist pouch','もりの ウエストポーチ'],tone:'#b47b37',trim:'#d9f295',price:12},
 ...ISLANDCRAFT_LOOKS,
 ...ISLAND_TAILORED_WAVE_THREE,
 ...ISLAND_TAILORED_WAVE_FOUR,
 ...ISLAND_TAILORED_WAVE_FIVE,
 ...ISLAND_TAILORED_WAVE_SIX,
 ...ISLAND_TAILORED_WAVE_SEVEN,
 ...ISLAND_TAILORED_WAVE_EIGHT,
 ...ISLAND_TAILORED_WAVE_NINE,
 ...ISLAND_TAILORED_WAVE_TEN,
 ...ISLAND_TAILORED_WAVE_ELEVEN,
 ...ISLAND_TAILORED_WAVE_TWELVE,
 ...ISLAND_TAILORED_WAVE_THIRTEEN,
 ...ISLAND_TAILORED_WAVE_FOURTEEN,
 ...ISLAND_TAILORED_WAVE_FIFTEEN,
 ...ISLAND_TAILORED_WAVE_SIXTEEN,
 ...ISLAND_TAILORED_WAVE_SEVENTEEN,
 ...ISLAND_TAILORED_WAVE_EIGHTEEN,
 ...ISLAND_TAILORED_WAVE_NINETEEN,
 ...ISLAND_TAILORED_WAVE_TWENTY,
} as const;
export type Look=keyof typeof LOOKS;
export const LOOK_IDS=Object.keys(LOOKS) as Look[];
export type ClothesWardrobe=Readonly<{version:1;revision:number;owned:readonly Look[];wear?:Look}>;
export const SEASON_LOOKS={
 spring:{id:'apron',names:['春の花屋フェア','Spring florist fair','はるの はなやフェア']},
 summer:{id:'satchel',names:['夏のおでかけフェア','Summer outing fair','なつの おでかけフェア']},
 autumn:{id:'pouch',names:['秋の森歩きフェア','Autumn woodland fair','あきの もりあるきフェア']},
 winter:{id:'satchel',names:['冬の街歩きフェア','Winter promenade fair','ふゆの まちあるきフェア']},
} as const satisfies Record<Season,{id:Look;names:readonly[string,string,string]}>;
export function readClothesWardrobe(raw:unknown):ClothesWardrobe|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['version','revision','owned','wear'].includes(k)))return;
 const {version,revision,owned,wear}=raw as Partial<ClothesWardrobe>;
 if(version!==1||typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<1||revision>1_000_000_000||!Array.isArray(owned)||
  !owned.length||owned.length>LOOK_IDS.length||revision<owned.length||new Set(owned).size!==owned.length||
  owned.some(k=>!LOOK_IDS.includes(k))||(wear!==undefined&&!owned.includes(wear)))return;
 return {version:1,revision,owned:LOOK_IDS.filter(k=>owned.includes(k)),...(wear?{wear}:{})};
}
export const sameClothesWardrobe=(a:ClothesWardrobe|undefined,b:ClothesWardrobe|undefined)=>
 a===b||!!a&&!!b&&a.revision===b.revision&&a.wear===b.wear&&a.owned.join()===b.owned.join();
