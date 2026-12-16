import type {Season} from './engine';
export const FAIR_SITE='facility-fair' as const;
export const FAIR_NAME=['星くるり遊園地','Starloop Fairground','ほし くるり ゆうえんち'] as const;
export const FAIR_HOURS=[10,20] as const;
export const FAIR_STATIONS=[['チケット小屋','Ticket booth','きっぷの こや'],['ランタンの順番','Lantern puzzle','ランタンの じゅんばん'],['星のメリーゴーラウンド','Star carousel','ほしの メリーゴーラウンド']] as const;
export const FAIR_TOKENS={
 star:{icon:'★',color:'#e6ab43',name:['星','Star','ほし']},
 moon:{icon:'☾',color:'#7773ad',name:['月','Moon','つき']},
 heart:{icon:'♥',color:'#b9526f',name:['ハート','Heart','ハート']},
} as const;
export type FairToken=keyof typeof FAIR_TOKENS;
export const FAIR_SEASONS=['spring','summer','autumn','winter'] as const;
export const FAIR_PATTERNS:Record<Season,readonly FairToken[]>={
 spring:['heart','star','moon'],summer:['star','star','heart'],
 autumn:['moon','heart','star'],winter:['star','moon','star'],
};
export const FAIR_EVENTS=[
 ['花あかりのパレード','Blossom lantern parade','はなあかりの パレード'],
 ['星の夕涼み','Starlight summer fair','ほしの ゆうすずみ'],
 ['月夜のランタン祭','Moonlit lantern festival','つきよの ランタンまつり'],
 ['雪あかりの回転木馬','Snowglow carousel','ゆきあかりの かいてんもくば'],
] as const;
export type FairAlbum=Readonly<{version:1;badges:readonly Season[]}>;
export function readFairAlbum(raw:unknown):FairAlbum|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==2)return;
 const {version,badges}=raw as Partial<FairAlbum>;
 if(version!==1||!Array.isArray(badges)||!badges.length||badges.length>4||new Set(badges).size!==badges.length||badges.some(s=>!FAIR_SEASONS.includes(s)))return;
 return Object.freeze({version:1,badges:Object.freeze(FAIR_SEASONS.filter(s=>badges.includes(s)))});
}
export const sameFairAlbum=(a:FairAlbum|undefined,b:FairAlbum|undefined)=>FAIR_SEASONS.every(s=>!!a?.badges.includes(s)===!!b?.badges.includes(s));
