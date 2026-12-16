import type {Season} from './engine';

export const CAMP_SITE='facility-camp' as const;
export const CAMP_NAME=['潮風キャンプ場','Sea Breeze Campground','しおかぜ キャンプじょう'] as const;
export const CAMP_HOURS=[8,20] as const;
export const CAMP_SEASONS=['spring','summer','autumn','winter'] as const satisfies readonly Season[];
export const CAMP_WATCH={
 spring:{name:['花びら','Petals','はなびら'],count:2,sign:'✿',color:'#e392a6'},
 summer:{name:['星','Stars','ほし'],count:4,sign:'★',color:'#ffe8a0'},
 autumn:{name:['落ち葉','Autumn leaves','おちば'],count:3,sign:'◆',color:'#eb9968'},
 winter:{name:['雪の結晶','Snowflakes','ゆきの けっしょう'],count:5,sign:'❄',color:'#b6e7f1'},
} as const satisfies Record<Season,unknown>;
export const CAMP_STEPS=['tent','light','watch'] as const;
export type CampStep=(typeof CAMP_STEPS)[number];
export const CAMP_STATIONS=[{x:1,z:1},{x:3,z:1},{x:5,z:1}] as const;
export const CAMP_FEATURES=[
 ['テント区画','Tent plot','テントの ばしょ'],
 ['明かり台','Light station','あかりだい'],
 ['季節の見晴らし台','Seasonal lookout','きせつの みはらしだい'],
] as const;
export type CampJournal=Readonly<{version:1;seasons:readonly Season[]}>;
export function readCampJournal(raw:unknown):CampJournal|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const r=raw as Partial<CampJournal>;
 if(Object.keys(r).length!==2||r.version!==1||!Array.isArray(r.seasons)||r.seasons.length<1||r.seasons.length>4||
    new Set(r.seasons).size!==r.seasons.length||r.seasons.some(s=>!CAMP_SEASONS.includes(s)))return;
 return Object.freeze({version:1,seasons:Object.freeze(CAMP_SEASONS.filter(s=>r.seasons!.includes(s)))});
}
export const sameCampJournal=(a:CampJournal|undefined,b:CampJournal|undefined)=>
 CAMP_SEASONS.every(s=>(a?.seasons.includes(s)??false)===(b?.seasons.includes(s)??false));
