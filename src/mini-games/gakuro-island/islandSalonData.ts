import type {Season} from './engine';
export const SALON='facility-salon' as const;
export const SALON_NAME=['日だまり美容室','Sunbeam Hair Salon','ひだまり びようしつ'] as const;
export const HAIR_SHAPES={
 clip:['星のヘアピン','Star clip','ほしの ヘアピン'],
 bow:['結びリボン','Ribbon bow','むすび リボン'],
 band:['細いカチューシャ','Slim headband','ほそい カチューシャ'],
} as const;
export const HAIR_TONES={
 peach:{names:['桃色','Peach','ももいろ'],hue:'#f17a9b',tip:'#fff2a9'},
 mint:{names:['ミント','Mint','ミント'],hue:'#53cdb5',tip:'#e0fff2'},
 night:{names:['夜空色','Night sky','よぞらいろ'],hue:'#716ede',tip:'#fff1aa'},
} as const;
export type HairShape=keyof typeof HAIR_SHAPES;
export type HairTone=keyof typeof HAIR_TONES;
export const HAIR_SHAPE_IDS=Object.keys(HAIR_SHAPES) as HairShape[];
export const HAIR_TONE_IDS=Object.keys(HAIR_TONES) as HairTone[];
export type HairLook=Readonly<{shape:HairShape;tone:HairTone}>;
export type SalonStyle=Readonly<{version:1;revision:number;look?:HairLook}>;
export const SALON_EVENTS={
 spring:{tone:'peach',names:['春の花色会','Spring blossom colors','はるの はないろかい']},
 summer:{tone:'mint',names:['夏の涼色会','Summer cool colors','なつの すずしい いろの かい']},
 autumn:{tone:'peach',names:['秋の夕色会','Autumn sunset colors','あきの ゆういろかい']},
 winter:{tone:'night',names:['冬の星色会','Winter starlight colors','ふゆの ほしいろかい']},
} as const satisfies Record<Season,{tone:HairTone;names:readonly[string,string,string]}>;
const rec=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
export function readHairLook(raw:unknown):HairLook|undefined{
 if(!rec(raw)||Object.keys(raw).length!==2||!HAIR_SHAPE_IDS.includes(raw.shape as HairShape)||!HAIR_TONE_IDS.includes(raw.tone as HairTone))return;
 return {shape:raw.shape as HairShape,tone:raw.tone as HairTone};
}
export function readSalonStyle(raw:unknown):SalonStyle|undefined{
 if(!rec(raw)||Object.keys(raw).some(k=>!['version','revision','look'].includes(k))||raw.version!==1||
    typeof raw.revision!=='number'||!Number.isSafeInteger(raw.revision)||raw.revision<1||raw.revision>1_000_000_000)return;
 const look=readHairLook(raw.look);if(raw.look!==undefined&&!look)return;
 return {version:1,revision:raw.revision,...(look?{look}:{})};
}
export const sameHairLook=(a:HairLook|undefined,b:HairLook|undefined)=>a?.shape===b?.shape&&a?.tone===b?.tone;
export const sameSalonStyle=(a:SalonStyle|undefined,b:SalonStyle|undefined)=>a?.revision===b?.revision&&sameHairLook(a?.look,b?.look);
