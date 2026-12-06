import type {Season} from './engine';

export const SPRING_SITE='facility-hot-spring' as const;
export const SPRING_NAME=['湯けむり温泉','Misty Stone Hot Spring','ゆけむり おんせん'] as const;
export const SPRING_HOURS=[10,21] as const;
export const SPRING_SEASONS=['spring','summer','autumn','winter'] as const satisfies readonly Season[];
export const SPRING_STEPS=['wash','blend','rest'] as const;
export type SpringStep=(typeof SPRING_STEPS)[number];
export const SPRING_STATIONS=[{x:1,z:1},{x:3,z:1},{x:5,z:1}] as const;
export const SPRING_FEATURES=[['かけ湯台','Rinse station','かけゆだい'],['お湯の模型','Water-mixing model','おゆの もけい'],['足湯と記念台','Footbath and postcard desk','あしゆと きねんだい']] as const;
export const SPRING_POSTCARDS={
 spring:{name:['桜の便り','Cherry blossom postcard','さくらの たより'],mark:'✿',color:'#eea6b4',warm:3,cool:1},
 summer:{name:['青波の便り','Blue wave postcard','あおなみの たより'],mark:'≈',color:'#68ccd6',warm:1,cool:3},
 autumn:{name:['もみじの便り','Maple postcard','もみじの たより'],mark:'◆',color:'#e9a77b',warm:2,cool:1},
 winter:{name:['雪灯りの便り','Snow lantern postcard','ゆきあかりの たより'],mark:'❄',color:'#b6e7f1',warm:4,cool:1},
} as const satisfies Record<Season,unknown>;
export type SpringJournal=Readonly<{version:1;seasons:readonly Season[]}>;
export function readSpringJournal(raw:unknown):SpringJournal|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const r=raw as Partial<SpringJournal>;
 if(Object.keys(r).length!==2||r.version!==1||!Array.isArray(r.seasons)||r.seasons.length<1||r.seasons.length>4||
  new Set(r.seasons).size!==r.seasons.length||r.seasons.some(s=>!SPRING_SEASONS.includes(s)))return;
 return Object.freeze({version:1,seasons:Object.freeze(SPRING_SEASONS.filter(s=>r.seasons!.includes(s)))});
}
export const sameSpringJournal=(a:SpringJournal|undefined,b:SpringJournal|undefined)=>
 SPRING_SEASONS.every(s=>(a?.seasons.includes(s)??false)===(b?.seasons.includes(s)??false));
