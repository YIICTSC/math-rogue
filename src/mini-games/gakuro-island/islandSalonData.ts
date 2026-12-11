import type {Season} from './engine';
import {SALON_NEW_HAIR_TONES,SALON_NEW_MAKEUP_LOOKS,SALON_WAVE_THREE_HAIR_TONES,type SalonMakeupRecipe} from './islandSalonColorBook';
import {SALON_HAIR_WAVE_THREE_NAMES} from './islandSalonHairWaveThree';
import {SALON_CREATIVE_MAKEUP} from './islandSalonCreativeMarks';
import {SALON_HAIR_WAVE_TWO_NAMES} from './islandSalonHairWaveTwo';
export const SALON='facility-salon' as const;
export const SALON_NAME=['日だまり美容室','Sunbeam Hair Salon','ひだまり びようしつ'] as const;
export const HAIR_SHAPES={
 none:['髪飾りなし','No accessory','かみかざり なし'],
 clip:['星のヘアピン','Star clip','ほしの ヘアピン'],
 bow:['結びリボン','Ribbon bow','むすび リボン'],
 band:['細いカチューシャ','Slim headband','ほそい カチューシャ'],
} as const;
export const HAIR_TONES={
 original:{names:['元の髪色','Original color','もとの かみいろ'],hue:'#475958',tip:'#d7eadc'},
 ink:{names:['黒つや','Glossy black','くろつや'],hue:'#262d37',tip:'#55697a'},
 chestnut:{names:['栗色','Chestnut','くりいろ'],hue:'#694033',tip:'#ae7655'},
 blonde:{names:['はちみつブロンド','Honey blonde','はちみつ ブロンド'],hue:'#d5a058',tip:'#ffe1a0'},
 silver:{names:['銀色','Silver','ぎんいろ'],hue:'#a9b7c6',tip:'#f0f5ff'},
 coral:{names:['コーラル','Coral','コーラル'],hue:'#cc624e',tip:'#fab288'},
 lapis:{names:['瑠璃色','Lapis blue','るりいろ'],hue:'#38569f',tip:'#748df1'},

 peach:{names:['桃色','Peach','ももいろ'],hue:'#f17a9b',tip:'#fff2a9'},
 mint:{names:['ミント','Mint','ミント'],hue:'#53cdb5',tip:'#e0fff2'},
 night:{names:['夜空色','Night sky','よぞらいろ'],hue:'#716ede',tip:'#fff1aa'},
 ...SALON_NEW_HAIR_TONES,
 ...SALON_WAVE_THREE_HAIR_TONES,
} as const;
export type HairShape=keyof typeof HAIR_SHAPES;
export type HairTone=keyof typeof HAIR_TONES;
export const HAIR_SHAPE_IDS=Object.keys(HAIR_SHAPES) as HairShape[];
export const HAIR_TONE_IDS=Object.keys(HAIR_TONES) as HairTone[];
export const HAIR_STYLES={
 original:['元の髪型','Original hairstyle','もとの かみがた'],
 bob:['丸みボブ','Rounded bob','まるみ ボブ'],
 short:['すっきりショート','Tidy crop','すっきり ショート'],
 sideSweep:['流し前髪','Side-swept fringe','ながし まえがみ'],
 twinBuns:['ツインおだんご','Twin buns','ツイン おだんご'],
 ponytail:['高めポニーテール','High ponytail','たかめ ポニーテール'],
 wavy:['ウェーブロング','Long waves','ウェーブ ロング'],
 ...SALON_HAIR_WAVE_TWO_NAMES,
 ...SALON_HAIR_WAVE_THREE_NAMES,
} as const;
export const MAKEUP_LOOKS={
 none:{names:['メイクなし','No makeup','メイク なし']},
 rose:{names:['ローズチーク','Rose blush','ローズ チーク'],cheek:'#dc748b',lip:'#c76a7d',opacity:.45},
 peach:{names:['ピーチメイク','Peach glow','ピーチ メイク'],cheek:'#ef9165',lip:'#bf674d',opacity:.44},
 cool:{names:['ラベンダーメイク','Lavender cool','ラベンダー メイク'],cheek:'#b48cbf',lip:'#a56d9b',opacity:.44},
 stage:{names:['舞台メイク','Stage makeup','ぶたい メイク'],cheek:'#da4967',lip:'#9c3859',opacity:.60},
 ...SALON_NEW_MAKEUP_LOOKS,
 ...SALON_CREATIVE_MAKEUP,
} as const satisfies Record<string,SalonMakeupRecipe>;
export type HairStyle=keyof typeof HAIR_STYLES;
export type MakeupLook=keyof typeof MAKEUP_LOOKS;
export const HAIR_STYLE_IDS=Object.keys(HAIR_STYLES) as HairStyle[];
export const MAKEUP_LOOK_IDS=Object.keys(MAKEUP_LOOKS) as MakeupLook[];
export const salonMakeupRecipe=(id:MakeupLook):SalonMakeupRecipe=>MAKEUP_LOOKS[id];
export const SALON_TONE_GROUPS=[
 {names:['地毛とナチュラル','Original and natural','じげと ナチュラル'],ids:['original','ink','espresso','chestnut','ashBrown','linen','blonde','ivory','silver','burntUmber','wetSlate']},
 {names:['あたたかい色','Warm colors','あたたかい いろ'],ids:['copper','amber','coral','peach','sakura','bordeaux','marigold','guava']},
 {names:['寒色とファンタジー','Cool and fantasy','さむい いろと ファンタジー'],ids:['mint','seaGlass','teal','lapis','night','lavender','orchid','glacier','violetInk','springFern','aurora']},
] as const satisfies readonly {names:readonly [string,string,string];ids:readonly HairTone[]}[];
export type HairLook=Readonly<{shape:HairShape;tone:HairTone;style?:HairStyle;makeup?:MakeupLook;dye?:true}>;
export const SALON_NATURAL:HairLook={shape:'none',tone:'original'};
export const salonReplacesHair=(look?:HairLook)=>Boolean(look?.style&&look.style!=='original');
export const salonHairColor=(look?:HairLook)=>look&&look.tone!=='original'&&(look.dye||salonReplacesHair(look))?HAIR_TONES[look.tone].hue:undefined;
export const salonLookSummary=(look:HairLook|undefined,lang:0|1|2)=>{
 const value=look??SALON_NATURAL;
 return [HAIR_STYLES[value.style??'original'][lang],HAIR_TONES[value.dye||salonReplacesHair(value)?value.tone:'original'].names[lang],MAKEUP_LOOKS[value.makeup??'none'].names[lang],...(value.shape==='none'?[]:[HAIR_SHAPES[value.shape][lang]])].join(' · ');
};

export type SalonStyle=Readonly<{version:1;revision:number;look?:HairLook}>;
export const SALON_EVENTS={
 spring:{tone:'peach',names:['春の花色会','Spring blossom colors','はるの はないろかい']},
 summer:{tone:'mint',names:['夏の涼色会','Summer cool colors','なつの すずしい いろの かい']},
 autumn:{tone:'peach',names:['秋の夕色会','Autumn sunset colors','あきの ゆういろかい']},
 winter:{tone:'night',names:['冬の星色会','Winter starlight colors','ふゆの ほしいろかい']},
} as const satisfies Record<Season,{tone:HairTone;names:readonly[string,string,string]}>;
const rec=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
export function readHairLook(raw:unknown):HairLook|undefined{
 if(!rec(raw)||Object.keys(raw).some(k=>!['shape','tone','style','makeup','dye'].includes(k))||
   !HAIR_SHAPE_IDS.includes(raw.shape as HairShape)||!HAIR_TONE_IDS.includes(raw.tone as HairTone)||
   raw.style!==undefined&&!HAIR_STYLE_IDS.includes(raw.style as HairStyle)||
   raw.makeup!==undefined&&!MAKEUP_LOOK_IDS.includes(raw.makeup as MakeupLook)||
   raw.dye!==undefined&&raw.dye!==true)return;
 return {shape:raw.shape as HairShape,tone:raw.tone as HairTone,
  ...(raw.style&&raw.style!=='original'?{style:raw.style as HairStyle}:{}),
  ...(raw.makeup&&raw.makeup!=='none'?{makeup:raw.makeup as MakeupLook}:{}),
  ...(raw.dye===true&&raw.tone!=='original'?{dye:true as const}:{})};
}
export function readSalonStyle(raw:unknown):SalonStyle|undefined{
 if(!rec(raw)||Object.keys(raw).some(k=>!['version','revision','look'].includes(k))||raw.version!==1||
    typeof raw.revision!=='number'||!Number.isSafeInteger(raw.revision)||raw.revision<1||raw.revision>1_000_000_000)return;
 const look=readHairLook(raw.look);if(raw.look!==undefined&&!look)return;
 return {version:1,revision:raw.revision,...(look?{look}:{})};
}
export const sameHairLook=(a:HairLook|undefined,b:HairLook|undefined)=>(a?.shape??'none')===(b?.shape??'none')&&(a?.tone??'original')===(b?.tone??'original')&&(a?.style??'original')===(b?.style??'original')&&(a?.makeup??'none')===(b?.makeup??'none')&&Boolean(a?.dye)===Boolean(b?.dye);
export const sameSalonStyle=(a:SalonStyle|undefined,b:SalonStyle|undefined)=>a?.revision===b?.revision&&sameHairLook(a?.look,b?.look);
