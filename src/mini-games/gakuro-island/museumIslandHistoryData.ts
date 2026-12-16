export const HISTORY_SOURCES={
 ferry:{name:['渡し舟の木札','Wooden ferry token','わたしぶねの きふだ'],
  clue:['海辺の二つの村を渡し舟が結んでいたころの札です。この時はまだ橋がありませんでした。','The ferry connected the two shore villages before the bridge existed.','はしが まだ なかったころ、ふねが うみべの ふたつの むらを つないでいたよ。'],
  evidence:['橋はまだない','No bridge yet','はしは まだ ない'],accent:'#846449'},
 bridge:{name:['最初の橋の日誌','First bridge logbook','さいしょの はしの にっし'],
  clue:['日誌には「渡し舟に代わり、新しい橋が開通した」と記されています。', 'The logbook says the new bridge opened and replaced the ferry crossing.','にっしには「わたしぶねの かわりに、あたらしい はしが とおれるように なった」と あるよ。'],
  evidence:['渡し舟のあと','After the ferry','わたしぶねの あと'],accent:'#4f776c'},
 market:{name:['初めての浜辺市のポスター','First seaside market poster','はじめての はまべいちの ポスター'],
  clue:['案内に「橋が開通した翌年、両岸のみんなで浜辺市を始める」と書いてあります。','It announces a market held by both shore villages in the year after the bridge opened.','「はしが できた つぎの とし、りょうがんの みんなで はまべいちを はじめる」と かいてあるよ。'],
  evidence:['橋が開通した翌年','Year after the bridge opened','はしが できた つぎの とし'],accent:'#99485d'},
} as const;
export type HistorySource=keyof typeof HISTORY_SOURCES;
export const HISTORY_SOURCES_IDS=Object.keys(HISTORY_SOURCES) as HistorySource[];
export const HISTORY_ENTRY={x:3,z:5};
export const HISTORY_CASES={ferry:{x:1,z:1},bridge:{x:3,z:1},market:{x:5,z:1}} as const;
// Keep the entry-to-cases aisle clear; the timeline activity has its own right-side bay.
export const HISTORY_TABLE={x:5,z:4};
export const HISTORY_INITIAL_ORDER=['market','ferry','bridge'] as const satisfies readonly HistorySource[];
export const isIslandHistorySource=(x:unknown):x is HistorySource=>typeof x==='string'&&Object.hasOwn(HISTORY_SOURCES,x);
export type IslandHistoryLedger={version:1;read:readonly HistorySource[];timeline:boolean};
export function parseIslandHistory(raw:unknown):IslandHistoryLedger|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const d=raw as Partial<IslandHistoryLedger>;
 if(d.version!==1||typeof d.timeline!=='boolean'||!Array.isArray(d.read)||!d.read.length||d.read.length>3||
  !d.read.every(isIslandHistorySource)||new Set(d.read).size!==d.read.length||d.timeline&&d.read.length!==3)return;
 return {version:1,read:HISTORY_SOURCES_IDS.filter(id=>d.read!.includes(id)),timeline:d.timeline};
}
export const sameIslandHistory=(a:IslandHistoryLedger|undefined,b:IslandHistoryLedger|undefined)=>
 Boolean(a?.timeline)===Boolean(b?.timeline)&&HISTORY_SOURCES_IDS.every(id=>Boolean(a?.read.includes(id))===Boolean(b?.read.includes(id)));
