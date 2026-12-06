export const DEEP_SEA_STOPS={
 sunlit:{depth:60,names:['日光が届く層','Sunlight zone','ひかりが とどく そう'],subject:['浅い海の光','Sunlight in shallow water','あさい うみの ひかり'],
  note:['海面からおよそ200 mまでは日光が届きます。光の届き方は海水のにごりなどでも変わります。','Sunlight generally reaches the upper 200 m. Water clarity changes how far light reaches.','うみの うえから およそ 200 m までは ひかりが とどくよ。うみの にごりでも かわるよ。'],lamp:false},
 twilight:{depth:450,names:['薄明層','Twilight zone','うすあかりの そう'],subject:['ハダカイワシの発光器','Lanternfish light organs','ハダカイワシの ひかる ところ'],
  note:['200〜1,000 mほどでは日光が弱くなります。一部の魚は発光器で自分の光を作ります。ここでは灯りを消すと、小さな光を見分けやすくなります。','Sunlight is weak at roughly 200–1,000 m. Some fish make their own light with light organs. In this model, switching off the lamp makes the small lights easier to see.','およそ 200 m から 1,000 m は ひかりが よわいよ。じぶんで ひかる さかなも いるよ。この もけいでは ライトを けすと わかりやすいよ。'],lamp:false},
 midnight:{depth:1350,names:['暗い深海','Midnight zone','くらい しんかい'],subject:['深海のアンコウの姿','A deep-sea anglerfish','しんかいの アンコウ'],
  note:['およそ1,000 mより深い海には海面からの日光が届きません。ライトは形を見る助けになります。ここは深海の一例で、生き物の深さは種類や時期によって違います。','Sunlight does not reach below roughly 1,000 m. The lamp helps you see the body shape. This is an example: species occupy different depths.','およそ 1,000 m より ふかい ところに、うみの うえからの ひかりは とどかないよ。ライトを つけて かたちを みよう。すむ ふかさは しゅるいで ちがうよ。'],lamp:true},
} as const;
export type DeepSeaStop=keyof typeof DEEP_SEA_STOPS;
export const DEEP_SEA_IDS=Object.keys(DEEP_SEA_STOPS) as DeepSeaStop[];
export const isDeepSeaStop=(s:unknown):s is DeepSeaStop=>typeof s==='string'&&Object.hasOwn(DEEP_SEA_STOPS,s);
export type DeepSeaLog={version:1;observed:readonly DeepSeaStop[]};
export function parseDeepSeaLog(raw:unknown):DeepSeaLog|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const d=raw as Partial<DeepSeaLog>;
 if(d.version!==1||!Array.isArray(d.observed)||!d.observed.length||d.observed.length>3||!d.observed.every(isDeepSeaStop)||new Set(d.observed).size!==d.observed.length)return;
 return {version:1,observed:DEEP_SEA_IDS.filter(id=>d.observed!.includes(id))};
}
export const sameDeepSeaLog=(a:DeepSeaLog|undefined,b:DeepSeaLog|undefined)=>
 DEEP_SEA_IDS.every(id=>Boolean(a?.observed.includes(id))===Boolean(b?.observed.includes(id)));
