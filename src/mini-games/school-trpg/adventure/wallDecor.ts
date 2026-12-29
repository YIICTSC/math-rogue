import type {Text} from './content';

// Original game artwork already shipped with Frontier. These are wall-only
// editions, not new floor props nor new source PNGs.
export const WALL_DECOR={
 grove:{name:['森都の風景画','Woodland painting','もりの ふうけいが'],art:'school-adventure/town-grove-frontier.webp',type:'painting',resource:'timber',cost:2},
 coast:{name:['港町の風景画','Harbour painting','みなとまちの ふうけいが'],art:'school-adventure/town-coast-frontier.webp',type:'painting',resource:'timber',cost:2},
 sky:{name:['天空都市の風景画','Sky city painting','てんくうの ふうけいが'],art:'school-adventure/town-sky-frontier.webp',type:'painting',resource:'timber',cost:2},
 academy:{name:['学匠の紋章掛け','Scholar crest hanging','がくしょうの もんしょう'],art:'school-adventure/expedition/faction-academy.webp',type:'crest',resource:'ore',cost:2},
 leaf:{name:['森守の紋章掛け','Grove crest hanging','もりもりの もんしょう'],art:'school-adventure/expedition/faction-grove.webp',type:'crest',resource:'ore',cost:2},
 botanical:{name:['鈴花の植物図額','Botanical bellflower print','すずばなの しょくぶつずがく'],art:'frontier-quarter/codex/webp/wall/cx-000081.webp',type:'portrait',resource:'timber',cost:2},
 stars:{name:['星図の円形額','Star chart plaque','ほしずの がく'],art:'school-adventure/expedition/history-sky.webp',type:'crest',resource:'ore',cost:3}
} as const satisfies Record<string,{name:Text;art:string;type:'painting'|'crest'|'portrait';resource:'timber'|'ore';cost:number}>;
export type WallDecorId=keyof typeof WALL_DECOR;
export type WallFace='front'|'back';
export type WallDecorLayer=Record<number,Partial<Record<WallFace,WallDecorId>>>;
export const wallDecorId=(value:unknown):value is WallDecorId=>typeof value==='string'&&Object.hasOwn(WALL_DECOR,value);
